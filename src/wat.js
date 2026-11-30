import {mountSemantic} from './wat-semantic.js';
import {coachHint,makeCoach} from './wat-coach.js';
import {mountPeer} from './wat-peer.js';
import {renderMarks} from './wat-marks.js';
import {thaiCues} from './wat-review.js';
import {createPageBuilder} from './page-builder.js';
import {bank,derive,validProblem,estimateError} from './wat-bank.js';
const $=id=>document.getElementById(id);
const coach=makeCoach($('coach'));
let custom=[];try{custom=JSON.parse(localStorage.getItem('barbew.wat.bank')||'[]').filter(validProblem)}catch{}
const selector=$('problemSelect');let problem;let key;let state;let identity={room:'LOCAL',learner:'GUEST'};try{const x=JSON.parse(localStorage.getItem('barbew.wat.identity')||'null');if(x&&/^[A-Z0-9_-]{1,30}$/.test(x.room)&&/^[A-Z0-9_-]{1,30}$/.test(x.learner))identity=x}catch{}
function generatedProblem(id){
 const match=/^random-([0-2])-(\d+)-(\d+)-(\d+)-(\d+)-(\d+)-[a-f0-9-]+$/.exec(id);
 if(!match)return null;
 const [level,count,price,paper,threshold,discount]=match.slice(1).map(Number);
 const p={...bank[level],id,name:'โจทย์สุ่ม — '+bank[level].name,count,price,paper,threshold,discount};
 return validProblem(p)?p:null;
}
function load(id){problem=derive([...bank,...custom].find(p=>p.id===id)||generatedProblem(id)||bank[0]);key='barbew.wat.practice.v3.'+identity.room+'.'+identity.learner+'.'+problem.id;state={step:0,answers:{},attempts:[],results:{},drawing:null};try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&saved.answers&&Array.isArray(saved.attempts)&&saved.results&&Number.isInteger(saved.step)&&saved.step>=0&&saved.step<6)state=saved}catch{} }
const lastPracticeKey=()=> 'barbew.wat.last-practice.'+identity.room+'.'+identity.learner;
let lastPractice;
try{lastPractice=localStorage.getItem(lastPracticeKey())}catch{}
load(lastPractice||bank[0].id);$('learnerCode').value=identity.learner;$('roomCode').value=identity.room;
function populate(){selector.replaceChildren();for(const p of [...bank,...custom,...(problem.id.startsWith('random-')?[problem]:[])]){const o=document.createElement('option');o.value=p.id;o.textContent=p.level+' — '+p.name;selector.append(o)}selector.value=problem.id;}
populate();
const titles=['W1 ระบุสิ่งที่ต้องการหา','W2 คัดกรองสิ่งที่กำหนด','A3 วิเคราะห์สิ่งที่ยังไม่ทราบค่า','A4 วางแผนและแสดงวิธีทำ','T5 ตรวจสอบร่วมกับเพื่อน','T6 คาดคะเนและสรุป'];
const hints=['อ่านประโยคสุดท้าย แล้วคิดว่าต้องหาจำนวนอะไร','อย่าลืมเงื่อนไขยอดซื้อขั้นต่ำ','หาค่าแฟ้มทั้งหมดก่อน แล้วจึงหายอดรวม','ตรวจว่าต้องได้ส่วนลดหรือไม่ก่อนลบ','นำส่วนลดบวกกลับเข้าไปในยอดจ่าย','ลองปัดราคาเป็นจำนวนที่คำนวณง่าย แล้วอธิบายเหตุผล'];
const editor=createPageBuilder($('pageBlocks'),()=>{});
let initialized=false;
const tools=$('tools');
function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;tools.append(b);return b}
for(const [name,tool] of [['เลือก/ย้าย','select'],['สร้างบาร์','bar'],['ข้อความ','text'],['เส้นตรง','line'],['เส้นประ','dashed'],['วงเล็บ','bracket'],['ปีกกา','brace'],['แบ่งช่อง','scissors-solid']]){button(name,e=>{tools.querySelectorAll('button').forEach(b=>b.classList.remove('active'));e.currentTarget.classList.add('active');editor.setTool(tool)})}
for(const [name,fn] of [['เพิ่มกล่องวาด',()=>editor.addDrawing()],['เพิ่มข้อความ',()=>editor.addText()],['กรอบข้อความ',()=>editor.toggleTextBorder()],['คัดลอก',()=>editor.copySelected()],['วาง',()=>editor.pasteClipboard()],['ลบ',()=>editor.deleteSelected()],['ย้อนกลับ',()=>editor.undo()]])button(name,fn);
const color=document.createElement('input');color.type='color';color.value='#85b6ef';color.setAttribute('aria-label','สีบาร์');color.oninput=()=>editor.setColor(color.value);tools.append(color);
function save(){state.learnerCode=identity.learner;state.roomCode=identity.room;if(initialized)state.drawing=editor.snapshot();try{localStorage.setItem(key,JSON.stringify(state));localStorage.setItem(lastPracticeKey(),problem.id);$('storage').textContent='บันทึกในเบราว์เซอร์นี้แล้ว'}catch{$('storage').textContent='บันทึกอัตโนมัติไม่ได้ กรุณาส่งออกผลงาน'}}

const checks=['ตัวเลขและเครื่องหมาย','ตำแหน่งจุดทศนิยม','หน่วยของคำตอบ','เงื่อนไขส่วนลด','คำนวณย้อนกลับ'];
function field(name,label,type='text',opts=[]){const l=document.createElement('label');l.textContent=label;let el=document.createElement(type==='textarea'?'textarea':type==='select'?'select':'input');if(type==='select'){for(const v of ['กรุณาเลือก',...opts]){const o=document.createElement('option');o.textContent=v;o.value=v==='กรุณาเลือก'?'':v;el.append(o)}}else if(type!=='textarea'){el.type=type;if(type==='number')el.step='any'}el.value=state.answers[name]??'';el.oninput=()=>{state.answers[name]=el.value;delete state.results[state.step];$('feedback').textContent='';save();updateNav()};l.append(el);$('fields').append(l)}
function choices(name,values){for(const v of values){const l=document.createElement('label'),el=document.createElement('input');el.type='checkbox';el.checked=(state.answers[name]||[]).includes(v);el.onchange=()=>{const s=new Set(state.answers[name]||[]);el.checked?s.add(v):s.delete(v);state.answers[name]=[...s];delete state.results[state.step];save();updateNav()};l.append(el,document.createTextNode(' '+v));$('fields').append(l)}}
function updateNav(){ $('next').disabled=state.step===0&&state.results[0]?.status!=='correct'; $('steps').replaceChildren();titles.forEach((t,i)=>{const b=document.createElement('button');b.textContent=(state.results[i]?.status==='correct'?'✓ ':'')+t;b.setAttribute('aria-current',i===state.step?'step':'false');b.disabled=i>0&&state.step===0&&state.results[0]?.status!=='correct';b.onclick=()=>go(i);$('steps').append(b)});}
let markMode='underline';
const markHelp=document.createElement('p');
markHelp.setAttribute('role','status');
$('markTools').after(markHelp);
function paintMarks(){const active=state.step<2; $('markTools').hidden=!active;
markHelp.hidden=!active;
if(active){
 const tool=$('markTools').querySelector('[aria-pressed="true"]').textContent;
 markHelp.textContent=markMode==='erase'
  ? 'ยางลบ: แตะข้อความที่มีเครื่องหมายในโจทย์ด้านล่างเพื่อลบ'
  : tool+': แตะคำหรือกลุ่มคำในโจทย์ด้านล่างเพื่อทำเครื่องหมาย';
}
renderMarks($('story'),problem.story,state.marks||{},active?markMode:null,(i,m)=>{state.marks??={};if(m)state.marks[i]=m;else delete state.marks[i];paintMarks();save()});}
$('markTools').addEventListener('click',e=>{const b=e.target.closest('[data-mark]');if(!b)return;markMode=b.dataset.mark;for(const x of $('markTools').querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));paintMarks()});
function goalChoices(){
 const answers=[problem.question,'บีมซื้อแฟ้มทั้งหมดกี่อัน','กระดาษ A4 ราคาเท่าไร','ต้องซื้อครบกี่บาทจึงได้ส่วนลด'];
 if(!Array.isArray(state.goalChoices)||state.goalChoices.length!==answers.length||new Set(state.goalChoices).size!==answers.length||!answers.every(answer=>state.goalChoices.includes(answer))){
  for(let i=answers.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[answers[i],answers[j]]=[answers[j],answers[i]]}
  state.goalChoices=answers;
 }
 for(const answer of state.goalChoices){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='radio';input.name='wat-goal';input.checked=state.answers.question?.length===1&&state.answers.question[0]===answer;
  input.onchange=()=>{state.answers.question=[answer];delete state.results[0];$('feedback').textContent='';updateNav();save()};
  label.append(input,document.createTextNode(' '+answer));$('fields').append(label);
 }
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const colors=['#ff5480','#ffca42','#44ccb1','#8457e6','#479dff'];
 const overlay=document.createElement('div');
 overlay.setAttribute('aria-hidden','true');
 overlay.style.cssText='position:fixed;inset:0;z-index:1000;pointer-events:none';
 document.body.append(overlay);
 for(const [x,y] of [[30,38],[70,42],[50,25]]){
  for(let i=0;i<18;i++){
   const angle=i*Math.PI/9, distance=55+Math.random()*110;
   const spark=document.createElement('span');
   spark.style.cssText='position:absolute;width:8px;height:8px;border-radius:50%;left:'+x+'%;top:'+y+'%;background:'+colors[i%colors.length];
   overlay.append(spark);
   spark.animate([{opacity:1,transform:'scale(.4)'},{opacity:0,transform:'translate('+Math.cos(angle)*distance+'px,'+Math.sin(angle)*distance+'px) scale(.7)'}],{duration:780,easing:'ease-out'});
  }
 }
 setTimeout(()=>overlay.remove(),800);
}
function randomPractice(){
 const pick=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
 const level=bank.findIndex(p=>p.level===problem.level);
 const count=pick(3,12),price=pick(40,199)*25,paper=pick(240,599)*25;
 const threshold=(Math.floor((count*price+paper)/1000)+pick(-4,4))*1000;
 const discount=pick(40,100)*25;
 const id='random-'+[level,count,price,paper,threshold,discount,crypto.randomUUID()].join('-');
 save();initialized=false;load(id);populate();render();save();
 $('title').scrollIntoView({block:'start'});
}
function render(){const i=state.step;coach.show('ขั้นที่ '+(i+1)+' จาก 6 — '+titles[i].slice(3));paintMarks();$('problemName').textContent=problem.name;$('title').textContent=titles[i];$('fields').replaceChildren();$('drawing').hidden=i!==2&&i!==3;$('prev').disabled=i===0;$('next').textContent=i===5?'สรุปผล':'ขั้นถัดไป →';$('summary').hidden=true;$('feedback').textContent=state.results[i]?.message||'';updateNav();
$('check').textContent=i===0?'ยืนยันคำตอบ':'ตรวจคำตอบ';if(i===0)goalChoices();
if(i===1){choices('facts',problem.options);field('quality','ข้อมูลเป็นอย่างไร','select',['ครบถ้วน','เกินความจำเป็น','ไม่เพียงพอ'])}
if(i===2){field('folders','ค่าแฟ้มทั้งหมด (บาท)','number');field('subtotal','ยอดรวมก่อนลด (บาท)','number')}
if(i===3){field('equation','ประโยคสัญลักษณ์และวิธีทำ','textarea');field('total','เงินที่ต้องจ่าย','number');field('unit','หน่วยคำตอบ')}
if(i===4){choices('peer',checks);field('reverse','ยอดจ่าย + ส่วนลดที่ได้รับจริง ได้เท่าไร (บาท)','number');field('comment','บันทึกสิ่งที่ได้จากการตรวจร่วมกับเพื่อน','textarea');const ownerState=state;mountPeer($('fields'),{...identity},problem.id,state,()=>{if(state===ownerState){delete state.results[4];save();updateNav()}})}
if(i===5){field('estimate','ค่าประมาณ (บาท)','number');field('reason','อธิบายวิธีประมาณและความสมเหตุสมผล','textarea');field('conclusion','เขียนตอบทวนคำถาม','textarea')}
if(i===5){const activeState=state;mountSemantic($('fields'),()=>activeState.answers.reason,'reason')}
if(!$('drawing').hidden&&!initialized){initialized=true;editor.restore(state.drawing);editor.setColor(color.value)}
}
function go(i){save();state.step=i;render();save()}
const eq=(v,n)=>String(v??'').trim()!==''&&Number.isFinite(Number(v))&&Math.abs(Number(v)-n)<1e-8;
function check(){const a=state.answers,i=state.step;let status='review',message='รอครูตรวจสอบคำอธิบาย';const result=(ok,good,bad)=>{status=ok?'correct':'retry';message=ok?good:bad};
if(i===0)result(a.question?.length===1&&a.question[0]===problem.question,'ถูกต้อง! ไปขั้นถัดไปได้เลย',a.question?.length?'ลองอ่านประโยคสุดท้ายของโจทย์อีกครั้ง':'เลือกคำตอบหนึ่งข้อก่อนกดยืนยัน');
if(i===1)result(problem.facts.every(v=>(a.facts||[]).includes(v))&&(a.facts||[]).length===problem.facts.length&&a.quality===problem.quality,'คัดกรองข้อมูลถูกต้อง!','ลองตรวจตัวเลขและเงื่อนไขส่วนลดอีกครั้ง');
if(i===2){if(!eq(a.folders,problem.folders)||!eq(a.subtotal,problem.subtotal))result(false,'','ลองตรวจค่าตัวกลางอีกครั้ง');else if(!editor.snapshot().blocks.some(b=>b.type==='drawing'&&Array.isArray(b.value)&&b.value.length))result(false,'','ค่าตัวกลางถูกต้องแล้ว ลองวาดบาร์ประกอบ');else message='ค่าตัวกลางถูกต้องและมีภาพวาด รอครูตรวจความสัมพันธ์ของบาร์'}
if(i===3){if(!eq(a.total,problem.total)||a.unit?.trim()!=='บาท'||!a.equation?.trim())result(false,'','ตรวจผลคำนวณ หน่วย และวิธีทำอีกครั้ง');else message='ผลคำนวณและหน่วยถูกต้อง รอครูตรวจวิธีทำ'}
if(i===4){if(!eq(a.reverse,problem.subtotal)||!checks.every(v=>(a.peer||[]).includes(v))||!a.comment?.trim())result(false,'','ตรวจรายการร่วมกับเพื่อนและการคิดย้อนกลับให้ครบ');else message=state.peerReviews?.length?'การคิดย้อนกลับถูกต้องและมีไฟล์ข้อเสนอแนะจากเพื่อน รอครูยืนยัน':'การคิดย้อนกลับถูกต้อง กรุณาแลกเปลี่ยนผลงานหรือให้ครูยืนยันกิจกรรมร่วมกับเพื่อน'}
if(i===5){const v=Number(a.estimate),error=estimateError(v,problem.total);if(!String(a.estimate??'').trim()||!Number.isFinite(v)||v<0||!a.reason?.trim()||!a.conclusion?.trim())result(false,'','เติมค่าประมาณ เหตุผล และคำตอบให้ครบ');else if(error>problem.tolerance)result(false,'','คลาดเคลื่อน '+error.toFixed(2)+'% ลองทบทวนวิธีประมาณ');else message='ค่าประมาณใกล้เคียง คลาดเคลื่อน '+error.toFixed(2)+'% · '+thaiCues(a.reason,'reason')+' · '+thaiCues(a.conclusion,'conclusion')}
state.results[i]={status,message};state.attempts.push({step:i+1,status,marks:{...state.marks},answers:JSON.parse(JSON.stringify(a)),at:new Date().toISOString()});$('feedback').textContent=message;coach.show(status==='retry'?coachHint(i,a,problem,state.attempts.filter(x=>x.step===i+1&&!x.hint).length):status==='correct'?'ยอดเยี่ยม! ตรวจข้อมูลถูกต้องแล้ว':'ทำได้ดีในส่วนที่ตรวจได้ ลองอ่านข้อเสนอแนะและให้ครูตรวจส่วนที่เหลือ',status,true);save();updateNav();
if(i===0&&status==='correct'){
 const checkedState=state,checkedResult=state.results[0];
 celebrate();
 setTimeout(()=>{if(state===checkedState&&state.step===0&&state.results[0]===checkedResult)go(1)},850);
}
}
$('check').onclick=check;$('hint').onclick=()=>{const tip=coachHint(state.step,state.answers,problem,state.attempts.filter(x=>x.step===state.step+1&&!x.hint).length);$('feedback').textContent=tip;coach.show(tip,'neutral',true);state.attempts.push({step:state.step+1,hint:true,at:new Date().toISOString()});save()};$('prev').onclick=()=>go(state.step-1);$('next').onclick=()=>{if(state.step===0&&state.results[0]?.status!=='correct')return;if(state.step<5)go(state.step+1);else{save();const s=$('summary');s.hidden=false;s.replaceChildren();const h=document.createElement('h2');h.textContent='สรุปผลการฝึก';s.append(h);titles.forEach((t,i)=>{const p=document.createElement('p');p.textContent=t+' : '+(state.results[i]?.message||'ยังไม่ได้ตรวจ');s.append(p)});const random=document.createElement('button');random.type='button';random.textContent='สุ่มโจทย์ใหม่';random.onclick=randomPractice;s.append(random);s.scrollIntoView({behavior:'smooth'})}};
$('export').onclick=()=>{save();let drawingPreview=null;if(state.drawing?.blocks?.some(b=>b.type==='drawing'&&b.value?.length)){try{const wasHidden=$('drawing').hidden;$('drawing').hidden=false;try{if(!initialized){editor.restore(state.drawing);initialized=true}const canvas=editor.createExportCanvas();const scaled=document.createElement('canvas');const ratio=Math.min(1,1200/canvas.width,1800/canvas.height);scaled.width=Math.max(1,Math.round(canvas.width*ratio));scaled.height=Math.max(1,Math.round(canvas.height*ratio));scaled.getContext('2d').drawImage(canvas,0,0,scaled.width,scaled.height);drawingPreview=scaled.toDataURL('image/png')}finally{$('drawing').hidden=wasHidden}}catch{}}const url=URL.createObjectURL(new Blob([JSON.stringify({schema:'wat-practice-1',problem:problem.id,problemName:problem.name,level:problem.level,story:problem.story,learnerCode:identity.learner,roomCode:identity.room,...state,drawingPreview},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='wat-'+identity.room+'-'+identity.learner+'-'+problem.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
selector.onchange=()=>{save();load(selector.value);$('learnerCode').value=identity.learner;if(initialized){initialized=false;}render();save()};
$('teacherForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);const p={id:'custom-'+crypto.randomUUID(),name:String(f.get('name')),level:String(f.get('level')),count:Number(f.get('count')),price:Math.round(Number(f.get('price'))*100),paper:Math.round(Number(f.get('paper'))*100),threshold:Math.round(Number(f.get('threshold'))*100),discount:Math.round(Number(f.get('discount'))*100),extra:String(f.get('extra')||''),tolerance:Number(f.get('tolerance'))};if(!validProblem(p)){$('teacherStatus').textContent='ตรวจสอบข้อมูลและเงื่อนไขส่วนลด';return}try{localStorage.setItem('barbew.wat.bank',JSON.stringify([...custom,p]));custom.push(p);save();load(p.id);$('learnerCode').value=identity.learner;initialized=false;populate();render();save();$('teacherStatus').textContent='เพิ่มโจทย์ในเครื่องนี้แล้ว';e.currentTarget.reset()}catch{$('teacherStatus').textContent='บันทึกโจทย์ไม่ได้'}};
$('identityForm').onsubmit=e=>{e.preventDefault();const room=$('roomCode').value.trim().toUpperCase(),learner=$('learnerCode').value.trim().toUpperCase();if(!/^[A-Z0-9_-]{1,30}$/.test(room)||!/^[A-Z0-9_-]{1,30}$/.test(learner)){$('identityStatus').textContent='ใช้ตัวอักษรอังกฤษ ตัวเลข ขีดกลาง หรือขีดล่างเท่านั้น';return}save();const id=problem.id;identity={room,learner};try{localStorage.setItem('barbew.wat.identity',JSON.stringify(identity))}catch{}initialized=false;load(id);render();save();$('identityStatus').textContent='กำลังฝึก: '+room+' / '+learner+' (เฉพาะเครื่องนี้)';};
$('identityStatus').textContent='กำลังฝึก: '+identity.room+' / '+identity.learner+' (เฉพาะเครื่องนี้)';
window.addEventListener('pagehide',save);setInterval(()=>{if(initialized)save()},5000);render();
