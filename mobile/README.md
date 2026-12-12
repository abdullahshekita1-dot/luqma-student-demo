# Luqma Mobile PWA

This folder contains the mobile-first, installable PWA for the Luqma student project.

## Three connected views
- Home: today's meal and nutrition overview.
- Analyze Meal: choose or take a food photo, consent to Gemini analysis, review and edit suggested meal and nutrition values, then save.
- Meal History: review and delete saved meal records.

## AI and data
The PWA sends the image to `/api/analyze` only after the user checks the consent box. The server-side function forwards it to Google Gemini. Gemini returns a likely meal description and approximate nutrition values; review them before saving. The original image is not stored in D1.

Saved meals use `/api/meals` and Cloudflare D1 when hosted with the project. A device identifier associates records with the same browser; there is no account or cross-device account sync. The PWA shell can be cached for offline viewing, but Gemini analysis and D1 operations need an internet connection.

## Run and install
Do not open `index.html` as a local file when using AI or database features. Run the project through Cloudflare Pages locally with `npx wrangler@latest pages dev .`, or open `https://luqma-abdullah-demo.pages.dev/mobile/`.

On a phone, open the HTTPS mobile URL and choose Add to Home Screen / Install.

## Demo and limitations
The 'Fill sample' button inserts illustrative data. Image-based nutrition is approximate and is not medical advice. The Gemini API key is configured on the server; never add it to browser files.