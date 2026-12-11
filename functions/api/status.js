export async function onRequestGet({ env }) {
  return Response.json({
    aiReady: Boolean(env.AI),
    dbReady: Boolean(env.DB),
    provider: env.AI ? 'Cloudflare Workers AI / Moondream' : 'غير مربوط',
    model: '@cf/moondream/moondream3.1-9B-A2B'
  }, { headers: { 'Cache-Control': 'no-store' } });
}

