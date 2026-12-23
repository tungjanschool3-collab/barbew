import test from 'node:test'
import assert from 'node:assert/strict'
import { practiceSets } from '../src/practice.js'
import { barKeys } from '../server/bar-keys.js'

test('All practice prompts have three teacher-only model steps', () => {
  const expected = [
    [20,240,16,100,138,2400,4,20,23,1600,5460,550,7,10,20,255,702,52,2900,45],
    [7.1,45,3.45,52.5,24.75,742.5,1.05,7.5,12,341.25,2460,209.5,2.05,4,8,123.75,236.4,9.65,1350,10.85]
  ]
  assert.equal(Object.keys(barKeys).length,62)
  practiceSets.forEach((set,k)=>{
    assert.equal(set.length,20)
    set.forEach(({model,question,...rest},i)=>{
      assert.deepEqual(rest,{})
      assert(!question.includes('@'))
      const {lesson}=barKeys[model]
      assert.equal(lesson.length,3)
      assert.equal(lesson.at(-1).result,expected[k][i])
      for(const s of lesson){
        if(!k)assert(Number.isInteger(s.result))
        if(s.mode==='count')assert(Number.isInteger(s.result))
        assert(s.title && s.unit)
      }
    })
  })
})

test('Home key includes measured inputs and fixed answers',()=>{
  assert.equal(barKeys.home3.weight,2)
  assert.equal(barKeys.home4.weight,3)
  const expected=[18,8,null,null,14.75,10,10,8,111,18,9.6,18,297,2.95,35,8,62.75,6,18.5,151.6,8,570]
  expected.forEach((value,i)=>{
    if(value!==null)assert.equal(barKeys[['sugar','ribbon'][i]||'home'+(i+1)].lesson.at(-1).result,value)
  })
})
