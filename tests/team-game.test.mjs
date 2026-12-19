import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBank, validateQuestion, optionsFor, assess, earnPoint, calculate } from '../public/team-game/model.mjs';
const bank = makeBank();
test('2–3 step games keep 8 prompts and 8 facts, with 6 options per calculation',async()=>{
  const {levelBank}=await import('../public/team-game/levels.mjs');
  for(const depth of [2,3]) for(const q of levelBank(depth)){
    for(const stage of [0,1])assert.equal(optionsFor(q,stage).length,8,q.id);
    for(const part of q.steps){
      const tiles=optionsFor(part,2);
      assert.equal(tiles.length,6,q.id);
      assert.equal(new Set(tiles.map(t=>t.text)).size,6,q.id);
      assert.equal(tiles.filter(t=>t.correct).length,1,q.id);
    }
  }
});
test('160 valid one-step questions: 20 per operation in each number mode', () => {
  assert.equal(bank.length, 160); assert.equal(new Set(bank.map(q => q.id)).size, 160);
  assert.equal(new Set(bank.map(q => q.problem)).size, 160);
  for (const mode of ['integer','decimal']) for (const op of ['add','sub','mul','div']) assert.equal(bank.filter(q => q.mode === mode && q.op === op).length, 20);
  for (const q of bank) assert.equal(validateQuestion(q), '', q.id);
  assert.equal(calculate('add',154.25,124.3),278.55);
});
test('every question has eight ask/fact tiles and six answer tiles and exactly the required correct selections', () => {
  for (const q of bank) for (let stage=0;stage<3;stage++) {
    const options = optionsFor(q,stage), correct = options.filter(o => o.correct).map(o => o.id);
    assert.equal(options.length,stage===2?6:8,q.id); assert.equal(new Set(options.map(o=>o.text)).size,options.length);
    assert.equal(correct.length, stage===0?q.givens.length:1);
    assert.equal(assess(options,correct).correct,true);
    assert.equal(assess(options,[]).correct,false);
    const wrong = options.find(o=>!o.correct);
    const result = assess(options,[...correct,wrong.id]);
    assert.equal(result.correct,false);assert.equal(result.remove,wrong.id);
    assert.ok(!options.find(o=>o.id===result.remove).correct);
    if(stage===0)assert.equal(assess(options,correct.slice(1)).correct,false);
  }
});
test('wrong attempts never remove a correct tile, including incomplete multi-selections',()=>{
  const options=optionsFor(bank[0],0), selected=options.filter(o=>o.correct).slice(0,1).map(o=>o.id), removed=[];
  for(let i=0;i<6;i++){const r=assess(options,selected,removed);assert.ok(r.remove);assert.ok(!options.find(o=>o.id===r.remove).correct);removed.push(r.remove);}
  assert.equal(new Set(removed).size,6);assert.equal(assess(options,selected,removed).remove,null);
});
test('only the active team gains one point; selected target decides the winner',()=>{
  for(const size of [2,3,4]) for(const target of [1,3,7,20]){
    const teams=Array.from({length:size},()=>({score:0}));teams[size-1].score=target-1;
    const result=earnPoint(teams,size-1,target);assert.equal(result.winner,size-1);assert.equal(result.teams[size-1].score,target);
    assert.equal(teams[size-1].score,target-1);assert.ok(result.teams.slice(0,-1).every(t=>t.score===0));
  }
  assert.equal(earnPoint([{score:0},{score:0}],0,3).winner,null);
});
test('teacher input rejects invalid arithmetic and malformed imported records',()=>{
  const q=bank[0];
  for(const change of [{b:0},{a:NaN},{a:-1},{givens:['one']},{givens:['same','same']},{ask:''},{op:'bad'},{mode:'bad'},{a:1.5},{op:'sub',a:1,b:2},{op:'div',a:1,b:3}])assert.ok(validateQuestion({...q,...change}));
  assert.equal(validateQuestion({...q,mode:'decimal',op:'div',a:32.5,b:.5}), '');
});

test('rope distractors swap measurements and include nearby decimals',()=>{
 const q=bank.find(q=>q.id==='decimal-add-3');
 const choices=optionsFor(q,0).map(o=>o.text);
 for(const text of ['นัทมีเชือก 6.8 เมตร','ใบบัวมีเชือก 14.5 เมตร','นัทมีเชือก 14.6 เมตร'])assert.ok(choices.includes(text),text);
 for(const item of bank)for(const stage of [0,1]){
  assert.ok(optionsFor(item,stage).filter(o=>!o.correct && /[0-9]/.test(o.text)).length>=2,item.id);
 }
});

test('classroom quantities and all visible distractors stay below 100 with at most tenths',()=>{
 for(const q of bank)for(const text of [q.problem,...[0,1,2].flatMap(stage=>optionsFor(q,stage).map(o=>o.text))]){
   for(const [v] of text.matchAll(/[0-9]+(?:\.[0-9]+)?/g))assert.ok(+v<100 && Number.isInteger(+v*10),text);
 }
});

test('finish only on equal turns, compare stars before speed and preserve exact ties',async()=>{
 const {standings}=await import('../public/team-game/model.mjs');
 for(const size of [2,3,4]){
   const teams=Array.from({length:size},(_,i)=>({name:String(i),turns:i?2:3,score:i?0:1,correct:i?2:3,ms:9000}));
   assert.equal(standings(teams,1),null);
   for(const team of teams)team.turns=3;
   teams[1].ms=1000;
   assert.equal(standings(teams,1).champions[0].name,'0');
   teams[1].score=1;teams[1].correct=3;
   assert.equal(standings(teams,1).champions[0].name,'1');
   teams[1].ms=9000;
   assert.equal(standings(teams,1).champions.length,2);
   assert.equal(standings(teams,2),null);
 }
});

test('each team cycles through every enabled operation with balanced simultaneous turns',async()=>{
 const {createDealer}=await import('../public/team-game/model.mjs');
 for(const size of [2,3,4])for(let mask=1;mask<16;mask++){
   const ops=['add','sub','mul','div'].filter((_,i)=>mask&(1<<i));
   const deal=createDealer(bank.filter(q=>q.mode==='integer'&&ops.includes(q.op)),size);
   let previous=[];
   for(let cycle=0;cycle<12;cycle++){
     const seen=Array.from({length:size},()=>new Set());
     for(let j=0;j<ops.length;j++){
       const row=deal();
       assert.equal(new Set(row.map(q=>q.op)).size,Math.min(size,ops.length));
       assert.equal(new Set(row.map(q=>q.id)).size,size);
       row.forEach((q,i)=>{seen[i].add(q.op);if(ops.length>1)assert.notEqual(previous[i],q.op)});
       previous=row.map(q=>q.op);
     }
     seen.forEach(set=>assert.deepEqual(set,new Set(ops)));
   }
 }
});

test('rosters rotate separately, including incorrect turns, duplicate names and unplayed seats',async()=>{
 const {roster,respondent,individualRows}=await import('../public/team-game/model.mjs');
 const teams=[' มะลิ\nนัท,มะลิ ','นัท\nต้นกล้า\nป่าน\nพิม',''].map((s,i)=>({name:'T'+i,members:roster(s),turns:0,history:[]}));
 for(const t of teams)for(let i=0;i<(t.name==='T0'?5:3);i++){
   t.history.push({seat:respondent(t),ok:i%2===0});t.turns++;
 }
 assert.equal(respondent(teams[2]),null);
 assert.deepEqual(individualRows(teams).map(r=>[r.turns,r.correct]),[[2,1],[2,1],[1,1],[1,1],[1,0],[1,1],[0,0]]);
});

test('balanced random groups keep all names including duplicates',async()=>{
 const {divideClass}=await import('../public/team-game/model.mjs');
 for(const k of [2,3,4]){
   assert.throws(()=>divideClass(['a'],k));
   for(let n=k;n<=60;n++){
     const names=Array.from({length:n},(_,i)=>String(i%13));
     const groups=divideClass(names,k),sizes=groups.map(g=>g.length);
     assert.equal(groups.length,k);
     assert.ok(Math.max(...sizes)-Math.min(...sizes)<=1);
     assert.deepEqual(groups.flat().sort(),names.slice().sort());
   }
 }
});

test('classroom bank uses distinct facts, exact groups and contextual goals',async()=>{
 const {upgradeBank}=await import('../public/team-game/model.mjs');
 assert.equal(new Set(bank.map(q=>q.problem)).size,160);
 for(const q of bank){
   assert.notEqual(q.a,q.b);
   assert.ok(!q.problem.includes('ตัวแทนคนที่'));
   if(['div','mul'].includes(q.op)){
     const groups=q.op==='div'?calculate(q.op,q.a,q.b):q.b;
     assert.ok(Number.isInteger(groups)&&groups>=3&&groups<=8);
     assert.ok(Math.abs((q.op==='div'?q.b:q.a)*groups-(q.op==='div'?q.a:calculate(q.op,q.a,q.b)))<1e-7);
   }
   for(const o of optionsFor(q,1))assert.ok(!o.text.includes('ค่าที่กำหนดไว้'),q.id);
 }
 const edited={...bank[40],problem:'โจทย์ของครู'};
 assert.deepEqual(upgradeBank([edited]),[edited]);
});
