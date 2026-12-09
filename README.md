# Knowledge Base Data — Secure Deployment

This app reads and edits a VAPI Tool (its knowledge bases, files, model and
messages). Earlier it called the VAPI API directly from the browser, which
meant the VAPI key was baked into the page and publicly visible.

Now all VAPI calls go through a **Cloudflare Pages Function** (`functions/api/`)
that keeps the key on the server. The browser only talks to same-origin
`/api/...` URLs.

```
Browser (index.html)  ──►  /api/tool/<id>   ──►  Cloudflare Function  ──►  api.vapi.ai
                          /api/file/<id>                                  (+ secret key)
```

The UI and functionality are unchanged — only *where* the requests go.

---

## ⚠️ Step 0 — Rotate the exposed key FIRST

The old key `45d50f43-…` is already public (it was committed and deployed).
Treat it as compromised:

1. VAPI dashboard → API Keys → **create a new key**, then **delete the old one**.
2. You'll paste the new key into Cloudflare in Step 3 (never into this repo).

> The old key sitting in git history is now harmless because it has been
> revoked. If you want it physically gone too, see "Optional: clean git
> history" at the bottom.

---

## Step 1 — Create a Cloudflare account (free)

1. Sign up at https://dash.cloudflare.com/sign-up (no card required).

## Step 2 — Create a Pages project from your GitHub repo

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Connect to Git**.
2. Authorize GitHub and pick the repo `shankarvijinigiri-cmyk/kb_files`.
3. Build settings — there is **no build step**:
   - **Framework preset:** None
   - **Build command:** (leave empty)
   - **Build output directory:** `/` (the repo root)
4. Click **Save and Deploy**.

Cloudflare serves `index.html` as a static asset and automatically turns the
`functions/` folder into a serverless function at `/api/*`. From now on, every
push to the repo redeploys automatically. (You can stop using GitHub Pages.)

## Step 3 — Add the VAPI key as an encrypted secret

1. Pages project → **Settings** → **Environment variables**.
2. Add a variable:
   - **Name:** `VAPI_API_KEY`
   - **Value:** your *new* VAPI key
   - Mark it as **Secret** / **Encrypt**.
3. Apply to **Production** (and Preview if you like), then **redeploy** so it
   takes effect (Deployments → ⋯ → Retry deployment).

## Step 4 — Lock it to just your few people (Cloudflare Access)

Free for up to 50 users. Only approved emails can load the site at all.

1. Cloudflare dashboard → **Zero Trust** → **Access** → **Applications** →
   **Add an application** → **Self-hosted**.
2. Choose your Pages domain (e.g. `kb-files.pages.dev`), or a custom domain.
3. Add a policy:
   - **Action:** Allow
   - **Include:** Emails → add the addresses of the few people who need access.
4. Login method: keep the default **One-time PIN** (email code) — no extra setup.

That's it. Anyone not on the list is blocked before the page loads, and the
VAPI key stays server-side.

---

## Verifying it works

1. Open the site URL while signed in with an allowlisted email.
2. The tool name, categories, files and model should load exactly as before.
3. Open browser DevTools → Network: requests should go to `/api/tool/...` and
   `/api/file/...`, and **no** request should contain an `Authorization` header
   or a VAPI key.

---

## Optional: clean git history

The old revoked key is still in commit `3d4426f`. Since it's revoked this is
not urgent, but to remove it entirely you can rewrite history:

```bash
# from the repo root, with a backup/branch first
git filter-repo --replace-text <(echo '45d50f43-51a8-4a64-993b-706ebd3974c0==>REDACTED')
git push --force
```

(`git filter-repo` may need installing; `pip install git-filter-repo`.)

---

## Alternative: keep GitHub Pages

If you'd rather keep GitHub Pages instead of Cloudflare Pages, the same proxy
can run as a standalone **Cloudflare Worker**, and you'd protect it with a
shared password prompt instead of Cloudflare Access (which requires the site to
be served through Cloudflare). Ask and I can set that variant up.
