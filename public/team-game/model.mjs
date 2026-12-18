export const OPS = { add: '+', sub: '−', mul: '×', div: '÷' };
export const LABELS = { add: 'บวก', sub: 'ลบ', mul: 'คูณ', div: 'หาร' };
export const fmt = n => new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 }).format(n);
const round = n => Math.round(n * 100) / 100;
export const calculate = (op, a, b) => round(op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : a / b);
export function makeBank() {
  const bank = [], names = ['ปอนด์', 'ต้นกล้า', 'นัท', 'มะลิ', 'ใบบัว'];
  for (const mode of ['integer', 'decimal']) for (const op of Object.keys(OPS)) for (let i = 0; i < 20; i++) {
    const name = names[i % 5], other = i === 0 ? 'ก้อน' : names[(i + 2) % 5], decimal = mode === 'decimal';
    let a, b, unit, problem, givens, ask;
    const k = i % 4;
    if (op === 'add') {
      a = decimal ? round(154.25 + i * .5) : (k === 0 ? 140 + i : 24 + i * 3); b = decimal ? round(124.3 + i * .2) : (k === 0 ? 120 + i : 13 + i * 2);
      const contexts = [
        ['เซนติเมตร', `${name}สูง ${fmt(a)} เซนติเมตร ${other}สูง ${fmt(b)} เซนติเมตร ทั้งสองคนมีความสูงรวมกันกี่เซนติเมตร`, `${name}สูง ${fmt(a)} เซนติเมตร`, `${other}สูง ${fmt(b)} เซนติเมตร`, 'ความสูงรวมของทั้งสองคน'],
        ['กิโลกรัม', `ร้านมีข้าวสาร ${fmt(a)} กิโลกรัม รับมาเพิ่ม ${fmt(b)} กิโลกรัม ร้านมีข้าวสารทั้งหมดกี่กิโลกรัม`, `มีข้าวสารเดิม ${fmt(a)} กิโลกรัม`, `รับข้าวสารเพิ่ม ${fmt(b)} กิโลกรัม`, 'น้ำหนักข้าวสารทั้งหมด'],
        ['เมตร', `${name}มีเชือก ${fmt(a)} เมตร ${other}มีเชือก ${fmt(b)} เมตร นำมาต่อกันโดยไม่ซ้อนทับ เชือกยาวรวมกี่เมตร`, `เชือกเส้นแรกยาว ${fmt(a)} เมตร`, `เชือกเส้นที่สองยาว ${fmt(b)} เมตร`, 'ความยาวเชือกที่ต่อกัน'],
        ['บาท', `${name}ออมเงินวันแรก ${fmt(a)} บาท วันที่สอง ${fmt(b)} บาท สองวันออมเงินรวมกี่บาท`, `วันแรกออม ${fmt(a)} บาท`, `วันที่สองออม ${fmt(b)} บาท`, 'เงินออมรวมสองวัน']
      ][k]; [unit, problem, ...givens] = contexts; ask = givens.pop();
    } else if (op === 'sub') {
      a = decimal ? round(156.3 + i * .5) : (k === 0 ? 150 + i : 80 + i * 3); b = decimal ? round(15.5 + i * .2) : 12 + i;
      const contexts = [
        ['เซนติเมตร', `${name}สูง ${fmt(a)} เซนติเมตร ${other}สูงน้อยกว่า${name} ${fmt(b)} เซนติเมตร ${other}สูงกี่เซนติเมตร`, `${name}สูง ${fmt(a)} เซนติเมตร`, `${other}เตี้ยกว่า ${fmt(b)} เซนติเมตร`, `ความสูงของ${other}`],
        ['กิโลกรัม', `มีข้าวสาร ${fmt(a)} กิโลกรัม ขายไป ${fmt(b)} กิโลกรัม เหลือข้าวสารกี่กิโลกรัม`, `มีข้าวสาร ${fmt(a)} กิโลกรัม`, `ขายข้าวสาร ${fmt(b)} กิโลกรัม`, 'น้ำหนักข้าวสารที่เหลือ'],
        ['เมตร', `เชือกยาว ${fmt(a)} เมตร ตัดไปใช้ ${fmt(b)} เมตร เหลือเชือกยาวกี่เมตร`, `เชือกเดิมยาว ${fmt(a)} เมตร`, `ตัดเชือกไป ${fmt(b)} เมตร`, 'ความยาวเชือกที่เหลือ'],
        ['บาท', `${name}มีเงิน ${fmt(a)} บาท ซื้อสมุด ${fmt(b)} บาท จะเหลือเงินกี่บาท`, `มีเงิน ${fmt(a)} บาท`, `ซื้อสมุดราคา ${fmt(b)} บาท`, 'จำนวนเงินที่เหลือ']
      ][k]; [unit, problem, ...givens] = contexts; ask = givens.pop();
    } else if (op === 'mul') {
      a = decimal ? round(32.5 + i * .2) : 20 + i; b = 2 + i % 4; unit = 'กิโลกรัม';
      if (k === 0) { b = 3; problem = `ตัวแทนคนที่ 1 หนัก ${fmt(a)} กิโลกรัม กระสอบข้าวสารหนักเป็น 3 เท่าของน้ำหนักตัวแทนคนที่ 1 กระสอบข้าวสารหนักกี่กิโลกรัม`; givens = [`ตัวแทนคนที่ 1 หนัก ${fmt(a)} กิโลกรัม`, 'กระสอบข้าวสารหนักเป็น 3 เท่าของตัวแทน']; ask = 'น้ำหนักกระสอบข้าวสาร'; }
      else { const item = ['ข้าวสาร', 'ข้าวสาร', 'ผลไม้', 'ปุ๋ย'][k]; problem = `มี${item} ${b} ถุง แต่ละถุงหนัก ${fmt(a)} กิโลกรัม ทั้งหมดหนักกี่กิโลกรัม`; givens = [`มี${item} ${b} ถุง`, `แต่ละถุงหนัก ${fmt(a)} กิโลกรัม`]; ask = `น้ำหนัก${item}ทั้งหมด`; }
    } else {
      b = decimal ? .5 : 2 + i % 7; const count = 40 + i; a = round(b * count); unit = 'ถุง';
      if (decimal) { a = round(32.5 + i * .5); problem = `ตัวแทนคนที่ 1 หนัก ${fmt(a)} กิโลกรัม ถุงทรายแต่ละถุงหนัก 0.5 กิโลกรัม ต้องใช้ถุงทรายกี่ถุง จึงจะมีน้ำหนักรวมเท่ากับตัวแทนคนที่ 1`; givens = [`ตัวแทนคนที่ 1 หนัก ${fmt(a)} กิโลกรัม`, 'ถุงทรายแต่ละถุงหนัก 0.5 กิโลกรัม']; ask = 'จำนวนถุงทรายที่ต้องใช้'; }
      else { problem = `มีข้าวสาร ${fmt(a)} กิโลกรัม แบ่งใส่ถุง ถุงละ ${b} กิโลกรัมเท่า ๆ กัน จะได้กี่ถุง`; givens = [`ข้าวสารทั้งหมด ${fmt(a)} กิโลกรัม`, `แบ่งถุงละ ${b} กิโลกรัม`]; ask = 'จำนวนถุงข้าวสารที่แบ่งได้'; }
    }
    bank.push({ id: `${mode}-${op}-${i + 1}`, mode, op, a, b, unit, problem, givens, ask });
  }
  return bank;
}
export function validateQuestion(q) {
  if (!q || !['integer', 'decimal'].includes(q.mode) || !Object.hasOwn(OPS, q.op)) return 'เลือกชนิดจำนวนและการคำนวณ';
  if (![q.a, q.b].every(n => Number.isFinite(n) && n > 0 && n <= 10000 && Math.abs(n * 100 - Math.round(n * 100)) < 1e-6)) return 'จำนวนต้องมากกว่า 0 ถึง 10,000 ทศนิยมไม่เกิน 2 ตำแหน่ง';
  const answer = calculate(q.op, q.a, q.b);
  if (answer <= 0 || (q.mode === 'integer' && ![q.a, q.b, answer].every(Number.isInteger))) return 'จำนวนนับต้องเป็นจำนวนเต็มบวก รวมทั้งคำตอบ';
  if (q.op === 'div' && Math.abs(q.a / q.b - answer) > 1e-7) return 'คำตอบหารต้องลงตัวไม่เกินทศนิยม 2 ตำแหน่ง';
  if (![q.problem, q.ask, q.unit].every(v => typeof v === 'string' && v.trim() && v.length <= 700)) return 'กรอกโจทย์ สิ่งที่ถาม และหน่วยให้ครบ (ไม่เกิน 700 ตัวอักษร)';
  if (!Array.isArray(q.givens) || q.givens.length < 2 || q.givens.length > 4 || !q.givens.every(v => typeof v === 'string' && v.trim() && v.length <= 200) || new Set(q.givens).size !== q.givens.length) return 'ระบุสิ่งที่โจทย์กำหนด 2–4 ข้อ ไม่ซ้ำกัน ข้อละไม่เกิน 200 ตัวอักษร';
  return '';
}
export function shuffle(list, random = Math.random) {
  const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out;
}
export function optionsFor(q, stage, random = Math.random) {
  const answer = calculate(q.op, q.a, q.b);
  let correct, decoys;
  if (stage === 0) {
    correct = q.givens.map(text => ({ text, correct: true }));
    decoys = ['โจทย์บอกคำตอบมาแล้ว', 'ทุกจำนวนในโจทย์มีค่าเท่ากัน', 'ต้องคำนวณสองขั้นตอนเสมอ', 'โจทย์ไม่ระบุหน่วย', 'ไม่มีข้อมูลจำนวนในโจทย์', `คำตอบคือ ${fmt(answer + 7)} ${q.unit}`, 'ต้องหาจำนวนวันในหนึ่งสัปดาห์', 'โจทย์กำหนดให้ทุกจำนวนเป็นศูนย์'];
  } else if (stage === 1) {
    correct = [{ text: q.ask, correct: true }];
    decoys = ['ชื่อโรงเรียนของตัวละคร', 'วันที่เกิดเหตุการณ์', 'อายุของคุณครู', 'จำนวนตัวอักษรในโจทย์', 'เวลาที่เริ่มเรียน', 'สีของสิ่งของในเรื่อง', 'จำนวนห้องในโรงเรียน'];
  } else {
    correct = [{ text: `${fmt(q.a)} ${OPS[q.op]} ${fmt(q.b)} = ${fmt(answer)} ${q.unit}`, correct: true, op: q.op, value: answer }];
    decoys = [];
    for (const op of Object.keys(OPS)) if (op !== q.op) { const value = calculate(op, q.a, q.b); if (value >= 0) decoys.push({ text: `${fmt(q.a)} ${OPS[op]} ${fmt(q.b)} = ${fmt(value)} ${q.unit}`, op, value }); }
    for (const delta of [1, 2, 5, 10, 3, 4, 6, 8]) { const value = round(answer + delta); decoys.push({ text: `${fmt(q.a)} ${OPS[q.op]} ${fmt(q.b)} = ${fmt(value)} ${q.unit}`, op: q.op, value }); }
  }
  const texts = new Set(correct.map(c => c.text));
  decoys = decoys.map(c => typeof c === 'string' ? { text: c } : c).filter(c => { if (texts.has(c.text)) return false; texts.add(c.text); return true; });
  return shuffle([...correct, ...shuffle(decoys, random).slice(0, 8 - correct.length)], random).map((c, i) => ({ ...c, id: `tile-${i}`, correct: !!c.correct }));
}
export function assess(options, selected, removed = []) {
  const picked = new Set(selected), gone = new Set(removed);
  const correct = options.filter(o => o.correct).every(o => picked.has(o.id)) && options.filter(o => picked.has(o.id)).every(o => o.correct);
  const wrong = options.find(o => picked.has(o.id) && !o.correct && !gone.has(o.id)) || options.find(o => !o.correct && !gone.has(o.id));
  return { correct, remove: correct ? null : wrong?.id ?? null };
}
export function earnPoint(teams, active, target) {
  const updated = teams.map((t, i) => i === active ? { ...t, score: t.score + 1 } : { ...t });
  return { teams: updated, winner: updated[active].score >= target ? active : null };
}
