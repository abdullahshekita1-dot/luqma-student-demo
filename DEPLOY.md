# Deploy Luqma on Cloudflare Pages

The production application uses Cloudflare Pages Functions, Cloudflare D1, and Google Gemini.

## Configure D1
1. Create a Cloudflare D1 database named `luqma-db`, or choose an existing database.
2. In `wrangler.jsonc`, set `database_name` and `database_id` to match your database. Keep the binding name `DB`.
3. The API creates its schema on first use. To apply the checked-in migration explicitly, run `npx wrangler@latest d1 migrations apply luqma-db --remote`.

## Configure Gemini
Add `GEMINI_API_KEY` as a Cloudflare Pages secret in Settings > Variables and Secrets, or run:
`npx wrangler@latest pages secret put GEMINI_API_KEY --project-name luqma-abdullah-demo`

Do not put the key in HTML, JavaScript, GitHub, or a public environment file. `GEMINI_MODEL` is optional.

## Deploy
Connect this repository to Cloudflare Pages with the repository root as the build output directory. Keep the `functions/` directory at the repository root.
Deploy from a terminal with:
`npx wrangler@latest pages deploy . --project-name luqma-abdullah-demo`

The dashboard is at `/`, the mobile PWA is at `/mobile/`, and the status endpoint is `/api/status`.

## Local preview
Copy `.dev.vars.example` to `.dev.vars`, add `GEMINI_API_KEY`, then run `npx wrangler@latest pages dev .`. Do not commit `.dev.vars`. Apply the local D1 migration with `npx wrangler@latest d1 migrations apply luqma-db --local`.