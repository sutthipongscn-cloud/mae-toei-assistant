// ปรับข้อมูลเดิมให้ตรงกับแบบสอบถามใหม่ (ทำครั้งเดียว สำรองก่อนเสมอ)
const db = require('./db');
const users = require('./users');
const ai = require('./ai');
const room = require('./room');
const { HANDBOOK } = require('./onboarding');
const DONE = 'migr:learn-v2';

async function run(getName) {
  if (await db.get(DONE)) return;
  const list = await users.all();
  const adminId = ((await db.get(room.KEY)) || {}).ownerId;
  const others = new Set(list.filter((u) => u.id !== adminId).flatMap((u) => Object.values(u.handbook || {})));
  for (const { id } of list) {
    const name = (await getName(id)) || '';
    await users.lock(id, async () => {
      const u = await users.load(id);
      await db.set('backup:learn-v2:' + id, JSON.parse(JSON.stringify(u)));
      // คำตอบคู่มือ -> ข้อมูลประจำของคนที่กรอก แล้วล้างคู่มือ
      let moved = 0;
      for (const q of HANDBOOK) {
        const v = (u.handbook || {})[q.id];
        if (!v || (id === adminId && others.has(v))) continue; // สำเนาที่คัดลอกมาจากคนอื่น ไม่ต้องซ้ำ
        u.facts.push(ai.makeEntry({ title: q.label, lines: String(v).split(/\n+/) })); moved++;
      }
      const had = Object.keys(u.handbook || {}).length;
      u.handbook = {}; u.onb = null;
      const p = u.profile;
      delete p.budget;
      const m = /^แม่(.+)$/.exec(p.callme || '');
      if (/toei|เตย/i.test(name || u.name || '')) { p.relation = 'แม่'; p.callme = 'เตย'; }
      else if (m) { p.relation = 'แม่'; p.callme = m[1]; }
      else if (p.callme === 'คุณแม่') { p.relation = 'แม่'; delete p.callme; }
      if (p.alerts) { u.alerts = /ไม่/.test(p.alerts) ? 'off' : 'all'; }
      if (u.alerts === 'important') u.alerts = 'all';
      if (p.alerts) p.alerts = u.alerts === 'off' ? 'ไม่ต้องแจ้งเตือน' : 'ให้แจ้งเตือน';
      await users.save(u);
      console.log(`[migrate] user ok, handbook ${had} cleared, ${moved} moved to facts, profile ${Object.keys(p).length}`);
    });
  }
  await db.set(DONE, { at: new Date().toISOString() });
  console.log('[migrate] done');
}
module.exports = { run };
