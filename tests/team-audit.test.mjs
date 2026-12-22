import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBank,optionsFor} from '../public/team-game/model.mjs'
import {levelBank} from '../public/team-game/levels.mjs'

const operators={add:'+',sub:'−',mul:'×',div:'÷'}
const tenth=x=>Math.round(x*10)/10
function value(a,b,op){
 const v={add:a+b,sub:a-b,mul:a*b,div:a/b}[op]
 assert(Math.abs(v-tenth(v))<1e-8)
 return tenth(v)
}
test('reconstruct all operations from story quantities and check each tile independently',()=>{
 let count=0
 for(const q of [...makeBank(),...levelBank(2),...levelBank(3)]){
  const text=q.problem
  const nums=[...text.matchAll(/\d+(?:\.\d+)?/g)].map(m=>Number(m[0]))
  const decimalOne=q.mode==='decimal'&&!q.steps;
  const decimalTwo=q.mode==="decimal"&&q.steps?.length===2
  const decimalThree=q.mode==="decimal"&&q.steps?.length===3
  const unit=!q.steps||q.mode==="decimal"?text.split('กี่').at(-1).split('จึง')[0]:text.match(/กี่(กิโลกรัม|เซนติเมตร|เมตร|บาท|ถุง)/)[1]
  const many=nums.length>2
  assert.equal(q.unit,unit)
  const facts=optionsFor(q,0)
  const asks=optionsFor(q,1)
  assert.deepEqual(asks.filter(o=>o.correct).map(o=>o.text),[q.ask])
  assert.equal(facts.filter(o=>o.correct).length,nums.length)
  assert.deepEqual(q.givens.map(t=>Number(t.match(/\d+(?:\.\d+)?/)[0])),nums)
  for(const t of facts.filter(o=>!o.correct)){
   assert(!q.givens.includes(t.text))
   assert.doesNotMatch(t.text,/ซื้อเพิ่มข้าวสาร|ต่อเชือกเพิ่มใช้/)
   if(/สูงน้อยกว่า|เตี้ยกว่า/.test(t.text))assert(Number(t.text.match(/\d+(?:\.\d+)?/)[0])<q.a)
   if(t.text.endsWith(' ถุง'))assert(!/\d\.\d/.test(t.text))
  }
  let ops,units
  if(decimalThree){
    const index=['add','sub','mul','div'].indexOf(q.op)*20+Number(q.id.split('-')[3])
    const [signs,u1,u2,...answers]=tripleKey[index]
    assert.equal(nums.length,4)
    assert(nums.some(n=>!Number.isInteger(n)))
    ops=[...signs].map(s=>({'+':'add','-':'sub','*':'mul','/':'div'})[s])
    units=[u1,u2,unit]
    for(let i=0;i<3;i++)assert.equal(value(i?answers[i-1]:nums[0],nums[i+1],ops[i]),answers[i],q.id)
    assert.equal(ops[2],q.op)
    assert.equal(new Set([...q.goals,q.ask]).size,8,q.id)
  }else if(decimalTwo){
    const index=['add','sub','mul','div'].indexOf(q.op)*20+Number(q.id.split('-')[3])
    const [first,last,midUnit,mid,result]=pairKey[index]
    assert.equal(nums.length,3)
    assert(nums.some(n=>!Number.isInteger(n)))
    assert.equal(value(nums[0],nums[1],first),mid,q.id)
    assert.equal(value(mid,nums[2],last),result,q.id)
    ops=[first,last]
    units=[midUnit,unit]
  }else if(decimalOne){
    ops=[q.id.split('-')[1]];
    assert.equal(nums.length,2);
    const key=[4.5,6.5,13.2,1.4,15,25.5,2.6,2.8,25,4.5,28.7,29.3,22.3,38,13.5,10.2,1.5,22.3,3.2,12.4,2.7,4.5,17.5,2.2,7.4,3.6,1.5,2.2,16.3,5.5,5.6,2.9,25.7,38,4.7,0.7,11.8,8.5,1.5,1.8,4.2,6,26,3.2,16.1,5.4,9.6,45.6,10.5,24,10.8,3.9,3,25.2,36,27.3,5.4,34,14.8,20.8,6,7,8,5,4,3,8,7,6,5,4,3,8,7,6,5,4,3,8,7];
    assert.equal(value(nums[0],nums[1],ops[0]),key[['add','sub','mul','div'].indexOf(ops[0])*20+Number(q.id.split('-')[2])-1],q.id)
  }else if(!many){
    const [,op,id]=q.id.split('-')
    const expected=[32,31,25,38,36,43,34,40,41,26,15,43,24,30,23,35,37,18,35,50,35,17,13,17,23,18,36,23,18,4,28,17,12,16,17,7,15,13,23,15,42,40,12,48,36,14,30,20,42,24,24,40,45,48,35,28,18,48,33,30,6,7,6,8,5,4,6,5,7,3,4,6,8,8,4,3,7,5,6,3]
    ops=[op]
    assert.equal(nums.length,2)
    assert(nums.every(Number.isInteger))
    assert.equal(value(nums[0],nums[1],op),expected[['add','sub','mul','div'].indexOf(op)*20+Number(id)-1],q.id)
    assert.equal(q.op,op)
    assert(q.why.trim().length>0)
    assert.equal(new Set([...q.goals,q.ask]).size,8)
  }else if(unit==='บาท'){
   ops=text.includes('ค่าห่อ')?['sub','add','mul']:['sub','mul']
   units=ops.map(o=>o==='mul'?'บาท':'บาทต่อถุง')
  }else if(unit==='ถุง'){
   ops=text.includes('รับ')?['add','sub','div']:['sub','div']
   units=ops.map(o=>o==='div'?'ถุง':'กิโลกรัม')
  }else{
   ops=['add',...text.includes('ให้เพื่อน')?['sub']:[],text.includes('ตัด')?'sub':'add']
  }
  let a=nums[0]
  const steps=q.steps||[q]
  assert.equal(steps.length,ops.length)
  steps.forEach((s,i)=>{
   count++
   const b=nums[i+1],op=ops[i],u=units?.[i]||unit
   assert.deepEqual([s.a,s.op,s.b,s.unit],[a,op,b,u],q.id)
   const result=value(a,b,op)
   const tiles=optionsFor(s,2)
   assert.equal(new Set(tiles.map(o=>o.value)).size,6,q.id)
   for(const t of tiles){
    assert.equal(t.value,value(t.a,t.b,t.op))
    assert.equal(t.correct,t.value===result)
    assert.equal(t.text,[t.a,operators[t.op],t.b,'=',t.value,u].join(' '))
    if(t.op==='div'||t.op==='mul'){
      const n=t.op==='div'?t.value:t.b
      assert(Number.isInteger(n)&&n>=2&&n<=10)
    }
   }
   a=result
  })
 }
 assert.equal(count,960)
})

// Independent expected intermediate and final values, in original story order.
const pairKey=[
 ['mul','add','ลิตร',6,6.7],
 ['sub','add','ลิตร',15.7,22.1],
 ['add','add','มิลลิเมตร',21.3,26.2],
 ['mul','add','กิโลเมตร',2.4,3.7],
 ['sub','add','กิโลกรัม',8.5,12.1],
 ['div','add','ขวด',8,13],
 ['add','add','องศาเซลเซียส',27.4,29.3],
 ['mul','add','บาท',30,33.5],
 ['sub','add','กิโลกรัม',8.5,13.3],
 ['add','add','กิโลเมตร',4.5,11.4],
 ['mul','add','กิโลกรัม',12.6,22.1],
 ['sub','add','เมตร',1.2,1.9],
 ['div','add','เส้น',7,11],
 ['mul','add','กิโลกรัม',2.4,4],
 ['add','add','นาที',16.3,30.9],
 ['sub','add','บาท',31.5,44],
 ['mul','add','เซนติเมตร',13.8,18],
 ['sub','add','เมตร',14.5,26.1],
 ['div','add','ใบ',6,15],
 ['add','add','กิโลกรัม',0.5,1.1],
 ['add','sub','กิโลกรัม',15.2,3.2],
 ['mul','sub','บาท',38,35.5],
 ['sub','sub','กิโลกรัม',15.9,9],
 ['add','sub','เมตร',2.7,0.2],
 ['div','sub','เหยือก',8,5],
 ['mul','sub','กิโลเมตร',41,24.2],
 ['add','sub','ลิตร',2.7,1.1],
 ['sub','sub','เซนติเมตร',26.4,11.7],
 ['mul','sub','ตัน',21,8.2],
 ['add','sub','บาท',31.5,5],
 ['sub','sub','กิโลเมตร',6.2,3.3],
 ['div','sub','ตัว',8,3],
 ['add','sub','กิโลกรัม',9.9,0.3],
 ['mul','sub','กิโลกรัม',5.6,2.7],
 ['sub','sub','องศาเซลเซียส',28.7,25.9],
 ['add','sub','เมตร',5.9,5.6],
 ['mul','sub','กิโลกรัม',23,1.8],
 ['div','sub','ห่อ',6,2],
 ['sub','sub','เมตร',22.5,13.9],
 ['add','sub','เมตร',2.7,0.6],
 ['add','mul','บาทต่อชิ้น',8,40],
 ['sub','mul','เมตรต่อต้น',2.1,8.4],
 ['mul','mul','ลิตรต่อแพ็ก',1.2,4.8],
 ['add','mul','เมตร',7.5,15],
 ['sub','mul','บาทต่อแท่ง',9.7,38.8],
 ['div','mul','เหยือก',5,30],
 ['add','mul','กิโลกรัมต่อวัน',3.2,22.4],
 ['sub','mul','กิโลกรัมต่อกล่อง',3.2,25.6],
 ['mul','mul','กิโลเมตรต่อวัน',0.8,4],
 ['add','mul','กิโลเมตรต่อเที่ยว',2.5,5],
 ['sub','mul','เมตรต่อลำ',4.9,29.4],
 ['div','mul','ถาด',6,48],
 ['add','mul','ลิตรต่อห้อง',3.8,15.2],
 ['sub','mul','ตันต่อเที่ยว',2.8,14],
 ['mul','mul','กิโลกรัมต่อชุด',0.6,4.2],
 ['add','mul','บาทต่อกล่อง',12.5,37.5],
 ['sub','mul','เมตรต่อผืน',3,15],
 ['div','mul','กลุ่ม',7,28],
 ['add','mul','นาทีต่อชุด',7.5,45],
 ['sub','mul','ลิตรต่อถัง',4.6,32.2],
 ['add','div','กิโลกรัม',4.5,5],
 ['sub','div','ลิตร',4.8,6],
 ['mul','div','กิโลเมตร',5.6,7],
 ['add','div','เมตร',9.6,8],
 ['sub','div','บาท',31.5,7],
 ['mul','div','กิโลกรัม',13.5,5],
 ['add','div','ลิตร',15,6],
 ['sub','div','เมตร',21.6,8],
 ['mul','div','กิโลกรัม',8,4],
 ['add','div','บาท',28.5,3],
 ['sub','div','กิโลกรัม',13.2,6],
 ['mul','div','ลิตร',8.4,7],
 ['add','div','กิโลกรัม',16.5,5],
 ['sub','div','ไร่',15,6],
 ['mul','div','กิโลกรัม',14.4,8],
 ['add','div','เมตร',9.8,7],
 ['sub','div','นาที',40.5,3],
 ['mul','div','ลิตร',18,4],
 ['add','div','กิโลกรัม',4.2,6],
 ['sub','div','กิโลเมตร',10.5,7],
]

// Independent answer key for all three calculations in each story.
const tripleKey=[
 ['*-+','ลิตร','ลิตร',9,6.6,10.4],
 ['-++','บาท','บาท',16.5,24,36],
 ['+*+','กิโลเมตรต่อวัน','กิโลเมตร',4.4,22,28.5],
 ['-*+','กิโลกรัมต่อกล่อง','กิโลกรัม',3.3,16.5,19.1],
 ['+/+','ลิตร','ขวด',3.5,7,11],
 ['*++','บาท','บาท',13.5,26,32],
 ['+-+','องศาเซลเซียส','องศาเซลเซียส',30.4,25.9,27.6],
 ['/*+','ห่อ','บาท',6,30,38.5],
 ['--+','ลิตร','ลิตร',23.9,19.2,28.5],
 ['**+','กิโลกรัมต่อมัด','กิโลกรัม',2.4,12,19.6],
 ['-/+','เมตร','ผืน',12,5,12],
 ['*-+','เมตร','เมตร',12.6,12,14.5],
 ['+*+','กิโลกรัมต่อห้อง','กิโลกรัม',4.7,28.2,33],
 ['+-+','ลิตร','ลิตร',21.4,14.7,25.2],
 ['-*+','บาทต่อคน','บาท',6.5,26,44],
 ['*/+','ลิตร','เหยือก',4.8,6,9],
 ['+++','มิลลิเมตร','มิลลิเมตร',16.5,29.9,34.5],
 ['/-+','ถุง','ถุง',7,4,10],
 ['*++','นาที','นาที',16,20.5,33.3],
 ['--+','กิโลกรัม','กิโลกรัม',16.6,14.9,23.5],
 ['*+-','บาท','บาท',26,38,32.5],
 ['+*-','กิโลกรัมต่อวัน','กิโลกรัม',4.2,25.2,3.5],
 ['-+-','เมตร','เมตร',1.9,2.5,0.3],
 ['*/-','ลิตร','ขวด',10.8,6,2],
 ['+--','ลิตร','ลิตร',14.3,7.5,3.6],
 ['**-','ขีดต่อกล่อง','ขีด',1.2,9.6,6],
 ['-*-','กิโลกรัมต่อตะกร้า','กิโลกรัม',4.5,27,8.4],
 ['/*-','ผืน','บาท',8,48,18.5],
 ['++-','กิโลเมตร','กิโลเมตร',3.9,5.8,0.3],
 ['-/-','กิโลกรัม','กล่อง',3.5,7,5],
 ['*--','เมตร','เมตร',34,18.2,8.5],
 ['+/-','กิโลกรัม','ลัง',9,6,2],
 ['-+-','บาท','บาท',27.5,36,23.5],
 ['+*-','บาทต่อเที่ยว','บาท',9.5,38,31.5],
 ['---','เซนติเมตร','เซนติเมตร',46.5,44.2,26.4],
 ['*+-','เซนติเมตร','เซนติเมตร',28.8,36,4],
 ['/+-','ก้อน','ก้อน',8,14,5],
 ['-*-','นาทีต่อรอบ','นาที',5.3,26.5,18],
 ['+--','ตัน','ตัน',19.5,12,3.1],
 ['**-','ลิตรต่อครั้ง','ลิตร',4,28,11.5],
 ['+-*','บาทต่อจาน','บาทต่อจาน',11.5,10,40],
 ['-+*','กิโลกรัม','กิโลกรัมต่อกล่อง',2.2,2.9,17.4],
 ['+/*','กิโลกรัม','ถาด',3.6,6,42],
 ['*-*','ลิตรต่อครั้ง','ลิตรต่อครั้ง',7.2,6,30],
 ['++*','กิโลเมตร','กิโลเมตรต่อเที่ยว',3.9,4.8,14.4],
 ['-/*','กิโลกรัม','กระปุก',4.8,8,16],
 ['+**','กิโลกรัมต่อมื้อ','กิโลกรัมต่อวัน',0.3,0.9,6.3],
 ['--*','เมตรต่อผืน','เมตรต่อผืน',2.6,2.3,11.5],
 ['*+*','เซนติเมตรต่อแถว','เซนติเมตรต่อแถว',7,7.8,31.2],
 ['/-*','ขวด','ขวด',7,5,40],
 ['+-*','เมตร','เมตร',7.5,7,28],
 ['*/*','ลิตร','ขวด',3.6,6,18],
 ['-**','กิโลกรัมต่อผล','กิโลกรัมต่อครั้ง',0.4,2,12],
 ['/+*','แถบ','แถบ',6,9,45],
 ['-+*','บาทต่อใบ','บาทต่อใบ',6.5,7,42],
 ['*-*','กิโลเมตรต่อวัน','กิโลเมตรต่อวัน',9.2,5.6,39.2],
 ['++*','กิโลกรัมต่อชุด','กิโลกรัมต่อชุด',5.2,5.8,29],
 ['+/*','กิโลกรัม','ตะกร้า',12,6,24],
 ['--*','ตันต่อเที่ยว','ตันต่อเที่ยว',3.8,1.5,12],
 ['*+*','กิโลเมตร','กิโลเมตรต่อวัน',0.6,1.4,7],
 ['+-/','กิโลกรัม','กิโลกรัม',14,10.5,7],
 ['*-/','ลิตร','ลิตร',7.2,4.8,6],
 ['-+/','เมตร','เมตร',9.6,12.8,8],
 ['+*/','ลิตรต่อวัน','ลิตร',2.1,10.5,7],
 ['--/','บาท','บาท',37.5,30,5],
 ['-*/','กิโลกรัมต่อตะกร้า','กิโลกรัม',2.4,7.2,8],
 ['*+/','ตัน','ตัน',14,16.8,7],
 ['++/','กิโลกรัม','กิโลกรัม',6.5,10.8,6],
 ['**/','ขีดต่อกล่อง','ขีด',0.6,4.8,4],
 ['+-/','นาที','นาที',40,35,5],
 ['/*/','ครั้ง','ถ้วย',6,30,10],
 ['*-/','กิโลกรัม','กิโลกรัม',13.5,12,4],
 ['-+/','กิโลกรัม','กิโลกรัม',3.3,4.8,8],
 ['+*/','ลิตรต่อถาด','ลิตร',1.2,7.2,4],
 ['--/','ไร่','ไร่',21.9,16.8,6],
 ['*+/','บาท','บาท',31.5,42,7],
 ['-*/','เมตรต่อท่อน','เมตร',3.6,14.4,8],
 ['++/','กิโลเมตร','กิโลเมตร',4.5,6,5],
 ['/-/','ซอง','ซอง',8,6,2],
 ['+-/','ลิตร','ลิตร',25.2,21,6],
]
