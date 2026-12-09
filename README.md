# Knowledge Base Data — Secure Deployment (Cloudflare Worker)

This app reads and edits a VAPI Tool (its knowledge bases, files, model and
messages). It used to call the VAPI API directly from the browser, which put
the VAPI key in the page where anyone could read it.

Now all VAPI calls go through a **Cloudflare Worker** (`src/index.js`) that
keeps the key server-side. The browser only talks to same-origin `/api/...`
URLs.

```
Browser (public/index.html)  ──►  /api/tool/<id>   ──►  Worker  ──►  api.vapi.ai
                                  /api/file/<id>         (+ secret key)
```

The UI and functionality are unchanged — only *where* the requests go.

## Project layout

```
public/index.html     the app (static site)
src/index.js          the Worker: proxies /api/* to VAPI, serves everything else
wrangler.jsonc        Wrangler config (Worker name, static assets, entry point)
```

---

## ⚠️ Step 0 — Rotate the exposed key FIRST

The old key `45d50f43-…` is already public (it was committed and deployed).
Treat it as compromised:

1. VAPI dashboard → API Keys → **create a new key**, then **delete the old one**.
2. Paste the new key into Cloudflare (Step 2 below). Never into this repo.

---

## Step 1 — Confirm the Worker name

Open your project in the Cloudflare dashboard and note the **name** shown at the
top. It must exactly match the `"name"` field in `wrangler.jsonc`. If it is
different, edit `wrangler.jsonc` and change it. Wrong name = the deploy goes to a
different Worker that does not have your secret.

## Step 2 — Add the VAPI key as an encrypted secret

You already did this; the secret must be named exactly:

- **Name:** `VAPI_API_KEY`
- **Value:** your *new* VAPI key
- Marked as **Secret** / encrypted.
- Apply to **Production** (and Preview if you like).

Edit the existing secret if you pasted the old key; otherwise add `VAPI_API_KEY`
if it is missing.

## Step 3 — Push the code

Commit and push. Workers Builds will run `npx wrangler deploy`, which now finds
`wrangler.jsonc` and deploys the Worker plus the `public/` static files.

```bash
git add -A
git commit -m "Deploy as Cloudflare Worker with server-side VAPI proxy"
git push
```

## Step 4 — Lock it to just your few people (Cloudflare Access)

Free for up to 50 users. Only approved emails can load the site.

1. Cloudflare dashboard → **Zero Trust** → **Access** → **Applications** →
   **Add an application** → **Self-hosted**.
2. Choose your Worker's domain (e.g. `kb-files.<your-subdomain>.workers.dev`),
   or a custom domain.
3. Add a policy:
   - **Action:** Allow
   - **Include:** Emails → add the few people who need access.
4. Login method: keep the default **One-time PIN** (email code).

---

## Verifying it works

1. Open the site URL while signed in with an allowlisted email.
2. Tool name, categories, files and model load exactly as before.
3. DevTools → Network: requests go to `/api/tool/...` and `/api/file/...`, and
   **no** request carries an `Authorization` header or a key.

## Local development (optional)

```bash
npx wrangler dev
```

Create a `.dev.vars` file (do **not** commit it) with:

```
VAPI_API_KEY=your-real-key
```

---

## Optional: clean git history

The old, now-revoked key is still in commit `3d4426f`. Not urgent once revoked,
but to remove it:

```bash
git filter-repo --replace-text <(echo '45d50f43-51a8-4a64-993b-706ebd3974c0==>REDACTED')
git push --force
```

(`pip install git-filter-repo` if needed.)
