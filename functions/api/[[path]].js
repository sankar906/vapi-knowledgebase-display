// Cloudflare Pages Function — /api/*
//
// Acts as a secure server-side proxy to the VAPI API. The secret VAPI key is
// read from the VAPI_API_KEY environment variable (set in the Cloudflare Pages
// dashboard as an encrypted secret) and is NEVER sent to the browser.
//
// The browser calls same-origin URLs like /api/tool/<id> and /api/file/<id>;
// this function forwards them to https://api.vapi.ai/<id> with the key attached.

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  // /api/tool/<id>  ->  https://api.vapi.ai/tool/<id>
  const vapiPath = url.pathname.replace(/^\/api/, '');
  const target = 'https://api.vapi.ai' + vapiPath + url.search;

  const outbound = new Headers();
  outbound.set('Authorization', `Bearer ${env.VAPI_API_KEY}`);
  outbound.set('Content-Type', 'application/json');

  const init = { method: request.method, headers: outbound };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.text();
  }

  const res = await fetch(target, init);
  const body = await res.text();

  // Same-origin response, so no CORS headers are needed.
  return new Response(body, {
    status: res.status,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'application/json'
    }
  });
}
