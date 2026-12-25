const express = require('express');
const line = require('@line/bot-sdk');
const db = require('./lib/db');
const users = require('./lib/users');
const onb = require('./lib/onboarding');
const ai = require('./lib/ai');
const page = require('./lib/pagewatch');
const room = require('./lib/room');
const cards = require('./lib/cards');
const migrate = require('./lib/migrate');

const DRY = process.env.DRY_RUN === '1';
const config = { channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN || 'x', channelSecret: process.env.LINE_CHANNEL_SECRET || 'x' };
const client = new line.messagingApi.MessagingApiClient({ channelAccessToken: config.channelAccessToken });
const blob = new line.messagingApi.MessagingApiBlobClient({ channelAccessToken: config.channelAccessToken });

const app = express();
app.get('/', (_, res) => res.send('ผู้ช่วยแม่เตย is running 🌼'));
app.get('/healthz', (_, res) => res.send('ok'));

// ---------- helpers ----------
function chunk(text, n = 4500) {
  const out = []; let rest = text;
  while (rest.length > n) {
    let cut = rest.lastIndexOf('\n', n); if (cut < n * 0.5) cut = n;
    out.push(rest.slice(0, cut)); rest = rest.slice(cut).trimStart();
  }
  if (rest) out.push(rest);
  return out.slice(0, 5);
}
const toMsgs = (s) => chunk(s).map((t) => ({ type: 'text', text: t }));
const MAIN_QR = { items: [
  { type: 'action', action: { type: 'message', label: 'เรียนรู้ 🎀', text: 'เรียนรู้' } },
  { type: 'action', action: { type: 'message', label: 'ข้อมูลที่จำไว้', text: 'ข้อมูลที่จำไว้' } },
  { type: 'action', action: { type: 'message', label: 'ช่วยอะไรได้บ้าง', text: 'ช่วย' } },
] };
function withMainQR(msgs) { const m = msgs.slice(); const last = m[m.length - 1]; if (last && !last.quickReply) m[m.length - 1] = { ...last, quickReply: MAIN_QR }; return m; }

async function send(userId, replyToken, msgs) {
  msgs = msgs.slice(0, 5);
  if (DRY) { console.log('[DRY send]', JSON.stringify(msgs, null, 1)); return; }
  if (replyToken) {
    try { await client.replyMessage({ replyToken, messages: msgs }); return; } catch (e) { console.warn('[reply failed -> push]', e.message, String(e.body || '').slice(0, 300)); }
  }
  if (replyToken && msgs.some((m) => m.type === 'flex')) msgs = msgs.map((m) => (m.type === 'flex' ? cards.plain(m) : m));
  try { await client.pushMessage({ to: userId, messages: msgs }); } catch (e) {
    console.warn('[push failed]', e.message, String(e.body || '').slice(0, 300));
    throw e;
  }
}
async function displayName(userId) {
  if (DRY) return 'แม่เตย';
  try { return (await client.getProfile(userId)).displayName; } catch { return ''; }
}

const WELCOME = (name) => [
  {
    type: 'text',
    text: `สวัสดีค่ะ${name ? ' คุณ' + name : ''} 🌼✨\nหนูเป็นผู้ช่วย AI ส่วนตัวของผู้ปกครองห้อง K.1/1 ค่ะ ดีใจที่ได้รู้จักนะคะ 🥰`,
  },
  {
    type: 'text',
    text: 'หนูช่วยได้แบบนี้ค่ะ 🎀\n\n📌 จดประกาศและรูปใบแจ้ง\n🏫 ตอบเรื่องห้อง K.1/1 เช่น ชุด เวลาเรียน\n💡 แนะนำที่เที่ยว กิจกรรม ของใช้น้อง\n🔔 สรุปโพสต์ใหม่จากเพจโรงเรียน\n\nขอรู้จักกันก่อนนะคะ ข้อไหนไม่อยากตอบกด "ข้าม" ได้เลย 👇',
  },
];
const HELP = 'หนูช่วยได้แบบนี้ค่ะ 🎀\n\nส่งมาได้เลย\n• ประกาศหรือรูปใบแจ้ง หนูจดและสรุปให้\n• คำถาม เช่น "พรุ่งนี้ใส่ชุดอะไร"\n• ให้หาข้อมูล เช่น "หาคอร์สว่ายน้ำเด็ก"\n\nคำสั่งลัด\n• เรียนรู้: บอกข้อมูลครอบครัว\n• ข้อมูลที่จำไว้: ดูที่จดไว้\n• เปิดแจ้งเตือน / ปิดแจ้งเตือน: ข่าวจากเพจ\n• ลืมทั้งหมด: ล้างความจำ';

const ROOM_READY = { type: 'text', text: 'คู่มือห้อง K.1/1 ผู้ดูแลเป็นคนจดค่ะ 🏫 ไม่ต้องกรอกเอง ถามเรื่องห้องได้เลย ถ้ายังไม่มีข้อมูลหนูจะบอกตรงๆ นะคะ\n\nถ้าอยากให้หนูรู้จักน้อง พิมพ์ "เรียนรู้" ได้เลยนะคะ 🎀', quickReply: MAIN_QR };
// ---------- event handling ----------
// ข้อความต้อนรับ + เริ่มถามข้อแรกเลย (เรียกว่าอะไร -> ชื่อน้อง -> ...)
async function welcome(u, replyToken) {
  u.name = u.name || (await displayName(u.id));
  u.welcomed = true;
  const first = [].concat(onb.startMessage(u, 'profile'));
  await saveOnb(u);
  return send(u.id, replyToken, [...WELCOME(u.name), ...first]);
}
const seenEvents = new Set(); // กัน LINE ส่ง event เดิมซ้ำ (webhook redelivery)
const COMMANDS = ['เรียนรู้', 'คู่มือ', 'ดูคู่มือ', 'ช่วย', 'help', 'ข้อมูลที่จำไว้', 'ตรวจเพจ', 'เปิดแจ้งเตือน', 'ปิดแจ้งเตือน', 'ลืมทั้งหมด'];
const ONB_IDLE = 30 * 60 * 1000; // ทิ้งแบบสอบถามไว้นานกว่านี้ = พักไว้ ข้อความใหม่ไม่ถือเป็นคำตอบ
const onbActive = (u) => !!(u.onb && u.onb.t && Date.now() - u.onb.t < ONB_IDLE);
const saveOnb = (u) => { if (u.onb) u.onb.t = Date.now(); return users.save(u); };
// ตอบเรื่องที่แทรกเข้ามา แล้วถามข้อเดิมต่อ
const withReask = (u, msgs) => (u.onb ? [...msgs.slice(0, 4), onb.reask(u)] : withMainQR(msgs));

async function handleEvent(ev) {
  if (ev.webhookEventId) {
    if (seenEvents.has(ev.webhookEventId)) return;
    seenEvents.add(ev.webhookEventId);
    if (seenEvents.size > 1000) seenEvents.delete(seenEvents.values().next().value);
  }
  const redelivery = !!(ev.deliveryContext && ev.deliveryContext.isRedelivery);
  if (!DRY) console.log('[event]', ev.type, (ev.source && ev.source.type) || '-', redelivery ? 'redelivery' : '');
  const userId = ev.source && ev.source.userId;
  if (!userId) return;
  // ในกลุ่ม/ห้อง: ตอบเฉพาะเมื่อแท็กบอทหรือเรียกว่า "น้ององุ่น" เท่านั้น (ไม่รับคำสั่ง ไม่ตอบรูป)
  const st = ev.source.type;
  if (st === 'group' || st === 'room') {
    if (ev.type !== 'message' || !ev.message || ev.message.type !== 'text') return;
    const t0 = ev.message.text || '';
    const ment = ((ev.message.mention && ev.message.mention.mentionees) || []).some((x) => x.isSelf);
    const named = /น้ององุ่น|องุ่น/.test(t0);
    if (!ment && !named) return;
    let q = t0;
    const mm = ((ev.message.mention && ev.message.mention.mentionees) || []).filter((x) => x.isSelf).sort((a, b) => b.index - a.index);
    for (const x of mm) q = q.slice(0, x.index) + q.slice(x.index + x.length);
    q = q.replace(/น้ององุ่น|องุ่น/g, '').trim();
    if (!q) q = 'สวัสดี';
    return users.lock(userId, async () => {
    const gu = await users.load(userId);
    const keepOnb = gu.onb; gu.onb = null;
    if (!gu.name) gu.name = await displayName(userId);
    try {
      const reply = await ai.chat(gu, q + '\n\n(หมายเหตุสำหรับน้ององุ่น: ข้อความนี้มาจากแชทกลุ่ม มีคนอื่นอ่านอยู่ด้วย ห้ามพูดข้อมูลส่วนตัวละเอียดอ่อนของผู้ใช้คนนี้ในกลุ่ม ตอบกระชับ)');
      gu.onb = keepOnb;
      await users.save(gu);
      return send(userId, ev.replyToken, toMsgs(reply));
    } catch (e) {
      console.error('[ai group]', e);
      return;
    }
    });
  }
  return users.lock(userId, () => handleUser(ev, userId, redelivery));
}

// บันทึกแบบเก่า (ข้อความยาว) -> จัดใหม่ครั้งเดียว เก็บของเดิมไว้ที่ backup:<id>
async function tidyOnce(u) {
  if (![...u.facts, ...u.notes].some((x) => !x.title)) return;
  if (!DRY) { try { await client.showLoadingAnimation({ chatId: u.id, loadingSeconds: 60 }); } catch {} }
  try {
    const n = await ai.tidy(u);
    await db.set('backup:' + u.id, { at: new Date().toISOString(), facts: u.facts, notes: u.notes });
    console.log(`[tidy] facts ${u.facts.length}->${n.facts.length} notes ${u.notes.length}->${n.notes.length}`);
    u.facts = n.facts; u.notes = n.notes;
    await users.save(u);
  } catch (e) { console.error('[tidy]', e.message); }
}

async function handleUser(ev, userId, redelivery) {
  let u = await users.load(userId);
  if (u.onb && !onbActive(u) && ev.type === 'message') u.onb = null;

  if (ev.type === 'follow') {
    if (redelivery && u.welcomed) return;
    return welcome(u, ev.replyToken);
  }

  // ตอนแอดบอทอาจหลับจนพลาด event follow -> ทักทายตอนส่งข้อความแรกแทน
  const known = u.welcomed || (u.history || []).length || Object.keys(u.profile || {}).length || u.onb;
  if (ev.type === 'message' && !known) {
    const t = ev.message.type === 'text' ? ev.message.text.trim() : '';
    await welcome(u, ev.replyToken);
    // ทักสั้นๆ / สติกเกอร์ / สั่งเรียนรู้ : ต้อนรับอย่างเดียวพอ
    if (ev.message.type !== 'image' && (!t || t === 'เรียนรู้' || t.length <= 12)) return;
    u.onb = null; // มีเรื่องส่งมาจริง ให้ตอบเรื่องนั้นต่อ ไม่เอาไปเป็นคำตอบแบบสอบถาม
    ev = { ...ev, replyToken: null };
  }

  if (ev.type === 'postback' && ev.postback.data.startsWith('onb|')) {
    if (ev.postback.data.startsWith('onb|hb_') && !(await room.isOwner(u))) {
      u.onb = null; await users.save(u);
      return send(userId, ev.replyToken, [ROOM_READY]);
    }
    const msgs = onb.handlePostback(u, ev.postback.data);
    await saveOnb(u);
    return send(userId, ev.replyToken, msgs);
  }

  if (ev.type !== 'message') return;
  const m = ev.message;

  // รูปภาพ (เช่น ประกาศที่แคปมา)
  if (m.type === 'image') {
    if (!DRY) { try { await client.showLoadingAnimation({ chatId: userId, loadingSeconds: 60 }); } catch {} }
    try {
      const stream = await blob.getMessageContent(m.id);
      const chunks = []; for await (const c of stream) chunks.push(c);
      const buf = Buffer.concat(chunks);
      if (buf.length > 4_500_000) return send(userId, ev.replyToken, [{ type: 'text', text: 'รูปใหญ่ไปนิดนึงค่ะ ลองส่งใหม่แบบย่อรูป หรือพิมพ์ข้อความสรุปมาก็ได้นะคะ 🙏' }]);
      const type = buf[0] === 0x89 ? 'image/png' : 'image/jpeg';
      const reply = await ai.chat(u, [
        { type: 'image', source: { type: 'base64', media_type: type, data: buf.toString('base64') } },
        { type: 'text', text: 'ผู้ปกครองส่งรูปนี้มา ช่วยอ่านเนื้อหา สรุป จดไว้ และแนะนำว่าควรทำอะไรต่อ' },
      ], '[ผู้ปกครองส่งรูปภาพ]');
      const out = withReask(u, toMsgs(reply));
      await saveOnb(u);
      return send(userId, ev.replyToken, out);
    } catch (e) {
      console.error('[image]', e);
      return send(userId, ev.replyToken, [{ type: 'text', text: 'หนูอ่านรูปไม่สำเร็จค่ะ ลองส่งใหม่หรือพิมพ์ข้อความมาแทนนะคะ 🙏' }]);
    }
  }
  if (m.type !== 'text') {
    return send(userId, ev.replyToken, [{ type: 'text', text: 'ตอนนี้หนูอ่านได้เฉพาะข้อความกับรูปภาพนะคะ 🌷' }]);
  }

  const text = m.text.trim();

  // คนอื่นที่ค้างอยู่ในโหมดคู่มือ: ออกจากโหมด
  if (u.onb && u.onb.set === 'handbook' && !(await room.isOwner(u))) u.onb = null;

  // อยู่ระหว่างแบบสอบถาม: พิมพ์ตอบได้เลย ไม่ต้องกดปุ่ม
  if (u.onb && !COMMANDS.includes(text)) {
    const q = onb.current(u);
    let msgs = null;
    if (text === 'พิมพ์เอง') { const a = onb.handlePostback(u, `onb|${q.id}|other`); await saveOnb(u); return send(userId, ev.replyToken, a); }
    if (/^ข้าม/.test(text) && text.length <= 10) msgs = onb.handlePostback(u, `onb|${q.id}|skip`);
    else if (/^(พัก|หยุด)/.test(text) && text.length <= 15) msgs = onb.handlePostback(u, 'onb|stop|x');
    else if (u.onb.awaitingText || onb.matchChoice(q, text) || /^\d{1,2}[.)]?$/.test(text) || (await ai.isAnswer(q, text))) msgs = onb.handleFreeText(u, text);
    if (msgs) { await saveOnb(u); return send(userId, ev.replyToken, msgs); }
  }

  if (text === 'เรียนรู้') {
    const msgs = Object.keys(u.profile).length || u.onb ? [onb.resume(u)] : [onb.startMessage(u)];
    await saveOnb(u);
    return send(userId, ev.replyToken, msgs);
  }
  if ((text === 'คู่มือ' || text === 'ดูคู่มือ') && !(await room.isOwner(u))) return send(userId, ev.replyToken, [ROOM_READY]);
  if (text === 'คู่มือ') {
    const has = u.handbook && Object.keys(u.handbook).length;
    const msgs = has || (u.onb && u.onb.set === 'handbook') ? [onb.resume(u, 'handbook')] : [onb.startMessage(u, 'handbook')];
    await saveOnb(u);
    return send(userId, ev.replyToken, msgs);
  }
  if (text === 'ดูคู่มือ') {
    if (!Object.keys(u.handbook || {}).length) return send(userId, ev.replyToken, withMainQR([{ type: 'text', text: 'ยังไม่มีคู่มือเลยค่ะ พิมพ์ "คู่มือ" เพื่อเริ่มได้เลยนะคะ 📖' }]));
    return send(userId, ev.replyToken, withMainQR(cards.handbookCard(u.handbook)));
  }
  if (text === 'ช่วย' || text === 'help') return send(userId, ev.replyToken, withMainQR([{ type: 'text', text: HELP }]));
  if (text === 'ข้อมูลที่จำไว้') {
    await tidyOnce(u);
    return send(userId, ev.replyToken, withMainQR(cards.memoryCards(u)));
  }
  if (text === 'ปิดแจ้งเตือน' || text === 'เปิดแจ้งเตือน') {
    u.alerts = text === 'ปิดแจ้งเตือน' ? 'off' : 'all'; u.profile.alerts = u.alerts === 'off' ? 'ไม่ต้องแจ้งเตือน' : 'ให้แจ้งเตือน'; await users.save(u);
    return send(userId, ev.replyToken, [{ type: 'text', text: u.alerts === 'off' ? 'ปิดแจ้งเตือนเพจให้แล้วค่ะ 🔕' : 'เปิดแจ้งเตือนเพจให้แล้วค่ะ 🔔' }]);
  }
  if (text === 'ลืมทั้งหมด') {
    const keep = await room.isOwner(u); // คู่มือเป็นของทั้งห้อง ไม่ล้างไปด้วย
    const fresh = { ...u, profile: {}, handbook: keep ? u.handbook : {}, facts: [], notes: [], history: [], onb: null };
    await users.save(fresh);
    return send(userId, ev.replyToken, [{ type: 'text', text: 'ล้างความจำเรียบร้อยค่ะ 🧹 เริ่มรู้จักกันใหม่ได้เลยนะคะ พิมพ์ "เรียนรู้" ค่ะ' }]);
  }
  if (text === 'ตรวจเพจ') {
    const r = await runPageCheck({ notify: false });
    const s = await page.info();
    let msg;
    if (r.status === 'blocked') msg = `ตอนนี้หนูเปิดอ่านเพจไม่ได้ค่ะ 😢 (Facebook มักบล็อกการอ่านอัตโนมัติ)\nเช็กไม่สำเร็จติดกัน ${r.failures} ครั้ง${s && s.lastOk ? '\nอ่านสำเร็จล่าสุด: ' + s.lastOk.slice(0, 16).replace('T', ' ') + ' UTC' : ''}\n\nวิธีช่วยกัน: กด "ติดตามเพจ > รับการแจ้งเตือนทั้งหมด" ใน Facebook แล้วแคปโพสต์ส่งมาให้หนูสรุปได้เลยนะคะ`;
    else if (r.status === 'baseline') msg = `อ่านเพจสำเร็จแล้วค่ะ ✅ หนูจำโพสต์ปัจจุบันไว้เป็นจุดเริ่มต้น (${r.count} ข้อความ) ต่อไปมีอะไรใหม่หนูจะบอกนะคะ`;
    else if (r.status === 'same') msg = 'อ่านเพจแล้ว ยังไม่มีโพสต์ใหม่ค่ะ ✅';
    else msg = 'พบข้อความใหม่ในเพจค่ะ! หนูกำลังสรุป เดี๋ยวส่งให้ในรอบแจ้งเตือนนะคะ 📣';
    if (r.status === 'changed') await runPageCheck({ notify: true, reuse: r });
    return send(userId, ev.replyToken, withMainQR([{ type: 'text', text: msg }]));
  }

  // ข้อความทั่วไป -> AI
  if (!DRY) { try { await client.showLoadingAnimation({ chatId: userId, loadingSeconds: 60 }); } catch {} }
  try {
    const reply = await ai.chat(u, text);
    const out = withReask(u, toMsgs(reply));
    await saveOnb(u);
    return send(userId, ev.replyToken, out);
  } catch (e) {
    console.error('[ai]', e);
    return send(userId, ev.replyToken, [{ type: 'text', text: 'ขอโทษค่ะ ตอนนี้หนูสะดุดนิดหน่อย ลองส่งอีกครั้งในอีกสักครู่นะคะ 🙏' }]);
  }
}

const addNote = (id, text) => users.lock(id, async () => {
  const f = await users.load(id);
  const [title, ...rest] = text.split(/\n+/).map((x) => x.replace(/^•\s*/, '').trim()).filter(Boolean);
  f.notes = [...f.notes, ai.makeEntry({ title, lines: rest })].filter(Boolean).slice(-100);
  await users.save(f);
});

const addEntries = (id, items) => users.lock(id, async () => {
  const f = await users.load(id);
  f.notes = [...f.notes, ...items].slice(-100);
  await users.save(f);
});

// ---------- page watcher ----------
async function runPageCheck({ notify = true, reuse = null } = {}) {
  const r = reuse || (await page.check());
  const admin = process.env.ADMIN_USER_ID;
  if (r.status === 'blocked') {
    // แจ้งผู้ดูแลเมื่อพลาดติดกัน 3 ครั้ง (และซ้ำทุก 6 ครั้ง)
    if (notify && admin && (r.failures === 3 || r.failures % 6 === 0) && !DRY) {
      await client.pushMessage({ to: admin, messages: [{ type: 'text', text: `⚠️ ผู้ช่วยแม่เตย: เช็กเพจ Oneness ไม่สำเร็จติดกัน ${r.failures} ครั้ง\n${String(r.error).slice(0, 600)}\nแนะนำให้ให้แม่เตยแคปโพสต์ส่งเข้าแชทแทนชั่วคราว` }] }).catch(() => {});
    }
    return r;
  }
  if (r.status === 'changed' && notify) {
    const all = (await users.all()).filter((x) => x.alerts !== 'off');
    for (const x of all) {
      try {
        const s = await ai.summarizePagePosts(x, r.newLines);
        if (!s) continue;
          await addNote(x.id, 'โพสต์โรงเรียน Oneness: ' + s.text.slice(0, 600));
        const msgs = [{ type: 'text', text: `📣 เพจ Oneness มีอัพเดตใหม่ค่ะ\n\n${s.text}\n\n🔗 ${page.PAGE_URL}\nอยากให้หนูช่วยหาไอเดียหรือวางแผนต่อไหมคะ? พิมพ์ถามได้เลย 🌼` }];
        if (DRY) console.log('[DRY push]', x.id, JSON.stringify(msgs)); else await client.pushMessage({ to: x.id, messages: msgs });
      } catch (e) { console.error('[notify]', x.id, e.message); }
    }
  }
  return r;
}

app.all('/cron/check-page', async (req, res) => {
  if (!process.env.CRON_SECRET || req.query.key !== process.env.CRON_SECRET) return res.status(403).json({ ok: false });
  try { const r = await runPageCheck({ notify: true }); res.json({ ok: true, status: r.status, failures: r.failures || 0, new: (r.newLines || []).length }); }
  catch (e) { console.error('[cron]', e); res.status(500).json({ ok: false, error: e.message }); }
});

// ---------- รับโพสต์จากภายนอก (Claude อ่านผ่าน Chrome แล้วส่งมา) ----------
// POST /ingest/posts  header: x-ingest-key: <INGEST_SECRET หรือ CRON_SECRET>
// body: { posts: [{ source: 'facebook'|'instagram', url, date, text }], baseline?: bool, notify?: bool }
const crypto = require('crypto');
const SOURCE_URL = {
  facebook: process.env.PAGE_URL || 'https://www.facebook.com/onenessschool',
  instagram: process.env.IG_URL || 'https://www.instagram.com/oneness_nonthaburi/',
};
const normText = (t) => String(t || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 400);
// FB กับ IG โพสต์เรื่องเดียวกันแต่ท้ายข้อความต่างกันได้: เทียบต้นข้อความ + ตัวเลขทั้งหมด (วันที่/เวลา)
const postKey = (t) => { const n = normText(String(t || '').slice(0, 3000)).replace(/[^\p{L}\p{M}\p{N}]+/gu, ''); return n.slice(0, 60) + '|' + (String(t || '').replace(/https?:\/\/\S+/g, '').match(/\d+/g) || []).join(','); };
const postHash = (p) => crypto.createHash('sha1').update(postKey(p.text)).digest('hex').slice(0, 16);

async function ingestPosts({ posts = [], baseline = false, notify = true, force = false } = {}) {
  const clean = posts
    .filter((p) => p && typeof p.text === 'string' && normText(p.text).length >= 15)
    .slice(0, 40)
    .map((p) => ({ source: p.source === 'instagram' ? 'instagram' : 'facebook', url: String(p.url || '').slice(0, 500), date: String(p.date || '').slice(0, 60), text: p.text.slice(0, 3000), h: postHash(p) }));
  const state = (await db.get('ingest:seen')) || { seen: {} };
  const firstRun = Object.keys(state.seen).length === 0;
  const fresh = force ? clean : clean.filter((p) => !state.seen[p.h]); // force: แจ้งซ้ำโพสต์ที่เคยรับแล้ว (เช่น รอบก่อนแจ้งไม่สำเร็จ)
  const now = new Date().toISOString();
  for (const p of fresh) state.seen[p.h] = now;
  // เก็บล่าสุด 500 รายการ
  const ent = Object.entries(state.seen).sort((a, b) => (a[1] < b[1] ? 1 : -1)).slice(0, 500);
  state.seen = Object.fromEntries(ent);
  state.lastRun = now;
  await db.set('ingest:seen', state);
  const result = { ok: true, received: clean.length, new: fresh.length, baseline: false, notified: 0 };
  if (!fresh.length) return result;
  if (baseline || (firstRun && !force)) { result.baseline = true; return result; } // รอบแรก: จำไว้เฉยๆ ไม่แจ้ง
  if (!notify) return result;

  for (const p of fresh) if (!p.url) p.url = SOURCE_URL[p.source];
  const all = (await users.all()).filter((x) => x.alerts !== 'off');
  for (const x of all) {
    try {
      const items = await ai.summarizePosts(x, fresh);
      if (!items.length) continue;
      await addEntries(x.id, items);
      const msgs = withMainQR(cards.postsCard(items));
      if (DRY) console.log('[DRY push]', x.id, JSON.stringify(msgs)); else await send(x.id, null, msgs);
      result.notified++;
    } catch (e) { console.error('[ingest notify]', x.id, e.message); }
  }
  return result;
}

// หน้าเล็กๆ ให้ Chrome ส่งโพสต์ผ่าน URL hash: /ingest#<base64url(JSON {key, posts, baseline})>
// (หน้าเพจ Facebook/IG บล็อกการ fetch ข้ามโดเมน จึงพาแท็บมาที่หน้านี้แทน hash ไม่ถูกส่งไปที่เซิร์ฟเวอร์)
app.get('/ingest', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.type('html').send(`<!doctype html><meta charset="utf-8"><title>ingest: waiting</title><pre id="o">...</pre><script>
(async()=>{const o=document.getElementById('o');try{
let h=location.hash.slice(1); history.replaceState(null,'',location.pathname);
h=h.replace(/-/g,'+').replace(/_/g,'/'); while(h.length%4)h+='=';
const d=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h),c=>c.charCodeAt(0))));
const r=await fetch('/ingest/posts',{method:'POST',headers:{'content-type':'application/json','x-ingest-key':d.key},body:JSON.stringify({posts:d.posts,baseline:!!d.baseline,force:!!d.force,direct:d.direct})});
const j=await r.json(); o.textContent=JSON.stringify(j); document.title='ingest: '+(d.direct?'direct '+JSON.stringify(j):j.ok?'ok new='+j.new+' notified='+j.notified+(j.baseline?' baseline':''):'error '+r.status);
}catch(e){o.textContent='error '+e.message;document.title='ingest: error '+e.message}})();
</script>`);
});

// ส่งข้อความที่เตรียมไว้ให้คนเดียว (หาจากชื่อ LINE ต้องเจอคนเดียวเท่านั้น) กันส่งซ้ำด้วย id
async function sendDirect({ to, text, title, lines, id, posts, heading }) {
  const items = (Array.isArray(posts) ? posts : []).map(ai.makeEntry).filter(Boolean);
  if (!to || !id || (!text && !items.length)) throw new Error('direct needs to, id, text or posts');
  if (await db.get('direct:' + id)) return { ok: true, sent: 0, duplicate: true };
  const hits = [];
  for (const u of await users.all()) if ((await displayName(u.id)).toLowerCase().includes(String(to).toLowerCase())) hits.push(u.id);
  if (hits.length !== 1) return { ok: false, sent: 0, matches: hits.length };
  await db.set('direct:' + id, { at: new Date().toISOString() });
  try { await send(hits[0], null, items.length ? withMainQR(cards.postsCard(items, heading)) : [{ type: 'text', text: String(text).slice(0, 4900) }]); } catch (e) { await db.set('direct:' + id, null); throw e; }
  if (items.length) await addEntries(hits[0], items);
  else if (title) await users.lock(hits[0], async () => { const f = await users.load(hits[0]); f.notes = [...f.notes, ai.makeEntry({ title, lines })].filter(Boolean).slice(-100); await users.save(f); });
  return { ok: true, sent: 1 };
}

app.post('/ingest/posts', express.json({ limit: '300kb' }), async (req, res) => {
  const secret = process.env.INGEST_SECRET || process.env.CRON_SECRET;
  const given = req.get('x-ingest-key') || req.query.key;
  if (!secret || given !== secret) return res.status(403).json({ ok: false });
  try {
    const b = req.body || {};
    if (b.direct) return res.json(await sendDirect(b.direct));
    res.json(await ingestPosts({ posts: Array.isArray(b.posts) ? b.posts : [], baseline: !!b.baseline, notify: b.notify !== false, force: !!b.force }));
  } catch (e) { console.error('[ingest]', e); res.status(500).json({ ok: false, error: e.message }); }
});

app.post('/webhook', line.middleware(config), (req, res) => {
  res.status(200).end(); // ตอบ LINE ทันที แล้วค่อยประมวลผล
  for (const ev of req.body.events || []) handleEvent(ev).catch((e) => console.error('[event]', e));
});
app.use((err, req, res, next) => { if (err instanceof line.SignatureValidationFailed) return res.status(401).end(); console.error(err); res.status(500).end(); });

module.exports = { handleEvent, app, runPageCheck, ingestPosts };
if (require.main === module) {
  const port = process.env.PORT || 3000;
  const srv = app.listen(port, () => console.log('listening on', port));
  // ก่อนปิด (เช่น ตอนอัปเดต) ตอบข้อความที่ค้างให้เสร็จก่อน
  process.once('SIGTERM', async () => {
    console.log('[shutdown] finishing pending messages');
    srv.close();
    await Promise.race([users.idle(), new Promise((r) => setTimeout(r, 25000))]);
    process.exit(0);
  });
  // ให้ LINE ตรวจรูปแบบการ์ดด้วยข้อมูลสมมติ (ไม่ส่งหาใคร)
  const demo = { profile: Object.fromEntries(onb.QUESTIONS.map((q) => [q.id, q.choices[2] || 'ทดสอบ'])), facts: [ai.makeEntry({ title: 'ตาราง', lines: ['จันทร์: ชุดนักเรียน'] })], notes: [{ t: '2026-01-01', text: 'ทดสอบ: ก | ข' }] };
  client.validateReply({ messages: [...withMainQR(cards.memoryCards(demo)), ...cards.handbookCard({ hb_time: 'ทดสอบ' }), onb.startMessage({ profile: {} }), ...cards.postsCard([1, 2, 3, 4, 5].map((k) => ai.makeEntry({ title: 'ทดสอบ', lines: ['ก'], url: `https://www.instagram.com/${k % 2 ? 'p' : 'reel'}/x/` })))] })
    .then(() => console.log('[cards] LINE accepted')).catch((e) => console.error('[cards] LINE rejected', e.message, String(e.body || '').slice(0, 500)));
  db.init().then(() => room.setup(displayName)).then(() => migrate.run(displayName)).catch((e) => console.error('[init] failed', e.message));
}
