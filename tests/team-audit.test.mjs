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
  const unit=decimalOne?text.split('กี่').at(-1).split('จึง')[0]:text.match(/กี่(กิโลกรัม|เซนติเมตร|เมตร|บาท|ถุง)/)[1]
  const many=nums.length>2
  assert.equal(q.unit,unit)
  const facts=optionsFor(q,0)
  const asks=optionsFor(q,1)
  if(!decimalOne&&unit==="เซนติเมตร"){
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
  if(decimalOne){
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
