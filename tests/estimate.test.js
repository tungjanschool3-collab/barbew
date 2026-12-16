import test from 'node:test'
import assert from 'node:assert/strict'
import {stories} from '../src/thai.js'
import {estimate} from '../src/estimate.js'
test('Thai feedback on both missions across the story bank',()=>{
 for(const s of stories) for(const m of [0,1]){
   assert.equal(estimate(s,m,m?s.summary:s.reason).total,10)
   for(const bad of ['','12345','วันนี้ฉันเล่นเกมคอมพิวเตอร์สนุกมากเลยนะ','เมฆดำ'.repeat(10)]) assert.equal(estimate(s,m,bad).total,0)
 }
})
test('one fact earns partial credit and leaves actionable feedback',()=>{
 for(const s of stories) for(const m of [0,1]) for(const fact of s.facts){
   const result=estimate(s,m,fact)
   assert.ok(result.total>0 && result.total<10)
   assert.ok(result.tips.length)
 }
 assert.ok(estimate(stories[0],0,'ต้นกล้าเห็นเมฆดำและได้ยินเสียงฟ้าร้อง').total>0)
})
