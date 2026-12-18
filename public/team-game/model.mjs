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
      a = decimal ? 12.5+i : 12+i; b = decimal ? round(6.2+i*.3) : 6+i%9;
      const contexts = [
        ['เซนติเมตร', `ตุ๊กตา${name}สูง ${fmt(a)} เซนติเมตร ตุ๊กตา${other}สูง ${fmt(b)} เซนติเมตร ทั้งสองตัวมีความสูงรวมกันกี่เซนติเมตร`, `ตุ๊กตา${name}สูง ${fmt(a)} เซนติเมตร`, `ตุ๊กตา${other}สูง ${fmt(b)} เซนติเมตร`, 'ความสูงรวมของทั้งสองตัว'],
        ['กิโลกรัม', `ร้านมีข้าวสาร ${fmt(a)} กิโลกรัม รับมาเพิ่ม ${fmt(b)} กิโลกรัม ร้านมีข้าวสารทั้งหมดกี่กิโลกรัม`, `มีข้าวสารเดิม ${fmt(a)} กิโลกรัม`, `รับข้าวสารเพิ่ม ${fmt(b)} กิโลกรัม`, 'น้ำหนักข้าวสารทั้งหมด'],
        ['เมตร', `${name}มีเชือก ${fmt(a)} เมตร ${other}มีเชือก ${fmt(b)} เมตร นำมาต่อกันโดยไม่ซ้อนทับ เชือกยาวรวมกี่เมตร`, `เชือกเส้นแรกยาว ${fmt(a)} เมตร`, `เชือกเส้นที่สองยาว ${fmt(b)} เมตร`, 'ความยาวเชือกที่ต่อกัน'],
        ['บาท', `${name}ออมเงินวันแรก ${fmt(a)} บาท วันที่สอง ${fmt(b)} บาท สองวันออมเงินรวมกี่บาท`, `วันแรกออม ${fmt(a)} บาท`, `วันที่สองออม ${fmt(b)} บาท`, 'เงินออมรวมสองวัน']
      ][k]; [unit, problem, ...givens] = contexts; ask = givens.pop();
    } else if (op === 'sub') {
      a = decimal ? 24.5+i : 24+i; b = decimal ? round(8.2+i*.4) : 8+i%9;
      const contexts = [
        ['เซนติเมตร', `ตุ๊กตา${name}สูง ${fmt(a)} เซนติเมตร ตุ๊กตา${other}สูงน้อยกว่าตุ๊กตา${name} ${fmt(b)} เซนติเมตร ตุ๊กตา${other}สูงกี่เซนติเมตร`, `ตุ๊กตา${name}สูง ${fmt(a)} เซนติเมตร`, `ตุ๊กตา${other}เตี้ยกว่า ${fmt(b)} เซนติเมตร`, `ความสูงของตุ๊กตา${other}`],
        ['กิโลกรัม', `มีข้าวสาร ${fmt(a)} กิโลกรัม ขายไป ${fmt(b)} กิโลกรัม เหลือข้าวสารกี่กิโลกรัม`, `มีข้าวสาร ${fmt(a)} กิโลกรัม`, `ขายข้าวสาร ${fmt(b)} กิโลกรัม`, 'น้ำหนักข้าวสารที่เหลือ'],
        ['เมตร', `เชือกยาว ${fmt(a)} เมตร ตัดไปใช้ ${fmt(b)} เมตร เหลือเชือกยาวกี่เมตร`, `เชือกเดิมยาว ${fmt(a)} เมตร`, `ตัดเชือกไป ${fmt(b)} เมตร`, 'ความยาวเชือกที่เหลือ'],
        ['บาท', `${name}มีเงิน ${fmt(a)} บาท ซื้อสมุด ${fmt(b)} บาท จะเหลือเงินกี่บาท`, `มีเงิน ${fmt(a)} บาท`, `ซื้อสมุดราคา ${fmt(b)} บาท`, 'จำนวนเงินที่เหลือ']
      ][k]; [unit, problem, ...givens] = contexts; ask = givens.pop();
    } else if (op === 'mul') {
      a = (k===0 ? 26+i/4 : 4+Math.floor(i/2)) + (decimal ? .5 : 0); b = 2 + i % 4; unit = 'กิโลกรัม';
      if (k === 0) { b = 3; problem = `ตัวแทนคนที่ 1 หนัก ${fmt(a)} กิโลกรัม กระสอบข้าวสารหนักเป็น 3 เท่าของน้ำหนักตัวแทนคนที่ 1 กระสอบข้าวสารหนักกี่กิโลกรัม`; givens = [`ตัวแทนคนที่ 1 หนัก ${fmt(a)} กิโลกรัม`, 'กระสอบข้าวสารหนักเป็น 3 เท่าของตัวแทน']; ask = 'น้ำหนักกระสอบข้าวสาร'; }
      else { const item = ['ข้าวสาร', 'ข้าวสาร', 'ผลไม้', 'ปุ๋ย'][k]; problem = `มี${item} ${b} ถุง แต่ละถุงหนัก ${fmt(a)} กิโลกรัม ทั้งหมดหนักกี่กิโลกรัม`; givens = [`มี${item} ${b} ถุง`, `แต่ละถุงหนัก ${fmt(a)} กิโลกรัม`]; ask = `น้ำหนัก${item}ทั้งหมด`; }
    } else {
      b = decimal ? .5 : 2 + i % 7; const count = 3 + i % 8; a = round(b * count); unit = 'ถุง';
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
function numberTraps(q) {
  const traps = [];
  for (const fact of q.givens) {
    const matches = [...fact.matchAll(/[0-9][0-9,]*(?:\.[0-9]+)?/g)];
    const m = matches.reverse().find(t => !/ที่\s*$/.test(fact.slice(0,t.index)));
    if (!m) continue;
    const n = Number(m[0].replaceAll(',', ''));
    const places = m[0].split('.')[1]?.length || 0;
    const scale = 10 ** places;
    const digits = String(Math.round(n * scale));
    const reversed = Number(digits.slice(0,-2) + digits.slice(-2).split('').reverse().join('')) / scale;
    const candidates = [reversed,n+1/scale,n-1/scale,n+1,n+2/scale];
    const alternatives = new Set();
    for (const v of candidates) {
      if(v>=100 || v<=0 || Math.abs(v-n)>Math.max(1,n*.2) || [fmt(q.a),fmt(q.b),fmt(n)].includes(fmt(v))) continue;
      const text = fact.slice(0,m.index)+fmt(v)+fact.slice(m.index+m[0].length);
      if(!q.givens.includes(text)) alternatives.add(text);
    }
    traps.push([...alternatives]);
  }
  return [0,1,2,3].flatMap(i=>traps.map(row=>row[i]).filter(Boolean));
}
function closeFacts(q) {
  const values = [fmt(q.a), fmt(q.b)];
  const swapped = [], near = [];
  for (const fact of q.givens) {
    // Match whole quantities, leaving the identifier คนที่ 1 intact.
    const token = /[0-9][0-9,]*(?:\.[0-9]+)?/g;
    for (const m of fact.matchAll(token)) {
      const prefix = fact.slice(0,m.index);
      if (/ที่\s*$/.test(prefix)) continue;
      const n = Number(m[0].replaceAll(',',''));
      const replace = v => prefix + v + fact.slice(m.index + m[0].length);
      const i = values.indexOf(fmt(n));
      if (i >= 0 && values[1-i] !== values[i]) swapped.push(replace(values[1-i]));
      const step = Number.isInteger(n) ? 1 : m[0].split('.')[1]?.length === 2 ? .01 : .1;
      for (const d of [1,-1,2,-2,3,4,5,6,7,8]) if(n+d*step>0 && n+d*step<100) near.push(replace(fmt(n+d*step)));
    }
  }
  const people = q.givens.map(f=>f.match(/^(.+?)(?:สูง|เตี้ยกว่า|มีเชือก)/)?.[1]);
  if(people[0] && people[1] && people[0]!==people[1]){
    for(let i=0;i<2;i++) swapped.push(q.givens[i].replace(people[i],people[1-i]));
  }
  for(const [a,b] of [['เตี้ยกว่า','สูงกว่า'],['ขาย','ซื้อเพิ่ม'],['รับข้าวสารเพิ่ม','ขายข้าวสาร'],['ตัดเชือกไป','ต่อเชือกเพิ่ม'],['วันแรก','วันที่สอง'],['วันที่สอง','วันแรก'],['เส้นแรก','เส้นที่สอง'],['เส้นที่สอง','เส้นแรก'],['แต่ละถุงหนัก','ทุกถุงหนักรวมกัน'],['หนักเป็น 3 เท่า','หนักกว่า 3 กิโลกรัม']]){
    for(const f of q.givens) if(f.includes(a)) swapped.push(f.replace(a,b));
  }
  return [swapped,near];
}
function closeGoals(q) {
  const [x,y] = q.givens.map(f=>f.split(/สูง|เตี้ยกว่า/)[0]);
  const item = q.problem.includes('ถุงทราย')?'ถุงทราย':q.problem.includes('ผลไม้')?'ผลไม้':q.problem.includes('ปุ๋ย')?'ปุ๋ย':'ข้าวสาร';
  if(q.unit==='เซนติเมตร' && q.problem.includes('สูง')) return [
    'ความสูงของ'+x, 'ความสูงของ'+y,'ความสูงรวมของทั้งสองตัว','ผลต่างของความสูงทั้งสองตัว',
    'ความสูงเฉลี่ยของทั้งสองตัว','ความสูงสองเท่าของ'+x,'ความสูงครึ่งหนึ่งของ'+y,'จำนวนเซนติเมตรที่'+y+' ต้องสูงเพิ่มจึงจะเท่ากับ '+x+' สองเท่า'];
  if(q.unit==='เมตร')return ['ความยาวเชือกเส้นแรก','ความยาวเชือกเส้นที่สอง','ผลต่างความยาวเชือกสองเส้น','ความยาวเฉลี่ยของเชือกสองเส้น','ครึ่งหนึ่งของความยาวเชือกทั้งหมด','ความยาวเชือกที่ตัดไปใช้','ความยาวเชือกก่อนตัด','ความยาวเชือกที่เหลือ','ความยาวเชือกที่ต่อกัน'];
  if(q.unit==='บาท')return q.op==='add'?['เงินออมวันแรก','เงินออมวันที่สอง','ผลต่างของเงินออมสองวัน','เงินออมเฉลี่ยต่อวัน','เงินออมครึ่งหนึ่งของวันแรก','เงินออมสองเท่าของวันที่สอง','เงินที่ต้องออมเพิ่มในวันที่สองให้เท่าวันแรก']:['เงินที่มีก่อนซื้อสมุด','ราคาสมุดที่ซื้อ','เงินที่เหลือครึ่งหนึ่ง','เงินที่ต้องใช้ซื้อสมุดสองเล่มในราคาเดียวกัน','ส่วนต่างระหว่างเงินที่เหลือกับราคาสมุด','เงินเดิมรวมกับราคาสมุด','เงินที่เหลือถ้าซื้อสมุดเพิ่มอีกหนึ่งเล่ม'];
  if(q.problem.includes('ตัวแทน'))return ['น้ำหนักตัวแทนคนที่ 1','น้ำหนักรวมของตัวแทนกับ'+item,'น้ำหนักที่ต่างกันระหว่างตัวแทนกับ'+item+(q.op==='div'?'หนึ่งถุง':''),'ครึ่งหนึ่งของน้ำหนักตัวแทน','น้ำหนักสองเท่าของตัวแทน',...(q.op==='div'?['น้ำหนักถุงทรายหนึ่งถุง','จำนวนถุงทรายที่หนักรวม 1 กิโลกรัม','จำนวนถุงทรายที่หนักเป็นสองเท่าของตัวแทน']:['น้ำหนักกระสอบคิดเป็นกี่เท่าของน้ำหนักตัวแทน','น้ำหนักข้าวสารสองกระสอบที่หนักเท่ากัน','ครึ่งหนึ่งของน้ำหนักกระสอบข้าวสาร'])];
  if(q.unit==='กิโลกรัม' && ['add','sub'].includes(q.op))return ['น้ำหนักข้าวสารที่มีอยู่เดิม','น้ำหนักข้าวสารที่'+(q.op==='add'?'รับเพิ่ม':'ขายไป'),'ครึ่งหนึ่งของข้าวสารเดิม','น้ำหนักข้าวสารที่เหลือหากขายออกอีกครึ่งหนึ่ง','น้ำหนักข้าวสารที่ต้องเพิ่มให้เป็นสองเท่าของเดิม','น้ำหนักข้าวสารเฉลี่ยต่อถุง','จำนวนถุงที่ต้องใช้บรรจุข้าวสาร','น้ำหนักข้าวสารเดิมสองเท่า'];
  if(q.problem.includes('ถุง') && ['ข้าวสาร','ผลไม้','ปุ๋ย'].some(s=>q.problem.includes(s)))return ['น้ำหนัก'+item+'หนึ่งถุง','น้ำหนัก'+item+'สองถุง','น้ำหนัก'+item+'ทั้งหมด','จำนวนถุง'+item+'ที่แบ่งได้','น้ำหนัก'+item+'ครึ่งถุง','น้ำหนัก'+item+'ที่เหลือเมื่อเอาออกหนึ่งถุง','จำนวนถุงเมื่อแบ่งให้แต่ละถุงหนักเป็นสองเท่า','ครึ่งหนึ่งของน้ำหนัก'+item+'ทั้งหมด'];
  return [];
}


export function optionsFor(q, stage, random = Math.random) {
  const answer = calculate(q.op, q.a, q.b);
  let correct, decoys;
  if (stage === 0) {
    correct = q.givens.map(text => ({ text, correct: true }));
    const [swaps,near] = closeFacts(q);
    const numbers = numberTraps(q);
    decoys = [...numbers.slice(0,2),...swaps,...numbers.slice(2),...shuffle(near,random),...q.givens.flatMap(f=>['สองเท่าของข้อมูลนี้ · ','ครึ่งหนึ่งของข้อมูลนี้ · ','สามเท่าของข้อมูลนี้ · ','หนึ่งในสี่ของข้อมูลนี้ · '].map(prefix=>prefix+f))];
  } else if (stage === 1) {
    correct = [{ text: q.ask, correct: true }];
    const values = numberTraps(q);
    const numericGoals = values.slice(0,2).map(f => q.ask+' ถ้า'+f);
    decoys = [...numericGoals,...shuffle(closeGoals(q),random),...q.givens.map(f=>'ค่าที่กำหนดไว้ · '+f),...['สองเท่าของ','ครึ่งหนึ่งของ','สามเท่าของ','หนึ่งในสี่ของ','หนึ่งในสามของ','ร้อยละ 10 ของ','ร้อยละ 75 ของ','ห้าเท่าของ'].map(prefix=>prefix+q.ask)];
  } else {
    correct = [{ text: `${fmt(q.a)} ${OPS[q.op]} ${fmt(q.b)} = ${fmt(answer)} ${q.unit}`, correct: true, op: q.op, value: answer }];
    decoys = [];
    for (const op of Object.keys(OPS)) if (op !== q.op) { const value = calculate(op, q.a, q.b); if (value > 0 && value < 100 && Number.isInteger(value*10) && (q.mode==="decimal" || Number.isInteger(value)) && (op!=="div" || Number.isInteger(q.a/q.b)) && (op!=="mul" || Number.isInteger(q.b) && q.b<=10)) decoys.push({ text: `${fmt(q.a)} ${OPS[op]} ${fmt(q.b)} = ${fmt(value)} ${q.unit}`, op, value }); }
    for (const delta of [1,-1,2,-2,5,-5,3,-3,4,-4,6,-6,8,-8]) { const value = round(answer + delta); if(value<=0 || value>=100)continue; decoys.push({ text: `${fmt(q.a)} ${OPS[q.op]} ${fmt(q.b)} = ${fmt(value)} ${q.unit}`, op: q.op, value }); }
  }
  const texts = new Set(correct.map(c => c.text));
  decoys = decoys.map(c => typeof c === 'string' ? { text: c } : c).filter(c => { if (texts.has(c.text)) return false; texts.add(c.text); return true; });
  return shuffle([...correct, ...(decoys).slice(0, 8 - correct.length)], random).map((c, i) => ({ ...c, id: `tile-${i}`, correct: !!c.correct }));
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

export function standings(teams,target){
  if(!teams.some(t=>t.score>=target)||teams.some(t=>t.turns!==teams[0].turns))return null;
  const rows=teams.map(t=>({...t,avg:t.correct?Math.round(t.ms/t.correct):Infinity}))
    .sort((a,b)=>b.score-a.score||a.avg-b.avg);
  return {rows,champions:rows.filter(t=>t.score===rows[0].score && t.avg===rows[0].avg)};
}

// One shuffled cycle per team, staggered so simultaneous turns cover different operations.
export function createDealer(pool,size,random=Math.random,saved){
  const ops=[...new Set(pool.map(q=>q.op))];
  if(!ops.length)throw Error('Empty question pool');
  const decks=new Map(saved?.decks ?? ops.map(op=>[op,[]]));
  const offsets=saved?.offsets ?? shuffle(Array.from({length:size},(_,i)=>i%ops.length),random);
  let schedule=saved?.schedule??[],last=saved?.last??[];
  const deal=()=>{
    if(!schedule.length){
      const order=shuffle(ops,random);
      if(last.length && order.length>1 && offsets.some((offset,i)=>order[offset]===last[i])){
        // Relabel the previous order with a nonzero shift to avoid repeats at cycle boundaries.
        const shift=1+Math.floor(random()*(ops.length-1));
        last.forEach((op,i)=>{order[offsets[i]]=ops[(ops.indexOf(op)+shift)%ops.length]});
        const used=new Set(offsets.map(k=>order[k]));
        const remaining=shuffle(ops.filter(op=>!used.has(op)),random);
        for(let k=0;k<order.length;k++)if(!offsets.includes(k))order[k]=remaining.pop();
      }
      schedule=order.map((_,j)=>offsets.map(k=>order[(j+k)%ops.length]));
    }
    last=schedule.shift();
    const used=new Set();
    return last.map(op=>{
      const deck=decks.get(op);
      if(!deck.length)deck.push(...shuffle(pool.filter(q=>q.op===op),random));
      const index=deck.findIndex(q=>!used.has(q.id));
      const [q]=deck.splice(Math.max(0,index),1);
      used.add(q.id);
      return q;
    });
  };
  deal.state=()=>({schedule,last,offsets,decks:[...decks]});
  return deal;
}

export function roster(raw=''){
  return raw.split(/[\r\n,]+/).map(name=>name.trim()).filter(Boolean);
}
export function respondent(team){
  return team.members.length ? team.turns % team.members.length : null;
}
export function individualRows(teams){
  return teams.flatMap(team=>team.members.map((name,index)=>{
    const history=team.history.filter(h=>h.seat===index);
    return {name,team:team.name,number:index+1,history,turns:history.length,
      correct:history.filter(h=>h.ok).length};
  }));
}

export function divideClass(names,count,random=Math.random){
  if(![2,3,4].includes(count)||names.length<count)throw RangeError('Invalid team count');
  const groups=Array.from({length:count},()=>[]);
  shuffle(names,random).forEach((name,i)=>groups[i%count].push(name));
  return shuffle(groups,random);
}
