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
  await pb('onb|callme|0');           // เลือกตัวเลือก
  await pb('onb|child|other');        // อื่นๆ -> พิมพ์เอง
  await msg('น้องเตยน้อย');
  await pb('onb|class|skip');         // ข้าม
  for (const q of onb.QUESTIONS.slice(3)) await pb(`onb|${q.id}|skip`);
  let u = await users.load(U);
  assert.equal(u.profile.callme, 'แม่เตย'); assert.equal(u.profile.child, 'น้องเตยน้อย'); assert.ok(!u.profile.class);
  assert.equal(u.onb, null);
  await pb('onb|alerts|1'); // กลับมาตอบแจ้งเตือน = เฉพาะเรื่องสำคัญ
  u = await users.load(U); assert.equal(u.alerts, 'important');
  await msg('ข้อมูลที่จำไว้'); await msg('วันศุกร์แต่งชุดไทย');
  console.log('ALL OK');
})().catch((e) => { console.error(e); process.exit(1); });
