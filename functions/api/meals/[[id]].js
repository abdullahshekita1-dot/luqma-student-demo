const headers = { 'Cache-Control': 'no-store' };
export async function onRequestDelete({ request, env, params }) {
  const url = new URL(request.url); const clientId = url.searchParams.get('clientId'); const id = String(params.id || '');
  if (!env.DB) return Response.json({ error:'قاعدة البيانات D1 غير مربوطة.' }, { status:503, headers });
  if (!/^[\w-]{1,80}$/.test(id) || !/^[\w-]{1,80}$/.test(clientId || '')) return Response.json({ error:'بيانات غير صالحة' }, { status:400, headers });
  await env.DB.prepare('DELETE FROM meals WHERE id = ? AND client_id = ?').bind(id,clientId).run();
  return Response.json({ ok:true }, { headers });
}

