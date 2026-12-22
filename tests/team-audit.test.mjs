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
  const unit=decimalOne||decimalTwo?text.split('กี่').at(-1).split('จึง')[0]:text.match(/กี่(กิโลกรัม|เซนติเมตร|เมตร|บาท|ถุง)/)[1]
  const many=nums.length>2
  assert.equal(q.unit,unit)
  const facts=optionsFor(q,0)
  const asks=optionsFor(q,1)
  if(!decimalOne&&!decimalTwo&&unit==="เซนติเมตร"){
    assert.match(text,/ในภาพวาด ต้นกล้าสูง .* มะลิ/)
    assert.doesNotMatch([text,...facts.map(t=>t.text),...asks.map(t=>t.text)].join(" "),/ตุ๊กตา|ทั้งสองตัว|ปอนด์|ใบบัว|นัท|ก้อน/)
  }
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
  if(decimalTwo){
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
   if(text.includes('แต่ละถุงหนัก'))nums.reverse()
   ops=[unit==='ถุง'?'div':text.includes('แต่ละถุงหนัก')?'mul':/เหลือ|สูงน้อยกว่า|เตี้ยกว่า/.test(text)?'sub':'add']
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
