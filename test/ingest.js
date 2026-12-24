// ทดสอบ /ingest/posts แบบ dry-run (ไม่เรียก AI จริง ไม่ส่ง LINE จริง)
process.env.DRY_RUN = '1';
process.env.CRON_SECRET = 'testkey';
delete process.env.DATABASE_URL;
const fs = require('fs'); const path = require('path');
try { fs.unlinkSync(path.join(__dirname, '..', 'data.json')); } catch {}
const ai = require('../lib/ai');
let calls = 0;
ai.summarizePosts = async (u, ps) => { calls++; return ps.map((p) => ai.makeEntry({ title: 'โพสต์โรงเรียน', lines: [p.text], url: p.url })); };
const db = require('../lib/db');
const users = require('../lib/users');
const { app } = require('../server');
const assert = require('assert');
(async () => {
  await db.init();
  const u = await users.load('Utest'); await users.save(u);
  const srv = app.listen(0); const port = srv.address().port;
  const post = (body, key = 'testkey') => fetch(`http://127.0.0.1:${port}/ingest/posts`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-ingest-key': key }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, j: await r.json() }));
  const A = { source: 'facebook', url: 'https://fb/1', text: 'ประกาศ Winter Fair วันที่ 20 ธันวาคม เชิญผู้ปกครองทุกท่าน' };
  const B = { source: 'instagram', url: 'https://ig/2', text: 'โรงเรียนหยุดวันขึ้นปีใหม่ 31 ธ.ค. - 2 ม.ค. ค่ะ' };
  let r = await post({ posts: [A] }, 'wrong'); assert.equal(r.status, 403);
  r = await post({ posts: [A] }); assert.equal(r.j.baseline, true); assert.equal(r.j.notified, 0);
  r = await post({ posts: [A] }); assert.equal(r.j.new, 0);
  r = await post({ posts: [A, B, { source: 'facebook', text: 'สั้น' }] }); assert.equal(r.j.new, 1); assert.equal(r.j.notified, 1); assert.equal(calls, 1);
  r = await post({ posts: [{ ...B, url: 'https://ig/other', text: B.text + '  ' }] }); assert.equal(r.j.new, 0);
  const u2 = await users.load('Utest'); assert.ok(u2.notes.some((n) => n.text.includes('โพสต์โรงเรียน')));
  // FB/IG เรื่องเดียวกันท้ายต่างกัน = ซ้ำ, วันที่ต่าง = ใหม่
  const L = 'ประกาศจากโรงเรียน เรื่องการแต่งกายของนักเรียนทุกระดับชั้นในกิจกรรมพิเศษประจำเดือน วันที่ ';
  r = await post({ posts: [{ source: 'facebook', text: L + '5 ม.ค. ค่ะ' }], notify: false }); assert.equal(r.j.new, 1);
  r = await post({ posts: [{ source: 'instagram', text: L + '5 ม.ค. นะคะ ขอบคุณค่ะ' }], notify: false }); assert.equal(r.j.new, 0);
  r = await post({ posts: [{ source: 'instagram', text: L + '9 ม.ค. ค่ะ' }], notify: false }); assert.equal(r.j.new, 1);
  // ส่งตรงคนเดียว ไม่ซ้ำ
  const D = { to: 'เตย', text: 'สรุป', title: 'สรุปโพสต์', lines: ['ก'], id: 'd1' };
  r = await post({ direct: D }); assert.equal(r.j.sent, 1); r = await post({ direct: D }); assert.equal(r.j.duplicate, true);
  r = await post({ direct: { ...D, id: 'd2', to: 'ไม่มี' } }); assert.equal(r.j.sent, 0);
  const cards = require('../lib/cards');
  assert.ok(u2.notes.some((n) => n.url === 'https://ig/2' && n.text.includes('https://ig/2')));
  const c = cards.postsCard([ai.makeEntry({ title: 'ก', lines: ['ข'], url: 'https://www.instagram.com/reel/x/' }), ai.makeEntry({ title: 'ค', lines: [], url: 'https://www.instagram.com/p/y/' })]);
  const cs = JSON.stringify(c); assert.ok(cs.includes('ดูคลิป') && cs.includes('ดูโพสต์')); assert.ok(cards.plain(c[0]).text.includes('/reel/x/'));
  assert.ok(!ai.makeEntry({ title: 'ก', lines: [], url: 'javascript:1' }).url);
  r = await post({ direct: { to: 'เตย', id: 'd3', heading: 'สรุป', posts: [{ title: 'ก', lines: ['ข'], url: 'https://www.instagram.com/p/y/' }] } }); assert.equal(r.j.sent, 1);
  srv.close(); console.log('INGEST OK');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
