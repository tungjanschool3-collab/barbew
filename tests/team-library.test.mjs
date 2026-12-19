import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,restoreBank,importRows,exportRows,depthOf,check,answerLine} from '../public/team-game/library.mjs'
import {makeBank,optionsFor,calculate,assess} from '../public/team-game/model.mjs'
const bank=defaults()
test('480 questions: migrate, export, reimport, play every stage and solution',()=>{
 const file=exportRows(bank),copy=importRows(file)
 assert.equal(exportRows(restoreBank(makeBank())),file)
 assert.equal(exportRows(copy),file)
 for(const n of [1,2,3])assert.equal(copy.filter(q=>depthOf(q)===n).length,160)
 for(const [i,q] of copy.entries()){
   assert.equal(check(q),'')
   assert.equal(answerLine(q),answerLine(bank[i]))
   const steps=q.steps||[q]
   for(const [j,s] of steps.entries()){
     if(j){const prev=steps[j-1];assert.equal(s.a,calculate(prev.op,prev.a,prev.b))}
   }
   for(const [stage,item] of [[0,q],[1,q],...steps.map(s=>[2,s])]){
     const tiles=optionsFor(item,stage)
     assert.equal(tiles.length,stage===2?6:8)
     const ids=tiles.filter(t=>t.correct).map(t=>t.id)
     assert.equal(ids.length,stage===0?q.givens.length:1)
     assert.ok(assess(tiles,ids,[]).correct)
   }
 }
})
test('CSV escaping, duplicates, invalid calculations and deleted items',()=>{
 const q={...bank.at(-1),problem:'ทดสอบ "ก,ข"\nข้อความ'}
 assert.equal(importRows(exportRows([q]))[0].problem,q.problem)
 assert.throws(()=>importRows(exportRows([q,q])))
 assert.throws(()=>importRows(exportRows([{...q,b:0}])))
 assert.equal(restoreBank({version:2,questions:bank.slice(1)}).length,479)
})
