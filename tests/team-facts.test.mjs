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
 if(q.op==='add'&&q.unit==='เมตร'&&q.givens.every(t=>t.includes('มีเชือก'))){
 assert.deepEqual(q.givens.join(' '),q.problem.split(' นำมาต่อ')[0])
 assert(facts.every(o=>q.givens.some(f=>f.split(' ')[0]===o.text.split(' ')[0])))
 assert(!optionsFor(q,1).some(o=>/เส้นแรก|เส้นที่สอง/.test(o.text)))
 const old={...q,givens:['เชือกเส้นแรกยาว '+fmt(q.a)+' เมตร','เชือกเส้นที่สองยาว '+fmt(q.b)+' เมตร']}
 if(q.mode==='integer')assert.deepEqual(upgradeBank([old]),[q])
 }
 }
 assert(bank.some(q=>q.givens.some(f=>f.startsWith('ปอนด์มีเชือก '))))
})
