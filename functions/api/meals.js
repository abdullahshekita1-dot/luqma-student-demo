const headers = { 'Cache-Control': 'no-store' };
const safeId = (v) => /^[\w-]{1,80}$/.test(String(v || ''));
function normalize(m, clientId) {
  m = m?.meal || m || {};
  const n = (v) => Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0;
  return {
    id: String(m.id || crypto.randomUUID()), clientId,
    name: String(m.name || 'وجبة').slice(0, 100),
    mealType: String(m.mealType || 'وجبة').slice(0, 30),
    date: String(m.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
    calories: n(m.calories), protein: n(m.protein_g ?? m.protein), carbs: n(m.carbs_g ?? m.carbs), fat: n(m.fat_g ?? m.fat),
    foods: Array.isArray(m.foods) ? m.foods.map(String).slice(0, 15) : [],
    source: String(m.source || 'manual').slice(0, 30)
  };
}
export async function onRequestGet({ request, env }) {
  const clientId = new URL(request.url).searchParams.get('clientId');
  if (!safeId(clientId)) return Response.json({ error: 'معرّف المستخدم غير صالح' }, { status: 400, headers });
  if (!env.DB) return Response.json({ meals: [], dbReady: false }, { headers });
  const { results } = await env.DB.prepare('SELECT * FROM meals WHERE client_id = ? ORDER BY meal_date DESC, created_at DESC LIMIT 250').bind(clientId).all();
  const meals = results.map(r => ({ id:r.id, clientId:r.client_id, name:r.meal_name, mealType:r.meal_type, date:r.meal_date, calories:r.calories, protein_g:r.protein, carbs_g:r.carbs, fat_g:r.fat, foods:JSON.parse(r.foods_json || '[]'), source:r.source }));
  return Response.json({ meals, dbReady: true }, { headers });
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return Response.json({ error: 'قاعدة البيانات D1 غير مربوطة.' }, { status: 503, headers });
  const body = await request.json(); const clientId = body?.clientId;
  if (!safeId(clientId)) return Response.json({ error: 'معرّف المستخدم غير صالح' }, { status: 400, headers });
  const m = normalize(body, clientId);
  await env.DB.prepare('INSERT INTO meals(id,client_id,meal_name,meal_type,meal_date,calories,protein,carbs,fat,foods_json,source) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(m.id,clientId,m.name,m.mealType,m.date,m.calories,m.protein,m.carbs,m.fat,JSON.stringify(m.foods),m.source).run();
  return Response.json({ id:m.id, meal:m, dbReady:true }, { status:201, headers });
}

