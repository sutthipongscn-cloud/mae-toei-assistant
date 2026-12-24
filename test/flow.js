process.env.DRY_RUN = '1'; process.env.ANTHROPIC_API_KEY = 'x';
const assert = require('assert');
const ai = require('../lib/ai');
ai.chat = async (u, c) => { u.notes.push({ t: new Date().toISOString(), text: 'stub' }); return 'ตอบทดสอบ'; };
const db = require('../lib/db'); const users = require('../lib/users');
const { handleEvent } = require('../server');
const onb = require('../lib/onboarding');
(async () => {
  await db.init();
  const U = 'Utest';
  const msg = (text) => handleEvent({ type: 'message', replyToken: 't', source: { userId: U }, message: { type: 'text', text } });
  const pb = (data) => handleEvent({ type: 'postback', replyToken: 't', source: { userId: U }, postback: { data } });
  await handleEvent({ type: 'follow', replyToken: 't', source: { userId: U } });
  await msg('เรียนรู้');
  await pb('onb|relation|1'); await msg('แม่เตย');
  await pb('onb|child|other');        // อื่นๆ -> พิมพ์เอง
  await msg('น้องเตยน้อย');
  await pb('onb|class|skip');         // ข้าม
  for (const q of onb.QUESTIONS.slice(4)) await pb(`onb|${q.id}|skip`);
  let u = await users.load(U);
  assert.equal(onb.callName(u), 'แม่เตย'); assert.equal(u.profile.child, 'น้องเตยน้อย'); assert.ok(!u.profile.class);
  assert.equal(u.onb, null);
  await pb('onb|alerts|1');
  u = await users.load(U); assert.equal(u.alerts, 'off');
  // คู่มือกลาง: ตั้งเจ้าของจากชื่อ LINE
  const room = require('../lib/room');
  await room.setup(async (id) => (id === U ? 'Nat' : 'x'));
  assert.ok(await room.isOwner(u));
  // โหมดคู่มือ
  await msg('คู่มือ');
  await pb('onb|hb_time|other'); await msg('เข้า 8:30 เลิก 15:00');
  await pb('onb|hb_uniform|skip');
  for (const q of onb.HANDBOOK.slice(2)) await pb(`onb|${q.id}|skip`);
  u = await users.load(U);
  assert.equal(u.handbook.hb_time, 'เข้า 8:30 เลิก 15:00'); assert.ok(!u.handbook.hb_uniform); assert.equal(u.onb, null);
  await msg('ดูคู่มือ');
  await msg('ข้อมูลที่จำไว้'); await msg('วันศุกร์แต่งชุดไทย');
  // พลาด follow: ข้อความแรกต้องได้คำต้อนรับ + เริ่มถาม
  const m2 = (id, text, extra = {}) => handleEvent({ type: 'message', replyToken: 't', source: { userId: id }, message: { type: 'text', text }, ...extra });
  await m2('Unew1', 'สวัสดี');
  u = await users.load('Unew1'); assert.ok(u.welcomed); assert.ok(u.onb); assert.equal(u.notes.length, 0);
  await handleEvent({ type: 'follow', replyToken: 't', source: { userId: 'Unew1' }, deliveryContext: { isRedelivery: true } });
  await m2('Unew2', 'พรุ่งนี้โรงเรียนให้แต่งชุดไทยค่ะ');
  u = await users.load('Unew2'); assert.ok(u.welcomed); assert.equal(u.notes.length, 1);
  await m2('Unew2', 'ข้อความซ้ำ ทดสอบ', { webhookEventId: 'e1' }); await m2('Unew2', 'ข้อความซ้ำ ทดสอบ', { webhookEventId: 'e1' });
  u = await users.load('Unew2'); assert.equal(u.notes.length, 2);
  // คนอื่น: อ่านคู่มือกลางได้ แต่แก้ไม่ได้ และไม่เห็นค่าใช้จ่าย
  const own = await users.load(U); own.handbook.hb_fee = 'ลับ'; await users.save(own);
  const o1 = await users.load('Unew2');
  assert.ok(!(await room.isOwner(o1)));
  const hb = await room.handbookFor(o1); assert.equal(hb.hb_time, 'เข้า 8:30 เลิก 15:00'); assert.ok(!hb.hb_fee);
  assert.equal((await room.handbookFor(own)).hb_fee, 'ลับ');
  await m2('Unew2', 'คู่มือ'); await handleEvent({ type: 'postback', replyToken: 't', source: { userId: 'Unew2' }, postback: { data: 'onb|hb_time|other' } });
  u = await users.load('Unew2'); assert.ok(!u.onb); assert.equal(Object.keys(u.handbook).length, 0);
  // พิมพ์ตอบแทนกดปุ่ม / แทรกเรื่องอื่น / กดระหว่าง AI ตอบ
  const Q = 'Utype'; let chats = 0, slow = 0;
  ai.isAnswer = async (q, t) => !/ชุด/.test(t);
  ai.chat = async (x) => { chats++; assert.ok(x.onb); if (slow) await new Promise((r) => setTimeout(r, slow)); return 'ตอบเรื่องชุด'; };
  const post = (data) => handleEvent({ type: 'postback', replyToken: 't', source: { userId: Q }, postback: { data } });
  await m2(Q, 'สวัสดี');
  await m2(Q, 'พิมพ์เอง'); await m2(Q, 'แม่'); await m2(Q, 'เตย'); await m2(Q, 'มะลิ'); await m2(Q, '1.');
  u = await users.load(Q); assert.deepEqual(u.profile, { relation: 'แม่', callme: 'เตย', child: 'มะลิ', class: 'K.1/1' }); assert.equal(chats, 0);
  slow = 150;
  await Promise.all([m2(Q, 'พรุ่งนี้ใส่ชุดอะไร'), new Promise((r) => setTimeout(r, 30)).then(() => post('onb|commute|0'))]);
  u = await users.load(Q); assert.equal(chats, 1); assert.equal(u.profile.commute, 'รถส่วนตัว'); assert.equal(u.onb.idx, 5);
  await m2(Q, 'ข้าม'); await m2(Q, 'พักไว้ก่อน'); u = await users.load(Q); assert.equal(u.onb, null);
  await m2(Q, 'เรียนรู้'); u = await users.load(Q); assert.equal(onb.current(u).id, 'area');
  for (const t of ['นนทบุรี', 'วาดรูป', 'ข่าว', 'สวน', 'มีอาหารที่แพ้', 'ถั่วลิสง', 'ให้แจ้งเตือน', 'สั้น', 'ไม่มีค่ะ']) await m2(Q, t);
  u = await users.load(Q); assert.equal(u.onb, null); assert.equal(Object.keys(u.profile).length, 13);
  assert.equal(u.profile.food, 'แพ้ถั่วลิสง');
  // การ์ด + จัดบันทึกเก่า + แก้ของเดิม
  const cards = require('../lib/cards');
  u.facts = [{ t: '2026-12-24', text: 'ตารางชุด: จันทร์ = ชุดนักเรียน | พุธ = พละ' }]; u.profile.food = 'มีอาหารที่แพ้'; await users.save(u);
  const c = JSON.stringify(cards.memoryCards(u)); assert.ok(c.includes('ยังไม่ได้บอกว่าแพ้อะไร') && c.includes('onb|food|allergy') && !c.includes(' | '));
  assert.ok(cards.plain(cards.memoryCards(u)[0]).text.includes('ชื่อเล่น: มะลิ'));
  let tidied = 0; ai.tidy = async () => { tidied++; return { facts: [ai.makeEntry({ title: 'ตารางชุด', lines: ['พุธ: ชุดนักเรียน'] })], notes: [] }; };
  await m2(Q, 'ข้อมูลที่จำไว้'); await m2(Q, 'ข้อมูลที่จำไว้'); assert.equal(tidied, 1);
  u = await users.load(Q); assert.equal(u.facts.length, 1); assert.ok((await db.get('backup:' + Q)).facts.length);
  await post('onb|food|allergy'); await m2(Q, 'กุ้ง'); u = await users.load(Q); assert.equal(u.profile.food, 'แพ้กุ้ง'); assert.equal(u.onb, null);
  // ทิ้งไว้นาน = ไม่ถือเป็นคำตอบ
  u.profile = {}; u.onb = { set: 'profile', idx: 0, awaitingText: true, t: Date.now() - 3600e3 }; await users.save(u);
  ai.chat = async (x) => { assert.equal(x.onb, null); return 'ok'; };
  await m2(Q, 'พรุ่งนี้หยุดไหม'); u = await users.load(Q); assert.deepEqual(u.profile, {});
  // ย้ายผู้ดูแล: คำตอบเดิมตามไป เจ้าของเดิมแก้ไม่ได้ ลืมทั้งหมดไม่ล้างคู่มือ
  await db.set(room.KEY, { ownerId: U }); await users.save({ ...(await users.load('Uadm')), handbook: { hb_time: 'ทดสอบ', hb_food: 'ทดสอบ' } });
  await room.setup(async (id) => (id === 'Uadm' ? 'Nat' : '...Toeii...'));
  let ad = await users.load('Uadm'); assert.ok(await room.isOwner(ad)); assert.equal(ad.handbook.hb_time, 'เข้า 8:30 เลิก 15:00'); assert.ok(!ad.handbook.hb_food);
  const ex = await users.load(U); assert.ok(!(await room.isOwner(ex))); assert.ok(!(await room.handbookFor(ex)).hb_fee);
  ad.welcomed = true; await users.save(ad); await m2('Uadm', 'ลืมทั้งหมด'); ad = await users.load('Uadm'); assert.ok(ad.handbook.hb_time);
  await m2('Uadm', 'คู่มือ'); ad = await users.load('Uadm'); assert.equal(onb.current(ad).id, 'hb_uniform');
  // ทุกข้อ: "พิมพ์เอง" เป็นปุ่มแรก และไม่เกินที่ LINE รับ
  for (const set of ['profile', 'handbook']) for (let k = 0; k < (set === 'profile' ? onb.QUESTIONS : onb.HANDBOOK).length; k++) {
    const m = onb.reask({ profile: {}, onb: { set, idx: k } }); assert.ok(m.quickReply.items[0].action.label.startsWith('พิมพ์เอง')); assert.ok(m.quickReply.items.length <= 13);
  }
  const N = (relation, callme) => onb.callName({ profile: { relation, callme } });
  assert.deepEqual([N('แม่', 'เตย'), N('แม่', 'แม่เตย'), N('อา', 'อาร์ม'), N('ตา', 'ตาล'), N('พ่อ', ''), N('', '')], ['แม่เตย', 'แม่เตย', 'อาอาร์ม', 'ตาตาล', 'คุณพ่อ', '']);
  // ย้ายข้อมูลเดิม
  const mig = require('../lib/migrate');
  for (const x of await users.all()) if (x.handbook && x.id !== 'Uadm') await users.save({ ...x, handbook: {} });
  await users.save({ ...(await users.load('Utoe')), handbook: { hb_time: 'เข้า 8:30' }, profile: { callme: 'คุณแม่', child: 'Harper', budget: 'กลางๆ', alerts: 'เฉพาะเรื่องสำคัญ' }, alerts: 'important' });
  await users.save({ ...(await users.load('Uadm')), handbook: { hb_time: 'เข้า 8:30', hb_bring: 'ขวดน้ำ' }, facts: [] });
  await mig.run(async (id) => (id === 'Utoe' ? '...Toeii...' : 'Nat')); await mig.run(async () => 'x');
  const te = await users.load('Utoe'), na = await users.load('Uadm');
  assert.equal(onb.callName(te), 'แม่เตย'); assert.equal(te.alerts, 'all'); assert.equal(te.profile.alerts, 'ให้แจ้งเตือน'); assert.ok(!te.profile.budget);
  assert.deepEqual(te.handbook, {}); assert.equal(te.facts.length, 1); assert.deepEqual(na.handbook, {}); assert.equal(na.facts.length, 1); assert.equal(na.facts[0].lines[0], 'ขวดน้ำ');
  assert.ok((await db.get('backup:learn-v2:Utoe')).handbook.hb_time);
  console.log('ALL OK');
})().catch((e) => { console.error(e); process.exit(1); });
