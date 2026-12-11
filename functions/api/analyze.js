const MAX_IMAGE_CHARS = 7_000_000;

function parseAnswer(text) {
  const match = String(text || '').match(/\{[\s\S]*\}/);
  if (!match) throw new Error('النموذج لم يرجع بيانات قابلة للقراءة. جرّب صورة أوضح.');
  const obj = JSON.parse(match[0]);
  const number = (v, limit) => Number.isFinite(Number(v)) ? Math.min(limit, Math.max(0, Number(v))) : 0;
  if (obj.is_food === false) throw new Error('الصورة لا تبدو كصورة وجبة. اختار صورة أكل واضحة.');
  const foods = Array.isArray(obj.foods) ? obj.foods.map(String).slice(0, 10) : [];
  return {
    name: String(obj.name || foods.join(' و ') || 'وجبة مصوّرة').slice(0, 100),
    mealType: String(obj.mealType || 'وجبة').slice(0, 30),
    foods,
    calories: number(obj.calories, 5000), protein_g: number(obj.protein_g ?? obj.protein, 500),
    carbs_g: number(obj.carbs_g ?? obj.carbs, 1000), fat_g: number(obj.fat_g ?? obj.fat, 500),
    note: 'تقدير آلي تقريبي من الصورة؛ راجع المكونات والقيم قبل الحفظ.'
  };
}

export async function onRequestPost({ request, env }) {
  if (!env.AI) return Response.json({ error: 'خدمة تحليل الصور غير مربوطة. اربط Workers AI باسم AI ثم أعد النشر.' }, { status: 503 });
  try {
    const body = await request.json();
    const image = body?.image;
    if (typeof image !== 'string' || !image.startsWith('data:image/')) return Response.json({ error: 'ارفع صورة بصيغة JPG أو PNG.' }, { status: 400 });
    if (image.length > MAX_IMAGE_CHARS) return Response.json({ error: 'حجم الصورة كبير. اختر صورة أصغر.' }, { status: 413 });
    const prompt = `حلل صورة الطعام الظاهرة فقط. أجب بالعربية وأعد JSON صالحًا فقط: {"is_food":true,"name":"اسم وجبة مختصر","foods":["مكونات ظاهرة"],"calories":عدد,"protein_g":عدد,"carbs_g":عدد,"fat_g":عدد}. قدّر حصة واحدة ظاهرة. إن لم تكن الصورة لوجبة فاجعل is_food=false وfoods=[] والقيم صفرًا. القيم تقريبية بصرية وليست دقيقة طبيًا، ولا تضف مكونات لا تظهر.`;
    const result = await env.AI.run('@cf/moondream/moondream3.1-9B-A2B', {
      image, task: 'query', question: prompt, reasoning: false, max_tokens: 350, temperature: 0.1
    });
    const answer = result?.answer || result?.description || result?.response || '';
    return Response.json(parseAnswer(answer), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const msg = String(error?.message || 'تعذر تحليل الصورة.');
    const limited = /limit|quota|neurons|429|exceed/i.test(msg);
    return Response.json({ error: limited ? 'وصل التطبيق لحد الاستخدام المجاني مؤقتًا. جرّب بعد إعادة ضبط الحصة.' : msg.slice(0, 240) }, { status: limited ? 429 : 502 });
  }
}

