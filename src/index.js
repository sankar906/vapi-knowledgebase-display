// Cloudflare Worker with static assets.
//
// - Anything under /api/* is proxied to the VAPI API with the secret key,
//   which is read from the VAPI_API_KEY environment variable (an encrypted
//   secret on this Worker). The key is never sent to the browser.
// - Everything else is served from the ./public folder (index.html).

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      // /api/tool/<id>  ->  https://api.vapi.ai/tool/<id>
      const vapiPath = url.pathname.replace(/^\/api/, "");
      const target = "https://api.vapi.ai" + vapiPath + url.search;

      const headers = new Headers();
      headers.set("Authorization", `Bearer ${env.VAPI_API_KEY}`);
      headers.set("Content-Type", "application/json");

      const init = { method: request.method, headers };
      if (request.method !== "GET" && request.method !== "HEAD") {
        init.body = await request.text();
      }

      const res = await fetch(target, init);
      return new Response(await res.text(), {
        status: res.status,
        headers: {
          "Content-Type": res.headers.get("Content-Type") || "application/json"
        }
      });
    }

    return env.ASSETS.fetch(request);
  }
};
