// คู่มือกลางของห้อง: ใช้คำตอบของ "เจ้าของคู่มือ" (แม่เตย) คนเดียว ทุกคนอ่านร่วมกัน แก้ได้เฉพาะเจ้าของ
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

// หาเจ้าของครั้งแรกจากชื่อ LINE แล้วจำไว้ถาวร (ล็อกเฉพาะจำนวน ไม่ล็อกเนื้อหา)
async function setup(getName) {
  let id = await ownerId();
  if (!id) {
    const hits = [];
    for (const u of await users.all()) {
      const name = u.name || (await getName(u.id));
      if (/toei|เตย/i.test(name || '')) hits.push(u);
    }
    if (hits.length !== 1) { console.warn('[room] owner not set, matches:', hits.length); return; }
    id = hits[0].id;
    await db.set(KEY, { ownerId: id });
  }
  const o = await users.load(id);
  const missing = HANDBOOK.filter((q) => !(o.handbook || {})[q.id]).map((q) => q.id);
  console.log(`[room] owner set, handbook ${count(o)}/${HANDBOOK.length}, profile ${Object.keys(o.profile).length}, missing: ${missing.join(',') || '-'}`);
}
module.exports = { isOwner, handbookFor, setup, KEY };
