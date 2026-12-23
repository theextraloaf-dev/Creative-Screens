# Client admin

Where the client changes the site's content: services, jobs, clients, questions, the homepage's opening words and contact
details. How it works and why: `docs/superpowers/specs/2026-12-23-client-admin-architecture.md`.

## On this computer

```bash
npm install            # in the repository's root, for the shared rules
cd admin && npm install
npm run dev            # http://localhost:8788, with its own local database and photo store
```

Run the site too (`npm run dev` in the root) or its current photos will not show. To see what you published in the site,
run this in the root; it replaces `content/*.json`, so put them back with git afterwards if it was only a test:

```bash
CONTENT_URL=http://localhost:8788 npm run content
```

`npm test` checks the backend against a local database; `npm run types` checks the code.

## Setting it up on Cloudflare (once)

Needs the Cloudflare account that hosts the site. Nothing secret goes into this repository.

1. **Database and photo store.** In `admin/`: `npx wrangler login`, `npx wrangler d1 create creativescreens-content`,
   `npx wrangler r2 bucket create creativescreens-media`. Put the database's id in `wrangler.jsonc`. R2 may ask for a
   payment card before it can be switched on.
2. **Tables.** `npm run db:live`.
3. **Address.** Add the admin's own address to `wrangler.jsonc`, for example
   `"routes": [{ "pattern": "admin.example.com", "custom_domain": true }]`, and set `SITE_URL` to the public site.
4. **Sign-in.** In Cloudflare Zero Trust, add a self-hosted application for that address with one-time PIN sign-in, and
   a policy that allows only the invited email addresses. Put the team address and the application's audience tag in
   `ACCESS_TEAM` and `ACCESS_AUD`. Until both are set the admin refuses everyone.
5. **Let the site build in.** Add a second application for the path `/published` on the same address with a Bypass
   policy. It stays protected by the token in the next step.
6. **Secrets.** In the site's Pages project create a deploy hook for the production branch. Then:
   `npx wrangler secret put DEPLOY_HOOK_URL` (the hook) and `npx wrangler secret put CONTENT_TOKEN` (a long random text).
7. **Go live.** `npm run deploy`.
8. **Connect the site.** In the Pages project set `CONTENT_URL` (the admin's address) and `CONTENT_TOKEN` (the same
   text, as a secret), with Node 24. The next build uses the admin's content.

Publish once and wait for "Your changes are live on the website". Then invite the client: add their email in step 4.

## Good to know

- **A build that fails changes nothing.** Pages keeps the last good site and the admin says the update is late.
- **After setup the database is the truth.** `content/*.json` is only the starting point; editing it does not change
  the live site. When the shape of the content changes in code, plan a migration for the drafts.
- **Deleted photos stay in R2**, so that going back to an old version always works.
