import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1');
const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
const send = (res, status, body, type = 'application/json; charset=utf-8') => { res.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const readBody = req => new Promise((resolve, reject) => { let body = ''; req.on('data', chunk => { body += chunk; if (body.length > 12 * 1024 * 1024) { reject(new Error('حجم الصورة أكبر من الحد المسموح.')); req.destroy(); } }); req.on('end', () => resolve(body)); req.on('error', reject); });
http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/status' && req.method === 'GET') return send(res, 200, { ready: Boolean(apiKey) });
  if (url.pathname === '/api/analyze' && req.method === 'POST') {
    if (!apiKey) return send(res, 503, { error: 'تحليل الصور غير مُعد بعد. استخدم «جرّب مثالًا» أو أضف مفتاح الخدمة إلى متغير OPENAI_API_KEY.' });
    try {
      const payload = JSON.parse(await readBody(req));
      if (typeof payload.image !== 'string' || !/^data:image\/(jpeg|png|webp|gif);base64,/.test(payload.image)) return send(res, 400, { error: 'أرسل صورة JPG أو PNG أو WEBP صالحة.' });
      const answer = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, store: false, input: [{ role: 'user', content: [
          { type: 'input_text', text: 'حلل صورة طبق الطعام لأغراض مشروع جامعي تعليمي. أجب بالعربية. لا تقدم نصيحة طبية ولا تدّع دقة الكمية من الصورة. أخرج JSON فقط بالمفاتيح: name (اسم الوجبة بالعربية), foods (مصفوفة أسماء مكونات عربية), calories (تقدير تقريبي لسعرات الحصة الظاهرة), protein_g, carbs_g, fat_g (أعداد تقريبية). إذا لم تكن الصورة لطعام، اجعل name "لم أتعرف على وجبة" والمكونات مصفوفة فارغة والقيم 0. اذكر تقدير الحصة المعتادة وكن محافظًا في الأرقام.' },
          { type: 'input_image', image_url: payload.image, detail: 'high' }
        ] }] })
      });
      const result = await answer.json();
      if (!answer.ok) return send(res, answer.status, { error: result.error?.message || 'لم تنجح خدمة تحليل الصورة.' });
      const text = (result.output || []).flatMap(item => item.content || []).filter(part => part.type === 'output_text').map(part => part.text).join('\n');
      const parsed = JSON.parse(text);
      const clean = { name: String(parsed.name || 'وجبة مصوّرة').slice(0, 100), foods: Array.isArray(parsed.foods) ? parsed.foods.map(x => String(x).slice(0, 70)).slice(0, 20) : [], calories: clamp(parsed.calories, 0, 5000), protein_g: clamp(parsed.protein_g, 0, 500), carbs_g: clamp(parsed.carbs_g, 0, 1000), fat_g: clamp(parsed.fat_g, 0, 500) };
      return send(res, 200, clean);
    } catch (error) { return send(res, 500, { error: error.message || 'حدث خطأ أثناء تحليل الصورة.' }); }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'طريقة غير مدعومة.' });
  const file = normalize(join(root, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^[/\\]+/, '')));
  if (!file.startsWith(root)) return send(res, 403, { error: 'غير مسموح.' });
  try { const data = await readFile(file); return send(res, 200, data, mime[extname(file)] || 'application/octet-stream'); }
  catch { return send(res, 404, 'الصفحة غير موجودة.', 'text/plain; charset=utf-8'); }
}).listen(port, host, () => console.log(`Luqma running at http://${host}:${port}`));
function clamp(value, min, max) { const n = Number(value); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0; }

