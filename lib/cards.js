// การ์ด LINE Flex: อ่านง่ายกว่าข้อความยาวๆ
const { QUESTIONS, HANDBOOK, callName } = require('./onboarding');
const C = { ink: '#2B2B2B', sub: '#8A8594', brand: '#7B4FA3', warn: '#C0392B', line: '#EEE8F3' };
const cut = (s, n) => { s = String(s).trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const T = (text, o = {}) => ({ type: 'text', text: String(text) || '-', wrap: true, size: 'sm', color: C.ink, ...o });
const SEP = { type: 'separator', margin: 'lg', color: C.line };
const btn = (label, action) => ({ type: 'button', style: 'link', height: 'sm', color: C.brand, action: { type: 'message', label, text: label, ...action } });

function bubble(title, body, footer) {
  return {
    type: 'bubble', size: 'mega',
    header: { type: 'box', layout: 'vertical', backgroundColor: C.brand, paddingAll: '14px', contents: [T(title, { color: '#FFFFFF', weight: 'bold', size: 'md' })] },
    body: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '16px', contents: body.length ? body : [T('ยังไม่มีข้อมูลค่ะ', { color: C.sub })] },
    ...(footer && footer.length ? { footer: { type: 'box', layout: 'vertical', contents: footer } } : {}),
  };
}
const row = (k, v, color) => ({ type: 'box', layout: 'horizontal', spacing: 'md', contents: [T(k, { flex: 4, color: C.sub }), T(cut(v, 120), { flex: 6, ...(color ? { color, weight: 'bold' } : {}) })] });
const head = (t) => T(t, { weight: 'bold', color: C.brand, margin: 'lg' });

// บันทึกเก่าเป็นข้อความยาวคั่นด้วย | -> แตกเป็นหัวข้อ + บรรทัด
function parts(n) {
  if (n.title) return { title: n.title, date: n.date || '', lines: n.lines || [] };
  const seg = String(n.text).replace(/^\[\d{4}-\d\d-\d\d\]\s*/, '').split(/\s*\|\s*|\n+/).filter(Boolean);
  const m = /^([^:：]{3,45})[:：]\s*(.+)$/.exec(seg[0] || '');
  return m ? { title: m[1], date: '', lines: [m[2], ...seg.slice(1)] } : { title: cut(seg[0] || '', 60), date: '', lines: seg.slice(1) };
}
const linkLabel = (u) => (/\/(reel|videos)\//.test(u) ? '▶️ ดูคลิป' : '🖼 ดูโพสต์');
const linkBtn = (u) => ({ type: 'box', layout: 'vertical', margin: 'sm', paddingAll: '8px', cornerRadius: '8px', backgroundColor: '#F3ECF8', action: { type: 'uri', label: 'เปิดโพสต์', uri: u }, contents: [T(linkLabel(u), { align: 'center', color: C.brand, weight: 'bold' })] });
function entries(list, max, maxLines) {
  const out = [];
  list.slice(0, max).forEach((n, i) => {
    const p = parts(n);
    if (i) out.push(SEP);
    out.push(T(cut(p.title, 80), { weight: 'bold', margin: i ? 'lg' : 'none' }));
    if (p.date) out.push(T('🗓 ' + cut(p.date, 60), { size: 'xs', color: C.brand }));
    for (const l of p.lines.slice(0, maxLines)) out.push(T('• ' + cut(l, 140)));
    if (n.url) out.push(linkBtn(n.url));
    if (p.lines.length > maxLines) out.push(T(`และอีก ${p.lines.length - maxLines} ข้อ ถามหนูได้เลยค่ะ`, { size: 'xs', color: C.sub }));
  });
  return out;
}

const NO_DETAIL = 'มีอาหารที่แพ้';
const SHORT = { relation: 'เป็น', callme: 'เรียกว่า', child: 'ชื่อเล่น', class: 'ห้อง', commute: 'รับส่ง', area: 'ย่านบ้าน', interest: 'ชอบ', help: 'อยากให้ช่วย', weekend: 'วันหยุด', food: 'อาหาร', alerts: 'แจ้งข่าวเพจ', style: 'การตอบ', other: 'อื่นๆ' };
const GROUPS = [['👧 น้อง', ['child', 'class', 'interest', 'food', 'commute']], ['🏠 ผู้ปกครอง', ['callme', 'area', 'weekend', 'other']], ['⚙️ การใช้งาน', ['help', 'alerts', 'style']]];

function memoryCards(u) {
  const p = { ...(u.profile || {}) };
  if (p.callme || p.relation) p.callme = callName(u);
  const body = [];
  for (const [name, ids] of GROUPS) {
    const rows = ids.filter((id) => p[id]).map((id) => (id === 'food' && p[id] === NO_DETAIL ? row(SHORT[id], '⚠️ แพ้อาหาร ยังไม่ได้บอกว่าแพ้อะไร', C.warn) : row(SHORT[id], p[id], id === 'food' && /แพ้/.test(p[id]) ? C.warn : null)));
    if (rows.length) { if (body.length) body.push(SEP); body.push(head(name), ...rows); }
  }
  const footer = [];
  if (p.food === NO_DETAIL) footer.push(btn('ระบุอาหารที่แพ้', { type: 'postback', text: undefined, data: 'onb|food|allergy', displayText: 'ระบุอาหารที่แพ้' }));
  footer.push(btn(Object.keys(p).length ? 'แก้ไขข้อมูล' : 'เริ่มเรียนรู้', { text: 'เรียนรู้' }));
  const left = QUESTIONS.length - QUESTIONS.filter((q) => (u.profile || {})[q.id]).length;
  if (left) body.push(T(`ยังไม่ได้ตอบอีก ${left} ข้อ`, { size: 'xs', color: C.sub, margin: 'lg' }));
  const bubbles = [bubble('🧠 ครอบครัวของเรา', body, footer)];
  const facts = [...(u.facts || [])].reverse(), notes = [...(u.notes || [])].reverse();
  if (facts.length) bubbles.push(bubble('📅 ข้อมูลประจำ', entries(facts, 5, 7)));
  if (notes.length) bubbles.push(bubble('📌 ประกาศและอัปเดต', entries(notes, 4, 5)));
  return [{ type: 'flex', altText: 'ข้อมูลที่หนูจำไว้ 🧠', contents: { type: 'carousel', contents: bubbles } }];
}
function handbookCard(hb) {
  const qs = HANDBOOK.filter((q) => hb[q.id]);
  const body = entries(qs.map((q) => ({ title: q.label, lines: String(hb[q.id]).split(/\n+/) })), 11, 6);
  return [{ type: 'flex', altText: 'คู่มือห้อง K.1/1 📖', contents: bubble(`📖 คู่มือห้อง K.1/1 (${qs.length}/${HANDBOOK.length})`, body, [btn('เติมหรือแก้คู่มือ', { text: 'คู่มือ' })]) }];
}
// โพสต์ใหม่จากโรงเรียน: แต่ละเรื่องมีปุ่มเปิดโพสต์/คลิปของตัวเอง
function postsCard(items, heading = 'โพสต์ใหม่จากโรงเรียน') {
  const pages = [];
  for (let i = 0; i < Math.min(items.length, 24); i += 4) pages.push(items.slice(i, i + 4));
  const bs = pages.map((pg, i) => bubble(`📣 ${heading}${pages.length > 1 ? ` (${i + 1}/${pages.length})` : ''}`, entries(pg, 4, 4)));
  return [{ type: 'flex', altText: cut(`📣 ${heading}: ${items.map((x) => x.title).join(' / ')}`, 390), contents: bs.length > 1 ? { type: 'carousel', contents: bs } : bs[0] }];
}
// สำรองเป็นข้อความ ถ้า LINE ไม่รับการ์ด
function plain(msg) {
  const out = [];
  (function walk(n) { if (!n || typeof n !== 'object') return; if (n.action && n.action.uri) out.push(n.action.uri); else if (n.type === 'text') out.push(n.text); else if (n.layout === 'horizontal') out.push(n.contents.map((c) => c.text).join(': ')); else for (const v of [n.header, n.body, ...(Array.isArray(n.contents) ? n.contents : [n.contents])]) walk(v); })(msg.contents);
  return { type: 'text', text: out.join('\n').slice(0, 4900), ...(msg.quickReply ? { quickReply: msg.quickReply } : {}) };
}
module.exports = { postsCard, memoryCards, handbookCard, plain, parts, NO_DETAIL };
