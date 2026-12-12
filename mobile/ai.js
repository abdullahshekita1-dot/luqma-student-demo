// Mobile PWA image analysis through the project's server-side Gemini endpoint.
(() => {
  const photo = document.querySelector('#photoInput');
  const preview = document.querySelector('#preview');
  const area = document.querySelector('.uploadarea');
  const foods = document.querySelector('#foods');
  const mealName = document.querySelector('#mealName');
  const addFood = document.querySelector('#addFood');
  if (!photo || !preview || !area || !foods || !mealName || !addFood) return;
  const button = document.createElement('button');
  button.id = 'runVision'; button.className = 'button small'; button.type = 'button'; button.disabled = true;
  button.textContent = '✨ حلّل الصورة باستخدام Gemini';
  const consentLabel = document.createElement('label');
  consentLabel.style.cssText = 'display:flex;align-items:flex-start;gap:8px;text-align:right;font-size:12px;line-height:1.7;margin:12px auto;max-width:600px;color:#52665b';
  const consent = document.createElement('input'); consent.type = 'checkbox'; consent.id = 'geminiImageConsent'; consent.style.cssText = 'margin-top:4px;flex:none';
  const consentText = document.createElement('span'); consentText.textContent = 'أوافق على إرسال صورة الوجبة إلى Gemini لتحليلها. لن تُحفظ الصورة في سجل الوجبات.';
  consentLabel.append(consent, consentText);
  const status = document.createElement('div'); status.id = 'visionStatus'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  status.style.cssText = 'font-size:12px;margin:9px auto;color:#718078;max-width:600px;line-height:1.7';
  const results = document.createElement('div'); results.id = 'visionResults';
  area.insertBefore(button, preview); area.insertBefore(consentLabel, preview); area.insertBefore(status, preview); area.insertBefore(results, preview);
  status.textContent = 'اختر صورة، ثم وافق على إرسالها للتحليل. ستظهر القيم كتقديرات قابلة للمراجعة.';
  const canAnalyze = () => { const file = photo.files && photo.files[0]; const ok = file && /^image\/(jpeg|png|webp)$/i.test(file.type) && file.size <= 8 * 1024 * 1024; button.disabled = !(ok && consent.checked); };
  photo.addEventListener('change', () => {
    consent.checked = false; results.replaceChildren(); const file = photo.files && photo.files[0];
    if (!file) status.textContent = 'اختر صورة لبدء التحليل.';
    else if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) status.textContent = 'الصيغ المدعومة هي JPG وPNG وWEBP.';
    else if (file.size > 8 * 1024 * 1024) status.textContent = 'حجم الصورة كبير. اختر صورة أصغر من 8 ميجابايت.';
    else status.textContent = 'وافق على إرسال هذه الصورة للتحليل باستخدام Gemini.';
    canAnalyze();
  });
  consent.addEventListener('change', canAnalyze);
  const readAsDataUrl = file => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('تعذر قراءة الصورة من الجهاز.')); reader.readAsDataURL(file); });
  button.addEventListener('click', async () => {
    const file = photo.files && photo.files[0]; if (!file || !consent.checked) return;
    button.disabled = true; results.replaceChildren(); status.textContent = 'جارٍ إرسال الصورة للتحليل…';
    try {
      const image = await readAsDataUrl(file);
      const response = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image }) });
      let data = {}; try { data = await response.json(); } catch { /* Use the fallback error below. */ }
      if (!response.ok) throw new Error(data.error || 'تعذر تحليل الصورة. حاول مرة أخرى.');
      if (!data || typeof data !== 'object' || !data.name) throw new Error('وصلت نتيجة غير مكتملة. حاول مرة أخرى.');
      mealName.value = String(data.name).slice(0, 50); foods.replaceChildren(); addFood.click();
      const row = foods.lastElementChild; const inputs = row ? row.querySelectorAll('input') : [];
      if (inputs.length < 6) throw new Error('تعذر تجهيز حقول النتيجة للمراجعة.');
      inputs[0].value = String(data.name).slice(0, 100); inputs[1].value = '';
      inputs[2].value = Math.round(Number(data.calories) || 0); inputs[3].value = Math.round(Number(data.protein_g) || 0);
      inputs[4].value = Math.round(Number(data.carbs_g) || 0); inputs[5].value = Math.round(Number(data.fat_g) || 0);
      inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
      const detected = Array.isArray(data.foods) ? data.foods.filter(Boolean).slice(0, 8).join('، ') : '';
      const note = document.createElement('p'); note.style.cssText = 'font-size:12px;color:#52665b;line-height:1.7;margin:8px';
      note.textContent = detected ? 'الأطعمة التي اقترحها Gemini: ' + detected + '. القيم تقدير للطبق الظاهر؛ راجعها والكمية قبل الحفظ.' : 'القيم تقدير للطبق الظاهر؛ راجعها والكمية قبل الحفظ.';
      results.append(note); status.textContent = 'اكتمل التحليل. راجع اسم الوجبة والمكونات والقيم وعدّلها قبل الحفظ.';
    } catch (error) { status.textContent = error instanceof Error ? error.message : 'تعذر تحليل الصورة. تحقق من الاتصال وحاول مجددًا.'; }
    finally { canAnalyze(); }
  });
})();
