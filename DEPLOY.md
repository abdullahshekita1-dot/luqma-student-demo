# النشر وإعداد الخدمات

الموقع منشور عبر Cloudflare Pages من الفرع main. الواجهة الجديدة منشورة من ملفات الجذر وتستخدم Pages Functions.

## تحليل الصور
يربط wrangler.jsonc خدمة Workers AI باسم AI، ويستخدم Moondream دون مفتاح API. بعد كل تعديل في bindings أعد النشر. الاستهلاك يخضع للحصة المجانية اليومية في Cloudflare Workers AI.

## قاعدة بيانات D1 (اختيارية للتشغيل)
عند عدم ربطها، يحفظ الموقع على الجهاز الحالي فقط. لإعداد تخزين مركزي:
1. أنشئ D1 باسم luqma-db من لوحة Cloudflare.
2. اربطها بمشروع Pages تحت الاسم DB.
3. نفّذ npx wrangler d1 execute luqma-db --remote --file=./migrations/0002_luqma.sql.
4. أعد نشر Pages.

## لوحة الإدارة
أضف سر ADMIN_TOKEN من Settings → Variables and Secrets ثم أعد النشر. افتح /admin.html وأدخل الرمز. لوحة الإدارة لا تعمل من دون D1.
