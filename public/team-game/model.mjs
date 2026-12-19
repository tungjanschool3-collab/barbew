export const OPS = { add: '+', sub: '−', mul: '×', div: '÷' };
export const LABELS = { add: 'บวก', sub: 'ลบ', mul: 'คูณ', div: 'หาร' };
export const fmt = n => new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 }).format(n);
const round = n => Math.round(n * 100) / 100;
export const calculate = (op, a, b) => round(op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : a / b);
function originalBank() {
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

function revised(q,i,legacy=false) {
  const decimal=q.mode==='decimal';
  const [a,b]=[fmt(q.a),fmt(q.b)];
  if(q.unit==='เซนติเมตร'&&!legacy){
    const add=q.op==='add';
    const givens=['ต้นกล้าสูง '+a+' เซนติเมตร',(add?'มะลิสูง ':'มะลิเตี้ยกว่าต้นกล้า ')+b+' เซนติเมตร'];
    const problem='ในภาพวาด '+givens.join(' ')+(add?' ต้นกล้ากับมะลิมีความสูงรวมกันกี่เซนติเมตร':' มะลิสูงกี่เซนติเมตร');
    return {...q,problem,givens,ask:add?'ความสูงรวมของต้นกล้ากับมะลิ':'ความสูงของมะลิ'};
  }
  if(q.op==='add'){
    if(q.unit==='เมตร')return {...q,givens:q.problem.match(/\S+มีเชือก [\d.]+ เมตร/g)};
    if(q.unit==='บาท'){
      const name=q.problem.split('ออมเงิน')[0];
      return {...q,givens:[name+'ออมเงินวันแรก '+a+' บาท',name+'ออมเงินวันที่สอง '+b+' บาท']};
    }
    if(q.unit==='กิโลกรัม')return {...q,givens:['ร้านมีข้าวสาร '+a+' กิโลกรัม','ร้านรับข้าวสารเพิ่ม '+b+' กิโลกรัม']};
  }
  if(q.op==='sub'){
    if(q.unit==='เซนติเมตร')return {...q,givens:[q.givens[0],q.problem.split(' เซนติเมตร ')[1]+' เซนติเมตร']};
    if(q.unit==='บาท'){
      const name=q.problem.split('มีเงิน')[0];
      return {...q,givens:[name+'มีเงิน '+a+' บาท',name+'ซื้อสมุด '+b+' บาท']};
    }
    if(q.unit==='เมตร')return {...q,problem:'ปอนด์มีเชือกยาว '+a+' เมตร ตัดไปใช้ '+b+' เมตร ปอนด์เหลือเชือกยาวกี่เมตร',givens:['ปอนด์มีเชือกยาว '+a+' เมตร','ปอนด์ตัดเชือกไปใช้ '+b+' เมตร']};
    if(q.unit==='กิโลกรัม')return {...q,problem:'ร้านมีข้าวสาร '+a+' กิโลกรัม ขายไป '+b+' กิโลกรัม ร้านเหลือข้าวสารกี่กิโลกรัม',givens:['ร้านมีข้าวสาร '+a+' กิโลกรัม','ร้านขายข้าวสาร '+b+' กิโลกรัม']};
  }
  if(q.op==='mul'||q.op==='div'){
    const item=['น้ำตาล','ข้าวสาร','ส้ม','ปุ๋ย','แป้งสาลี'][i%5];
    const groups=3+Math.floor(i/5)+((i%5)%3);
    const weight=decimal?[1.5,2.5,0.5,3.5,1.2][i%5]:legacy?9+i%3:[3,4,5,6].filter(n=>n!==groups)[i%3];
    const perBag=item+'แต่ละถุงหนัก '+fmt(weight)+' กิโลกรัม';
    if(q.op==='mul'){
      const bags='มี'+item+' '+groups+' ถุง';
      return {...q,a:weight,b:groups,problem:bags+' '+perBag+' '+item+'ทั้งหมดหนักกี่กิโลกรัม',givens:[bags,perBag],ask:'น้ำหนัก'+item+'ทั้งหมด'};
    }
    const a=round(weight*groups),total='มี'+item+' '+fmt(a)+' กิโลกรัม';
    return {...q,a,b:weight,problem:total+' แบ่งใส่ถุงให้หมด ถุงละ '+fmt(weight)+' กิโลกรัม จะแบ่งได้กี่ถุง',givens:[total,perBag],ask:'จำนวนถุง'+item+'ที่แบ่งได้'};
  }
  return q;
}
const originals=originalBank();
const updated=originals.map((q,i)=>revised(q,i%20));
export function makeBank(){return structuredClone(updated)}
const signature=q=>JSON.stringify([q.id,q.mode,q.op,q.a,q.b,q.problem,q.givens,q.ask,q.unit]);
const replacements=new Map(originals.map((q,i)=>[signature(q),updated[i]]));
originals.forEach((q,i)=>replacements.set(signature(revised(q,i%20,true)),updated[i]));
export function upgradeBank(saved){
  return saved.map(q=>structuredClone(replacements.get(signature(q))??q));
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
      if (!/สูงน้อยกว่า|เตี้ยกว่า/.test(fact) && !(fact.endsWith(" ถุง") && !Number.isInteger(Number(values[1-i]))) && i >= 0 && values[1-i] !== values[i]) swapped.push(replace(values[1-i]));
      const step = Number.isInteger(n) ? 1 : m[0].split('.')[1]?.length === 2 ? .01 : .1;
      for (const d of [1,-1,2,-2,3,4,5,6,7,8]) if(n+d*step>0 && n+d*step<100) near.push(replace(fmt(n+d*step)));
    }
  }
  const people = q.givens.map(f=>f.match(/^(.+?)(?:สูง|เตี้ยกว่า|มีเชือก)/)?.[1]);
  if(q.op==='add' && people[0] && people[1] && people[0]!==people[1]){
    for(let i=0;i<2;i++) swapped.push(q.givens[i].replace(people[i],people[1-i]));
  }
  for(const [a,b] of [['เตี้ยกว่า','สูงกว่า'],['ขายข้าวสาร','ซื้อข้าวสารเพิ่ม'],['รับข้าวสารเพิ่ม','ขายข้าวสาร'],['ตัดเชือกไปใช้','นำเชือกมาต่อเพิ่ม'],['วันแรก','วันที่สอง'],['วันที่สอง','วันแรก'],['เส้นแรก','เส้นที่สอง'],['เส้นที่สอง','เส้นแรก'],['แต่ละถุงหนัก','ทุกถุงหนักรวมกัน'],['หนักเป็น 3 เท่า','หนักกว่า 3 กิโลกรัม']]){
    for(const f of q.givens) if(f.includes(a)) swapped.push(f.replace(a,b));
  }
  return [swapped,near];
}

function closeGoals(q){
  if(q.steps)return q.goals;
  const [one,two]=q.givens;
  if(q.op==='mul'||q.op==='div'){
    const item=two.split('แต่ละถุง')[0];
    if(!two.includes('แต่ละถุง'))return [];
    const mass='น้ำหนัก'+item;
    return [mass+'ทั้งหมด',q.op==='mul'?'จำนวนถุง'+item+'ทั้งหมด':'จำนวนถุง'+item+'ที่แบ่งได้',mass+'ต่อถุง',mass+'รวม 2 ถุง',mass+'ครึ่งถุง',mass+'ที่เหลือเมื่อนำออก 1 ถุง',mass+'รวม 1 ถุงครึ่ง','ครึ่งหนึ่งของ'+mass+'ทั้งหมด'].filter(t=>t!==q.ask);
  }
  const add=q.op==='add';
  if(add&&q.unit==='เมตร'&&q.givens.every(t=>t.includes('มีเชือก'))){
    const [x,y]=q.givens.map(t=>'ความยาวเชือกของ'+t.split('มีเชือก')[0]);
    return [x,y,'ผลต่างของความยาวเชือกทั้งสองเส้น','ครึ่งหนึ่งของ'+x,'สองเท่าของ'+y,x+' เมื่อตัดออก 1 เมตร',y+' เมื่อต่อเพิ่ม 2 เมตร'];
  }
  if(q.unit==='เซนติเมตร'){
    const x=one.split('สูง')[0],y=two.split(/สูง|เตี้ย/)[0];
    if(x==='ต้นกล้า'&&y==='มะลิ')return ['ความสูงของต้นกล้า','ความสูงของมะลิ','ความสูงรวมของต้นกล้ากับมะลิ','ผลต่างระหว่างความสูงของต้นกล้ากับมะลิ','ความสูงเฉลี่ยของทั้งสองคน','ครึ่งหนึ่งของความสูงของต้นกล้า','2 เท่าของความสูงของมะลิ','2 เท่าของความสูงของต้นกล้า'].filter(t=>t!==q.ask);
    return ['ความสูงของ'+x,'ความสูงของ'+y,'ความสูงรวมของทั้งสองตัว','ผลต่างของความสูงทั้งสองตัว','ความสูงเฉลี่ยของทั้งสองตัว','ความสูงของ'+x+' เมื่อต่อฐานสูง 2 เซนติเมตร','ความสูงของ'+y+' เมื่อต่อฐานสูง 3 เซนติเมตร','ครึ่งหนึ่งของความสูงของ'+x].filter(t=>t!==q.ask);
  }
  const [first,second,total,unit]=q.unit==='เมตร'?
    (add?['ความยาวเชือกเส้นแรก','ความยาวเชือกเส้นที่สอง','ความยาวเชือกที่ต่อกัน','เมตร']:['ความยาวเชือกก่อนตัด','ความยาวเชือกที่ตัดไปใช้','ความยาวเชือกที่เหลือ','เมตร']):
    q.unit==='บาท'?(add?['เงินออมวันแรก','เงินออมวันที่สอง','เงินออมรวมสองวัน','บาท']:['จำนวนเงินก่อนซื้อสมุด','ราคาสมุด','จำนวนเงินที่เหลือ','บาท']):
    ['น้ำหนักข้าวสารเดิม',add?'น้ำหนักข้าวสารที่รับเพิ่ม':'น้ำหนักข้าวสารที่ขายไป',add?'น้ำหนักข้าวสารทั้งหมด':'น้ำหนักข้าวสารที่เหลือ','กิโลกรัม'];
  return [first,second,'ครึ่งหนึ่งของ'+total,'สองเท่าของ'+second,'ครึ่งหนึ่งของ'+first,total+' ถ้า'+first+'เพิ่มขึ้น 2 '+unit,total+' ถ้า'+second+'เพิ่มขึ้น 1 '+unit];
}
export function optionsFor(q, stage, random = Math.random) {
  const answer = calculate(q.op, q.a, q.b);
  let correct, decoys;
  if (stage === 0) {
    correct = q.givens.map(text => ({ text, correct: true }));
    const [swaps,near] = closeFacts(q);
    const numbers = numberTraps(q);
    decoys = [...numbers.slice(0,2),...(q.steps?[]:swaps),...numbers.slice(2),...shuffle(near,random),...q.givens.flatMap(f=>['สองเท่าของข้อมูลนี้ · ','ครึ่งหนึ่งของข้อมูลนี้ · ','สามเท่าของข้อมูลนี้ · ','หนึ่งในสี่ของข้อมูลนี้ · '].map(prefix=>prefix+f))];
  } else if (stage === 1) {
    correct = [{ text: q.ask, correct: true }];
    decoys = [...shuffle(closeGoals(q),random),...q.givens.map(f=>'ค่าที่กำหนดไว้ · '+f),...['สองเท่าของ','ครึ่งหนึ่งของ','สามเท่าของ','หนึ่งในสี่ของ','หนึ่งในสามของ','ร้อยละ 10 ของ','ร้อยละ 75 ของ','ห้าเท่าของ'].map(prefix=>prefix+q.ask)];
  } else {
    const tile=(a,b,op,value)=>({a,b,op,value,text:fmt(a)+' '+OPS[op]+' '+fmt(b)+' = '+fmt(value)+' '+q.unit})
    correct=[{...tile(q.a,q.b,q.op,answer),correct:true}]
    decoys=[]
    // Make wrong models by varying the interpretation or a quantity, never
    // by putting false arithmetic or a different result on an identical bar.
    const used=new Set([answer])
    function offer(a,b,op){
      if(decoys.length>=7)return
      a=round(a);b=round(b)
      if(a<=0||b<=0||a>50||b>50)return
      const value=calculate(op,a,b)
      if(used.has(value)||value<=0||value>50)return
      if(![a,b,value].every(n=>Number.isInteger(n*(q.mode==='integer'?1:10))))return
      if(op==='div'&&(!Number.isInteger(value)||value<2||value>10||round(value*b)!==a))return
      if(op==='mul'&&(!Number.isInteger(b)||b<2||b>10))return
      if((op==='sub'||op==='add')&&Math.min(b,op==='add'?a:value)<.09*(op==='add'?value:a))return
      if(q.unit==='ถุง'&&!Number.isInteger(value))return
      used.add(value)
      decoys.push(tile(a,b,op,value))
    }
    if(q.op==='add'||q.op==='sub')offer(q.a,q.b,q.op==='add'?'sub':'add')
    for(let i=1;i<=50&&decoys.length<7;i++)for(const sign of [1,-1]){
      const delta=i*sign
      if(q.op==='div'){
        const count=answer+delta
        offer(count*q.b,q.b,'div')
        if(count>=2)offer(q.a,round(q.a/count),'div')
      }else{
        const d=delta*(q.mode==='decimal' ? 0.1 : 1)
        offer(q.a,q.b+(q.op==='mul'?delta:d),q.op)
        offer(q.a+d,q.b,q.op)
        if(q.mode==='decimal')offer(q.a+delta,q.b,q.op)
      }
    }
    // A custom teacher question may have quantities outside the standard range.
    for(let n=2;decoys.length<7&&n<=10;n++){
      if(q.op==='div')offer(n,1,'div')
      else if(q.op==='sub')offer(n+2,2,'sub')
      else offer(1,n,q.op)
    }
  }
  const texts = new Set(correct.map(c => c.text));
  decoys = decoys.map(c => typeof c === 'string' ? { text: c } : c).filter(c => { if ([...c.text.matchAll(/[0-9]+(?:\.[0-9]+)?/g)].some(m=>Number(m[0])>50)||texts.has(c.text)) return false; texts.add(c.text); return true; });
  return shuffle([...correct, ...decoys.slice(0, (stage === 2 ? 6 : 8) - correct.length)], random).map((c, i) => ({ ...c, id: `tile-${i}`, correct: !!c.correct }));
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
