export async function onRequestGet({ env }) {
  return Response.json(
    { ready: Boolean(env.GEMINI_API_KEY), provider: "Gemini", databaseReady: Boolean(env.DB) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
