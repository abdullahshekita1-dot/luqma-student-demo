const headers = { 'Cache-Control': 'no-store' };
function authorized(request, env) {
  const configured = env.ADMIN_TOKEN;
  const supplied = request.headers.get('Authorization') || '';
  return Boolean(configured && supplied === `Bearer ${configured}`);
}
export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) return Response.json({ error: 'رمز الإدارة غير صحيح.' }, { status: 401, headers });
  if (!env.DB) return Response.json({ error: 'قاعدة البيانات D1 غير مربوطة.' }, { status: 503, headers });
  const q = new URL(request.url).searchParams.get('q') || '';
  const { results } = await env.DB.prepare(`SELECT id,client_id,meal_name,meal_type,meal_date,calories,protein,carbs,fat,foods_json,source,created_at FROM meals WHERE meal_name LIKE ? OR foods_json LIKE ? ORDER BY meal_date DESC, created_at DESC LIMIT 500`).bind(`%${q.slice(0,80)}%`,`%${q.slice(0,80)}%`).all();
  return Response.json({ meals: results.map(r=>({id:r.id,clientId:r.client_id,name:r.meal_name,mealType:r.meal_type,date:r.meal_date,calories:r.calories,protein_g:r.protein,carbs_g:r.carbs,fat_g:r.fat,foods:JSON.parse(r.foods_json||'[]'),source:r.source,createdAt:r.created_at})) }, { headers });
}
export async function onRequestDelete({ request, env }) {
  if (!authorized(request, env)) return Response.json({ error: 'رمز الإدارة غير صحيح.' }, { status: 401, headers });
  if (!env.DB) return Response.json({ error: 'قاعدة البيانات D1 غير مربوطة.' }, { status: 503, headers });
  const { id } = await request.json();
  if (!/^[\w-]{1,80}$/.test(String(id||''))) return Response.json({ error:'معرّف غير صالح.' }, { status:400, headers });
  await env.DB.prepare('DELETE FROM meals WHERE id = ?').bind(id).run();
  return Response.json({ ok:true }, { headers });
}

