// Free, on-device food image classification. The image itself is never uploaded.
(() => {
  const photo = document.querySelector('#photoInput');
  const preview = document.querySelector('#preview');
  const area = document.querySelector('.uploadarea');
  if (!photo || !preview || !area) return;

  const button = document.createElement('button');
  button.id = 'runVision';
  button.className = 'button small';
  button.type = 'button';
  button.disabled = true;
  button.textContent = '✨ تعرّف على الطعام بالذكاء الاصطناعي';
  const status = document.createElement('div');
  status.id = 'visionStatus';
  status.setAttribute('role', 'status');
  status.style.cssText = 'font-size:12px;margin:9px auto;color:#718078;max-width:600px';
  const results = document.createElement('div');
  results.id = 'visionResults';
  area.insertBefore(button, preview);
  area.insertBefore(status, preview);
  area.insertBefore(results, preview);
  status.textContent = 'اختر صورة أولًا لتشغيل التعرف. يلزم تنزيل النموذج مجانًا عند أول استخدام؛ التحليل يتم على جهازك.';

  const arabic = {
    apple_pie:'فطيرة تفاح', baby_back_ribs:'أضلاع لحم', baklava:'بقلاوة', beef_carpaccio:'كارباتشيو لحم', beef_tartare:'تارتار لحم', beet_salad:'سلطة شمندر', beignets:'بينيه', bibimbap:'بيبيمباب', bread_pudding:'بودينغ خبز', breakfast_burrito:'بوريتو فطور', bruschetta:'بروشيتا', caesar_salad:'سلطة سيزر', cannoli:'كانولي', caprese_salad:'سلطة كابريزي', carrot_cake:'كيك جزر', ceviche:'سيفيتشي', cheese_plate:'طبق أجبان', cheesecake:'تشيز كيك', chicken_curry:'كاري دجاج', chicken_quesadilla:'كاساديا دجاج', chicken_wings:'أجنحة دجاج', chocolate_cake:'كيك شوكولاتة', chocolate_mousse:'موس شوكولاتة', churros:'تشوروز', clam_chowder:'شوربة محار', club_sandwich:'كلوب ساندويتش', crab_cakes:'كعك السلطعون', creme_brulee:'كريم بروليه', croque_madame:'كروك مدام', cupcakes:'كب كيك', deviled_eggs:'بيض محشو', donuts:'دونات', dumplings:'دامبلنغ', edamame:'إدامامي', eggs_benedict:'بيض بندكت', escargots:'حلزون', falafel:'فلافل', filet_mignon:'فيليه لحم', fish_and_chips:'سمك وبطاطس', foie_gras:'كبد الإوز', french_fries:'بطاطس مقلية', french_onion_soup:'شوربة بصل فرنسية', french_toast:'توست فرنسي', fried_calamari:'كاليماري مقلي', fried_rice:'أرز مقلي', frozen_yogurt:'زبادي مثلج', garlic_bread:'خبز بالثوم', gnocchi:'نيوكي', greek_salad:'سلطة يونانية', grilled_cheese_sandwich:'ساندويتش جبن مشوي', grilled_salmon:'سلمون مشوي', guacamole:'غواكامولي', gyoza:'جيوزا', hamburger:'برغر', hot_and_sour_soup:'شوربة حامض وحار', hot_dog:'هوت دوغ', huevos_rancheros:'بيض رانشيروس', hummus:'حمص', ice_cream:'آيس كريم', lasagna:'لازانيا', lobster_bisque:'شوربة كركند', lobster_roll_sandwich:'ساندويتش كركند', macaroni_and_cheese:'مكرونة بالجبن', macarons:'ماكرون', miso_soup:'شوربة ميسو', nachos:'ناتشوز', omelette:'عجة', onion_rings:'حلقات بصل', oysters:'محار', pad_thai:'باد تاي', paella:'باييلا', pancakes:'بان كيك', panna_cotta:'بانا كوتا', peking_duck:'بط بكين', pho:'فو', pizza:'بيتزا', pork_chop:'قطعة لحم خنزير', poutine:'بوتين', prime_rib:'ضلوع لحم بقري', pulled_pork_sandwich:'ساندويتش لحم', ramen:'رامن', ravioli:'رافيولي', red_velvet_cake:'كيك ريد فيلفيت', risotto:'ريزوتو', samosa:'سمبوسة', sashimi:'ساشيمي', scallops:'إسكالوب', seaweed_salad:'سلطة أعشاب بحرية', shrimp_and_grits:'جمبري وحبوب', spaghetti_bolognese:'سباغيتي بولونيز', spaghetti_carbonara:'سباغيتي كاربونارا', spring_rolls:'سبرينغ رول', steak:'ستيك', strawberry_shortcake:'كيك فراولة', sushi:'سوشي', tacos:'تاكو', takoyaki:'تاكوياكي', tiramisu:'تيراميسو', tuna_tartare:'تارتار تونة', waffles:'وافل'
  };
  let classifier;
  photo.addEventListener('change', () => {
    button.disabled = !photo.files?.length;
    status.textContent = photo.files?.length ? 'الصورة تبقى على جهازك. عند أول مرة يحتاج النموذج تنزيلًا مجانيًا.' : '';
    results.replaceChildren();
  });
  button.addEventListener('click', async () => {
    if (!preview.src || !photo.files?.length) return;
    button.disabled = true;
    results.replaceChildren();
    status.textContent = classifier ? 'يجري تحليل الصورة على جهازك…' : 'تحميل أداة التحليل والنموذج لأول مرة… قد يستغرق قليلًا حسب سرعة الإنترنت.';
    try {
      if (!classifier) {
        const { pipeline, env } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2');
        env.allowLocalModels = false;
        classifier = await pipeline('image-classification', 'onnx-community/swin-finetuned-food101-ONNX');
      }
      status.textContent = 'يجري تحليل الصورة على جهازك…';
      const predictions = await classifier(preview, { topk: 3 });
      status.textContent = 'اقتراحات النموذج — اختر اسم الطبق لإضافته للمكونات:';
      predictions.forEach(prediction => {
        const key = prediction.label.toLowerCase().replaceAll(' ', '_');
        const label = arabic[key] || prediction.label.replaceAll('_', ' ');
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'button secondary small';
        option.style.margin = '5px';
        option.textContent = `${label} · ${Math.round(prediction.score * 100)}٪`;
        option.addEventListener('click', () => {
          if (typeof window.addRow !== 'function') return;
          window.addRow({ name: label, grams: 100, cal: 0, protein: 0, carbs: 0, fat: 0 });
          status.textContent = 'أُضيف اسم الطبق. أضف المكونات الفعلية والكمية والقيم الغذائية يدويًا ثم راجعها.';
        });
        results.append(option);
      });
      const note = document.createElement('p');
      note.style.cssText = 'font-size:11px;color:#718078;margin:6px';
      note.textContent = 'هذه احتمالات تصنيف وليست دقة مضمونة. النموذج يتوقع اسم الطبق ولا يقيس الحصة أو مكوناتها أو سعراتها.';
      results.append(note);
    } catch (error) {
      console.error('Food image classification failed', error);
      status.textContent = 'تعذر تشغيل النموذج. تأكد من اتصال الإنترنت في أول استخدام، ثم أعد المحاولة. يمكنك دائمًا الإدخال اليدوي.';
    } finally {
      button.disabled = false;
    }
  });
})();

