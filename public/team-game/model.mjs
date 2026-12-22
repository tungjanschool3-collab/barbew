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
// Original one-step stories. Teaching reference: https://proj14.ipst.ac.th/p5/p5-math-book1/math-p5b1-050/
const decimalStories = [
  ["เช้าวันเสาร์แพรววิ่งได้ 2.8 กิโลเมตร","ตอนเย็นวิ่งอีก 1.7 กิโลเมตร","วันนั้นแพรววิ่งรวมกี่กิโลเมตร","กิโลเมตร","ระยะทางตอนเช้า","ระยะทางตอนเย็น"],
  ["คุณแม่ซื้อมะม่วง 3.6 กิโลกรัม","ซื้อฝรั่งอีก 2.9 กิโลกรัม","ผลไม้ทั้งสองชนิดหนักรวมกี่กิโลกรัม","กิโลกรัม","น้ำหนักมะม่วง","น้ำหนักฝรั่ง"],
  ["นัทมีเชือก 7.4 เมตร","ใบบัวมีเชือก 5.8 เมตร","นำมาต่อกันโดยไม่ซ้อนทับ จะได้เชือกยาวกี่เมตร","เมตร","ความยาวเชือกของนัท","ความยาวเชือกของใบบัว"],
  ["ขวดใบแรกมีนม 0.8 ลิตร","ขวดอีกใบมีนม 0.6 ลิตร","นมทั้งสองขวดมีปริมาตรรวมกี่ลิตร","ลิตร","ปริมาตรนมขวดแรก","ปริมาตรนมขวดที่สอง"],
  ["สมุดต้นทุนเล่มละ 12.5 บาท","ร้านต้องการกำไรเล่มละ 2.5 บาท","ร้านควรขายสมุดเล่มละกี่บาท","บาท","ต้นทุนสมุด","กำไรต่อเล่ม"],
  ["ต้นทานตะวันสูง 18.7 เซนติเมตร","สัปดาห์นี้สูงขึ้นอีก 6.8 เซนติเมตร","ตอนนี้ต้นทานตะวันสูงกี่เซนติเมตร","เซนติเมตร","ความสูงเดิม","ความสูงที่เพิ่มขึ้น"],
  ["จากบ้านถึงตลาดไกล 1.9 กิโลเมตร","จากตลาดถึงโรงเรียนไกล 0.7 กิโลเมตร","เดินจากบ้านผ่านตลาดไปโรงเรียนเป็นระยะทางกี่กิโลเมตร","กิโลเมตร","ระยะจากบ้านถึงตลาด","ระยะจากตลาดถึงโรงเรียน"],
  ["ช่างใช้ผ้าเย็บเสื้อ 1.6 เมตร","ใช้เย็บกระโปรงอีก 1.2 เมตร","ช่างใช้ผ้ารวมกี่เมตร","เมตร","ผ้าที่ใช้เย็บเสื้อ","ผ้าที่ใช้เย็บกระโปรง"],
  ["ถังมีน้ำอยู่ 16.4 ลิตร","ต้องเติมอีก 8.6 ลิตรจึงจะเต็ม","ถังใบนี้จุน้ำกี่ลิตร","ลิตร","ปริมาตรน้ำเดิม","ปริมาตรน้ำที่ต้องเติม"],
  ["ลูกแมวหนัก 1.8 กิโลกรัม","ลูกสุนัขหนักกว่าลูกแมว 2.7 กิโลกรัม","ลูกสุนัขหนักกี่กิโลกรัม","กิโลกรัม","น้ำหนักลูกแมว","น้ำหนักที่ต่างกัน"],
  ["มีนใช้เวลาว่ายน้ำ 24.9 วินาที","พลอยใช้เวลามากกว่ามีน 3.8 วินาที","พลอยใช้เวลาว่ายน้ำกี่วินาที","วินาที","เวลาของมีน","เวลาที่ต่างกัน"],
  ["ตอนเช้าอุณหภูมิ 23.6 องศาเซลเซียส","ตอนบ่ายอุณหภูมิสูงขึ้น 5.7 องศาเซลเซียส","ตอนบ่ายอุณหภูมิกี่องศาเซลเซียส","องศาเซลเซียส","อุณหภูมิตอนเช้า","อุณหภูมิที่เพิ่มขึ้น"],
  ["ชาวสวนขายลำไยไป 12.8 กิโลกรัม","ยังเหลือลำไย 9.5 กิโลกรัม","ก่อนขายมีลำไยกี่กิโลกรัม","กิโลกรัม","น้ำหนักลำไยที่ขาย","น้ำหนักลำไยที่เหลือ"],
  ["ออมมีเงิน 28.5 บาท","ยังขาดอีก 9.5 บาทจึงจะซื้อหนังสือได้พอดี","หนังสือราคากี่บาท","บาท","เงินที่ออมมี","เงินที่ยังขาด"],
  ["เรือแล่นไปแล้ว 8.6 กิโลเมตร","ยังต้องแล่นอีก 4.9 กิโลเมตรจึงถึงเกาะ","เส้นทางนี้ยาวกี่กิโลเมตร","กิโลเมตร","ระยะทางที่แล่นแล้ว","ระยะที่เหลือ"],
  ["ช่างตัดลวดไปใช้ 3.7 เมตร","เหลือลวดอีก 6.5 เมตร","เดิมลวดยาวกี่เมตร","เมตร","ความยาวลวดที่ตัด","ความยาวลวดที่เหลือ"],
  ["ขวดเปล่าหนัก 0.3 กิโลกรัม","น้ำผึ้งที่บรรจุในขวดหนัก 1.2 กิโลกรัม","ขวดพร้อมน้ำผึ้งหนักกี่กิโลกรัม","กิโลกรัม","น้ำหนักขวดเปล่า","น้ำหนักน้ำผึ้ง"],
  ["วันจันทร์ฝนตกวัดได้ 13.4 มิลลิเมตร","วันอังคารวัดได้ 8.9 มิลลิเมตร","ปริมาณฝนรวมสองวันกี่มิลลิเมตร","มิลลิเมตร","ปริมาณฝนวันจันทร์","ปริมาณฝนวันอังคาร"],
  ["ไม้กระดานส่วนที่พ้นน้ำยาว 2.3 เมตร","ส่วนที่จมน้ำยาว 0.9 เมตร","ไม้กระดานทั้งแผ่นยาวกี่เมตร","เมตร","ความยาวส่วนที่พ้นน้ำ","ความยาวส่วนที่จมน้ำ"],
  ["ครัวโรงเรียนใช้น้ำมันไป 4.6 ลิตร","เหลืออยู่ในปี๊บ 7.8 ลิตร","ก่อนใช้มีน้ำมันกี่ลิตร","ลิตร","น้ำมันที่ใช้ไป","น้ำมันที่เหลือ"],
  ["กระติกมีน้ำ 3.5 ลิตร","เทใส่แก้วไป 0.8 ลิตร","เหลือน้ำในกระติกกี่ลิตร","ลิตร","ปริมาตรน้ำเดิม","น้ำที่เทออก"],
  ["ทางเดินยาว 12.4 กิโลเมตร","ต้นเดินไปแล้ว 7.9 กิโลเมตร","ต้นต้องเดินอีกกี่กิโลเมตรจึงจะสุดทาง","กิโลเมตร","ระยะทางทั้งหมด","ระยะที่เดินแล้ว"],
  ["นิดมีเงิน 50 บาท","ซื้ออาหารเช้า 32.5 บาท","นิดเหลือเงินกี่บาท","บาท","เงินก่อนซื้ออาหาร","ราคาอาหารเช้า"],
  ["รวมกล่องกับขนมหนัก 2.6 กิโลกรัม","กล่องเปล่าหนัก 0.4 กิโลกรัม","ขนมอย่างเดียวหนักกี่กิโลกรัม","กิโลกรัม","น้ำหนักรวมกล่อง","น้ำหนักกล่องเปล่า"],
  ["ดินสอใหม่ยาว 17.2 เซนติเมตร","เมื่อใช้ไปแล้วเหลือยาว 9.8 เซนติเมตร","ดินสอสั้นลงกี่เซนติเมตร","เซนติเมตร","ความยาวดินสอใหม่","ความยาวหลังใช้"],
  ["ต้นไผ่สูง 6.3 เมตร","ต้นมะนาวสูง 2.7 เมตร","ต้นไผ่สูงกว่าต้นมะนาวกี่เมตร","เมตร","ความสูงต้นไผ่","ความสูงต้นมะนาว"],
  ["ตะกร้าแรกใส่มะเขือเทศ 8.4 กิโลกรัม","ตะกร้าที่สองใส่มะเขือเทศ 6.9 กิโลกรัม","ตะกร้าที่สองมีมะเขือเทศน้อยกว่าตะกร้าแรกกี่กิโลกรัม","กิโลกรัม","น้ำหนักในตะกร้าแรก","น้ำหนักในตะกร้าที่สอง"],
  ["สถิติเดิมของก้องคือ 18.6 วินาที","ครั้งนี้วิ่งระยะเดิมใช้เวลา 16.4 วินาที","ก้องใช้เวลาน้อยลงกี่วินาที","วินาที","เวลาเดิม","เวลาครั้งนี้"],
  ["ถังน้ำจุ 35 ลิตร","มีน้ำอยู่แล้ว 18.7 ลิตร","ต้องเติมน้ำอีกกี่ลิตรจึงจะเต็มถัง","ลิตร","ความจุถัง","น้ำที่มีอยู่"],
  ["ร้านตั้งราคาปากกาไว้ 25 บาท","ขายจริงด้ามละ 19.5 บาท","ร้านลดราคาปากกาด้ามละกี่บาท","บาท","ราคาป้าย","ราคาขายจริง"],
  ["แม่มีผ้า 9.2 เมตร","ตัดเย็บผ้าปูโต๊ะไป 3.6 เมตร","แม่เหลือผ้ากี่เมตร","เมตร","ความยาวผ้าเดิม","ความยาวผ้าที่ใช้"],
  ["ระยะทางจากบ้านถึงโรงเรียน 4.8 กิโลเมตร","เส้นทางไปห้องสมุดสั้นกว่านั้น 1.9 กิโลเมตร","จากบ้านถึงห้องสมุดไกลกี่กิโลเมตร","กิโลเมตร","ระยะทางไปโรงเรียน","ระยะทางที่สั้นกว่า"],
  ["อุณหภูมิตอนเที่ยง 32.4 องศาเซลเซียส","หลังฝนตกอุณหภูมิลดลง 6.7 องศาเซลเซียส","หลังฝนตกอุณหภูมิกี่องศาเซลเซียส","องศาเซลเซียส","อุณหภูมิตอนเที่ยง","อุณหภูมิที่ลดลง"],
  ["เย็นนี้ฟ้าออมเงินได้รวม 46.5 บาท","วันนี้ฟ้าเพิ่งออมเพิ่ม 8.5 บาท","ก่อนออมเพิ่มฟ้ามีเงินกี่บาท","บาท","เงินออมตอนเย็น","เงินที่เพิ่มวันนี้"],
  ["ป้าซื้อข้าวกล้องและข้าวเหนียวรวม 12.5 กิโลกรัม","เป็นข้าวกล้อง 7.8 กิโลกรัม","ป้าซื้อข้าวเหนียวกี่กิโลกรัม","กิโลกรัม","น้ำหนักข้าวทั้งหมด","น้ำหนักข้าวกล้อง"],
  ["สระเด็กมีน้ำลึก 0.9 เมตร","ระดับน้ำลดลง 0.2 เมตร","ขณะนี้น้ำลึกกี่เมตร","เมตร","ความลึกเดิม","ระดับน้ำที่ลดลง"],
  ["สนามรูปสี่เหลี่ยมผืนผ้ายาว 28.3 เมตร","กว้าง 16.5 เมตร","ด้านยาวยาวกว่าด้านกว้างกี่เมตร","เมตร","ความยาวสนาม","ความกว้างสนาม"],
  ["รถมีน้ำมันก่อนออกเดินทาง 24.1 ลิตร","เมื่อถึงที่หมายเหลือน้ำมัน 15.6 ลิตร","รถใช้น้ำมันไปกี่ลิตร","ลิตร","น้ำมันก่อนออกเดินทาง","น้ำมันเมื่อถึงที่หมาย"],
  ["น้ำผลไม้ผสมมีปริมาตร 5.2 ลิตร","เป็นน้ำส้ม 3.7 ลิตร ที่เหลือเป็นน้ำแครอต","มีน้ำแครอตกี่ลิตร","ลิตร","ปริมาตรน้ำผสม","ปริมาตรน้ำส้ม"],
  ["ปลาช่อนหนัก 3.4 กิโลกรัม","หนักกว่าปลานิล 1.6 กิโลกรัม","ปลานิลหนักกี่กิโลกรัม","กิโลกรัม","น้ำหนักปลาช่อน","น้ำหนักที่ต่างกัน"],
  ["น้ำผลไม้ขวดละ 0.7 ลิตร","ครูซื้อมา 6 ขวด","ครูได้น้ำผลไม้ทั้งหมดกี่ลิตร","ลิตร","น้ำผลไม้ต่อขวด","จำนวนขวด"],
  ["ช่างใช้ไม้ทำชั้นวางของชั้นละ 1.2 เมตร","ทำทั้งหมด 5 ชั้น","ช่างใช้ไม้รวมกี่เมตร","เมตร","ไม้ที่ใช้ต่อชั้น","จำนวนชั้น"],
  ["ขนมปังชิ้นละ 6.5 บาท","แพรซื้อ 4 ชิ้น","แพรต้องจ่ายกี่บาท","บาท","ราคาต่อชิ้น","จำนวนชิ้น"],
  ["สนามวิ่งรอบละ 0.4 กิโลเมตร","วินวิ่งครบ 8 รอบ","วินวิ่งได้ระยะทางรวมกี่กิโลเมตร","กิโลเมตร","ระยะทางต่อรอบ","จำนวนรอบ"],
  ["กล่องพัสดุแต่ละกล่องหนัก 2.3 กิโลกรัม","ร้านส่งพัสดุ 7 กล่อง","พัสดุทั้งหมดหนักกี่กิโลกรัม","กิโลกรัม","น้ำหนักต่อกล่อง","จำนวนกล่อง"],
  ["แม่ค้าใช้แป้งทำขนมครั้งละ 1.8 กิโลกรัม","วันนี้ทำขนม 3 ครั้ง","วันนี้ใช้แป้งทั้งหมดกี่กิโลกรัม","กิโลกรัม","แป้งที่ใช้ต่อครั้ง","จำนวนครั้ง"],
  ["หนังสือแต่ละเล่มหนา 1.6 เซนติเมตร","วางซ้อนกัน 6 เล่ม","กองหนังสือสูงกี่เซนติเมตร","เซนติเมตร","ความหนาต่อเล่ม","จำนวนเล่ม"],
  ["รถส่งของแล่นเที่ยวละ 5.7 กิโลเมตร","วันนี้แล่น 8 เที่ยว","วันนี้รถแล่นรวมกี่กิโลเมตร","กิโลเมตร","ระยะทางต่อเที่ยว","จำนวนเที่ยว"],
  ["แก้วตาฝึกดนตรีวันละ 1.5 ชั่วโมง","ฝึกติดต่อกัน 7 วัน","แก้วตาฝึกดนตรีรวมกี่ชั่วโมง","ชั่วโมง","เวลาฝึกต่อวัน","จำนวนวัน"],
  ["กล้าไม้แต่ละแปลงใช้น้ำวันละ 4.8 ลิตร","โรงเรียนมี 5 แปลง","ต้องใช้น้ำรดกล้าไม้วันละกี่ลิตร","ลิตร","น้ำที่ใช้ต่อแปลง","จำนวนแปลง"],
  ["เชือกเส้นสั้นยาว 2.7 เมตร","เส้นยาวมีความยาวเป็น 4 เท่าของเส้นสั้น","เชือกเส้นยาวยาวกี่เมตร","เมตร","ความยาวเส้นสั้น","จำนวนเท่าของความยาว"],
  ["ลูกแมวหนัก 1.3 กิโลกรัม","แม่แมวหนักเป็น 3 เท่าของลูกแมว","แม่แมวหนักกี่กิโลกรัม","กิโลกรัม","น้ำหนักลูกแมว","จำนวนเท่าของน้ำหนัก"],
  ["ขวดเล็กจุ 0.6 ลิตร","ขวดใหญ่จุเป็น 5 เท่าของขวดเล็ก","ขวดใหญ่จุกี่ลิตร","ลิตร","ความจุขวดเล็ก","จำนวนเท่าของความจุ"],
  ["ภาพต้นฉบับกว้าง 4.2 เซนติเมตร","ขยายความกว้างเป็น 6 เท่าของเดิม","ภาพใหม่กว้างกี่เซนติเมตร","เซนติเมตร","ความกว้างเดิม","จำนวนเท่าที่ขยาย"],
  ["พ่อค้าขายไข่ฟองละ 4.5 บาท","ลูกค้าซื้อ 8 ฟอง","ลูกค้าต้องจ่ายเงินกี่บาท","บาท","ราคาไข่ต่อฟอง","จำนวนไข่"],
  ["สวนเก็บสตรอว์เบอร์รีได้แปลงละ 3.9 กิโลกรัม","เก็บผลผลิตจาก 7 แปลง","ได้สตรอว์เบอร์รีรวมกี่กิโลกรัม","กิโลกรัม","ผลผลิตต่อแปลง","จำนวนแปลง"],
  ["ผ้ากันเปื้อนแต่ละตัวใช้ผ้า 0.9 เมตร","นักเรียนเย็บ 6 ตัว","ต้องใช้ผ้ารวมกี่เมตร","เมตร","ผ้าที่ใช้ต่อตัว","จำนวนตัว"],
  ["รถไฟจำลองแต่ละตู้ยาว 6.8 เซนติเมตร","นำมาต่อชิดกัน 5 ตู้","ขบวนรถไฟจำลองยาวกี่เซนติเมตร","เซนติเมตร","ความยาวต่อตู้","จำนวนตู้"],
  ["ก๊อกน้ำปล่อยน้ำได้นาทีละ 3.7 ลิตร","เปิดก๊อกนาน 4 นาที","ได้น้ำทั้งหมดกี่ลิตร","ลิตร","ปริมาตรน้ำต่อนาที","จำนวนนาที"],
  ["กระเบื้องแต่ละแผ่นหนัก 2.6 กิโลกรัม","ในกล่องมีกระเบื้อง 8 แผ่น","กระเบื้องในกล่องหนักรวมกี่กิโลกรัม","กิโลกรัม","น้ำหนักต่อแผ่น","จำนวนแผ่น"],
  ["มีน้ำส้ม 3.6 ลิตร","เทใส่แก้ว แก้วละ 0.6 ลิตร","เทได้เต็มกี่แก้ว","แก้ว","ปริมาตรน้ำส้มทั้งหมด","ปริมาตรต่อแก้ว"],
  ["ช่างมีสายไฟ 8.4 เมตร","ตัดเป็นเส้นยาวเส้นละ 1.2 เมตร","ตัดได้กี่เส้น","เส้น","ความยาวสายไฟทั้งหมด","ความยาวต่อเส้น"],
  ["ครูมีดินน้ำมัน 2.4 กิโลกรัม","แบ่งให้กลุ่มละ 0.3 กิโลกรัม","แบ่งได้กี่กลุ่ม","กลุ่ม","น้ำหนักดินน้ำมันทั้งหมด","น้ำหนักต่อกลุ่ม"],
  ["กำหนดระยะวิ่งรวม 7.5 กิโลเมตร","แต่ละรอบยาว 1.5 กิโลเมตร","ต้องวิ่งกี่รอบจึงครบระยะทาง","รอบ","ระยะทางทั้งหมด","ระยะทางต่อรอบ"],
  ["แม่มีถั่วเขียว 4.8 กิโลกรัม","บรรจุถุงละ 1.2 กิโลกรัม","บรรจุได้กี่ถุง","ถุง","น้ำหนักถั่วทั้งหมด","น้ำหนักต่อถุง"],
  ["มีสีทาบ้าน 6.9 ลิตร","ทาผนังแต่ละด้านใช้สี 2.3 ลิตร","ทาผนังได้กี่ด้าน","ด้าน","ปริมาตรสีทั้งหมด","สีที่ใช้ต่อด้าน"],
  ["เชือกป่านยาว 5.6 เมตร","ทำหูหิ้วกระเป๋าใช้เชือกใบละ 0.7 เมตร","ทำหูหิ้วให้กระเป๋าได้กี่ใบ","ใบ","ความยาวเชือกทั้งหมด","เชือกที่ใช้ต่อใบ"],
  ["พ่อมีเงิน 31.5 บาท","ขนมครกชุดละ 4.5 บาท","พ่อซื้อขนมครกได้กี่ชุด","ชุด","จำนวนเงินที่มี","ราคาต่อชุด"],
  ["ร้านมีน้ำดื่ม 9.6 ลิตร","บรรจุขวดละ 1.6 ลิตร","บรรจุได้กี่ขวด","ขวด","น้ำดื่มทั้งหมด","น้ำดื่มต่อขวด"],
  ["แม่มีผ้าฝ้าย 11.5 เมตร","เย็บชุดละ 2.3 เมตร","แม่เย็บได้กี่ชุด","ชุด","ความยาวผ้าทั้งหมด","ผ้าที่ใช้ต่อชุด"],
  ["สวนเก็บส้มได้ 16.8 กิโลกรัม","จัดใส่ตะกร้าละ 4.2 กิโลกรัม","จัดได้กี่ตะกร้า","ตะกร้า","น้ำหนักส้มทั้งหมด","น้ำหนักต่อตะกร้า"],
  ["มีนมสด 1.5 ลิตร","ทำไอศกรีมใช้นมครั้งละ 0.5 ลิตร","ทำไอศกรีมได้กี่ครั้ง","ครั้ง","ปริมาตรนมทั้งหมด","นมที่ใช้ต่อครั้ง"],
  ["กานต์เก็บเงินได้ 26.4 บาท","เก็บเงินวันละ 3.3 บาท","กานต์ใช้เวลากี่วัน","วัน","เงินออมทั้งหมด","เงินออมต่อวัน"],
  ["ถังน้ำมีน้ำ 18.9 ลิตร","รดแปลงผักแปลงละ 2.7 ลิตร","รดน้ำได้กี่แปลง","แปลง","ปริมาตรน้ำในถัง","น้ำที่ใช้ต่อแปลง"],
  ["นุ่นมีลูกปัดเรียงชิดกันยาว 4.2 เซนติเมตร","ลูกปัดแต่ละเม็ดกว้าง 0.7 เซนติเมตร","มีลูกปัดกี่เม็ด","เม็ด","ความยาวลูกปัดรวม","ความกว้างต่อเม็ด"],
  ["ชาวสวนมีปุ๋ย 13.5 กิโลกรัม","ใส่ต้นไม้ต้นละ 2.7 กิโลกรัม","ใส่ปุ๋ยได้กี่ต้น","ต้น","น้ำหนักปุ๋ยทั้งหมด","ปุ๋ยที่ใช้ต่อต้น"],
  ["ร้านมีน้ำผึ้ง 3.2 กิโลกรัม","บรรจุกระปุกละ 0.8 กิโลกรัม","บรรจุได้กี่กระปุก","กระปุก","น้ำหนักน้ำผึ้งทั้งหมด","น้ำหนักต่อกระปุก"],
  ["ทีมเดินป่าเดินได้ 10.8 กิโลเมตร","เดินด้วยอัตราเร็วชั่วโมงละ 3.6 กิโลเมตร","ใช้เวลาเดินกี่ชั่วโมง","ชั่วโมง","ระยะทางที่เดินทั้งหมด","ระยะทางต่อชั่วโมง"],
  ["มีแป้งขนมปัง 6.4 กิโลกรัม","อบขนมปังแต่ละถาดใช้แป้ง 0.8 กิโลกรัม","อบขนมปังได้กี่ถาด","ถาด","แป้งทั้งหมด","แป้งที่ใช้ต่อถาด"],
  ["เรือแล่นได้ระยะทาง 24.5 กิโลเมตร","แต่ละเที่ยวแล่นไกล 3.5 กิโลเมตร","เรือแล่นทั้งหมดกี่เที่ยว","เที่ยว","ระยะทางรวม","ระยะทางต่อเที่ยว"]
];

function decimalQuestion(q,index){
  const [first,second,ask,unit,x,y]=decimalStories[index];
  const a=Number(first.match(/[0-9.]+/)[0]),b=Number(second.match(/[0-9.]+/)[0]);
  const why={
    add:'นำ'+x+'มาบวกกับ'+y,
    sub:'นำ'+x+'ลบด้วย'+y,
    mul:'นำ'+x+'คูณด้วย'+y,
    div:'นำ'+x+'หารด้วย'+y+' เพื่อหาจำนวนส่วนที่เท่ากัน'
  }[q.op];
  const goals=[x,y,'ครึ่งหนึ่งของ'+x,'2 เท่าของ'+x,'3 เท่าของ'+y,'ครึ่งหนึ่งของ'+y,'2 เท่าของ'+y];
  return {...q,a,b,unit,givens:[first,second],problem:[first,second,ask].join(' '),ask,why,goals};
}
const previous=originals.map((q,i)=>revised(q,i%20));
const updated=previous.map((q,i)=>q.mode==='decimal'?decimalQuestion(q,i-80):q);

export function makeBank(){return structuredClone(updated)}
const signature=q=>JSON.stringify([q.id,q.mode,q.op,q.a,q.b,q.problem,q.givens,q.ask,q.unit]);
const replacements=new Map(originals.map((q,i)=>[signature(q),updated[i]]));
originals.forEach((q,i)=>replacements.set(signature(revised(q,i%20,true)),updated[i]));
previous.forEach((q,i)=>{if(q.mode==='decimal')replacements.set(signature(q),updated[i])});
export function upgradeBank(saved){
  return saved.map(q=>structuredClone((q.steps||q.why||q.goals?.length)?q:(replacements.get(signature(q))??q)));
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
      if (!(q.mode==='decimal' && q.op==='mul' && n===q.b) && !/สูงน้อยกว่า|เตี้ยกว่า/.test(fact) && !(fact.endsWith(" ถุง") && !Number.isInteger(Number(values[1-i]))) && i >= 0 && values[1-i] !== values[i]) swapped.push(replace(values[1-i]));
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
  if(q.steps||q.goals?.length)return q.goals;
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
