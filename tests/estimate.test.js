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
