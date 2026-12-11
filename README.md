# لُقمة — دفتر الوجبات

تطبيق عربي متجاوب للموبايل والويب، يعرض سجل الوجبات والملخص الأسبوعي، مع تحليل صور عبر Cloudflare Workers AI وMoondream بدل Gemini.

## الروابط داخل الموقع
- الموقع: /
- لوحة إدارة السجلات: /admin.html (تحتاج سر ADMIN_TOKEN)
- التقرير: /project-report.html
- العرض: /presentation.html

## التشغيل المحلي
ثبّت Node.js، ثم نفّذ npm install وnpx wrangler login وبعدها npm run dev. سيعرض Wrangler رابطًا محليًا. تحليل الصور يحتاج Workers AI، ويستهلك من حصة حساب Cloudflare.

## قاعدة البيانات
المشروع يعمل بالتخزين المحلي على الجهاز إذا لم تُربط D1. لتخزين مركزي، أنشئ قاعدة D1 باسم luqma-db، واربطها بالاسم DB في إعدادات Cloudflare Pages، ثم شغّل migration الموجود في migrations/0002_luqma.sql. لوحة الإدارة تعرض سجلات D1 فقط.

## لوحة الإدارة
أضف سرًا اسمه ADMIN_TOKEN في Cloudflare Pages Settings → Variables and Secrets. ثم افتح /admin.html وأدخل السر. لا تضع السر في GitHub.

## التحليل
Workers AI يستخدم @cf/moondream/moondream3.1-9B-A2B. تظهر المكونات والقيم في حقول قابلة للمراجعة والتعديل قبل الحفظ. التقديرات بصرية وليست نصيحة طبية. الخطة المجانية لها حصة يومية قد تنفد مؤقتًا.

الصور التوضيحية من Unsplash وروابط المصورين موجودة في الواجهة والـREADME الخاص بحزمة المصدر.
