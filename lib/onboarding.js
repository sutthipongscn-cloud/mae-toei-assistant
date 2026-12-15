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

const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

function qr(label, data, displayText) {
  return { type: 'action', action: { type: 'postback', label: label.slice(0, 20), data, displayText: displayText || label } };
}

function questionMessage(idx, hint) {
  const q = QUESTIONS[idx];
  const items = q.choices.map((c, i) => qr(c, `onb|${q.id}|${i}`));
  items.push(qr('อื่นๆ ✏️', `onb|${q.id}|other`, 'อื่นๆ'));
  items.push(qr('ข้าม ⏭️', `onb|${q.id}|skip`, 'ข้าม'));
  items.push(qr('พักไว้ก่อน', 'onb|stop|x', 'พักไว้ก่อน'));
  return { type: 'text', text: `${hint ? hint + '\n\n' : ''}(${idx + 1}/${QUESTIONS.length}) ${q.q}`, quickReply: { items } };
}

function textPromptMessage(idx) {
  const q = QUESTIONS[idx];
  return {
    type: 'text',
    text: `พิมพ์คำตอบมาได้เลยค่ะ ✏️\n(${q.label})`,
    quickReply: { items: [qr('ข้าม ⏭️', `onb|${q.id}|skip`, 'ข้าม'), qr('พักไว้ก่อน', 'onb|stop|x', 'พักไว้ก่อน')] },
  };
}

function applyAnswer(u, qid, value) {
  u.profile[qid] = value;
  if (qid === 'alerts') u.alerts = value.includes('ไม่ต้อง') ? 'off' : value.includes('สำคัญ') ? 'important' : 'all';
}

function startMessage(u) {
  u.onb = { idx: 0, awaitingText: false };
  return questionMessage(0, 'เริ่มเรียนรู้กันเลยนะคะ 🎀 ข้อไหนไม่อยากตอบกด "ข้าม" ได้ทุกข้อ ตอบไม่ครบก็ไม่เป็นไรค่ะ');
}

function nextOrFinish(u) {
  let idx = u.onb.idx + 1;
  if (idx >= QUESTIONS.length) {
    u.onb = null;
    return [{
      type: 'text',
      text: 'ครบแล้วค่ะ ขอบคุณมากนะคะ 🥰 หนูจดไว้หมดแล้ว\nต่อไปนี้ส่งอะไรมาก็ได้ ทั้งข้อความ ประกาศจากครู หรือรูปใบแจ้ง แล้วหนูจะช่วยจำ ค้นหา และแนะนำให้ค่ะ\nพิมพ์ "ข้อมูลที่จำไว้" เพื่อดูสิ่งที่หนูรู้ หรือพิมพ์ "เรียนรู้" เพื่อเติม/แก้ใหม่ได้ตลอดเลยนะคะ',
    }];
  }
  u.onb = { idx, awaitingText: false };
  return [questionMessage(idx)];
}

// handle postback "onb|qid|value"; returns messages[]
function handlePostback(u, data) {
  const [, qid, val] = data.split('|');
  if (qid === 'stop') {
    u.onb = null;
    return [{ type: 'text', text: 'ได้ค่ะ พักไว้ก่อนนะคะ ☺️ พิมพ์ "เรียนรู้" เมื่อไหร่ก็ได้ หนูจะถามต่อจากเดิมให้ค่ะ' }];
  }
  const q = byId[qid];
  if (!q) return [{ type: 'text', text: 'ขออภัยค่ะ หนูงงนิดหน่อย ลองพิมพ์ "เรียนรู้" ใหม่นะคะ' }];
  if (!u.onb) u.onb = { idx: QUESTIONS.indexOf(q), awaitingText: false };
  u.onb.idx = QUESTIONS.indexOf(q);
  if (val === 'skip') return nextOrFinish(u);
  if (val === 'other') { u.onb.awaitingText = true; return [textPromptMessage(u.onb.idx)]; }
  const choice = q.choices[Number(val)];
  if (choice) applyAnswer(u, qid, choice);
  return nextOrFinish(u);
}

// ข้อความที่พิมพ์มาระหว่างรอคำตอบแบบพิมพ์เอง
function handleFreeText(u, text) {
  const q = QUESTIONS[u.onb.idx];
  applyAnswer(u, q.id, text.trim().slice(0, 500));
  return nextOrFinish(u);
}

function resume(u) {
  const idx = u.onb ? u.onb.idx : (() => {
    const i = QUESTIONS.findIndex((q) => !(q.id in u.profile));
    return i === -1 ? 0 : i;
  })();
  u.onb = { idx, awaitingText: false };
  return questionMessage(idx, 'มาต่อกันค่ะ 🎀 กด "ข้าม" ได้ทุกข้อนะคะ');
}

function summary(u) {
  const rows = QUESTIONS.filter((q) => u.profile[q.id]).map((q) => `• ${q.label}: ${u.profile[q.id]}`);
  return rows;
}

module.exports = { QUESTIONS, startMessage, resume, handlePostback, handleFreeText, summary };
