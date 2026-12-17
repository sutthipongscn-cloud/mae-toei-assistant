const db = require('./db');
const key = (id) => 'user:' + id;

function blank(id) {
  return {
    id, name: '', createdAt: new Date().toISOString(),
    profile: {},          // คำตอบจากโหมด "เรียนรู้"  { qid: "คำตอบ" }
    handbook: {},         // คู่มือโรงเรียนที่แม่เตยตอบเอง { hb_xxx: "คำตอบ" }
    facts: [],            // ความรู้ที่บอทจำเพิ่มเอง [{t, text}]
    notes: [],            // อัพเดตที่แม่เตยส่งมา [{t, text}]
    onb: null,            // { idx, awaitingText }
    alerts: 'all',        // all | important | off
    history: [],          // บทสนทนาล่าสุด (ข้อความล้วน)
  };
}
async function load(id) { return (await db.get(key(id))) || blank(id); }
async function save(u) { await db.set(key(u.id), u); }
async function all() {
  const ks = await db.keys('user:');
  const out = [];
  for (const k of ks) out.push(await db.get(k));
  return out.filter(Boolean);
}
module.exports = { load, save, all };
