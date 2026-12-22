import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBank,optionsFor,upgradeBank,fmt} from '../public/team-game/model.mjs'
test('facts retain owners, quantities and units throughout the 160 problems',()=>{
 const bank=makeBank()
 assert.equal(bank.length,160)
 for(const q of bank){
 const facts=optionsFor(q,0)
 assert.deepEqual(facts.filter(x=>x.correct).map(x=>x.text).sort(),[...q.givens].sort())
 for(const n of [q.a,q.b])assert(q.givens.some(t=>t.includes(' '+fmt(n)+' ')))
 assert.equal(q.givens.join(' ')+' '+q.ask,q.problem)
 }
})
test('replace only unchanged built-in one-step integer stories',()=>{
 const old={id:'integer-add-3',mode:'integer',op:'add',a:14,b:8,unit:'เมตร',
   problem:'นัทมีเชือก 14 เมตร ใบบัวมีเชือก 8 เมตร นำมาต่อกันโดยไม่ซ้อนทับ เชือกยาวรวมกี่เมตร',
   givens:['นัทมีเชือก 14 เมตร','ใบบัวมีเชือก 8 เมตร'],ask:'ความยาวเชือกที่ต่อกัน'}
 const edited={...old,problem:'ครูแก้โจทย์เอง'}
 const fresh=makeBank().find(q=>q.id===old.id)
 assert.deepEqual(upgradeBank([old,edited]),[fresh,edited])
 assert.deepEqual(upgradeBank([fresh]),[fresh])
})
