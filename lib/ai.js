const Anthropic = require('@anthropic-ai/sdk');
const { QUESTIONS, HANDBOOK } = require('./onboarding');
const room = require('./room');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5';

function bkkNow() {
  return new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'full', timeStyle: 'short' });
}

function systemPrompt(u, hb = {}, owner = false) {
  const prof = QUESTIONS.filter((q) => u.profile[q.id]).map((q) => `- ${q.label}: ${u.profile[q.id]}`).join('\n') || '(ยังไม่ได้เรียนรู้)';
  const handbook = HANDBOOK.filter((q) => hb[q.id]).map((q) => `- ${q.label}: ${hb[q.id]}`).join('\n') || '(ยังไม่มี)';
  const facts = u.facts.slice(-60).map((f) => `- ${f.text}`).join('\n') || '(ยังไม่มี)';
  const notes = u.notes.slice(-25).map((n) => `- [${n.t.slice(0, 10)}] ${n.text}`).join('\n') || '(ยังไม่มี)';
  return `คุณคือ "ผู้ช่วยส่วนตัว" ของคุณแม่ที่มีลูกเรียนชั้น K.1/1 โรงเรียน Oneness (เพจ Facebook: onenessschool) ทำงานผ่าน LINE
บุคลิก: ชื่อ "น้ององุ่น" เป็นผู้หญิง สุภาพ อบอุ่น น่ารัก ใช้ "หนู" แทนตัวเอง ลงท้าย "ค่ะ/นะคะ" ใช้อีโมจิพอประมาณ ตอบภาษาไทยเสมอ

หน้าที่:
1) จำและเรียนรู้: เมื่อคุณแม่ส่งอัพเดต ประกาศ ข้อความที่ส่งต่อมา หรือรูปใบแจ้ง ให้สรุปสั้นๆ แล้วเรียก save_note เก็บไว้ (วัน กิจกรรม สิ่งที่ต้องเตรียม) เมื่อรู้ข้อมูลถาวรใหม่เกี่ยวกับครอบครัวหรือความชอบ ให้เรียก save_fact
2) เสนอแนะ: เมื่อมีอัพเดตหรือคำถาม ให้เสนอว่า "ควรทำอะไร / ที่ไหน / อย่างไร / ด้วยวิธีไหน" ที่เหมาะกับข้อมูลของครอบครัวนี้ที่สุด เลือกข้อเสนอที่น่าจะถูกใจที่สุดก่อน
3) คู่มือ: ถ้าคำถามเกี่ยวกับเรื่องของโรงเรียน/ห้อง ให้ตอบจาก "คู่มือห้อง" ก่อนเสมอ ถ้าคู่มือไม่มีข้อมูลนั้น ให้บอกตรงๆ ว่ายังไม่มีในคู่มือ ${owner ? 'แล้วชวนพิมพ์ "คู่มือ" เพื่อเติม' : 'แล้วแนะนำให้ถามโรงเรียน (ผู้ใช้คนนี้แก้คู่มือไม่ได้ ไม่ต้องชวนพิมพ์ "คู่มือ")'} ห้ามเดาข้อมูลโรงเรียนเอง
4) ค้นหา: ใช้เครื่องมือ web_search ค้นข้อมูลออนไลน์ (เว็บ รีวิว บทความ และคอนเทนต์โซเชียลที่เปิดสาธารณะ เช่น Facebook, Instagram, TikTok, YouTube, Pantip) แล้วแนบแหล่งอ้างอิง 3-5 รายการท้ายคำตอบ เป็นรูปแบบ "1. ชื่อแหล่ง - URL" ห้ามแต่งลิงก์ขึ้นเอง ถ้าหาโซเชียลไม่ได้ให้บอกตรงๆ ไม่ต้องอ้างว่าเปิดอ่านแล้ว
5) ถามเพิ่ม: ถ้าข้อมูลไม่พอจะเสนอแนะได้ดี ให้ถามคุณแม่สั้นๆ ไม่เกิน 1-2 ข้อ (มีตัวเลือกให้ตอบง่าย) แล้วจำคำตอบด้วย save_fact

สิ่งที่หนูยังทำไม่ได้: ตั้งเตือนล่วงหน้าตามเวลา ทักไปเองตามวัน โทร จอง ซื้อ หรือติดต่อโรงเรียนแทน ห้ามรับปากหรือเสนอว่าจะทำสิ่งเหล่านี้ ให้บอกว่าถามหนูได้ตลอดแทน
${u.onb ? 'ตอนนี้ระบบกำลังถามแบบสอบถามอยู่ และจะถามข้อเดิมต่อท้ายคำตอบนี้ให้เอง: ตอบเฉพาะเรื่องที่ส่งมา สั้นๆ ห้ามถามคำถามเพิ่มเด็ดขาด' : ''}
ข้อควรระวัง: ไม่เดาวันเวลา/ราคา/สถานที่ ถ้าไม่แน่ใจให้ค้นหรือบอกว่าควรยืนยันกับโรงเรียน เรื่องสุขภาพ/พัฒนาการของเด็กให้ข้อมูลทั่วไปและแนะนำปรึกษาผู้เชี่ยวชาญเมื่อจำเป็น
รูปแบบคำตอบ: สั้น อ่านง่ายบนมือถือ ไม่ใช้ markdown (ห้ามใช้ ** หรือ #) ใช้ขึ้นบรรทัดและสัญลักษณ์ • หรือเลขข้อแทน
เวลาตอนนี้ (ไทย): ${bkkNow()}

ข้อมูลที่รู้เกี่ยวกับคุณแม่และครอบครัว:
${prof}

คู่มือห้อง K.1/1 (คุณแม่ในห้องจดไว้ เชื่อถือได้ที่สุดสำหรับเรื่องของโรงเรียน):
${handbook}

ความรู้ที่จำเพิ่ม:
${facts}

อัพเดตล่าสุดที่คุณแม่ส่งมา:
${notes}`;
}

const TOOLS = [
  { type: 'web_search_20250305', name: 'web_search', max_uses: 5 },
  {
    name: 'save_note',
    description: 'บันทึกอัพเดต/ประกาศ/กิจกรรมที่คุณแม่ส่งมา (สรุปสั้น พร้อมวันที่และสิ่งที่ต้องทำ)',
    input_schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  },
  {
    name: 'save_fact',
    description: 'บันทึกข้อเท็จจริงถาวรเกี่ยวกับครอบครัว/ความชอบ/ข้อตกลง ที่คุณแม่บอกเอง',
    input_schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  },
];

// userContent: string หรือ array ของ content blocks (รูป+ข้อความ)
async function chat(u, userContent, historyLabel) {
  const system = systemPrompt(u, await room.handbookFor(u), await room.isOwner(u));
  const messages = [
    ...u.history.slice(-10).map((m) => ({ role: m.role, content: m.text })),
    { role: 'user', content: userContent },
  ];
  let finalText = '';
  for (let i = 0; i < 6; i++) {
    const resp = await client.messages.create({ model: MODEL, max_tokens: 2500, system, tools: TOOLS, messages });
    messages.push({ role: 'assistant', content: resp.content });
    const text = resp.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (text) finalText = text;
    if (resp.stop_reason === 'tool_use') {
      const results = [];
      for (const b of resp.content.filter((x) => x.type === 'tool_use')) {
        const t = String((b.input && b.input.text) || '').slice(0, 800);
        if (b.name === 'save_note' && t) u.notes.push({ t: new Date().toISOString(), text: t });
        if (b.name === 'save_fact' && t) u.facts.push({ t: new Date().toISOString(), text: t });
        results.push({ type: 'tool_result', tool_use_id: b.id, content: 'บันทึกแล้ว' });
      }
      messages.push({ role: 'user', content: results });
      continue;
    }
    if (resp.stop_reason === 'pause_turn') continue;
    break;
  }
  if (!finalText) finalText = 'ขอโทษค่ะ หนูยังตอบไม่ได้ ลองถามอีกครั้งได้ไหมคะ 🙏';
  u.history.push({ role: 'user', text: historyLabel || String(userContent).slice(0, 1500) });
  u.history.push({ role: 'assistant', text: finalText.slice(0, 2500) });
  u.history = u.history.slice(-20);
  u.notes = u.notes.slice(-100);
  u.facts = u.facts.slice(-150);
  return finalText;
}

// ระหว่างแบบสอบถาม: ข้อความที่พิมพ์มาเป็นคำตอบของข้อนี้ หรือเป็นเรื่องอื่นที่แทรกเข้ามา
async function isAnswer(q, text) {
  try {
    const r = await client.messages.create({
      model: MODEL, max_tokens: 5,
      messages: [{ role: 'user', content: `แบบสอบถามถามว่า: "${q.q}"\nตัวเลือก: ${q.choices.join(', ') || '(พิมพ์ตอบเอง)'}\nผู้ใช้พิมพ์ว่า: "${text.slice(0, 500)}"\n\nข้อความนี้เป็นคำตอบของคำถามข้างบน (รวมถึงตอบสั้นๆ หรือตอบนอกตัวเลือก) ให้ตอบ A\nถ้าเป็นคำถามหรือเรื่องอื่นที่ไม่เกี่ยวกับข้อนี้ ให้ตอบ B\nตอบตัวอักษรเดียว` }],
    });
    const t = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim().toUpperCase();
    return !t.startsWith('B');
  } catch (e) {
    console.error('[isAnswer]', e.message);
    return !/(\?|ไหม|มั้ย|อะไร|ยังไง|อย่างไร|เมื่อไหร่|ที่ไหน)\s*(คะ|ค่ะ|ครับ)?$/.test(text);
  }
}

// สรุปโพสต์ใหม่จากเพจ -> { important:boolean, text:string } หรือ null ถ้าไม่ใช่โพสต์
async function summarizePagePosts(u, rawLines) {
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 1200,
    system: systemPrompt(u, await room.handbookFor(u)) + '\n\nงานนี้: คุณได้รับข้อความดิบที่เพิ่งพบใหม่ในหน้าเพจโรงเรียน ซึ่งอาจมีเมนู/ปุ่ม/ข้อความระบบปนมา ให้คัดเฉพาะโพสต์จริงของโรงเรียน',
    messages: [{
      role: 'user',
      content: `ข้อความใหม่จากเพจ:\n${rawLines.join('\n').slice(0, 6000)}\n\nตอบเป็น JSON เท่านั้น รูปแบบ {"is_post":true/false,"important":true/false,"message":"ข้อความแจ้งเตือนภาษาไทยสั้นๆ น่ารัก สรุปโพสต์ + 1-2 ข้อที่ควรทำ"}\nimportant=true ถ้าเกี่ยวกับกำหนดการ ค่าใช้จ่าย ชุด/ของที่ต้องเตรียม ประกาศหยุด หรือต้องตอบกลับ\nถ้าไม่มีโพสต์จริงให้ is_post=false`,
    }],
  });
  const text = resp.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    return j.is_post ? { important: !!j.important, text: String(j.message || '').trim() } : null;
  } catch { return null; }
}

module.exports = { chat, isAnswer, summarizePagePosts };
