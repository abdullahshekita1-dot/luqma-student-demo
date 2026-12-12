# Luqma - AI Nutrition and Meal Analysis

An educational Arabic project prototype for image-assisted meal entry, a food diary, and nutrition summaries. The source contains a web dashboard and a mobile-friendly Progressive Web App (PWA).

## Project components
- `index.html`: responsive web dashboard with Home, meal entry, history, and nutrition summary views.
- `mobile/`: installable PWA with three connected views: daily home, meal analysis, and meal history.
- `functions/api/analyze.js`: server-side Gemini endpoint (`POST /api/analyze`).
- `functions/api/meals.js`: meal API backed by Cloudflare D1 (`GET`, `POST`, and `DELETE /api/meals`).
- `functions/api/status.js`: reports Gemini and D1 configuration status.
- `migrations/0001_create_meals.sql`: D1 schema for meal records.
- `wrangler.jsonc`: Cloudflare Pages and D1 binding configuration.
- `DEPLOY.md`: Cloudflare setup and deployment steps.

## System workflow
1. The user selects a meal photo and explicitly agrees to send it for analysis.
2. The browser sends the image to the server-side Pages Function at `/api/analyze`.
3. The function calls Google Gemini using `GEMINI_API_KEY`, kept as a server secret.
4. Gemini suggests a meal name, foods, and estimated calories, protein, carbohydrates, and fat.
5. The user reviews and can edit the estimate before saving.
6. `/api/meals` stores meal details in Cloudflare D1. The original image is not stored in the meals table.

The mobile PWA uses the same Gemini and D1 API endpoints when hosted with the project. Nutrition values are estimates from an image, not medical advice.

## Run locally
Prerequisites: Node.js with npm and a Gemini API key.
1. Clone or download the repository and open its root folder in a terminal.
2. Copy `.dev.vars.example` to `.dev.vars` and add your Gemini key in `.dev.vars`.
3. Run `npx wrangler@latest pages dev .`.
4. Open the local URL shown by Wrangler. The web dashboard is at `/`; the mobile PWA is at `/mobile/`.

Wrangler reads the D1 binding from `wrangler.jsonc`. The API creates the meals table if needed; the SQL migration is included for explicit setup. Never commit `.dev.vars` or share an API key.

## Cloudflare setup
- Bind the D1 database with the variable name `DB`. If using a different database, update `database_id` and `database_name` in `wrangler.jsonc`.
- Add `GEMINI_API_KEY` as a Cloudflare Pages secret. `GEMINI_MODEL` is optional; the function has a default model.
- Deploy the repository root as the Pages build output so the `functions/` directory is included. See `DEPLOY.md`.

## Privacy and responsible use
- The selected image is sent to Gemini only after the user agrees. It is not stored in the meal database.
- The Gemini key stays on the server and must not be placed in browser code.
- Use sample/demo meal data only; do not use real patient information or photos of people.
- A single photo cannot reliably determine portion weight, hidden ingredients, or cooking method. Review all estimates.
- Luqma is an educational prototype, not a medical or nutrition-care service.

## Project links
- Live app: https://luqma-abdullah-demo.pages.dev/
- Repository: https://github.com/abdullahshekita1-dot/luqma-student-demo