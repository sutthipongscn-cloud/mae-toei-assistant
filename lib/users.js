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
// คิวต่อคน: ทำทีละเรื่อง ไม่ให้คำตอบที่บันทึกพร้อมกันเขียนทับกัน
const chain = new Map();
function lock(id, fn) {
  const p = (chain.get(id) || Promise.resolve()).catch(() => {}).then(fn);
  chain.set(id, p);
  const done = () => { if (chain.get(id) === p) chain.delete(id); };
  p.then(done, done);
  return p;
}
const idle = () => Promise.allSettled([...chain.values()]);
module.exports = { load, save, all, lock, idle };
