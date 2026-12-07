export async function onRequestGet({ env }) {
  return Response.json({ ready: Boolean(env.OPENAI_API_KEY) }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
