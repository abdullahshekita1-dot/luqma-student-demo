const json = (body, status = 200) => Response.json(body, {
  status,
  headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});
const clamp = (value, min, max) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : 0;
};

const mealSchema = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    foods: { type: "ARRAY", items: { type: "STRING" } },
    calories: { type: "NUMBER" },
    protein_g: { type: "NUMBER" },
    carbs_g: { type: "NUMBER" },
    fat_g: { type: "NUMBER" },
  },
  required: ["name", "foods", "calories", "protein_g", "carbs_g", "fat_g"],
};

export async function onRequestPost({ request, env }) {
  if (!env.GEMINI_API_KEY) {
    return json({ error: "تحليل الصور غير مُعد بعد. أضف مفتاح Gemini إلى أسرار Cloudflare باسم GEMINI_API_KEY." }, 503);
  }

  try {
    const payload = await request.json();
    if (typeof payload.image !== "string") {
      return json({ error: "لم تصل صورة صالحة." }, 400);
    }

    const match = payload.image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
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
                text: 'حلل صورة طبق الطعام لأغراض مشروع جامعي تعليمي. أجب بالعربية. قدّر الحصة الظاهرة فقط ولا تدّع معرفة الكمية بدقة. إذا لم تكن الصورة لطعام، أعد اسم "لم أتعرف على وجبة" ومكونات فارغة وقيمًا صفرية. لا تقدم نصيحة طبية.',
              },
              { inline_data: { mime_type: mimeType, data: imageBytes } },
            ],
          }],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: { ...mealSchema, type: "object", properties: { name: { type: "string" }, foods: { type: "array", items: { type: "string" } }, calories: { type: "number" }, protein_g: { type: "number" }, carbs_g: { type: "number" }, fat_g: { type: "number" } } },
            temperature: 0.2,
            maxOutputTokens: 1200,
          },
        }),
      },
    );

    const raw = await answer.text();
    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      return json({ error: "ردّ Gemini وصل ناقصًا. جرّب صورة أوضح أو أصغر، ثم أعد المحاولة." }, 502);
    }

    if (!answer.ok) {
      const message = answer.status === 429
        ? "وصلنا للحد المجاني مؤقتًا. جرّب لاحقًا بعد تجدد الحصة."
        : answer.status === 400 || answer.status === 403
          ? "Gemini رفض الطلب. راجع المفتاح وإعداد النموذج."
          : "خدمة Gemini غير متاحة الآن. جرّب مرة أخرى.";
      return json({ error: message }, answer.status === 429 ? 429 : 502);
    }

    const text = (result.candidates || [])
      .flatMap(candidate => candidate.content?.parts || [])
      .map(part => part.text || "")
      .join("\n")
      .trim();
    if (!text) return json({ error: "لم يرجع Gemini نتيجة. جرّب صورة أوضح." }, 502);

    let parsed;
    try {
      const cleanText = text.replace(/^\uFEFF/, "").replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
      parsed = JSON.parse(cleanText);
    } catch {
      return json({ error: "وصلت نتيجة غير مكتملة من Gemini. جرّب المحاولة مرة أخرى." }, 502);
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json({ error: "تنسيق نتيجة التحليل غير صالح. جرّب مرة أخرى." }, 502);
    }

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
    return json({ error: "تعذر إكمال تحليل الصورة. تحقق من الاتصال وجرب مرة أخرى." }, 500);
  }
}
