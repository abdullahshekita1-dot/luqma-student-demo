const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validClient = value => typeof value === "string" && /^[a-f0-9-]{20,80}$/i.test(value);
const row = r => ({ id:r.id, name:r.name, type:r.meal_type, date:r.meal_date, time:r.meal_time, foods:JSON.parse(r.foods_json || "[]"), cal:r.calories, protein:r.protein_g, carbs:r.carbs_g, fat:r.fat_g });

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error:"قاعدة البيانات غير مربوطة بعد. أضف D1 binding باسم DB في Cloudflare." }, 503);
  await ensureSchema(env.DB);
  const url = new URL(request.url);
  if (request.method === "GET") {
    const clientId = url.searchParams.get("client_id");
    if (!validClient(clientId)) return json({ error:"معرف الجهاز غير صالح." }, 400);
    const { results } = await env.DB.prepare("SELECT * FROM meals WHERE client_id = ? ORDER BY meal_date DESC, created_at DESC LIMIT 300").bind(clientId).all();
    return json({ meals: results.map(row) });
  }
  if (request.method === "POST") {
    const body = await request.json();
    if (!validClient(body.client_id) || !body.name || !body.meal_date) return json({ error:"بيانات الوجبة ناقصة." }, 400);
    const id = String(body.id || crypto.randomUUID()).slice(0,80);
    const values = [id,body.client_id,String(body.name).slice(0,100),String(body.type || "وجبة خفيفة").slice(0,30),String(body.meal_date).slice(0,10),String(body.time || "").slice(0,20),JSON.stringify(Array.isArray(body.foods)?body.foods.slice(0,40):[]),clamp(body.cal,5000),clamp(body.protein,500),clamp(body.carbs,1000),clamp(body.fat,500)];
    await env.DB.prepare("INSERT INTO meals (id,client_id,name,meal_type,meal_date,meal_time,foods_json,calories,protein_g,carbs_g,fat_g) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,meal_type=excluded.meal_type,meal_date=excluded.meal_date,meal_time=excluded.meal_time,foods_json=excluded.foods_json,calories=excluded.calories,protein_g=excluded.protein_g,carbs_g=excluded.carbs_g,fat_g=excluded.fat_g WHERE meals.client_id=excluded.client_id").bind(...values).run();
    return json({ ok:true, id });
  }
  if (request.method === "DELETE") {
    const clientId = url.searchParams.get("client_id"), id = url.searchParams.get("id");
    if (!validClient(clientId) || !id) return json({ error:"بيانات الحذف غير صالحة." }, 400);
    await env.DB.prepare("DELETE FROM meals WHERE id = ? AND client_id = ?").bind(id,clientId).run();
    return json({ ok:true });
  }
  return json({ error:"الطريقة غير مدعومة." },405);
}
function clamp(v,max){const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(0,n)):0}


let schemaPromise;
function ensureSchema(db) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await db.prepare(`CREATE TABLE IF NOT EXISTS meals (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        name TEXT NOT NULL,
        meal_type TEXT NOT NULL DEFAULT 'وجبة خفيفة',
        meal_date TEXT NOT NULL,
        meal_time TEXT NOT NULL,
        foods_json TEXT NOT NULL DEFAULT '[]',
        calories REAL NOT NULL DEFAULT 0,
        protein_g REAL NOT NULL DEFAULT 0,
        carbs_g REAL NOT NULL DEFAULT 0,
        fat_g REAL NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`).run();
      await db.prepare('CREATE INDEX IF NOT EXISTS idx_meals_client_date ON meals(client_id, meal_date, created_at)').run();
    })().catch(error => { schemaPromise = null; throw error; });
  }
  return schemaPromise;
}
