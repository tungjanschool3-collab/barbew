import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lesson, defaults, validate, checkAnswer } from '../public/stories/lesson-model.mjs';
test('four stories calculate correct decimal results and six teaching steps',()=>{
  for(const [key,result] of Object.entries({add:2,sub:140.8,mul:97.5,div:65})){
    const l=lesson(key);assert.equal(l.result,result);assert.equal(l.steps.length,6);assert.ok(l.equation.includes(String(result)));
  }
});
test('comparison identifies the unknown height, rather than asking for a known difference',()=>{
  const l=lesson('sub');assert.match(l.question,/นัทสูง/);assert.match(l.explanation,/15.5/);assert.equal(l.result+l.b,l.a);
});
test('teacher can change decimals without floating point answer artifacts',()=>{
  assert.equal(lesson('add',{a:.1,b:.2}).result,.3);
  assert.equal(lesson('sub',{a:160.75,b:20.25}).result,140.5);
  assert.equal(lesson('mul',{a:29.5,b:3}).result,88.5);
  assert.equal(lesson('div',{a:48,b:.5}).result,96);
});
test('reject invalid or visually unrepresentable lesson inputs',()=>{
  for(const [key,a,b] of [['sub',15,20],['mul',.5,2.5],['mul',1,11],['div',1.5,.2],['div',5,.1],['add',NaN,2],['add',1,-2],['add',.125,2]])assert.ok(validate(key,a,b));
  for(const [key,v] of Object.entries(defaults))assert.equal(validate(key,v.a,v.b),'');
});
test('answers accept Thai numerals and exact equivalent decimals; reject malformed answers',()=>{
  assert.equal(checkAnswer('๑๔๐.๘๐',140.8),true);assert.equal(checkAnswer(' 140.80 ',140.8),true);
  for(const x of ['', '140.8abc','140,8','141','Infinity','0x8c'])assert.equal(checkAnswer(x,140.8),false);
});

test('lesson plan weights give whole sandbags',()=>{for(const a of [29,32.5,48])assert.equal(lesson('div',{a,b:.5}).result,a*2);assert.ok(validate('div',32.6,.5));assert.match(lesson('mul').problem,/3 เท่าของน้ำหนักตัวแทนคนที่ 1/);assert.match(lesson('div').problem,/ถุงทรายแต่ละถุงหนัก 0.5/);});
