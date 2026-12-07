const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const clamp = (value, min, max) => { const number = Number(value); return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : 0; };

export async function onRequestPost({ request, env }) {
  if (!env.OPENAI_API_KEY) return json({ error: 'تحليل الصور غير مُعد بعد. استخدم «جرّب مثالًا» أو أضف مفتاح الخدمة إلى الإعدادات.' }, 503);
  try {
    const payload = await request.json();
    if (typeof payload.image !== 'string' || !/^data:image\/(jpeg|png|webp|gif);base64,/.test(payload.image)) return json({ error: 'أرسل صورة JPG أو PNG أو WEBP صالحة.' }, 400);
    const answer = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.OPENAI_MODEL || 'gpt-4.1-mini', store: false, input: [{ role: 'user', content: [
        { type: 'input_text', text: 'حلل صورة طبق الطعام لأغراض مشروع جامعي تعليمي. أجب بالعربية. لا تقدم نصيحة طبية ولا تدّع دقة الكمية من الصورة. أخرج JSON فقط بالمفاتيح: name (اسم الوجبة بالعربية), foods (مصفوفة أسماء مكونات عربية), calories (تقدير تقريبي لسعرات الحصة الظاهرة), protein_g, carbs_g, fat_g (أعداد تقريبية). إذا لم تكن الصورة لطعام، اجعل name "لم أتعرف على وجبة" والمكونات مصفوفة فارغة والقيم 0. اذكر تقدير الحصة المعتادة وكن محافظًا في الأرقام.' },
        { type: 'input_image', image_url: payload.image, detail: 'high' },
      ] }] }),
    });
    const result = await answer.json();
    if (!answer.ok) return json({ error: result.error?.message || 'لم تنجح خدمة تحليل الصورة.' }, answer.status);
    const text = (result.output || []).flatMap(item => item.content || []).filter(part => part.type === 'output_text').map(part => part.text).join(String.fromCharCode(10));
    const parsed = JSON.parse(text);
    return json({
      name: String(parsed.name || 'وجبة مصوّرة').slice(0, 100),
      foods: Array.isArray(parsed.foods) ? parsed.foods.map(item => String(item).slice(0, 70)).slice(0, 20) : [],
      calories: clamp(parsed.calories, 0, 5000), protein_g: clamp(parsed.protein_g, 0, 500),
      carbs_g: clamp(parsed.carbs_g, 0, 1000), fat_g: clamp(parsed.fat_g, 0, 500),
    });
  } catch (error) { return json({ error: error.message || 'حدث خطأ أثناء تحليل الصورة.' }, 500); }
}
