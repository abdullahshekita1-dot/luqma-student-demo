const json = (body, status = 200) => Response.json(body, {
  status,
  headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});
const clamp = (value, min, max) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : 0;
};

export async function onRequestPost({ request, env }) {
  if (!env.GEMINI_API_KEY) {
    return json({ error: "تحليل الصور غير مُعد بعد. أضف مفتاح Gemini المجاني إلى أسرار Cloudflare باسم GEMINI_API_KEY." }, 503);
  }

  try {
    const payload = await request.json();
    if (typeof payload.image !== "string") {
      return json({ error: "لم تصل صورة صالحة." }, 400);
    }

    const match = payload.image.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return json({ error: "أرسل صورة JPG أو PNG أو WEBP صالحة." }, 400);
    }

    const mimeType = match[1];
    const imageBytes = match[2];
    if (imageBytes.length > 11_000_000) {
      return json({ error: "حجم الصورة كبير. اختار صورة أصغر من 8 ميجابايت." }, 413);
    }

    const model = env.GEMINI_MODEL || "gemini-3-flash-preview";
    const answer = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": env.GEMINI_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [
              {
                text: 'حلل صورة طبق الطعام لأغراض مشروع جامعي تعليمي. أجب بالعربية وأخرج JSON فقط دون Markdown بالمفاتيح: name (اسم الوجبة بالعربية), foods (مصفوفة أسماء مكونات عربية), calories (تقدير تقريبي لسعرات الحصة الظاهرة), protein_g, carbs_g, fat_g (أعداد تقريبية). لا تدّع معرفة الكمية بدقة من الصورة. إذا لم تكن الصورة لطعام، اجعل name "لم أتعرف على وجبة" والمكونات مصفوفة فارغة والقيم 0. لا تقدم نصيحة طبية.',
              },
              { inline_data: { mime_type: mimeType, data: imageBytes } },
            ],
          }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
            maxOutputTokens: 500,
          },
        }),
      },
    );

    const result = await answer.json();
    if (!answer.ok) {
      const message = result.error?.message || "لم تنجح خدمة Gemini في تحليل الصورة.";
      const status = answer.status === 429 ? 429 : answer.status === 400 ? 400 : 502;
      return json({ error: message }, status);
    }

    const text = (result.candidates || [])
      .flatMap(candidate => candidate.content?.parts || [])
      .map(part => part.text || "")
      .join("\n");
    if (!text) return json({ error: "لم يرجع الذكاء الاصطناعي نتيجة. جرّب صورة أوضح." }, 502);

    const parsed = JSON.parse(text);
    return json({
      name: String(parsed.name || "وجبة مصوّرة").slice(0, 100),
      foods: Array.isArray(parsed.foods)
        ? parsed.foods.map(item => String(item).slice(0, 70)).slice(0, 20)
        : [],
      calories: clamp(parsed.calories, 0, 5000),
      protein_g: clamp(parsed.protein_g, 0, 500),
      carbs_g: clamp(parsed.carbs_g, 0, 1000),
      fat_g: clamp(parsed.fat_g, 0, 500),
    });
  } catch (error) {
    return json({ error: error.message || "حدث خطأ أثناء تحليل الصورة." }, 500);
  }
}
