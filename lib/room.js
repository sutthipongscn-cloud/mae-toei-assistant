// คู่มือกลางของห้อง: ใช้คำตอบของผู้ดูแล (Nat) คนเดียว ทุกคนอ่านร่วมกัน แก้ได้เฉพาะเจ้าของ
const db = require('./db');
const users = require('./users');
const { HANDBOOK } = require('./onboarding');
const KEY = 'room:handbook';
const PRIVATE = ['hb_fee']; // ค่าใช้จ่าย: เห็นเฉพาะเจ้าของ

async function ownerId() { const r = await db.get(KEY); return r && r.ownerId; }
async function isOwner(u) { return (await ownerId()) === u.id; }
const count = (u) => HANDBOOK.filter((q) => (u.handbook || {})[q.id]).length;

// คู่มือที่ผู้ใช้คนนี้อ่านได้
async function handbookFor(u) {
  const id = await ownerId();
  if (!id) return {};
  if (id === u.id) return u.handbook || {};
  const hb = { ...((await users.load(id)).handbook || {}) };
  for (const k of PRIVATE) delete hb[k];
  return hb;
}

// ผู้ดูแลคู่มือ = ชื่อ LINE "Nat" คนเดียว ย้ายครั้งเดียวพร้อมคำตอบของเจ้าของเดิม แล้วจำ id ไว้ถาวร
const ADMIN = /^nat$/i;
async function setup(getName) {
  const r = (await db.get(KEY)) || {};
  let id = r.ownerId;
  if (!r.admin) {
    const hits = [];
    for (const u of await users.all()) if (ADMIN.test(((await getName(u.id)) || u.name || '').trim())) hits.push(u.id);
    if (hits.length !== 1) console.warn('[room] admin not found, matches:', hits.length, '(keep current owner)');
    else {
      const next = hits[0];
      const old = id && id !== next ? (await users.load(id)).handbook || {} : null;
      if (old) await users.lock(next, async () => {
        const a = await users.load(next);
        await db.set('backup:handbook:' + next, a.handbook || {});
        a.handbook = { ...old };
        await users.save(a);
      });
      id = next;
      await db.set(KEY, { ownerId: id, admin: true });
      console.log('[room] moved to admin');
    }
  }
  if (!id) return;
  const o = await users.load(id);
  const missing = HANDBOOK.filter((q) => !(o.handbook || {})[q.id]).map((q) => q.id);
  console.log(`[room] owner set, handbook ${count(o)}/${HANDBOOK.length}, profile ${Object.keys(o.profile).length}, missing: ${missing.join(',') || '-'}`);
}
module.exports = { isOwner, handbookFor, setup, KEY };
