// ตรวจหน้าเพจ Facebook สาธารณะ ตามรอบ (08:00 / 13:00 / 17:00 เวลาไทย ผ่าน GitHub Actions)
// หมายเหตุ: Facebook อาจบล็อก/บังคับล็อกอิน -> ระบบจะนับความล้มเหลวและแจ้งเตือนผู้ดูแล
const crypto = require('crypto');
const db = require('./db');

const PAGE_URL = process.env.PAGE_URL || 'https://www.facebook.com/onenessschool/';
const slug = (PAGE_URL.match(/facebook\.com\/([^/?#]+)/) || [])[1] || 'onenessschool';
const CANDIDATES = [
  `https://mbasic.facebook.com/${slug}`,
  `https://m.facebook.com/${slug}`,
  `https://www.facebook.com/${slug}/?locale=th_TH`,
];
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const NOISE = /(log in|login|sign up|create new account|forgot password|เข้าสู่ระบบ|สร้างบัญชี|ลืมรหัสผ่าน|cookie|privacy|terms|© ?\d{4}|meta ©|see more|ดูเพิ่มเติม|facebook$)/i;

function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#039;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}
function extractLines(html) {
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h\d|\/article)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ');
  return decode(body).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l.length >= 30 && !NOISE.test(l));
}
const h = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);

async function fetchPage() {
  const errors = [];
  for (const url of CANDIDATES) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'th-TH,th;q=0.9,en;q=0.5' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
      const html = await res.text();
      if (!res.ok) { errors.push(`${url} -> HTTP ${res.status}`); continue; }
      const lines = extractLines(html);
      const walled = /login|checkpoint/i.test(res.url) || lines.length < 3;
      if (walled) { errors.push(`${url} -> ต้องล็อกอิน/ไม่มีเนื้อหา (${lines.length} บรรทัด)`); continue; }
      return { url, lines };
    } catch (e) { errors.push(`${url} -> ${e.message}`); }
  }
  return { error: errors.join(' | ') };
}

// คืน { status, newLines?, error?, failures }
async function check() {
  const state = (await db.get('pagewatch')) || { seen: [], failures: 0, lastOk: null, baseline: false };
  const r = await fetchPage();
  if (r.error) {
    state.failures += 1; state.lastError = r.error; state.lastTry = new Date().toISOString();
    await db.set('pagewatch', state);
    return { status: 'blocked', error: r.error, failures: state.failures, lastOk: state.lastOk };
  }
  const seen = new Set(state.seen);
  const fresh = r.lines.filter((l) => !seen.has(h(l)));
  state.seen = [...new Set([...r.lines.map(h), ...state.seen])].slice(0, 600);
  const first = !state.baseline;
  state.baseline = true; state.failures = 0; state.lastOk = new Date().toISOString(); state.lastTry = state.lastOk; state.lastError = null;
  await db.set('pagewatch', state);
  if (first) return { status: 'baseline', count: r.lines.length };
  return { status: fresh.length ? 'changed' : 'same', newLines: fresh };
}
async function info() { return (await db.get('pagewatch')) || null; }

module.exports = { check, info, PAGE_URL };
