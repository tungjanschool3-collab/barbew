import {questionResult,defaults,restoreBank,check,compose,depthOf,answerLine,exportRows,importRows} from './library.mjs?v=integer45';
import {watchLineups,initCloud,isTeacher,installReports,put,read} from './cloud.js?v=6';
let restoring=false;
import { OPS, LABELS, fmt, calculate, makeBank, validateQuestion, createDealer, optionsFor, assess, earnPoint, standings, respondent, individualRows } from './model.mjs?v=integer43';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = ['#9bded5', '#ffc48b', '#c9b7f5', '#ffacc3'];
const TILES = ['#50edcb','#ffcf44','#c4a2ff','#ff96c2','#65d9ff','#ffab68','#b5ee56','#fa9bf5'];
const HATS = ['🌱', '👑', '', '⭐', '🎓', '🌸'];
const BANK_KEY = 'barbew-team-bank-v1';
let bank = defaults(), storageIssue = '';

let game = null, timer = null, editId = null, musicOn = false, audio = null, melodyTimer = null, noteIndex = 0;
let teamDraft = Array.from({ length: 4 }, (_, i) => ({ name: ['ทีมใบไม้', 'ทีมแสงดาว', 'ทีมสายรุ้ง', 'ทีมฟองฟ้า'][i], hat: i }));
function teamFields() {
  document.querySelectorAll('[data-name]').forEach(el => { teamDraft[Number(el.dataset.name)].name = el.value; });
  document.querySelectorAll('[data-hat]').forEach(el => { teamDraft[Number(el.dataset.hat)].hat = Number(el.value); });
  $('team-names').innerHTML = teamDraft.slice(0, Number($('team-count').value)).map((t, i) => `<div><label>ชื่อทีม ${i + 1}<input placeholder="พิมพ์ชื่อทีม" data-name="${i}" maxlength="24" value="${esc(t.name)}" required></label><label>แต่งมาสคอตทีม ${i + 1}<select data-hat="${i}">${HATS.map((h, n) => `<option value="${n}" ${n === t.hat ? 'selected' : ''}>${h} ${['ต้นอ่อน', 'มงกุฎ', 'ไม่ใส่เครื่องประดับ', 'ดาว', 'หมวกบัณฑิต', 'ดอกไม้'][n]}</option>`).join('')}</select></label></div>`).join('');
}
const groupNames = [
  'เสือสายฟ้า','โลมาสีฟ้า','หมีน้ำผึ้ง','กระต่ายจันทร์','มังกรไฟ','แพนด้าจิ๋ว',
  'จรวดจิ๋ว','ดาวหาง','รุ้งเจ็ดสี','เมฆวิเศษ','สายลม','คลื่นทะเล',
  'นักล่าดาว','ยอดนักคิด','เก่งคูณสอง','บวกพลัง','เซียนตัวเลข','อัศวินบาร์'
];
$('random-groups').onclick = () => {
  const fields = [...$('team-names').querySelectorAll('[data-name]')];
  const previous = new Set(teamDraft.map(t => t.name));
  fields.forEach(field => previous.add(field.value.trim()));
  const pool = groupNames.filter(name => !previous.has(name));
  for (const field of fields) {
    const [name] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    teamDraft[field.dataset.name].name = field.value = name;
  }
  $('setup-error').textContent = '';
  $('group-status').textContent = fields.map(field => field.value).join(' · ');
};
// Store the team configuration independently of game progress and question mode.
function savedLineups(){
  const saved=read('lineups')
  if(!Array.isArray(saved))return []
  return saved.filter(s=>typeof s?.label==='string' && typeof s.room==='string' &&
    Array.isArray(s.teams) && s.teams.length>=2 && s.teams.length<=4 &&
    s.teams.every(t=>typeof t?.name==='string' && Number.isInteger(t.hat) && HATS[t.hat]!==undefined))
}
let loadedSet=null, editing=null
function matchesSetup(s){
  return s && $('room-name').value===s.room && Number($('team-count').value)===s.teams.length &&
    s.teams.every((t,i)=>document.querySelector('[data-name="'+i+'"]')?.value===t.name &&
      document.querySelector('[data-hat="'+i+'"]')?.value===String(t.hat))
}
function useLineup(saved){
  loadedSet=saved
  $('team-count').value=String(saved.teams.length)
  $('room-name').value=saved.room
  $('team-names').replaceChildren()
  saved.teams.forEach((t,i)=>teamDraft[i]={name:t.name,hat:t.hat})
  teamFields()
  practiceSettings()
  $('group-status').textContent='ใช้ชุด '+saved.label
  $('setup-error').textContent=''
}
const lineupDialog=$('lineups'),list=$('lineup-list'),labelField=$('lineup-name')
let draftToSave
function previewLineup(){
  const selected=draftToSave||savedLineups()[list.value]
  $('lineup-preview').textContent=selected?selected.teams.map(t=>HATS[t.hat]+' '+t.name).join('  •  '):'ยังไม่มีชุดทีม กรุณาบันทึกทีมก่อน'
  $('manage-lineup').hidden=!!draftToSave||!selected||!!editing
  $('apply-lineup').disabled=!selected
}
function openLineups(save){
  editing=null
  $('team-editor').replaceChildren()
  $('team-editor').hidden=true
  const teams=Array.from($('team-names').querySelectorAll('[data-name]'),el=>({
    name:el.value.trim(),hat:Number($('team-names').querySelector('[data-hat="'+el.dataset.name+'"]').value)
  }))
  if(save && (teams.some(t=>!t.name)||new Set(teams.map(t=>t.name)).size!==teams.length)){
    $('setup-error').textContent='ตั้งชื่อทีมให้ครบ และไม่ซ้ำกัน'
    return
  }
  $('setup-error').textContent=$('lineup-error').textContent=''
  const room=$('room-name').value.trim()
  draftToSave=save?{room,teams}:null
  labelField.disabled=labelField.parentElement.hidden=!save
  list.disabled=list.parentElement.hidden=save
  labelField.value=room||teams.map(t=>t.name).join(' · ').slice(0,48)
  list.replaceChildren(...savedLineups().map((s,i)=>new Option(s.label+' ('+s.teams.length+' ทีม)',String(i))))
  $('lineup-title').textContent=save?'บันทึกชุดทีม':'เลือกทีมเดิม'
  $('apply-lineup').textContent=save?'บันทึก':'ใช้ชุดนี้'
  $('lineup-note').textContent=save?(practiceAccount?'บันทึกแยกตามบัญชี ดูสถานะการซิงก์ที่ด้านบน':'บันทึกในเบราว์เซอร์นี้ ผู้ใช้เครื่องเดียวกันอาจเห็นชื่อทีม'):'ใช้ชื่อทีม มาสคอต และห้องเดิม โดยคงโหมดที่เลือกไว้'
  previewLineup()
  lineupDialog.showModal()
  if(save)labelField.select()
}
$('save-lineup').onclick=()=>openLineups(true)
$('load-lineup').onclick=()=>openLineups(false)
$('close-lineup').onclick=()=>lineupDialog.close()

function refreshSets(){
  const all=savedLineups()
  if(loadedSet){
    const updated=all.find(s=>s.label===loadedSet.label)
    if(!updated){
      loadedSet=null
      $('group-status').textContent='ชุดเดิมถูกลบหรือเปลี่ยนชื่อแล้ว • ชื่อบนจอยังใช้เล่นได้'
    }else if(!game && !draftToSave && !$('solo').checked && matchesSetup(loadedSet) &&
      JSON.stringify(updated)!==JSON.stringify(loadedSet))useLineup(updated)
  }
  if(!lineupDialog.open||draftToSave)return
  if(editing){
    if(!all.some(s=>JSON.stringify(s)===JSON.stringify(editing))){
      $('lineup-error').textContent='ชุดนี้เปลี่ยนจากเครื่องอื่นแล้ว กรุณายกเลิกและเลือกใหม่'
      $('apply-lineup').disabled=true
    }
    return
  }
  const old=list.selectedOptions[0]?.textContent
  list.replaceChildren(...all.map((s,i)=>new Option(s.label+' ('+s.teams.length+' ทีม)',String(i))))
  const idx=[...list.options].findIndex(o=>o.textContent===old)
  if(idx>=0)list.selectedIndex=idx
  previewLineup()
  $('lineup-note').textContent='อัปเดตรายการชุดทีมแล้ว'
}
lineupDialog.onclose=()=>{editing=null;draftToSave=null}
function editSet(names){
  editing=savedLineups()[list.value]
  if(!editing)return
  list.disabled=list.parentElement.hidden=true
  $('manage-lineup').hidden=true
  $('lineup-title').textContent=names?'แก้ไขชื่อทีม':'เปลี่ยนชื่อชุดทีม'
  $('apply-lineup').textContent='บันทึก'
  $('lineup-note').textContent='การแก้ไขจะใช้กับชุดนี้ทุกโหมด'
  labelField.value=editing.label
  labelField.disabled=labelField.parentElement.hidden=names
  if(!names){labelField.select();return}
  const editor=$('team-editor')
  editor.hidden=false
  editing.teams.forEach((t,i)=>{
    const label=document.createElement('label'), field=document.createElement('input')
    label.textContent='ชื่อทีม '+(i+1)
    field.maxLength=24
    field.value=t.name
    label.append(field)
    editor.append(label)
  })
  editor.querySelector('input').select()
}
$('edit-teams').onclick=()=>editSet(true)
$('rename-set').onclick=()=>editSet(false)
$('delete-set').onclick=()=>{
  const all=savedLineups(), item=all[list.value]
  if(!item||!confirm('ลบชุดทีม “'+item.label+'” '+(practiceAccount?'ออกจากบัญชีทุกอุปกรณ์':'จากเครื่องนี้')+' หรือไม่?'))return
  if(!put('lineups',all.filter(s=>s!==item))){$('lineup-error').textContent='ลบไม่สำเร็จ';return}
  refreshSets()
  $('lineup-note').textContent='ลบชุด '+item.label+' แล้ว'
}
list.onchange=previewLineup
$('lineup-form').onsubmit=e=>{
  e.preventDefault()
  const saved=savedLineups()
  if(editing){
    const index=saved.findIndex(s=>JSON.stringify(s)===JSON.stringify(editing))
    if(index<0)return
    const label=labelField.value.trim()
    const fields=$('team-editor').querySelectorAll('input')
    const teams=editing.teams.map((t,i)=>({...t,name:fields[i]?fields[i].value.trim():t.name}))
    if(!label||saved.some((s,i)=>i!==index&&s.label===label)){
      $('lineup-error').textContent='กรุณาใช้ชื่อชุดที่ไม่ว่างและไม่ซ้ำ';return
    }
    if(teams.some(t=>!t.name)||new Set(teams.map(t=>t.name)).size!==teams.length){
      $('lineup-error').textContent='ตั้งชื่อทีมให้ครบ และไม่ซ้ำกัน';return
    }
    saved[index]={...editing,label,teams}
    if(!put('lineups',saved)){$('lineup-error').textContent='แก้ไขไม่สำเร็จ';return}
    if(matchesSetup(editing))useLineup(saved[index])
    $('group-status').textContent='แก้ไขชุด '+label+' แล้ว'
  }else if(draftToSave){
    const label=labelField.value.trim()
    if(!label){$('lineup-error').textContent='กรุณาตั้งชื่อชุดทีม';return}
    if(saved.some(x=>x.label===label)&&!confirm('บันทึกทับชุด '+label+' หรือไม่?'))return
    const lineup={...draftToSave,label}
    if(!put('lineups',[lineup,...saved.filter(x=>x.label!==label)])){
      $('lineup-error').textContent='บันทึกชุดทีมไม่สำเร็จ';return
    }
    loadedSet=lineup
    $('group-status').textContent='บันทึกชุด '+label+' แล้ว'
  }else if(saved[list.value])useLineup(saved[list.value])
  lineupDialog.close()
}
$('team-names').addEventListener('input',()=>{$('group-status').textContent=''})
function selectedOps() { return [...document.querySelectorAll('[name=op]:checked')].map(el => el.value); }
const basicBank=new Map(makeBank().map(q=>[q.id,q]));
function fitsClass(q){
  const values=[q.a,q.b,calculate(q.op,q.a,q.b)];
  for(const text of [q.problem,...q.givens,q.ask]){
    for(const n of text.match(/[0-9][0-9,]*(?:\.[0-9]+)?/g)||[]) {
      if((n.split('.')[1]?.length||0)>1)return false;
      values.push(Number(n.replaceAll(',','')));
    }
  }
  return values.every(v=>v<=50 && Number.isInteger(v*10));
}
function filteredBank() {
  const ops=selectedOps();
  const depth=Number($('depth').value);
  return bank.filter(q=>depthOf(q)===depth).map(q=>fitsClass(q)?q:basicBank.get(q.id))
    .filter(q=>q && q.mode===$('mode').value && ops.includes(q.op));
}
// An already cached setup page can load the new script during a rollout.
if(!$('depth')){
  const label=document.createElement('label'),select=document.createElement('select');
  label.className='lesson-setting';
  select.id='depth';
  for(const n of [1,2,3])select.add(new Option(n+' ขั้นตอน',String(n)));
  label.append('ระดับโจทย์',select);
  $('setup-form').prepend(label);
}
$('depth').onchange=countBank;
function countBank() {
 $('bank-count').textContent = `พร้อมเล่น ${filteredBank().length} ข้อ · คลังระดับนี้ ${bank.filter(q=>depthOf(q)===Number($('depth').value)).length} ข้อ · เลขไม่เกิน 50 ทศนิยมไม่เกิน 1 ตำแหน่ง`; }
function mascot(t, face = '•ᴗ•') { return `<div class="mascot-wrap" style="--team:${t.color}"><span class="hearts" aria-hidden="true">♥ ♥</span><div class="mascot"><span class="hat" aria-hidden="true">${HATS[t.hat]}</span><span class="face" aria-hidden="true">${face}</span><i aria-hidden="true"></i><i aria-hidden="true"></i></div><div class="pedestal"></div></div>`; }
function scores(mood = '') {
  queueMicrotask(()=>document.dispatchEvent(new Event('portraits')));
  $('scoreboard').style.setProperty('--teams', game.teams.length);
  $('scoreboard').innerHTML = game.teams.map((t, i) => `<div class="team ${i === game.active ? `active ${mood}` : ''}" style="--team:${t.color}" ${i === game.active ? 'aria-current="true"' : ''}>${mascot(t, i === game.active && mood === 'sad' ? '•﹏•' : '•ᴗ•')}<div><h3>${esc(t.name)}</h3><div class="stars">★ ${t.score}/${game.target}</div></div></div>`).join('');
}
function feedback(text, tone = '') { $('feedback').textContent = text; $('feedback').dataset.tone = tone; }
function stopClock() { if(fx.dataset.clip==='clock')stopMedia(fx); clearTimeout(autoTimer); if (timer) clearInterval(timer); timer = null; }
function clockView() {
  if (!game) return;
  const remaining = game.seconds ? Math.max(0, Math.ceil((game.deadline - performance.now()) / 1000)) : 0;
  $('clock').textContent = game.seconds ? `⏱ ${remaining} วินาที` : '∞ ไม่จับเวลา';
  const rush=game.seconds && remaining>0 && remaining<=5 && !game.locked;
  $('arena').classList.toggle('rush',!!rush);
  $('arena').style.setProperty('--time',game.seconds ? remaining/game.seconds*100+'%' : '100%');
  if(rush && game.lastBeep!==remaining){
    game.lastBeep=remaining;
    if(filesOn){
      if(fx.dataset.clip!=='clock'||fx.paused)gameClip('clock',5-remaining);
      if(bg.dataset.clip==='rally')bg.playbackRate=150/132;
    }else beep(remaining);
  }
  $('clock').classList.toggle('urgent', !!game.seconds && remaining <= 10);
}
function startClock(milliseconds = game.seconds * 1000) {
  stopClock(); if(filesOn){game.lastBeep=null;bg.playbackRate=1} game.began=performance.now(); game.remaining = milliseconds; game.deadline = performance.now() + milliseconds; clockView();
  if (!game.seconds) return;
  timer = setInterval(() => { clockView(); if (performance.now() >= game.deadline) timeout(); }, 200);
}
function lockChoices(locked) { document.querySelectorAll('.choice').forEach(el => el.disabled = locked); $('submit').disabled = locked; }
function pause() {
  if (!game || game.finished || game.paused) return;
  if(!game.locked)game.elapsed+=performance.now()-game.began;
  game.paused = true; game.remaining = Math.max(0, game.deadline - performance.now()); stopClock(); $('pause-overlay').hidden = false; checkpoint();syncMusic();
}
function resume() { if (!game || !game.paused) return; game.paused = false; $('pause-overlay').hidden = true; if (!game.locked) startClock(game.remaining); else if(game.paintLesson&&!$('lesson').hidden)runLesson(); else scheduleAdvance(); syncMusic(); }
function timeout() {
  if(!game || game.locked || game.paused)return;
  finishTurn(false,'หมดเวลา');
}
// Keep stage IDs stable across saved games, reports and Excel.
const onlyStages = new Map([['ask-only',1],['facts-only',0],['answer-only',2]]);
const stageOrder=()=>onlyStages.has(game.playOrder)
  ? [onlyStages.get(game.playOrder)] : game.askFirst?[1,0,2]:[0,1,2];
let lessonAdmin=false
async function verifyLessonAccess(){
  const me=JSON.parse(sessionStorage.getItem('bb.account')||'null')
  if(!me?.staff || !me.adminVerified || !me.token)return false
  try{
    const res=await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({op:'teamLessonAccess',token:me.token}),signal:AbortSignal.timeout(10000)})
    return res.ok && (await res.json()).allowed===true &&
      JSON.parse(sessionStorage.getItem('bb.account')||'null')?.token===me.token
  }catch{return false}
}
window.addEventListener('pageshow',e=>{
  if(e.persisted && lessonAdmin) location.reload()
})
function updatePlaySettings(){
  const single=onlyStages.get($('play-order').value);
  for(const id of ['draw-mode','lesson-mode']){
    $(id).closest('label').hidden=!lessonAdmin||single===0||single===1;
  }
}
$('play-order').addEventListener('change',updatePlaySettings);
updatePlaySettings();
function dealRound() {
  const dealt=game.deal();
  game.round++;
  game.questions=dealt;
  game.active=0;
  game.stage=stageOrder()[0];
}
function nextQuestion(){
  if(!game.questions) dealRound();
  game.q=game.questions[game.active];
  if(!restoring)game.work=[];
  game.work??=[];
  $('arena').classList.toggle('multi',!!game.q.steps);
  $('problem').textContent=game.q.problem;
  $('round-label').textContent='รอบที่ '+game.round;
  $('goal-label').textContent='🏁 เป้าหมาย '+game.target+' ดาว'+(game.lastLap?' · ตาสุดท้าย':'');
  const current=game.teams[game.active];
  game.seat=respondent(current);
  game.speaker=game.seat===null?'':current.members[game.seat];
  const turn=$('turn-label');
  $('arena').style.setProperty('--turn-color',current.color);
  turn.setAttribute('role','status');
  turn.setAttribute('aria-atomic','true');
  const heading=document.createElement('span');
  heading.className='turn-heading';
  heading.textContent='▶  ตาของทีม '+(game.active+1);
  const teamName=document.createElement('b');
  teamName.textContent=current.name;
  turn.replaceChildren(heading,teamName);
  if(game.solo){
    turn.textContent='ฝึกคนเดียว • ข้อ '+game.round+'/'+game.solo;
    $('goal-label').textContent='ตอบถูกครบข้อ รับ 1 ดาว';
  }
  if(game.speaker){
    const badge=document.createElement('strong');
    badge.textContent=(game.seat+1)+'. '+game.speaker;
    turn.append(badge);
  }
  game.elapsed=0; scores(); renderStage(); checkpoint();
}
function advance(){
  stopClock(); clearLesson();
  if(game.solo && game.round>=game.solo && game.stage===stageOrder().at(-1))return finishPractice();
  const result=!game.solo && standings(game.teams,game.target);
  if(result){showWinner(result);return}
  if(++game.active===game.teams.length){
    game.active=0;
    const order=stageOrder(), next=order[order.indexOf(game.stage)+1];
    if(next===undefined) dealRound(); else game.stage=next;
  }
  nextQuestion();
}
let autoTimer;
function scheduleAdvance(){
  clearTimeout(autoTimer);
  if(game.stage===2 && lessonAdmin){
    $('submit').hidden=true
    $('showLesson').hidden=false
    $('continue').hidden=false
    return
  }
  autoTimer=setTimeout(()=>{if(game && !game.paused && game.locked && !game.finished){advance()}},game.exchange?1950:1550);
}
function finishTurn(ok,reason='ยังไม่ถูก'){
  stopClock();$('arena').classList.remove('rush');game.locked=true;lockChoices(true);
  const i=game.active;
  const team=game.teams[i];
  team.history.push({seat:game.seat,round:game.round,stage:game.stage,problem:game.q.problem,ok,
    status:ok?'ถูก':reason==='หมดเวลา'?'หมดเวลา':'ผิด',
    picked:game.work.map(o=>o.text+" → ").join("")+ (game.options.filter(o=>game.selected.includes(o.id)).map(o=>o.text).join(' • ')||'ไม่ได้เลือก'),
    answer:game.stage===2&&game.q.steps?game.q.steps.map(s=>fmt(s.a)+' '+OPS[s.op]+' '+fmt(s.b)+' = '+fmt(calculate(s.op,s.a,s.b))+' '+s.unit).join(' → '):game.options.filter(o=>o.correct).map(o=>o.text).join(' • ')});
  team.turns++;
  if(ok){
    team.correct++;
    team.ms+=Math.round(game.elapsed+performance.now()-game.began);
  }
  const result=questionResult(team.history,game.round,stageOrder());
  const point=result==='star';
  if(point){
    const earned=earnPoint(game.teams,i,game.solo?99:game.target);
    game.teams=earned.teams;if(earned.winner!=null)game.lastLap=true;
  }
  scores(ok?'happy':'sad');sound(ok?'correct':'wrong');
  for(const button of $('choices').querySelectorAll('.choice')){
    const option=game.options.find(o=>o.id===button.dataset.id);
    button.classList.toggle('solution-tile',game.stage!==2 && option.correct);
    if(!option.correct && game.selected.includes(option.id))button.classList.add('miss');
  }
  const message=point?'ถูกครบทั้งข้อ รับ 1 ดาว ★':!ok?reason+' · ข้อนี้ไม่ได้ดาว':
    result==='miss'?'ขั้นนี้ถูก แต่ข้อนี้ไม่ได้ดาว':'ขั้นนี้ถูก · ทำต่อให้ครบข้อ';
  feedback(message+(game.solo||lessonAdmin&&game.stage===2?'':game.lastLap?' · รอให้ครบทุกทีม':' · เปลี่ยนตาอัตโนมัติ'),ok?'good':'bad');
  $('submit').textContent=game.solo?'กำลังไปต่อ…':'กำลังเปลี่ยนตา…';
  game.exchange=point;
  if(point)awardStar(i);
  checkpoint();
  celebrateTurn(ok);
  scheduleAdvance();
}
function awardStar(i){
  const team=$('scoreboard').children[i], star=team.querySelector('.stars');
  const box=star.getBoundingClientRect(), x=box.left+box.width/2, y=box.top+box.height/2;
  const layer=document.createElement('div');
  layer.className='exchange';
  layer.setAttribute('aria-hidden','true');
  document.body.append(layer);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cx=innerWidth/2,cy=innerHeight*.37;
  const token=(symbol,left,top)=>{
    const t=document.createElement('span');
    t.textContent=symbol;
    t.style.left=left+'px';t.style.top=top+'px';
    layer.append(t); return t;
  };
  const gold=token('★',cx,cy);
  gold.className='gold';
  gold.animate([{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1.35)',offset:.32},
    {opacity:1,transform:'scale(1)',offset:.62},
    {opacity:0,transform:reduced?'none':'translate('+(x-cx)+'px,'+(y-cy)+'px) scale(.3)'}],
    {delay:850,duration:900,fill:'both',easing:'ease-in-out'});
  const round=game;
  [784,988,1319,1568].forEach((n,j)=>setTimeout(()=>{
    if(game===round && !game.paused && !document.hidden)tone(n,.38,0,.14);
  },750+j*140));
  setTimeout(()=>layer.remove(),1800);
}
function miniBar(q, op) {

  const a=q.a,b=q.b,blue='#143b90',red='#a63812';
  const block=(x,w,c)=>`<rect x="${x}" y="25" width="${w}" height="27" fill="${c}" stroke="white" stroke-width="1.5"/>`;
  const label=(x,y,t,c='#16132f',space=270)=>`<text x="${x}" y="${y}" text-anchor="middle" font-weight="900" font-size="${Math.min(20,Math.max(1,space-3)/(.64*String(t).length))}" fill="${c}">${t}</text>`;
  let bar='',top='',bottom='';
  if(op==='add'||op==='sub'){
    const add=op==='add', split=260*(add?a/(a+b):b/a);
    const w=split;
    bar=block(5,w,add?blue:red)+block(5+w,260-w,add?red:blue)+label(5+w/2,45,add?fmt(a):fmt(b),'white',w)+label(135+w/2,45,add?fmt(b):'?','white',260-w);
    top=add?fmt(a)+' + '+fmt(b)+' = ?':'ทั้งหมด '+fmt(a)+' ลบ '+fmt(b);
  }else{
    const mul=op==='mul',count=mul?b:calculate('div',a,b);
    top=mul?'รวม = ?':'ทั้งหมด '+fmt(a);
    bottom=mul?fmt(b)+' ส่วน ส่วนละ '+fmt(a):'ส่วนละ '+fmt(b)+' • กี่ส่วน ?';
    const parts=Number.isInteger(count)&&count<=10?count:5;
    for(let i=0;i<parts;i++){
      const w=260/parts,x=5+i*w;
      if(parts!==count && i===3)bar+=label(x+w/2,45,'⋯');
      else bar+=block(x,w,i%2?red:blue);
    }
  }
  return `<svg class="mini-bar" viewBox="0 0 270 ${bottom?80:56}" role="img" aria-label="ภาพการ${LABELS[op]} ${top} ${bottom}">${label(135,19,top)}${bar}${label(135,74,bottom)}</svg>`;
}
function currentQuestion(){
  return game.stage===2&&game.q.steps?game.q.steps[game.work.length]:game.q;
}
function renderStage() {
  const part=currentQuestion();
  $('arena').classList.toggle('bar-stage',game.stage===2);
  game.lastBeep=null; game.options = restoring ? game.options : optionsFor(part, game.stage); game.selected = []; game.removed = []; game.locked = false;
  const titles=['โจทย์กำหนดอะไรบ้าง?', 'โจทย์ถามอะไร?', 'คำตอบ · เลือกบาร์และประโยคสัญลักษณ์'];
  const order=stageOrder(),step=order.indexOf(game.stage);
  $('stage-title').textContent = (order.length===1?'':(step+1)+'. ')+titles[game.stage]; $('pick-hint').textContent = game.stage === 0 ? `เลือกให้ครบ ${game.q.givens.length} แผ่น แล้วกดส่ง` : 'เลือก 1 แผ่น แล้วกดส่ง';
  if(game.stage===2&&game.q.steps){
    $('stage-title').textContent=(order.length===1?'':'3. ')+'คำนวณ '+(game.work.length+1)+'/'+game.q.steps.length+' · '+part.goal;
    $('pick-hint').textContent=game.work.length?'ผลก่อนหน้า '+fmt(game.work.at(-1).value)+' '+game.q.steps[game.work.length-1].unit:'เลือกบาร์และคำตอบ';
  }
  document.querySelectorAll('.steps span').forEach((el, i) => { el.hidden=i>=order.length; if(el.hidden)return; el.textContent=(i+1)+' · '+['โจทย์กำหนดอะไร','โจทย์ถามอะไร','คำตอบ'][order[i]]; el.className = i === step ? 'current' : i < step ? 'done' : ''; });
  $('choices').innerHTML = game.options.map((o, i) => `<div class="tile-slot" id="slot-${o.id}"><button class="choice" data-id="${o.id}" style="--tile:${TILES[i]}" aria-pressed="false"><span class="tile-number" aria-hidden="true">${i + 1}</span>${game.stage === 2 ? miniBar(o.a==null?part:o, o.op) : ''}<span>${esc(o.text)}</span></button></div>`).join('');
  $('choices').querySelectorAll('.choice').forEach(button => button.addEventListener('click', () => choose(button.dataset.id)));
  $('submit').textContent='ส่งคำตอบและตรวจ ✓'; $('submit').hidden = false; $('submit').disabled = false; $('continue').hidden = true; $('showLesson').hidden=true; feedback(game.solo?'เลือกคำตอบแล้วกดส่ง': 'คุยกันในทีม แล้วเลือกคำตอบได้เลย'); startClock();
}
function choose(id) {
  if (game.locked || game.paused) return;
  if (game.stage > 0) game.selected = game.selected.includes(id) ? [] : [id];
  else game.selected = game.selected.includes(id) ? game.selected.filter(v => v !== id) : [...game.selected, id];
  checkpoint();
  document.querySelectorAll('.choice').forEach(el => el.setAttribute('aria-pressed', String(game.selected.includes(el.dataset.id)))); 
}
function submit() {
  if (!game || game.locked || game.paused) return;
  if (game.seconds && performance.now() >= game.deadline) { timeout(); return; }
  if (!game.selected.length) { feedback('เลือกคำตอบก่อนกดส่งนะ', 'bad'); return; }
  const result = assess(game.options, game.selected, game.removed);
  if(result.correct&&game.stage===2&&game.q.steps&&game.work.length+1<game.q.steps.length){
    game.work.push(game.options.find(o=>o.correct));
    sound('correct');
    game.elapsed+=performance.now()-game.began;
    renderStage();feedback('ถูกต้อง · ใช้ผลที่ได้คำนวณต่อ','good');checkpoint();return;
  }
  finishTurn(result.correct);
}
function lessonBar(q){
  const blue='#214db5', orange='#b53e12', width=920;
  const a=fmt(q.a), b=fmt(q.b);
  const parts=[];
  function part(x,y,w,value,color){
    const size=Math.min(40,(w-5)/(.68*String(value).length+0.2));
    parts.push(`<g class="piece" opacity="0">
      <rect x="${40+x}" y="${y}" width="0" data-width="${w}" height="62" rx="8" fill="${color}" stroke="white" stroke-width="3"/>
      <text x="${40+x+w/2}" y="${y+44}" font-size="${size}" fill="white">${value}</text>
    </g>`);
  }
  let caption='รวมทั้งหมด = ?';
  if(q.op==='add'){
    const split=width*q.a/(q.a+q.b);
    part(0,56,split,a,blue);
    part(split,56,width-split,b,orange);
  }else if(q.op==='sub'){
    const cut=width*q.b/q.a;
    part(0,12,width,a,blue);
    part(0,86,cut,b,orange);
    part(cut,86,width-cut,'?','#087361');
    caption='ส่วนที่เหลือ = ?';
  }else{
    const div=q.op==='div', n=div?calculate('div',q.a,q.b):q.b;
    if(div)part(0,12,width,a,blue);
    if(!Number.isInteger(n)){
      // For fractional groups, show the known quantities without rounding the count.
      if(!div)part(0,56,width,a,blue);
      caption=div?'ส่วนละ '+b+' • จำนวนส่วน = ?':'หนึ่งส่วน × '+b+' = ?';
    }else{
      const shortened=n>10, count=shortened?6:n;
      for(let i=0;i<count;i++){
        if(shortened && i===3)continue;
        part(i*width/count,div?86:56,width/count,div?b:a,i%2?orange:blue);
      }
      if(shortened)parts.splice(div?4:3,0,`<g class="piece" opacity="0"><text x="577" y="${div?129:99}" font-size="52" fill="#192751">⋯</text></g>`);
      caption=div?'ส่วนละ '+b+' • จำนวนส่วน = ?':b+' ส่วนเท่ากัน • รวม = ?';
    }
  }
  return `<svg viewBox="0 0 1000 224" class="mini-bar" text-anchor="middle" font-weight="bold" role="img" aria-label="บาร์แสดงการ${LABELS[q.op]}">
    ${parts.join('')}
    <g class="caption" opacity="0"><path d="M40 155v10h920v-10" fill="none" stroke="#475184" stroke-width="4"/>
    <text x="500" y="210" font-size="38" fill="#172758">${caption}</text></g>
  </svg>`;
}
function markedProblem(q){
  const matches=[...q.problem.matchAll(/\d+(?:\.\d+)?(?:\s*(?:กิโลกรัม|กิโลเมตร|เซนติเมตร|มิลลิเมตร|องศาเซลเซียส|เมตร|บาท|ถุง|เท่า|ลิตร|ขวด|ชั่วโมง|วินาที|นาที|วัน|แปลง|กล่อง|ฟอง|เล่ม|ชิ้น|ชั้น|แผ่น|ตัว|เที่ยว|ตู้|รอบ|ครั้ง))?/g)]
    .filter(m=>!/ที่\s*$/.test(q.problem.slice(0,m.index)));
  const keys=q.op==='mul' && q.problem.startsWith('มี')?['b','a']:['a','b'];
  const used=new Set();
  let out='',pos=0;
  for(const m of matches){
    const k=keys.find(k=>!used.has(k)&&q[k]===parseFloat(m[0]));
    if(!k)continue;
    used.add(k);
    out+=esc(q.problem.slice(pos,m.index))+'<mark data-fact="'+k+'">'+esc(m[0])+'</mark>';
    pos=m.index+m[0].length;
  }
  if(!used.size)return '<mark data-fact="all">'+esc(q.problem)+'</mark>';
  return out+'<mark data-fact="ask">'+esc(q.problem.slice(pos))+'</mark>';
}
$('continue').onclick=()=>{if(game?.locked && !game.paused)advance()}
$('showLesson').onclick=async()=>{
  if(!lessonAdmin||!game?.locked||game.stage!==2||game.paused)return
  const turn=game.questions, active=game.active
  $('showLesson').disabled=true
  const allowed=await verifyLessonAccess()
  $('showLesson').disabled=false
  if(!game || game.questions!==turn || game.active!==active || !game.locked || game.paused || game.finished)return
  if(!allowed){
    lessonAdmin=false
    clearLesson()
    $('showLesson').hidden=true
    feedback('กรุณาเข้าสู่ระบบ Admin อีกครั้งเพื่อดูเฉลย','bad')
    return
  }
  if(game.paintLesson){
    $('lesson').hidden=false
    runLesson()
  }else explain()
  $('hideLesson').focus()
}
function explain(index=0){
  if(!lessonAdmin)return
  const {teams,active}=game;
  const chain=game.q.steps;
  const q=chain?chain[index]:game.q;
  const more=chain&&index+1<chain.length;
  game.lessonNext=()=>{if(!more)return advance();stopClock();clearLesson();explain(index+1)};
  const a=fmt(q.a), b=fmt(q.b), result=fmt(calculate(q.op,q.a,q.b));
  const why=q.why?esc(q.why):{
    add:'นำทั้งสองส่วนมาต่อกัน หาผลรวมด้วยการบวก',
    sub:'รู้ทั้งหมดและส่วนหนึ่ง หาส่วนที่เหลือด้วยการลบ',
    mul:'มี '+b+' ส่วนเท่ากัน ส่วนละ '+a+' หาทั้งหมดด้วยการคูณ',
    div:q.b===.5 && q.unit==='ถุง' && game.q.problem.includes('กิโลกรัม')?'1 กิโลกรัม ได้ 2 ถุง ดังนั้น '+a+' กิโลกรัม คิดเป็น '+a+' × 2 ถุง':'แบ่ง '+a+' เป็นส่วนละ '+b+' หาจำนวนส่วนด้วยการหาร'
  }[q.op];
  const panel=$('lesson');
  panel.innerHTML=`<section>
    <div class="lesson-head"><strong>เฉลย${chain?" ลำดับ "+(index+1)+"/"+chain.length:"ข้อ "+game.round} · ${esc(game.speaker||teams[active].name)}</strong><select id="pace" aria-label="เปลี่ยนทีมหลังเฉลย"><option value="auto">อัตโนมัติ</option><option value="manual">ครูกดเอง</option></select><button id="hideLesson">ซ่อนเฉลย</button><button id="hold">Ⅱ พักเฉลย</button></div>
    <p>${chain?esc(game.q.problem):markedProblem(q)}</p>
    ${lessonBar(q)}
    <div class="why">${chain?esc(q.goal)+" · ":""}${why}</div>
    <div class="sum">${a} ${OPS[q.op]} ${b} = <strong>?</strong></div>
    <div class="answer">${more?"ได้":"ตอบ"} ${result} ${esc(q.unit)}</div>
    <div class="draw-controls"><button id="prev-step">← ย้อนกลับ</button><button id="step">วาดทีละขั้น →</button><button id="again-lesson">↻ เล่นซ้ำ</button></div><div class="lesson-bottom"><span>${more?"ต่อไป · "+esc(chain[index+1].goal):game.solo?(game.round===game.solo?'สรุปคะแนน':'ข้อถัดไป →'):game.lastLap && active===teams.length-1?'สรุปคะแนน':'ทีมถัดไป · '+esc(teams[(active+1)%teams.length].name)}</span><button id="skip">ไปต่อ →</button></div>
    <progress max="1" value="0"></progress>
  </section>`;
  panel.hidden=false;
  $('hideLesson').onclick=()=>{
    stopClock()
    $('lesson').hidden=true
    $('showLesson').hidden=false
    $('continue').hidden=false
    $('showLesson').focus()
  }
  game.lessonMs=0;

  const pieces=[...panel.querySelectorAll('.piece')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step=Math.min(1250,5400/pieces.length);
  const drawn=pieces.length*step+300;
  const reveal=drawn+4300;
  const stops=[0,...pieces.map((_,i)=>205+i*step+.82*step),drawn+660,drawn+2460,reveal];
  const original=[...panel.querySelectorAll('svg text')].map(el=>[el,el.textContent]);
  const position=()=>stops.filter(t=>t<=game.lessonMs+1).length-1;
  function seek(t){
    game.lessonMs=t;game.limit=t;game.hold=true;paintLesson();
  }
  $('prev-step').onclick=()=>seek(stops.reduce((p,t)=>t<game.lessonMs-2?t:p,0));
  $('step').onclick=()=>{
    game.limit=stops.find(t=>t>game.lessonMs+2)??reveal;
    game.hold=false;
  };
  $('again-lesson').onclick=()=>{game.lessonMs=0;game.limit=Infinity;game.hold=false;paintLesson()};
  $('hold').onclick=()=>{game.limit=Infinity;game.hold=!game.hold;paintLesson()};
  game.limit=Infinity;
  game.hold=$('draw-mode').checked;
  game.lessonEnd=reveal+3600;
  panel.querySelector('progress').max=game.lessonEnd;
  $('pace').value=game.pace;
  $('pace').onchange=()=>{
    game.pace=$('pace').value;
    $('lesson-mode').value=game.pace;
    paintLesson();
  };
  $('skip').onclick=()=>{
    if(game.lessonMs<reveal){game.limit=Infinity;game.lessonMs=reveal;paintLesson()}
    else game.lessonNext();
  };
  function paintLesson(){
    const ms=game.lessonMs;
    const index=ms<200?-1:Math.min(pieces.length-1,Math.floor((ms-200)/step));
    const key=ms>=drawn||index<0?'ask':index===0?'a':q.op==='sub'&&index===2?'ask':'b';
    for(const el of panel.querySelectorAll('mark'))el.classList.toggle('current',ms>0&&(el.dataset.fact===key||el.dataset.fact==='all'));
    $('hold').textContent=game.hold?'▶ เล่นต่อ':'Ⅱ พักเฉลย';
    $('prev-step').disabled=ms===0;
    $('step').disabled=ms>=reveal;
    $('step').textContent=ms>=drawn+2450?'แสดงคำตอบ':position()>=pieces.length?'ขั้นถัดไป →':'วาดทีละขั้น →';
    if(ms<reveal && panel.classList.contains('solved')){
      panel.classList.remove('solved');
      panel.querySelector('.sum strong').textContent='?';
      for(const [el,text] of original)el.textContent=text;
    }
    pieces.forEach((g,i)=>{
      const t=Math.max(0,Math.min(1,(ms-200-i*step)/(.82*step)));
      const p=reduced?Number(t>0):1-(1-t)**3;
      const rect=g.querySelector('rect');
      g.classList.toggle('drawing',i===index && ms<drawn);
      g.setAttribute('opacity',p>0?1:0);
      if(rect)rect.setAttribute('width',Number(rect.dataset.width)*p);
      g.querySelector('text').setAttribute('opacity',Math.max(0,5*p-4));
    });
    panel.querySelector('.caption').setAttribute('opacity',ms>=drawn?1:0);
    panel.querySelector('progress').value=game.pace==='manual'?Math.min(ms/reveal,1)*game.lessonEnd:ms;
    for(const [sel,start] of [['.why',drawn+650],['.sum',drawn+2450],['.answer',reveal]]){
      panel.querySelector(sel).classList.toggle('seen',ms>=start);
    }
    if(ms>=reveal && !panel.classList.contains('solved')){
      panel.classList.add('solved');
      panel.querySelector('.sum strong').textContent=result;
      for(const el of panel.querySelectorAll('svg text'))el.textContent=el.textContent.replace('?',result);
      tone(988,.24);tone(1319,.36,.14);
    }
    $('skip').textContent=ms<reveal?'ดูคำตอบ':more?'ลำดับถัดไป →':game.lastLap && active===teams.length-1?'สรุปคะแนน':'เปลี่ยนทีม →';
  }
  paintLesson();
  game.paintLesson=paintLesson;
  runLesson();
}
function runLesson(){
  let last=performance.now();
  timer=setInterval(()=>{
    const now=performance.now();
    if(!game.hold)game.lessonMs=Math.min(game.limit,game.lessonEnd,game.lessonMs+now-last);
    if(game.lessonMs>=game.limit)game.hold=true;
    last=now;
    game.paintLesson();
    if(game.lessonMs>=game.lessonEnd && game.pace==='auto')game.lessonNext();
  },60);
}
function clearLesson(){
  $('lesson').hidden=true;
  $('lesson').replaceChildren();
  $('lesson').classList.remove('solved');
  game.paintLesson=null; game.hold=false; $('showLesson').hidden=true; $('continue').hidden=true;
}
function showWinner({rows,champions}) {
  stopClock(); game.finished = true; const t=champions[0]; $('arena').hidden = true; $('winner').hidden = false;
  $('winner-mascot').innerHTML = champions.map(c=>mascot(c)).join(''); document.dispatchEvent(new Event('portraits')); $('winner-name').textContent=champions.map(c=>c.name).join(' และ '); 
  $('winner').querySelector('h1').textContent=champions.length>1?'ชนะร่วมกัน!':'ทีมแชมป์ของเรา!';
  const slowest=Math.max(...rows.filter(r=>r.correct).map(r=>r.avg));
  $('winner-score').innerHTML='<b>ตอบทีมละ '+t.turns+' ตา · '+(rows[1].score===t.score?'ดาวเท่ากัน ดูเวลาเฉลี่ยที่ตอบถูก':'ดาวมากที่สุดชนะ')+'</b><span class="rank"><span>ทีม</span><span>ดาว</span><span>เวลาเฉลี่ย</span><span>แต้มเร็ว</span>'+rows.map(r=>'<span>'+esc(r.name)+'</span><b>★ '+r.score+'</b><span>'+(r.correct?(r.avg/1000).toFixed(3)+' วินาที':'–')+'</span><span>'+(r.correct?slowest-r.avg:0)+'</span>').join('')+'</span><small>เฉลี่ยเฉพาะตาที่ตอบถูก · เร็วกว่าทีมช้าสุดทุก 0.001 วินาที ได้ 1 แต้ม</small>';
  const students=individualRows(game.teams);
  $('save-pdf').textContent=students.length?'ดาวน์โหลด PDF รายบุคคล':'ดาวน์โหลด PDF รายข้อ';
  put('match-'+game.id,{id:game.id,idTime:Date.now(),date:new Date().toLocaleString('th-TH'),room:game.room,teams:game.teams,winners:champions.map(t=>t.name)});
  put('active',null);
  game.report={rows,students,champions,slowest,date:new Date().toLocaleString('th-TH')};
  $('report-msg').textContent=rows.map(r=>r.name+' ถูก '+r.correct+' ผิด '+(r.turns-r.correct)).join(' • ');
  sound('win');fireworks();crowd(); syncMusic(); window.scrollTo({ top: 0, behavior: 'smooth' });
}
function start(e) {
  unlockSound()
  e?.preventDefault(); teamFields(); practiceSettings(); const pool = filteredBank(), target = Number($('target').value);
  if (!pool.length) { $('setup-error').textContent = 'เลือกการคำนวณที่มีโจทย์อย่างน้อย 1 แบบ'; return; }
  const solo=$("solo").checked?Number($("practiceLength").value):0;
  const teams = teamDraft.slice(0, Number($('team-count').value)).map((t, i) => ({ ...t, members:[], name: t.name.trim(), color: COLORS[i], score: 0, history:[], turns:0, correct:0, ms:0 }));
  if(solo) teams.splice(0,teams.length,{...teams[0],name:"ฝึกคนเดียว",members:[]});
  if (teams.some(t => !t.name) || new Set(teams.map(t => t.name)).size !== teams.length) { $('setup-error').textContent = 'ตั้งชื่อทีมให้ครบ และไม่ซ้ำกัน'; return; }
  if (!solo && (!Number.isInteger(target) || target < 1 || target > 20)) return;
  if(!solo && read('active') && !game?.finished && !confirm('เริ่มใหม่แทนเกมที่ยังไม่จบหรือไม่?'))return;
  $('continueGame').hidden=true;

  stopClock(); game = { solo,id:crypto.randomUUID(), pool, room:$("room-name").value.trim()||"ไม่ระบุห้อง", teams, target:solo?solo:target, pace:solo?'auto':$('lesson-mode').value, seconds: Number($('seconds').value), deal:createDealer(pool,teams.length), active: 0, playOrder:$('play-order').value, askFirst:$('play-order').value==='ask', stage: 0, round: 0, paused: false, locked: false, finished: false };
  $('setup').hidden = true; $('winner').hidden = true; $('arena').hidden = false; $('setup-error').textContent = ''; nextQuestion(); syncMusic(); window.scrollTo({ top: 0, behavior: 'smooth' });
}
function toSetup() { $('practiceReview').hidden=true;if(!game?.solo)put("active",null);$('continueGame').hidden=!read('active');stopClock(); clearLesson(); game = null; $('setup').hidden = false; $('arena').hidden = true; $('winner').hidden = true; $('pause-overlay').hidden = true; countBank(); syncMusic(); }

let bus;
function effectBus(){
  if(bus)return bus;
  const limit=audio.createDynamicsCompressor();
  limit.threshold.value=-12;limit.knee.value=6;limit.ratio.value=8;
  limit.attack.value=.003;limit.release.value=.16;
  bus=audio.createGain();bus.gain.value=1.9;
  bus.connect(limit);limit.connect(audio.destination);
  return bus;
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden && audio && audio.state!=='running')audio.resume().catch(()=>{});
});

function beep(remaining,output){
  const pitch=660+(5-remaining)*110;
  tone(pitch,.24,0,.22,output,'clock');
  if(remaining<=3)tone(pitch*1.25,.16,.21,.18,output,'clock');
}
function tone(freq, seconds, delay = 0, volume = .14, output, group) {
  if (!output && !$('effects').matches('[aria-pressed=true]') && volume !== .012 || !audio) return;
  const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime + delay;
  osc.type = 'sine'; osc.frequency.value = freq; gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(volume, now + .025); gain.gain.exponentialRampToValueAtTime(.001, now + seconds);
  osc.connect(gain); gain.connect(output || (group ? channel(group) : volume===.012 ? channel('music') : effectBus())); osc.start(now); osc.stop(now + seconds + .03);
}
function sound(type,output) { if(filesOn&&!output)return gameClip(type); const notes = type === 'wrong' ? [330, 260] : type === 'tap' ? [660] : type === 'win' ? [523, 659, 784, 1046] : [523, 659, 784]; notes.forEach((n, i) => tone(n, .2, i * .12,.14,output,type==='win'?'win':undefined)); }
let stopRally=null;
$('track')?.addEventListener('change',syncMusic);
function playRally(ctx,preview=false){
  const mix=ctx.createGain();
  mix.gain.value=.065;
  mix.connect(channel('music'));
  const drums=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.1),ctx.sampleRate);
  const noise=drums.getChannelData(0);
  for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1;
  function note(time,type,hz,level,length){
    const env=ctx.createGain(),src=type==='hat'?ctx.createBufferSource():ctx.createOscillator();
    if(type==='hat'){
      src.buffer=drums;
      const hp=ctx.createBiquadFilter();
      hp.type='highpass';hp.frequency.value=5800;src.connect(hp);hp.connect(env);
    }else{
      src.type=type==='kick'?'sine':type;
      src.frequency.setValueAtTime(hz,time);
      if(type==='kick')src.frequency.exponentialRampToValueAtTime(49,time+.09);
      src.connect(env);
    }
    env.gain.setValueAtTime(0,time);
    env.gain.linearRampToValueAtTime(level,time+.006);
    env.gain.exponentialRampToValueAtTime(.0001,time+length);
    env.connect(mix);src.start(time);src.stop(time+length+.01);
  }
  const roots=[48,45,41,43,48,45,41,43];
  const hook=[[76,0,79,81,0,79,76,0],[72,76,0,81,84,0,81,0],
    [77,0,81,0,79,77,0,72],[74,0,0,79,0,74,76,0],
    [76,79,0,84,0,83,79,0],[81,0,76,72,0,76,81,0],
    [77,81,0,84,0,81,79,77],[74,0,79,0,83,0,0,0]];
  let next=ctx.currentTime+.02,step=0;
  const freq=m=>440*2**((m-69)/12);
  function schedule(){
    if(ctx.state!=='running')return;
    if(next<ctx.currentTime)next=ctx.currentTime+.01;
    while(next<ctx.currentTime+.11){
      const rush=!preview&&$('arena').classList.contains('rush')&&!$('arena').hidden;
      const i=step%8,bar=Math.floor(step/8)%8,pitch=hook[bar][i];
      if(i%2===0)note(next,'kick',148,.86,.16);
      if(i%2||rush)note(next,'hat',0,i%2?.24:.12,.055);
      if([0,3,4,6].includes(i))note(next,'triangle',freq(roots[bar]+(i===6?7:0)),.66,.22);
      if(pitch)note(next,'triangle',freq(pitch),rush?.2:.38,.27);
      step++;next+=30/(rush?150:132);
    }
  }
  schedule();
  const timer=setInterval(schedule,35);
  return ()=>{clearInterval(timer);mix.gain.setTargetAtTime(0,ctx.currentTime,.012);setTimeout(()=>mix.disconnect(),120)};
}

function syncMusic() {
  stopRally?.();stopRally=null;stopMedia(bg);
  clearInterval(melodyTimer); melodyTimer = null; if (!musicOn || $('soundLab').open || $('endCard').open || game?.finished || game?.paused || document.hidden || $('teacher-dialog').open) return;
  if(filesOn){playMedia(bg,$('track').value==='rally'?'rally':'classic',true);return}
  if(!audio)return;
  if($('track')?.value==='rally'){stopRally=playRally(audio);return}
  const melody = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1046, 880, 784, 659, 587];
  melodyTimer = setInterval(() => tone(melody[noteIndex++ % melody.length], .33, 0, .012), 450);
}
$('music').addEventListener('click', async () => { try { unlockSound(); if(!filesOn&&audio?.state!=='running'){try{await audio.resume()}catch{setPath(true)}} musicOn = !musicOn; $('music').textContent = musicOn ? '♫ ปิดดนตรี' : '♫ เปิดดนตรี'; $('music').setAttribute('aria-pressed', String(musicOn)); syncMusic(); } catch { $('music').textContent = 'เบราว์เซอร์นี้ไม่รองรับเสียง'; } });

const root=document.documentElement;
const standalone=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
function fullLabel(){
  $('fullscreen').textContent=isFull()?'⛶ ออกเต็มจอ':'⛶ เต็มจอ';
  $('fullscreen').hidden=standalone();
}
for(const e of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(e,fullLabel);
fullLabel();
$('fullscreen').addEventListener('click',async()=>{
  try{
    if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
  }catch{
    alert('บน iPad ให้เปิดเกมใน Safari แตะปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม” เปิดเป็นเว็บแอป แล้วเข้าเกมจากไอคอนบนหน้าจอโฮม');
  }
});

$('setup-form').addEventListener('submit', start); $('team-count').addEventListener('change', teamFields); $('mode').addEventListener('change', countBank); document.querySelectorAll('[name=op]').forEach(el => el.addEventListener('change', countBank));
$('submit').addEventListener('click', submit); $('pause').addEventListener('click', pause); $('resume').addEventListener('click', resume);
const appleTouch=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const hasContext=!!(window.AudioContext||window.webkitAudioContext);
let filesOn=appleTouch||!hasContext;
try{
 const pref=localStorage.getItem('bb.audio.path');
 if(hasContext&&pref)filesOn=pref==='files';
}catch{}
const mediaNode=()=>{
 const el=document.createElement('audio');
 el.preload='auto';el.setAttribute('playsinline','');
 return el;
};
const bg=mediaNode(),fx=mediaNode(),sample=mediaNode(),tapPlayer=mediaNode();
const volumeKey='bb.game.volumes.v1';
const classroomLevels=Object.freeze({tap:90,music:30,clock:100,win:100});
const levels={...classroomLevels};
try{
  const saved=JSON.parse(localStorage.getItem(volumeKey));
  for(const k of Object.keys(levels))if(Number.isFinite(saved?.[k]))levels[k]=Math.min(100,Math.max(0,saved[k]));
}catch{}
const channels=new Map(),mediaGains=new Map();
function channel(k){
  if(!channels.has(k)){
    const node=audio.createGain();
    node.gain.value=levels[k]/100;
    node.connect(k==='music'?audio.destination:effectBus());
    channels.set(k,node);
  }
  return channels.get(k);
}
function mediaLevel(el){
  const name=el.dataset.clip,key=['rally','classic'].includes(name)?'music':name;
  const value=(levels[key]??100)/100;
  // iPad may ignore HTMLMediaElement.volume. Route the file through a gain node there.
  if(appleTouch && audio && !mediaGains.has(el)){
    try{
      const gain=audio.createGain();
      gain.connect(audio.destination);
      audio.createMediaElementSource(el).connect(gain);
      mediaGains.set(el,gain);
    }catch{}
  }
  if(mediaGains.has(el))mediaGains.get(el).gain.value=value;
  else {el.muted=value===0;try{el.volume=value}catch{}}
}
function adjust(k,value){
  levels[k]=Number(value);
  $('vol-'+k).value=value;
  $('pct-'+k).textContent=value+'%';
  if(channels.has(k))channels.get(k).gain.setTargetAtTime(value/100,audio.currentTime,.01);
  for(const el of [bg,fx,tapPlayer,sample])if(el.dataset.clip)mediaLevel(el);
}
function rememberLevels(){
  try{localStorage.setItem(volumeKey,JSON.stringify(levels))}
  catch{$('labStatus').textContent='ปรับแล้ว แต่เครื่องนี้ไม่อนุญาตให้บันทึกค่า'}
}
for(const k of Object.keys(levels)){
  adjust(k,levels[k]);
  $('vol-'+k).oninput=e=>{adjust(k,e.target.value);rememberLevels()};
}
$('class-levels').onclick=()=>{
  stopSample('ตั้งเสียงห้องเรียนแล้ว • กด 90% · ดนตรี 30% · เตือน 100% · เชียร์ 100%');
  for(const [key,value] of Object.entries(classroomLevels))adjust(key,value);
  rememberLevels();
};
$('reset-levels').onclick=()=>{stopSample("คืนค่าทุกเสียงเป็น 100% แล้ว");for(const k of Object.keys(levels))adjust(k,100);rememberLevels()};

const mediaURL=name=>'./sounds/'+name+'.wav';
function useMedia(el,name){
 if(el.dataset.clip!==name){
   el.dataset.clip=name;
   el.src=mediaURL(name);
 }
}
function stopMedia(el){
 el.pause();el.onended=el.ontimeupdate=null;
}
function mediaError(el,e){
 if(e?.name==='AbortError')return;
 if(el===sample)stopSample('เปิดไฟล์ไม่ได้ • แตะลิงก์ฟังโดยตรงด้านล่าง');
 else if(el===bg){
   musicOn=false;
   $('music').textContent='♫ ลองเปิดดนตรีอีกครั้ง';
   $('music').setAttribute('aria-pressed','false');
 }else $('testSound').textContent='🎧 แตะทดสอบเสียง';
}
function playMedia(el,name,loop=false,offset=0){
 stopMedia(el);
 useMedia(el,name);
 mediaLevel(el);
 el.loop=loop;
 el.currentTime=offset;
 el.play()?.catch(e=>mediaError(el,e));
}
function gameClip(name,offset=0){
 if($('effects').getAttribute('aria-pressed')==='true')playMedia(fx,name,false,offset);
}
function setPath(value){
 filesOn=value||!hasContext;
 $('soundPath').value=filesOn?'files':'web';
 $('soundPath').querySelector('[value=web]').disabled=!hasContext;
}
setPath(filesOn);
$('soundPath').onchange=()=>{
 stopSample('แตะปุ่มเสียงที่ต้องการฟัง');
 setPath($('soundPath').value==='files');
 try{localStorage.setItem('bb.audio.path',filesOn?'files':'web')}catch{}
 unlockSound();
};
function fileSample(type,id){
 const name=type==='music'?'rally':type;
 $('labStatus').textContent={tap:'เสียงกด',win:'เสียงเชียร์ตอนชนะ',music:'♫ ลุ้นดาว • 15 วินาที',correct:'✓ ตอบถูก',wrong:'× ตอบผิด',clock:'⏱ 5 วินาที'}[type];
 playMedia(sample,name,type==='music');
 const done=()=>{if(id===labId)stopSample('เล่นจบแล้ว • แตะเพื่อฟังอีกครั้ง')};
 sample.onended=done;
 if(type==='clock')sample.ontimeupdate=()=>{$('labStatus').textContent='⏱ '+Math.max(1,5-Math.floor(sample.currentTime))+' วินาที'};
 if(type==='music')labTimer=setTimeout(done,15000);
}

let wasPlaying=false,previewBus,stopSong,labTimer,labId=0;
function interruptFor(card){
  wasPlaying=!!game&&!game.finished&&!game.paused;
  if(wasPlaying)pause();
  card.showModal();
  syncMusic();
}
function returnToPlay(){
  if(wasPlaying && !document.hidden)resume();else syncMusic();
  wasPlaying=false;
}
$('end').onclick=()=>interruptFor($('endCard'));
$('keepGame').onclick=()=>$('endCard').close();
$('leaveGame').onclick=()=>$('endCard').close('end');
$('endCard').onclose=()=>{
  if($('endCard').returnValue==='end'){
    $('endCard').returnValue='';
    wasPlaying=false;toSetup();
  }else returnToPlay();
};
function stopSample(message='หยุดเสียงแล้ว'){
  labId++;stopMedia(sample);
  clearTimeout(labTimer);
  stopSong?.();stopSong=null;
  previewBus?.disconnect();previewBus=null;
  $('labStop').disabled=true;
  $('labStatus').textContent=message;
  for(const b of document.querySelectorAll('[data-sample]'))b.setAttribute('aria-pressed','false');
}
function openLab(){
  stopMedia(fx);
  unlockSound();
  interruptFor($('soundLab'));
  stopSample('ทดสอบได้แม้ปิดเสียงในเกม');
}
$('testSound').onclick=openLab;
$('labClose').onclick=()=>$('soundLab').close();
$('labStop').onclick=()=>stopSample();
$('soundLab').onclose=()=>{stopSample();returnToPlay()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('soundLab').open)stopSample()});
for(const b of document.querySelectorAll('[data-sample]')){
  b.onclick=async()=>{
    stopSample('กำลังเปิดเสียง…');
    const id=labId,type=b.dataset.sample;
    $('labStop').disabled=false;
    b.setAttribute('aria-pressed','true');
    try{
      unlockSound();
      if(filesOn||!audio){setPath(true);fileSample(type,id);return}
      if(audio.state!=='running'){
        labTimer=setTimeout(()=>{if(id===labId){setPath(true);stopSample('สลับเป็นไฟล์เสียงแล้ว • แตะเพื่อฟังอีกครั้ง')}},2500);
        await audio.resume();
        if(id!==labId)return;
        clearTimeout(labTimer);
      }
      if(audio.state!=='running')throw Error();
      const done=()=>stopSample('เล่นจบแล้ว • แตะเพื่อฟังอีกครั้ง');
      if(type==='music'){
        $('labStatus').textContent='♫ ลุ้นดาว • ตัวอย่าง 15 วินาที';
        stopSong=playRally(audio,true);
        labTimer=setTimeout(done,15000);
      }else{
        previewBus=audio.createGain();previewBus.connect(Object.hasOwn(levels,type)?channel(type):effectBus());
        if(type==='tap'){
          $('labStatus').textContent='เสียงกด';
          tone(880,.16,0,.30,previewBus);tone(1318,.22,.055,.28,previewBus);
          labTimer=setTimeout(done,450);
        }else if(type==='win'){
          $('labStatus').textContent='เสียงเชียร์ตอนชนะ';
          sound('win',previewBus);crowd(previewBus);labTimer=setTimeout(done,3200);
        }else if(type==='clock'){
          let n=5;
          const tick=()=>{
            if(!n)return done();
            $('labStatus').textContent='⏱ '+n+' วินาที';
            beep(n--,previewBus);
            labTimer=setTimeout(tick,1000);
          };
          tick();
        }else{
          $('labStatus').textContent=type==='correct'?'✓ ตอบถูก':'× ตอบผิด';
          sound(type,previewBus);
          labTimer=setTimeout(done,750);
        }
      }
    }catch{if(id===labId){setPath(true);fileSample(type,id)}}
  };
}

$('again').addEventListener('click', () => start()); $('back-setup').addEventListener('click', toSetup);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); syncMusic(); });
function libraryList(selected = editId) {
  renderCatalog();
  $('question-list').innerHTML = bank.map((q, i) => `<option value="${esc(q.id)}">${i + 1}. ${depthOf(q)} ขั้น • ${q.mode === 'decimal' ? 'ทศนิยม' : 'จำนวนนับ'} · ${LABELS[q.op]} · ${esc(q.problem.slice(0, 85))}</option>`).join('');
  if (bank.some(q => q.id === selected)) $('question-list').value = selected;
}
$('prior').innerHTML='<label>จำนวนเริ่มต้น<input id="initialA" type="number" min="0.1" max="50" step="0.1" required></label>'+
 [1,2].map(i=>`<fieldset id="prior${i}"><legend>ขั้นที่ ${i}</legend><div class="settings-grid"><label>การคำนวณ<select id="op${i}">${$('edit-op').innerHTML}</select></label><label>จำนวนถัดไป<input id="b${i}" type="number" min="0.1" max="50" step="0.1" required></label><label>หาอะไร<input id="goal${i}" maxlength="200" required></label><label>หน่วย<input id="unit${i}" maxlength="50" required></label></div><label>เหตุผล<input id="why${i}" maxlength="700"></label></fieldset>`).join('');
function setDepth(){
 const n=Number($('edit-depth').value);
 $('prior').hidden=$('initialA').disabled=$('whyBox').hidden=n===1;
 for(let i=1;i<=2;i++)$('prior'+i).hidden=$('prior'+i).disabled=n<=i;
 $('edit-a').readOnly=n>1;
 $('lastStep').textContent=n>1?'ขั้นที่ '+n+' • จำนวนที่ 1 มาจากผลขั้นก่อนหน้า':'ขั้นที่ 1';
}
$('edit-depth').onchange=()=>{setDepth();preview()};
function fillSteps(q){
 $('edit-depth').value=q?depthOf(q):$('filterBank').value||$('depth').value;
 $('initialA').value=q?.steps?.[0].a??q?.a??12;
 $('finalWhy').value=q?.why||'';
 for(let i=1;i<=2;i++){
   const s=q?.steps?.slice(0,-1)[i-1];
   for(const key of ['op','b','goal','unit','why'])$(key+i).value=s?.[key]??(key==='op'?'add':'');
 }
 setDepth();
}


function loadEditor(q) {
  fillSteps(q);
  editId = q?.id || null; q ||= { mode: 'integer', op: 'add', a: 12, b: 8, problem: '', givens: [], ask: '', unit: '' };
  for (const key of ['mode', 'op', 'a', 'b', 'problem', 'ask', 'unit']) $(`edit-${key}`).value = q[key]; $('edit-givens').value = q.givens.join('\n'); $('delete-question').disabled = !editId; preview();
}
function editorQuestion() { const base={ id: editId || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, mode: $('edit-mode').value, op: $('edit-op').value, a: Number($('edit-a').value), b: Number($('edit-b').value), problem: $('edit-problem').value.trim(), givens: $('edit-givens').value.split('\n').map(v => v.trim()).filter(Boolean), ask: $('edit-ask').value.trim(), unit: $('edit-unit').value.trim() };
 const parts=[];
 const n=Number($('edit-depth').value);
 if(n>1)base.a=Number($('initialA').value);
 for(let i=1;i<n;i++)parts.push({op:$('op'+i).value,b:Number($('b'+i).value),unit:$('unit'+i).value.trim(),goal:$('goal'+i).value.trim(),why:$('why'+i).value.trim()});
 parts.push({op:base.op,b:base.b,why:$('finalWhy').value.trim()});
 const old=bank.find(q=>q.id===editId);
 return compose(base,parts,old?.problem===base.problem&&old.ask===base.ask?old.goals:[]);
}
function preview(){
 const q=editorQuestion();
 if(q.steps)$('edit-a').value=Number.isFinite(q.a)?q.a:'';
 $('edit-preview').textContent=check(q)||answerLine(q);
}
function persist(next) { if(!isTeacher())return false; try { if(!put("bank",{version:2,questions:next}))return false; bank = next; countBank(); return true; } catch { $('library-status').textContent = 'บันทึกไม่ได้: พื้นที่จัดเก็บเต็มหรือถูกปิด กรุณาส่งออกคลังสำรองก่อน'; return false; } }
$('teacher').addEventListener('click', () => { if(!isTeacher()){alert('กรุณาเข้าสู่ระบบด้วยบัญชีครูเพื่อแก้คลังโจทย์');return} pause(); $('pause-overlay').hidden = true; libraryList(); loadEditor(bank.find(q => q.id === editId) || bank[0]); $('library-status').textContent = storageIssue; $('teacher-dialog').showModal(); syncMusic(); });
function closeTeacher() { $('teacher-dialog').close(); if (game?.paused) $('pause-overlay').hidden = false; syncMusic(); }
$('close-teacher').addEventListener('click', closeTeacher); $('teacher-dialog').addEventListener('cancel', e => { e.preventDefault(); closeTeacher(); });
$('question-list').addEventListener('change', () => loadEditor(bank.find(q => q.id === $('question-list').value))); $('new-question').addEventListener('click', () => { loadEditor(null); $('library-status').textContent = 'โจทย์ใหม่: กรอกข้อมูลให้ครบแล้วบันทึก'; });
$('question-form').addEventListener('input', preview);
$('question-form').addEventListener('submit', e => { e.preventDefault(); const q = editorQuestion(), error = check(q) || (!fitsClass(q) && "ใช้จำนวนและคำตอบไม่เกิน 50 ทศนิยมไม่เกิน 1 ตำแหน่ง"); if (error) { $('library-status').textContent = error; return; } const prev=bank.find(v=>v.id===editId); if(prev&&depthOf(prev)!==depthOf(q)&&bank.filter(t=>depthOf(t)===depthOf(prev)).length===1){$("library-status").textContent='ต้องเก็บอย่างน้อย 1 ข้อต่อระดับ';return} if(!editId&&bank.length>=1000){$('library-status').textContent='คลังเต็ม 1,000 ข้อ';return} const next = editId ? bank.map(old => old.id === editId ? q : old) : [...bank, q]; if (!persist(next)) return; editId = q.id; libraryList(); loadEditor(q); $('library-status').textContent = 'บันทึกแล้ว ✓ ใช้โจทย์ที่แก้ในเกมใหม่ (เกมปัจจุบันใช้คลังเดิม)'; });
$('delete-question').addEventListener('click', () => { const selected=bank.find(q=>q.id===editId); if(!selected)return; if (bank.filter(q=>depthOf(q)===depthOf(selected)).length<=1) { $('library-status').textContent = 'ต้องเก็บอย่างน้อย 1 ข้อต่อระดับ'; return; } if (!editId || !confirm('ลบโจทย์นี้จากคลังบัญชีครู? ส่งออกคลังสำรองก่อนได้')) return; if (persist(bank.filter(q => q.id !== editId))) { libraryList(null); loadEditor(bank[0]); $('library-status').textContent = 'ลบโจทย์แล้ว'; } });
$('allBank').onclick=e=>{
 const button=e.target.closest('[data-edit-id]');
 if(!button)return;
 const q=bank.find(item=>item.id===button.dataset.editId);
 $('question-list').value=q.id;
 loadEditor(q);
 $('edit-depth').focus();
 $('question-form').scrollIntoView({block:'start'});
};
const allQuestions=()=>bank;
function renderCatalog(){
 const list=allQuestions(),word=$('findBank').value.trim(),level=Number($('filterBank').value);
 const rows=list.filter(q=>(!level||depthOf(q)===level)&&[q.problem,q.ask,...q.givens,q.unit].some(t=>t.includes(word)));
 $('foundBank').textContent='พบ '+rows.length+' จาก '+list.length+' ข้อ • แตะโจทย์เพื่อดูเฉลย';
 $('allBank').innerHTML=rows.map((q,i)=>'<details><summary>'+(i+1)+'. '+depthOf(q)+' ขั้น • '+(q.mode==='decimal'?'ทศนิยม':'จำนวนนับ')+' • '+esc(q.problem)+'</summary><p>ถาม • '+esc(q.ask)+'</p><p>กำหนด • '+esc(q.givens.join(' / '))+'</p><b>'+esc(answerLine(q))+'</b><p><button type="button" data-edit-id="'+esc(q.id)+'">แก้ไขข้อนี้</button></p></details>').join('');
 $('allBank').scrollTop=0;
}
$('findBank').oninput=renderCatalog;
$('filterBank').onchange=renderCatalog;
$('export').onclick=()=>{
 const csv=exportRows(bank);
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
 a.download='barbew-questions.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
$('import').addEventListener('change', async e => { const file = e.target.files[0]; if (!file) return; try { if (file.size > 3000000) throw Error('ไฟล์ต้องไม่เกิน 3 MB'); const incoming=importRows(await file.text()); const levels=[...new Set(incoming.map(depthOf))];const questions=[...bank.filter(q=>!levels.includes(depthOf(q))),...incoming]; if ( !Array.isArray(questions) || !questions.length || questions.length > 1000 || new Set(questions.map(q => q?.id)).size !== questions.length || questions.some(q => typeof q?.id !== 'string' || !q.id || validateQuestion(q))) throw Error('ไฟล์คลังไม่ถูกต้อง กรุณาใช้ไฟล์ CSV ที่ส่งออกจากเกม'); if (!confirm(`นำเข้า ${incoming.length} ข้อแทนคลังระดับ ${levels.join(", ")} ขั้นตอนทั้งหมด (ระดับอื่นคงเดิม)? ควรส่งออกคลังเดิมสำรองก่อน`)) return; if(incoming.some(q=>!fitsClass(q)))throw Error('ตรวจจำนวนในโจทย์และป้าย ไม่เกิน 50 และทศนิยม 1 ตำแหน่ง'); if (persist(questions)) { libraryList(null); loadEditor(bank[0]); $('library-status').textContent = `นำเข้าสำเร็จ ${incoming.length} ข้อ เริ่มเกมใหม่เพื่อใช้คลังนี้`; } } catch (error) { $('library-status').textContent = error.message || 'นำเข้าไฟล์ไม่ได้'; } finally { e.target.value = ''; } });
teamFields(); countBank(); if (storageIssue) $('setup-error').textContent = storageIssue;

document.addEventListener('click',e=>{
  if(e.target.closest('.popCard,#testSound')||!e.target.closest('button,input,select,label'))return;
  const toggle=$('effects');
  if(e.target.closest('#effects')){
    const on=toggle.getAttribute('aria-pressed')!=='true';
    if(!on){stopMedia(fx);stopMedia(tapPlayer)}
    toggle.setAttribute('aria-pressed',String(on));toggle.textContent=on?'🔊 เสียง':'🔇 เสียง';
  }
  if(toggle.getAttribute('aria-pressed')!=='true')return;
  try{
    unlockSound();
    if(filesOn){playMedia(tapPlayer,'tap');return}
    if(audio.state!=='running')audio.resume();
    tone(880,.16,0,.30,null,'tap');tone(1318,.22,.055,.28,null,'tap');
  }catch{}
},true);

$('cast').innerHTML=COLORS.map((color,hat)=>mascot({color,hat})).join('');
import('./portraits.js?v=3').catch(()=>{/* Keep CSS faces on devices without WebGL. */});

// Show a larger replay without changing the size of the answer grid.
function celebrateTurn(ok){
  const team=game.teams[game.active];
  const el=document.createElement('div');
  el.className='replay '+(ok?'up':'down');
  el.setAttribute('aria-hidden','true');
  el.innerHTML=mascot(team,ok?'•ᴗ•':'•﹏•')+'<strong></strong>';
  el.lastChild.textContent=team.name+(ok?' · ถูกต้อง!':' · สู้ต่อไปนะ');
  el.querySelector('.mascot-wrap').classList.add(ok?'joy':'sad');
  if(ok) for(let i=0;i<6;i++){
    const bit=document.createElement('b');
    bit.textContent='•';
    bit.style.setProperty('--x',((i-2.5)*32)+'px');
    bit.style.animationDelay=(.22+i*.11)+'s';
    el.firstChild.append(bit);
  }
  $('arena').append(el);
  document.dispatchEvent(new Event('portraits'));
  setTimeout(()=>el.remove(),1500);
}
function fireworks(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const canvas=document.createElement('canvas');
  canvas.className='fireworks';
  canvas.setAttribute('aria-hidden','true');
  $('winner').append(canvas);
  const ctx=canvas.getContext('2d'), start=performance.now();
  let sparks=[],burst=0;
  function frame(now){
    if($('winner').hidden || now-start>5900){canvas.remove();return}
    if(canvas.width!==innerWidth || canvas.height!==innerHeight){
      canvas.width=innerWidth;canvas.height=innerHeight;
    }
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(burst<13 && now-start>=burst*340){
      const x=innerWidth*(burst%2?.72+Math.random()*.23:.05+Math.random()*.23);
      const y=innerHeight*(.12+Math.random()*.55);
      const color=['#ffd450','#ff78b7','#76fff2','#ac90ff','#fff8bf'][burst++%5];
      for(let i=0;i<64;i++){
        const angle=i*Math.PI/32,speed=(.12+Math.random()*.2)*Math.min(innerWidth,innerHeight);
        sparks.push({x,y,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),color,born:now});
      }
    }
    sparks=sparks.filter(s=>now-s.born<1250);
    for(const s of sparks){
      const t=(now-s.born)/1000,d=1-Math.exp(-t*1.7);
      ctx.globalAlpha=1-t/1.25;ctx.strokeStyle=s.color;ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(s.x+s.vx*d,s.y+s.vy*d+105*t*t);
      ctx.lineTo(s.x+s.vx*(d-.038),s.y+s.vy*(d-.038)+105*t*t-6*t);ctx.stroke();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function crowd(output){
  if(!audio || (!output && (filesOn || $('effects').getAttribute('aria-pressed')!=='true')))return;
  const rate=audio.sampleRate,buffer=audio.createBuffer(1,rate*3,rate),samples=buffer.getChannelData(0);
  // Overlapping rising and falling vowel-like calls, with staggered applause.
  for(let j=0;j<28;j++){
    const offset=Math.floor(Math.random()*rate*.65),pitch=240+Math.random()*270;
    const length=Math.floor(rate*(1.2+Math.random()*1.1));
    let phase=0;
    for(let i=0;i<length;i++){
      const t=i/length;
      phase+=2*Math.PI*pitch*(1+.48*Math.sin(Math.PI*Math.pow(t,.6))+.022*Math.sin(t*46+j))/rate;
      samples[offset+i]+=.024*Math.sin(Math.PI*t)*(Math.sin(phase)+.38*Math.sin(2*phase)+.14*Math.sin(3*phase));
    }
  }
  for(let j=0;j<175;j++){
    const offset=Math.floor(Math.random()*rate*2.88);
    for(let i=0;i<rate*.09;i++)samples[offset+i]+=(Math.random()-.5)*.2*Math.exp(-i*55/rate);
  }
  const source=audio.createBufferSource();source.buffer=buffer;source.connect(output||channel('win'));source.start();
  const stop=()=>source.stop();
  const buttons=[$('effects'),$('again'),$('back-setup')];
  buttons.forEach(b=>b.addEventListener('click',stop));
  source.onended=()=>buttons.forEach(b=>b.removeEventListener('click',stop));
}


for(const format of ['pdf','png']){
  const button=$('save-'+format);
  button.onclick=async()=>{
    const data=game.report;
    button.disabled=true;
    const original=button.textContent;
    button.textContent='กำลังจัดทำ…';
    const done=ok=>{
      button.disabled=false;button.textContent=original;
      if(!ok)alert('ไม่สามารถสร้างไฟล์ได้ กรุณาลองอีกครั้ง');
    };
    try{
      await import('./reports.js?v=sarabun1');
      document.dispatchEvent(new CustomEvent('export-results',{detail:{data,format,done}}));
    }catch{done(false)}
  };
}

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
function checkpoint(){
  if(!game||game.solo||game.finished||restoring)return
  const {id,teams,target,room,pace,seconds,active,stage,round,questions,options,selected,locked,lastLap,pool}=game
  const elapsed=game.elapsed+(game.paused?0:performance.now()-game.began)
  const remaining=game.paused?game.remaining:Math.max(0,game.deadline-performance.now())
  put('active',{work:game.work,playOrder:game.playOrder,askFirst:!!game.askFirst,id,teams,target,room,pace,seconds,active,stage,round,questions,options,selected,locked,lastLap,pool,elapsed,remaining,dealer:game.deal.state()})
}
function restoreGame(){
  $('solo').checked=false;practiceSettings();
  const saved=read('active')
  if(!saved||game&&!game.finished)return
  restoring=true
  try{
    game={...structuredClone(saved),deal:createDealer(saved.pool,saved.teams.length,Math.random,structuredClone(saved.dealer))}
    $('setup').hidden=$('winner').hidden=$('continueGame').hidden=true
    $('arena').hidden=false
    $('play-order').value=game.playOrder || (game.askFirst?'ask':'facts')
    updatePlaySettings()
    $('team-count').value=game.teams.length
    $('target').value=game.target
    $('seconds').value=game.seconds
    $('lesson-mode').value=game.pace
    $('depth').value=String(game.pool[0].steps?.length||1)
    $('mode').value=game.pool[0].mode
    document.querySelectorAll('[name=op]').forEach(c=>c.checked=game.pool.some(q=>q.op===c.value))
    $('team-names').replaceChildren()
    game.teams.forEach((t,i)=>teamDraft[i]={name:t.name,hat:t.hat})
    teamFields()
    $('room-name').value=game.room

    if(saved.locked){restoring=false;advance();return}
    nextQuestion()
    for(const id of saved.selected)choose(id)
    game.elapsed=saved.elapsed
    startClock(saved.remaining)
  }finally{restoring=false}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()})
window.addEventListener('team-reload',()=>{restoring=true;location.reload()})
window.addEventListener('pagehide',checkpoint)
setInterval(()=>{if(game&&!game.paused&&!game.locked&&!game.finished)checkpoint()},15000)
$('continueGame').onclick=restoreGame
installReports()
$('setup-form').inert=true
Promise.all([initCloud(),verifyLessonAccess()]).then(([,allowed])=>{
  const last=savedLineups()[0]
  if(last)useLineup(last)
  watchLineups(refreshSets)
  lessonAdmin=allowed
  updatePlaySettings()
  if(isTeacher()){
    const saved=read('bank')
    if(saved?.version===2&&Array.isArray(saved.questions)||Array.isArray(saved)&&saved.length)bank=restoreBank(saved)
    if(!saved && localStorage.getItem(BANK_KEY) && confirm('นำคลังโจทย์เดิมบนเครื่องนี้เข้าบัญชีครูหรือไม่?')){
      const old=JSON.parse(localStorage.getItem(BANK_KEY))
      if(old?.length&&!old.some(q=>validateQuestion(q)))persist(restoreBank(old))
    }
  }else $('teacher').textContent='🔒 คลังโจทย์ครู'
  countBank()
  $('continueGame').hidden=!read('active')
}).finally(()=>{$('setup-form').inert=false})
function unlockSound(){
  if(filesOn&&(!appleTouch||!hasContext))return;
  try{
    if(navigator.audioSession && navigator.audioSession.type!=='playback')navigator.audioSession.type='playback';
  }catch{}
  try{
    if(!audio || audio.state==='closed'){
      bus=null;channels.clear();
      audio=new (window.AudioContext||window.webkitAudioContext)();
    }else if(audio.state==='running')return;
    audio.resume().catch(()=>{});
    const warm=audio.createBufferSource();
    warm.buffer=audio.createBuffer(1,1,audio.sampleRate);
    warm.connect(audio.destination);
    warm.start();
  }catch{setPath(true)}
}
document.addEventListener('touchend',()=>{
  if(musicOn || $('effects').getAttribute('aria-pressed')==='true')unlockSound();
},{capture:true,passive:true});
window.addEventListener('pageshow',()=>{if(audio && (musicOn || $('effects').getAttribute('aria-pressed')==='true'))unlockSound()});

const practiceAccount=JSON.parse(sessionStorage.getItem('bb.account')||'null');
function practiceSettings(){
  const solo=$('solo').checked;
  $('setup').classList.toggle('practising',solo);
  $('practiceCount').hidden=!solo;
  $('soloHint').textContent=practiceAccount?.token?'จบแล้วส่งคะแนนให้ครูได้':'เข้าสู่ระบบก่อนเริ่มหากต้องการส่งคะแนน';
  for(const id of ['team-count','target','lesson-mode']){
    $(id).closest('label').classList.toggle('teamOnly',solo);
    $(id).disabled=solo;
  }
  $('team-names').querySelectorAll('input,select,textarea').forEach(x=>x.disabled=solo);
  $('setup-form').querySelector('[type=submit]').textContent=solo?'เริ่มฝึก ✨':'เริ่มแข่งขัน ✨';
}
$('solo').onchange=practiceSettings;
practiceSettings();

function finishPractice(){
  game.finished=true;
  syncMusic();
  $('arena').hidden=true;
  const view=$('practiceReview'),id=game.id;
  const attempts=game.teams[0].history.map(a=>({...a,label:['โจทย์กำหนดอะไร','โจทย์ถามอะไร','หาคำตอบ'][a.stage]}));
  const score=game.teams[0].score+'/'+game.solo;
  const lesson=['mode','depth','play-order'].map(k=>$(k).selectedOptions[0].textContent).join(' • ');
  view.innerHTML='<h2>ผลฝึกของฉัน • '+score+' ดาว</h2><p>'+esc(lesson)+'</p><p>ตอบถูกครบทั้งข้อได้ 1 ดาว ตอบผิดหรือหมดเวลาไม่ได้ดาว</p>'+
    (practiceAccount?.token?'<button class="primary" id="sendPractice">ส่งคะแนนให้ครู</button>':'<a href="/club/">เข้าสู่ระบบเพื่อส่งคะแนนในการฝึกครั้งถัดไป</a>')+
    ' <button id="retryPractice">กลับไปเลือกบทเรียน</button><p role="status" id="practiceStatus"></p>'+
    attempts.map(a=>'<article><b>ข้อ '+a.round+' • '+a.label+' • '+esc(a.status)+'</b><p>'+esc(a.problem)+'</p>เลือก '+esc(a.picked)+(lessonAdmin||a.stage!==2?'<br>เฉลย '+esc(a.answer):'')+'</article>').join('');
  view.hidden=false;
  window.scrollTo(0,0);
  $('retryPractice').onclick=toSetup;
  if(!$('sendPractice'))return;
  $('sendPractice').onclick=async function(){
    this.disabled=$('retryPractice').disabled=true;
    $('practiceStatus').textContent='กำลังส่ง…';
    try{
      const arg={id,kind:'bar',ver:0,send:true,title:'ฝึกบาร์บิ้วชวนคิด '+score+' • '+lesson,body:{tool:'practice',score,lesson,attempts,finished:true}};
      const call=async(op,arg)=>{
        const response=await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,token:practiceAccount.token,arg}),signal:AbortSignal.timeout(20000)});
        if(response.status===409 && op==='write')return null;
        if(!response.ok)throw Error();
        return response.json();
      };
      const result=await call('write',arg);
      if(!result?.ver && !(await call('read',{id}))?.sent)throw Error();
      $('practiceStatus').textContent='ส่งคะแนนให้ครูแล้ว • ดูย้อนหลังได้ในคลังงาน';
      this.textContent='ส่งแล้ว ✓';
    }catch{
      $('practiceStatus').textContent='ยังยืนยันการส่งไม่ได้ โปรดตรวจการเชื่อมต่อและการเข้าสู่ระบบ แล้วลองอีกครั้ง';
      this.disabled=false;
    }finally{$('retryPractice').disabled=false}
  };
}
