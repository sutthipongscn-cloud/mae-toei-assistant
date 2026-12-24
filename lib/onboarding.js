// โหมด "เรียนรู้": ถามทีละข้อ มีตัวเลือก + "อื่นๆ" (พิมพ์เอง) + "ข้าม" ทุกข้อ
const QUESTIONS = [
  { id: 'callme', label: 'ให้เรียกว่า', q: 'ก่อนอื่นเลย อยากให้หนูเรียกคุณว่าอะไรดีคะ? 🌼', choices: ['แม่เตย', 'คุณแม่', 'พี่เตย'] },
  { id: 'child', label: 'ชื่อเล่นน้อง', q: 'น้องชื่อเล่นอะไรคะ? 🧒 (กด "อื่นๆ" แล้วพิมพ์ชื่อได้เลย)', choices: [] },
  { id: 'class', label: 'ห้องเรียน', q: 'ตอนนี้น้องเรียนห้องไหนคะ? 🏫', choices: ['K.1/1', 'K.1/2', 'K.2', 'K.3', 'Nursery'] },
  { id: 'commute', label: 'การรับส่งน้อง', q: 'ปกติรับ-ส่งน้องยังไงคะ? 🚗', choices: ['แม่ไปส่งเอง', 'พ่อไปส่ง', 'ผู้ใหญ่ที่บ้านไปส่ง', 'รถรับส่งของโรงเรียน'] },
  { id: 'area', label: 'ย่านที่อยู่', q: 'บ้านอยู่แถวไหนคะ? 📍 หนูจะได้แนะนำสถานที่ที่ไปง่าย', choices: ['ในเมืองกำแพงเพชร', 'ใกล้โรงเรียน', 'นอกเมือง', 'กรุงเทพฯ/ปริมณฑล'] },
  { id: 'interest', label: 'สิ่งที่น้องชอบ', q: 'น้องชอบอะไรเป็นพิเศษคะ? 🎨', choices: ['ศิลปะ/วาดรูป', 'ดนตรี/เต้น', 'กีฬา/ว่ายน้ำ', 'นิทาน/หนังสือ', 'ธรรมชาติ/สัตว์', 'เล่นน้ำ/เล่นทราย', 'ภาษาอังกฤษ'] },
  { id: 'help', label: 'อยากให้ช่วยเรื่อง', q: 'อยากให้หนูช่วยเรื่องไหนมากที่สุดคะ? 💡', choices: ['ติดตามข่าวโรงเรียน', 'กิจกรรมหลังเลิกเรียน', 'ไอเดียวันหยุด', 'ชุด/ของใช้น้อง', 'พัฒนาการ/การเรียนรู้', 'ของขวัญ/งานวันเกิด'] },
  { id: 'budget', label: 'งบประมาณโดยทั่วไป', q: 'งบสำหรับกิจกรรม/ของให้น้อง ปกติประมาณไหนคะ? 💰', choices: ['ประหยัด', 'กลางๆ', 'ไม่จำกัด ขอของดี'] },
  { id: 'weekend', label: 'วันหยุดชอบแนว', q: 'วันหยุดครอบครัวชอบไปแนวไหนคะ? 🌳', choices: ['ห้าง/ศูนย์การค้า', 'สวน/ธรรมชาติ', 'คาเฟ่/โซนเด็ก', 'เที่ยวต่างจังหวัด', 'อยู่บ้านพักผ่อน'] },
  { id: 'food', label: 'ข้อควรระวังเรื่องอาหาร', q: 'เรื่องอาหารน้องมีอะไรให้หนูระวังไหมคะ? 🍚', choices: ['ไม่มี ทานได้หมด', 'ทานยาก/เลือกกิน', 'มีอาหารที่แพ้', 'ไม่ให้ทานหวาน'] },
  { id: 'alerts', label: 'การแจ้งเตือนเพจโรงเรียน', q: 'ถ้าเพจโรงเรียนมีโพสต์ใหม่ ให้หนูแจ้งแบบไหนดีคะ? 🔔', choices: ['แจ้งทุกโพสต์', 'เฉพาะเรื่องสำคัญ', 'ไม่ต้องแจ้ง'] },
  { id: 'style', label: 'สไตล์การตอบ', q: 'ชอบให้หนูตอบแบบไหนคะ? ✍️', choices: ['สั้น กระชับ', 'ละเอียดหน่อย', 'เป็นข้อๆ อ่านง่าย'] },
  { id: 'other', label: 'เรื่องอื่นๆ ที่อยากให้รู้', q: 'มีเรื่องอื่นๆ ที่อยากให้หนูรู้ไว้อีกไหมคะ? เช่น นิสัยน้อง ความกังวล ข้อตกลงในบ้าน 📝', choices: [] },
];

// คู่มือโรงเรียน (FAQ): ให้แม่เตยตอบเอง ทุกข้อพิมพ์ตอบได้/ข้ามได้
const HANDBOOK = [
  { id: 'hb_time', label: 'เวลาเข้า-เลิกเรียน', q: 'โรงเรียนเข้า-เลิกกี่โมงคะ? ⏰ (เช่น เข้า 8:30 เลิก 15:00 และมีเวลารับช้าสุดไหม)', choices: [] },
  { id: 'hb_uniform', label: 'ชุดประจำวัน', q: 'ชุดที่ใส่แต่ละวันเป็นแบบไหนคะ? 👕 (เช่น จันทร์ชุดนักเรียน พฤหัสชุดพละ)', choices: [] },
  { id: 'hb_bring', label: 'ของที่ต้องเตรียม/ส่งไปโรงเรียน', q: 'ของที่ต้องเตรียมให้น้องทุกวันมีอะไรบ้างคะ? 🎒 (กระเป๋า ผ้าห่ม ขวดน้ำ ผ้าเช็ดหน้า)', choices: [] },
  { id: 'hb_fee', label: 'ค่าเทอม/ค่าใช้จ่าย', q: 'ค่าเทอมและค่าใช้จ่ายอื่นๆ ประมาณเท่าไร จ่ายช่วงไหนคะ? 💳 (ไม่อยากบอกตัวเลข กดข้ามได้ค่ะ)', choices: [] },
  { id: 'hb_teacher', label: 'ครูและช่องทางติดต่อ', q: 'ครูประจำชั้นชื่ออะไร ติดต่อทางไหนคะ? 👩‍🏫 (ไลน์กลุ่ม โทร เบอร์ห้องธุรการ)', choices: [] },
  { id: 'hb_calendar', label: 'ปฏิทิน/กิจกรรมประจำปี', q: 'กิจกรรมหรือวันสำคัญที่รู้แล้วมีอะไรบ้างคะ? 📅 (เช่น วันแต่งชุดไทย กีฬาสี ปิดเทอม)', choices: [] },
  { id: 'hb_rules', label: 'กฎ/ข้อตกลงของห้อง', q: 'ถ้าน้องป่วยหรือลา ต้องแจ้งยังไงคะ? และมีกฎสำคัญอะไรอีกไหม 📝', choices: [] },
  { id: 'hb_food', label: 'อาหารกลางวัน/ขนม', q: 'เรื่องอาหารกลางวันและขนมที่โรงเรียนเป็นยังไงคะ? 🍱 (โรงเรียนจัดให้ หรือเตรียมไปเอง)', choices: [] },
  { id: 'hb_shuttle', label: 'รถรับส่ง/จุดรับส่ง', q: 'เรื่องรถรับส่งหรือจุดรับ-ส่งน้อง มีอะไรควรรู้ไหมคะ? 🚌', choices: [] },
  { id: 'hb_news', label: 'ช่องทางข่าวสาร', q: 'โรงเรียนแจ้งข่าวผ่านช่องทางไหนบ้างคะ? 📣 (ไลน์กลุ่มห้อง เพจ Facebook Instagram แอปโรงเรียน)', choices: [] },
  { id: 'hb_other', label: 'เรื่องอื่นๆ ในคู่มือ', q: 'มีเรื่องอื่นๆ ที่คุณแม่อยากจดเป็นคู่มือไว้อีกไหมคะ? ✍️ (พิมพ์ได้หลายเรื่อง)', choices: [] },
];
const SETS = { profile: QUESTIONS, handbook: HANDBOOK };
const byId = Object.fromEntries([...QUESTIONS, ...HANDBOOK].map((q) => [q.id, q]));
const listOf = (u) => SETS[(u.onb && u.onb.set) || 'profile'];

function qr(label, data, displayText) {
  return { type: 'action', action: { type: 'postback', label: label.slice(0, 20), data, displayText: displayText || label } };
}

function questionMessage(list, idx, hint) {
  const q = list[idx];
  const items = q.choices.map((c, i) => qr(c, `onb|${q.id}|${i}`));
  items.push(qr(q.choices.length ? 'อื่นๆ ✏️' : 'ตอบเลย ✏️', `onb|${q.id}|other`, q.choices.length ? 'อื่นๆ' : 'ตอบเลย'));
  items.push(qr('ข้าม ⏭️', `onb|${q.id}|skip`, 'ข้าม'));
  items.push(qr('พักไว้ก่อน', 'onb|stop|x', 'พักไว้ก่อน'));
  return { type: 'text', text: `${hint ? hint + '\n\n' : ''}(${idx + 1}/${list.length}) ${q.q}`, quickReply: { items } };
}

// เลือก "มีอาหารที่แพ้" ต้องรู้ว่าแพ้อะไร
function askAllergy(u) {
  if (!/แพ้/.test(u.profile.food || '')) applyAnswer(u, 'food', ALLERGY);
  const idx = QUESTIONS.findIndex((x) => x.id === 'food');
  u.onb = { set: 'profile', idx, awaitingText: true, allergy: true, fill: !!(u.onb && u.onb.fill) || QUESTIONS.every((x) => x.id in u.profile) };
  return [{ ...textPromptMessage(QUESTIONS[idx]), text: 'น้องแพ้อาหารอะไรบ้างคะ? ⚠️\nพิมพ์บอกได้เลย เช่น ถั่วลิสง นมวัว กุ้ง' }];
}

function textPromptMessage(q) {
  return {
    type: 'text',
    text: `พิมพ์คำตอบมาได้เลยค่ะ ✏️\n(${q.label})`,
    quickReply: { items: [qr('ข้าม ⏭️', `onb|${q.id}|skip`, 'ข้าม'), qr('พักไว้ก่อน', 'onb|stop|x', 'พักไว้ก่อน')] },
  };
}

const ALLERGY = 'มีอาหารที่แพ้';
function applyAnswer(u, qid, value) {
  if (qid.startsWith('hb_')) { u.handbook = u.handbook || {}; u.handbook[qid] = value; return; }
  u.profile[qid] = value;
  if (qid === 'alerts') u.alerts = value.includes('ไม่ต้อง') ? 'off' : value.includes('สำคัญ') ? 'important' : 'all';
}

function startMessage(u, set = 'profile') {
  u.onb = { set, idx: 0, awaitingText: false };
  const hint = set === 'handbook'
    ? 'มาช่วยกันทำ "คู่มือห้อง K.1/1" กันค่ะ 📖 แม่เตยตอบเองได้เลย หนูจะจดเป็นคู่มือไว้ตอบให้ทีหลัง ข้อไหนไม่รู้หรือไม่อยากตอบกด "ข้าม" ได้ค่ะ'
    : 'เริ่มเรียนรู้กันเลยนะคะ 🎀 ข้อไหนไม่อยากตอบกด "ข้าม" ได้ทุกข้อ ตอบไม่ครบก็ไม่เป็นไรค่ะ';
  return questionMessage(SETS[set], 0, hint);
}

function nextOrFinish(u, hint) {
  const set = (u.onb && u.onb.set) || 'profile';
  const list = SETS[set];
  const fill = !!u.onb.fill; // ทำต่อจากเดิม: ข้ามข้อที่ตอบไว้แล้ว
  const store = set === 'handbook' ? (u.handbook || {}) : u.profile;
  let idx = u.onb.idx + 1;
  while (fill && idx < list.length && list[idx].id in store) idx++;
  if (idx >= list.length) {
    u.onb = null;
    const pre = hint ? hint + '\n\n' : '';
    if (set === 'handbook') return [{ type: 'text', text: pre + 'ครบแล้วค่ะ ขอบคุณมากนะคะ 📖💕 หนูจดเป็นคู่มือห้องไว้แล้ว ต่อไปมีคนถามเรื่องนี้ หนูจะตอบจากคู่มือก่อนเสมอ\nพิมพ์ "ดูคู่มือ" เพื่อดูที่จดไว้ หรือพิมพ์ "คู่มือ" เพื่อเติมหรือแก้ใหม่ได้ตลอดเลยค่ะ' }];
    return [{ type: 'text', text: pre + 'ครบแล้วค่ะ ขอบคุณนะคะ 🥰\n\nต่อไปทำได้เลย\n• ส่งประกาศหรือรูปใบแจ้ง หนูจดให้\n• ถามเรื่องโรงเรียนหรือกิจกรรมน้อง\n\nดูที่จดไว้: พิมพ์ "ข้อมูลที่จำไว้"\nแก้คำตอบ: พิมพ์ "เรียนรู้"' }];
  }
  u.onb = { set, idx, awaitingText: false, fill };
  return [questionMessage(list, idx, hint)];
}

// handle postback "onb|qid|value"; returns messages[]
function handlePostback(u, data) {
  const [, qid, val] = data.split('|');
  if (qid === 'stop') {
    const cmd = u.onb && u.onb.set === 'handbook' ? 'คู่มือ' : 'เรียนรู้';
    u.onb = null;
    return [{ type: 'text', text: `ได้ค่ะ พักไว้ก่อนนะคะ ☺️ พิมพ์ "${cmd}" เมื่อไหร่ก็ได้ หนูจะถามต่อจากเดิมให้ค่ะ` }];
  }
  const q = byId[qid];
  if (!q) return [{ type: 'text', text: 'ขออภัยค่ะ หนูงงนิดหน่อย ลองพิมพ์ "เรียนรู้" ใหม่นะคะ' }];
  const set = qid.startsWith('hb_') ? 'handbook' : 'profile';
  const list = SETS[set];
  u.onb = { set, idx: list.indexOf(q), awaitingText: false, fill: !!(u.onb && u.onb.set === set && u.onb.fill) };
  if (val === 'skip') return nextOrFinish(u);
  if (val === 'allergy' || (qid === 'food' && q.choices[Number(val)] === ALLERGY)) return askAllergy(u);
  if (val === 'other') { u.onb.awaitingText = true; return [textPromptMessage(q)]; }
  const choice = q.choices[Number(val)];
  if (choice) applyAnswer(u, qid, choice);
  return nextOrFinish(u);
}

const norm = (s) => String(s).replace(/[\s/]+/g, '').toLowerCase();
const matchChoice = (q, t) => q.choices.find((c) => norm(c) === norm(t));
const current = (u) => u.onb && listOf(u)[u.onb.idx];
// ถามข้อเดิมซ้ำ (หลังตอบเรื่องที่แทรกเข้ามา)
const reask = (u) => { u.onb.awaitingText = false; return questionMessage(listOf(u), u.onb.idx, 'กลับมาข้อเดิมต่อนะคะ 🎀'); };

// ข้อความที่พิมพ์มาระหว่างรอคำตอบแบบพิมพ์เอง
function handleFreeText(u, text) {
  const q = listOf(u)[u.onb.idx];
  const t = text.trim().slice(0, 800);
  const n = /^(\d{1,2})[.)]?$/.exec(t); // พิมพ์เลขข้อแทนกดปุ่ม
  const val = matchChoice(q, t) || (n && q.choices[Number(n[1]) - 1]) || t;
  if (q.id === 'food' && !u.onb.allergy && val === ALLERGY) return askAllergy(u);
  applyAnswer(u, q.id, u.onb.allergy && !/แพ้|ไม่มี/.test(val) ? 'แพ้' + val : val);
  return nextOrFinish(u, `จดแล้วค่ะ ✅ ${q.label}: ${u[q.id.startsWith('hb_') ? 'handbook' : 'profile'][q.id].slice(0, 80)}`);
}

function resume(u, set = 'profile') {
  const list = SETS[set];
  const store = set === 'handbook' ? (u.handbook || {}) : u.profile;
  let idx;
  const fill = list.some((q) => !(q.id in store));
  if (u.onb && u.onb.set === set) idx = u.onb.idx;
  else { const i = list.findIndex((q) => !(q.id in store)); idx = i === -1 ? 0 : i; }
  u.onb = { set, idx, awaitingText: false, fill };
  return questionMessage(list, idx, 'มาต่อกันค่ะ 🎀 กด "ข้าม" ได้ทุกข้อนะคะ');
}

function summary(u) {
  return QUESTIONS.filter((q) => u.profile[q.id]).map((q) => `• ${q.label}: ${u.profile[q.id]}`);
}
function handbookSummary(u) {
  const hb = u.handbook || {};
  return HANDBOOK.filter((q) => hb[q.id]).map((q) => `📖 ${q.label}\n${hb[q.id]}`);
}

module.exports = { QUESTIONS, HANDBOOK, startMessage, resume, handlePostback, handleFreeText, matchChoice, current, reask, summary, handbookSummary };
