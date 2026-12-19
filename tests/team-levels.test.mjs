import test from 'node:test'
import assert from 'node:assert/strict'
import {levelBank} from '../public/team-game/levels.mjs'
import {makeBank,optionsFor,calculate,assess} from '../public/team-game/model.mjs'
for(const depth of [1,2,3])test('level '+depth+' • all quantities, answers and tiles',()=>{
 const bank=depth===1?makeBank():levelBank(depth)
 assert.equal(new Set(bank.map(q=>q.problem)).size,160)
 for(const q of bank){
  const steps=q.steps||[q]
  assert.equal(steps.length,depth)
  const check=t=>{for(const [s] of t.matchAll(/\d+(?:\.\d+)?/g))assert(+s<=50&&Number.isInteger(+s*10)&&(q.mode==='decimal'||Number.isInteger(+s)),q.id+' '+t)}
  check(q.problem)
  let prev
  for(const [i,s] of steps.entries()){
   if(i)assert.equal(s.a,prev)
   prev=calculate(s.op,s.a,s.b)
   assert(prev>0&&prev<=50)
   if(s.op==='div')assert.equal(Math.round(s.b*prev*10),Math.round(s.a*10))
   for(const stage of i?[2]:[0,1,2]){
    const tiles=optionsFor(stage===2?s:q,stage)
    assert.equal(new Set(tiles.map(t=>t.text)).size,stage===2?6:8,q.id)
    tiles.forEach(t=>check(t.text))
    const correct=tiles.filter(t=>t.correct)
    assert.equal(correct.length,stage?1:depth+1,q.id)
    assert(assess(tiles,correct.map(t=>t.id)).correct)
    if(stage===2)assert.equal(correct[0].value,prev)
   }
  }
 }
})
