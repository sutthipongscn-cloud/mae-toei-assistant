// ที่เก็บข้อมูลแบบ key-value: ใช้ Postgres ถ้ามี DATABASE_URL ไม่งั้นใช้ไฟล์ (หายเมื่อรีสตาร์ท บน Render ฟรี)
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data.json');
let pool = null;
let mem = null;
let ready = Promise.resolve();

async function init() {
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false },
      connectionTimeoutMillis: 20000,
      max: 4,
    });
    pool.on('error', (e) => console.error('[db] pool error', e.message));
    // ทำตารางในพื้นหลังพร้อมลองใหม่ ไม่ให้เซิร์ฟเวอร์ค้างตอนเริ่ม
    ready = (async () => {
      for (let i = 1; ; i++) {
        try {
          await pool.query('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_at TIMESTAMPTZ DEFAULT now())');
          console.log('[db] using Postgres');
          return;
        } catch (e) {
          console.error('[db] init attempt', i, 'failed:', e.message);
          await new Promise((r) => setTimeout(r, Math.min(2000 * i, 15000)));
        }
      }
    })();
  } else {
    try { mem = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { mem = {}; }
    console.warn('[db] DATABASE_URL not set -> file storage (data is lost on redeploy/restart)');
  }
}
async function get(key, fallback = null) {
  await ready;
  if (pool) {
    const r = await pool.query('SELECT value FROM kv WHERE key=$1', [key]);
    return r.rows[0] ? r.rows[0].value : fallback;
  }
  return mem[key] !== undefined ? JSON.parse(JSON.stringify(mem[key])) : fallback;
}
async function set(key, value) {
  await ready;
  if (pool) {
    await pool.query(
      'INSERT INTO kv(key,value,updated_at) VALUES($1,$2,now()) ON CONFLICT (key) DO UPDATE SET value=$2, updated_at=now()',
      [key, JSON.stringify(value)]
    );
    return;
  }
  mem[key] = value;
  try { fs.writeFileSync(FILE, JSON.stringify(mem)); } catch (e) { console.error('[db] write failed', e.message); }
}
async function keys(prefix) {
  await ready;
  if (pool) {
    const r = await pool.query('SELECT key FROM kv WHERE key LIKE $1', [prefix + '%']);
    return r.rows.map((x) => x.key);
  }
  return Object.keys(mem).filter((k) => k.startsWith(prefix));
}
module.exports = { init, get, set, keys };
