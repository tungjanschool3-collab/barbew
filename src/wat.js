import {mountSemantic} from './wat-semantic.js';
import {coachHint,makeCoach} from './wat-coach.js';
import {mountPeer} from './wat-peer.js';
import {renderMarks} from './wat-marks.js';
import {thaiCues} from './wat-review.js';
import {createPageBuilder} from './page-builder.js';
import {bank,derive,validProblem,estimateError} from './wat-bank.js';
const $=id=>document.getElementById(id);
const adultGate=document.createElement('dialog');adultGate.setAttribute('aria-labelledby','adult-gate-title');const gateTitle=document.createElement('h2');gateTitle.id='adult-gate-title';gateTitle.textContent='แบบฝึกสำหรับผู้ใหญ่อายุ 18 ปีขึ้นไป';const gateText=document.createElement('p');gateText.textContent='แบบฝึกนี้จัดทำสำหรับการศึกษาของผู้ใหญ่ ผู้มีอายุต่ำกว่า 18 ปีไม่ควรใช้หน้านี้';const gateButton=document.createElement('button');gateButton.type='button';gateButton.textContent='ฉันอายุ 18 ปีขึ้นไปและต้องการเข้าใช้งาน';gateButton.onclick=()=>adultGate.close();adultGate.append(gateTitle,gateText,gateButton);adultGate.addEventListener('cancel',event=>event.preventDefault());document.body.append(adultGate);adultGate.showModal();
const coach=makeCoach($('coach'));
$('coach').querySelector('[data-coach-sound]').checked=true;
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
let drawIndex=1;
const tools=$('tools');
function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;tools.append(b);return b}
for(const [name,tool] of [['เลือก/ย้าย','select'],['สร้างบาร์','bar'],['ข้อความ','text'],['เส้นตรง','line'],['เส้นประ','dashed'],['วงเล็บ','bracket'],['ปีกกา','brace'],['แบ่งช่อง','scissors-solid']]){button(name,e=>{tools.querySelectorAll('button').forEach(b=>b.classList.remove('active'));e.currentTarget.classList.add('active');editor.setTool(tool)})}
for(const [name,fn] of [['เพิ่มกล่องวาด',()=>editor.addDrawing()],['เพิ่มข้อความ',()=>editor.addText()],['กรอบข้อความ',()=>editor.toggleTextBorder()],['คัดลอก',()=>editor.copySelected()],['วาง',()=>editor.pasteClipboard()],['ลบ',()=>editor.deleteSelected()],['ย้อนกลับ',()=>editor.undo()]])button(name,fn);
const color=document.createElement('input');color.type='color';color.value='#85b6ef';color.setAttribute('aria-label','สีบาร์');color.oninput=()=>editor.setColor(color.value);tools.append(color);
function save(){state.learnerCode=identity.learner;state.roomCode=identity.room;if(initialized){state.drawing=editor.snapshot();state.stepDrawings??={};state.stepDrawings[drawIndex]=state.drawing}try{localStorage.setItem(key,JSON.stringify(state));localStorage.setItem(lastPracticeKey(),problem.id);$('storage').textContent='บันทึกในเบราว์เซอร์นี้แล้ว'}catch{$('storage').textContent='บันทึกอัตโนมัติไม่ได้ กรุณาส่งออกผลงาน'}}

const checks=['ตัวเลขและเครื่องหมาย','ตำแหน่งจุดทศนิยม','หน่วยของคำตอบ','เงื่อนไขส่วนลด','คำนวณย้อนกลับ'];
function field(name,label,type='text',opts=[]){const l=document.createElement('label');l.textContent=label;let el=document.createElement(type==='textarea'?'textarea':type==='select'?'select':'input');if(type==='select'){for(const v of ['กรุณาเลือก',...opts]){const o=document.createElement('option');o.textContent=v;o.value=v==='กรุณาเลือก'?'':v;el.append(o)}}else if(type!=='textarea'){el.type=type;if(type==='number')el.step='any'}el.value=state.answers[name]??'';el.oninput=()=>{state.answers[name]=el.value;delete state.results[state.step];$('feedback').textContent='';save();updateNav()};if(name==='planCount')el.onchange=render;l.append(el);$('fields').append(l);if(name.startsWith('equation')){const bar=document.createElement('div');bar.className='tools';for(const symbol of ['+','−','×','÷']){const b=document.createElement('button');b.type='button';b.textContent=symbol;b.onclick=()=>{const start=el.selectionStart,end=el.selectionEnd;el.setRangeText(symbol,start,end,'end');el.dispatchEvent(new Event('input',{bubbles:true}));el.focus()};bar.append(b)}l.append(bar)}}
function choices(name,values){for(const v of values){const l=document.createElement('label'),el=document.createElement('input');el.type='checkbox';el.checked=(state.answers[name]||[]).includes(v);el.onchange=()=>{const s=new Set(state.answers[name]||[]);el.checked?s.add(v):s.delete(v);state.answers[name]=[...s];delete state.results[state.step];save();updateNav()};l.append(el,document.createTextNode(' '+v));$('fields').append(l)}}
function completed(i){const result=state.results[i];return !!result&&(i<2?result.status==='correct':result.status!=='retry');}
function canEnter(i){return Array.from({length:i},(_,n)=>n).every(completed);}
function updateNav(){ $('next').disabled=!completed(state.step); $('steps').replaceChildren();titles.forEach((t,i)=>{const b=document.createElement('button');b.textContent=(state.results[i]?.status==='correct'?'✓ ':'')+t;b.setAttribute('aria-current',i===state.step?'step':'false');b.disabled=i!==state.step&&!canEnter(i);b.onclick=()=>go(i);$('steps').append(b)});}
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
function render(){const i=state.step;coach.show('ขั้นที่ '+(i+1)+' จาก 6 — '+titles[i].slice(3));paintMarks();$('problemName').textContent=problem.name;$('title').textContent=titles[i];$('fields').replaceChildren();$('drawing').hidden=i!==3;$('prev').disabled=i===0;$('next').textContent=i===5?'สรุปผล':'ขั้นถัดไป →';$('summary').hidden=true;$('feedback').textContent=state.results[i]?.message||'';updateNav();
$('check').textContent=i===0?'ยืนยันคำตอบ':'ตรวจคำตอบ';if(i===0)goalChoices();
if(i===1){choices('facts',problem.options);field('quality','ข้อมูลเป็นอย่างไร','select',['ครบถ้วน','เกินความจำเป็น','ไม่เพียงพอ'])}
if(i===2){field('planCount','โจทย์นี้ต้องทำทั้งหมดกี่ขั้นตอน','number');const count=Math.max(0,Math.min(8,Number(state.answers.planCount)||0));for(let n=1;n<=count;n++)field('plan'+n,'ขั้นที่ '+n+' หาอะไร');}
if(i===3){const count=Math.max(0,Math.min(8,Number(state.answers.planCount)||0));drawIndex=Math.min(drawIndex,Math.max(1,count));if(!count){const p=document.createElement('p');p.textContent='กรุณากลับไปกำหนดจำนวนขั้นตอนใน A3 ก่อน';$('fields').append(p)}else{const n=drawIndex;const h=document.createElement('h3');h.textContent='ขั้นที่ '+n+' จาก '+count+' : '+(state.answers['plan'+n]||'ยังไม่ได้ระบุ');$('fields').append(h);field('equation'+n,'ประโยคสัญลักษณ์ ขั้นที่ '+n);field('answer'+n,'คำตอบแบบจำนวนเต็มหรือทศนิยม (เว้นว่างหากใช้จำนวนคละ)');const group=document.createElement('fieldset');const legend=document.createElement('legend');legend.textContent='หรือกรอกจำนวนคละ';group.append(legend);$('fields').append(group);for(const [prefix,label] of [['whole','จำนวนเต็ม'],['numerator','ตัวเศษ'],['denominator','ตัวส่วน']]){field(prefix+n,label,'number');group.append($('fields').lastElementChild)}field('unit'+n,'หน่วย ขั้นที่ '+n);const tabs=document.createElement('div');tabs.className='tools';for(const [label,target] of [['← ขั้นก่อนหน้า',n-1],['เพิ่มขั้นต่อไป →',n+1]]){if(target<1||target>count)continue;const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(target>n&&(!state.answers['equation'+n]?.trim()||stepAnswer(state.answers,n)===null||!state.answers['unit'+n]?.trim())){$('feedback').textContent='กรุณาเติมประโยคสัญลักษณ์ คำตอบ และหน่วยของขั้นนี้ให้ครบก่อน';return}save();drawIndex=target;editor.restore(state.stepDrawings?.[target]||null);render()};tabs.append(b)}$('fields').append(tabs);}}
if(i===4){choices('peer',checks);field('reverse','ยอดจ่าย + ส่วนลดที่ได้รับจริง ได้เท่าไร (บาท)','number');field('comment','บันทึกสิ่งที่ได้จากการตรวจร่วมกับเพื่อน','textarea');const ownerState=state;mountPeer($('fields'),{...identity},problem.id,state,()=>{if(state===ownerState){delete state.results[4];save();updateNav()}})}
if(i===5){field('estimateEquation','ประโยคสัญลักษณ์จากจำนวนเต็มที่ประมาณ');field('estimate','ค่าประมาณ (บาท)','number');const calc=document.createElement('button');calc.type='button';calc.textContent='คำนวณค่าประมาณ';calc.onclick=()=>{try{const value=calculateEstimate(state.answers.estimateEquation);state.answers.estimate=String(value);delete state.results[5];save();render()}catch{$('feedback').textContent='ใส่ตัวเลขและเครื่องหมาย + − × ÷ พร้อมวงเล็บให้ถูกต้อง'}};$('fields').append(calc);field('reason','อธิบายวิธีประมาณและความสมเหตุสมผล','textarea');field('conclusion','เขียนตอบทวนคำถาม','textarea')}
if(i===5){const activeState=state;mountSemantic($('fields'),()=>activeState.answers.reason,'reason')}
if(!$('drawing').hidden&&!initialized){initialized=true;editor.restore(state.stepDrawings?.[drawIndex]||state.drawing);editor.setColor(color.value)}
}
function go(i){save();state.step=i;render();save()}
const eq=(v,n)=>String(v??'').trim()!==''&&Number.isFinite(Number(v))&&Math.abs(Number(v)-n)<1e-8;
function stepAnswer(a,n){const direct=String(a['answer'+n]??'').trim(),whole=String(a['whole'+n]??'').trim(),numerator=String(a['numerator'+n]??'').trim(),denominator=String(a['denominator'+n]??'').trim();if(direct){if(whole||numerator||denominator||!Number.isFinite(Number(direct)))return null;return Number(direct)}if(!numerator||!denominator)return null;const w=whole?Number(whole):0,p=Number(numerator),q=Number(denominator);if(!Number.isInteger(w)||w<0||!Number.isInteger(p)||p<0||!Number.isInteger(q)||q<=0||p>=q)return null;return w+p/q;}
function displayAnswer(a,n){const direct=String(a['answer'+n]??'').trim();if(direct)return direct;return [a['whole'+n]||'',a['numerator'+n]&&a['denominator'+n]?a['numerator'+n]+'/'+a['denominator'+n]:''].filter(Boolean).join(' ')||'—'}
function calculateEstimate(input){
 const source=String(input||'').replace(/\s/g,'').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-');
 const tokens=source.match(/\d+(?:\.\d+)?|[()+*/-]/g)||[];
 if(!tokens.length||tokens.join('')!==source||tokens.length>100)throw Error('expression');
 let pos=0;
 function atom(){if(tokens[pos]==='-'){pos++;return -atom()}if(tokens[pos]==='('){pos++;const v=sum();if(tokens[pos++]!==')')throw Error('parenthesis');return v}const t=tokens[pos++];if(!/^\d/.test(t||''))throw Error('number');return Number(t)}
 function product(){let v=atom();while(tokens[pos]==='*'||tokens[pos]==='/'){const op=tokens[pos++],x=atom();if(op==='/'&&x===0)throw Error('zero');v=op==='*'?v*x:v/x}return v}
 function sum(){let v=product();while(tokens[pos]==='+'||tokens[pos]==='-'){const op=tokens[pos++],x=product();v=op==='+'?v+x:v-x}return v}
 const v=sum();if(pos!==tokens.length||!Number.isFinite(v))throw Error('expression');return v;
}
function check(){const a=state.answers,i=state.step;let status='review',message='รอครูตรวจสอบคำอธิบาย';const result=(ok,good,bad)=>{status=ok?'correct':'retry';message=ok?good:bad};
if(i===0)result(a.question?.length===1&&a.question[0]===problem.question,'ถูกต้อง! ไปขั้นถัดไปได้เลย',a.question?.length?'ลองอ่านประโยคสุดท้ายของโจทย์อีกครั้ง':'เลือกคำตอบหนึ่งข้อก่อนกดยืนยัน');
if(i===1)result(problem.facts.every(v=>(a.facts||[]).includes(v))&&(a.facts||[]).length===problem.facts.length&&a.quality===problem.quality,'คัดกรองข้อมูลถูกต้อง!','ลองตรวจตัวเลขและเงื่อนไขส่วนลดอีกครั้ง');
if(i===2){const count=Number(a.planCount);if(!Number.isInteger(count)||count<1||count>8||Array.from({length:count},(_,j)=>a['plan'+(j+1)]?.trim()).some(v=>!v))result(false,'','ระบุจำนวนขั้นและสิ่งที่จะหาให้ครบทุกขั้น (1–8 ขั้น)');else message='บันทึกแผนแล้ว ครูตรวจความเหมาะสมของแต่ละขั้นได้';}
if(i===3){const count=Number(a.planCount)||0;const complete=count>0&&Array.from({length:count},(_,j)=>j+1).every(n=>a['equation'+n]?.trim()&&stepAnswer(a,n)!==null&&a['unit'+n]?.trim());let mismatch=0;if(complete){for(let n=1;n<=count;n++){try{const parts=a['equation'+n].split('=');if(parts.length>2||!eq(stepAnswer(a,n),calculateEstimate(parts[0]))||(parts[1]&&!eq(parts[1],calculateEstimate(parts[0])))){mismatch=n;break}}catch{mismatch=n;break}}}if(!complete)result(false,'','เติมประโยคสัญลักษณ์ คำตอบ และหน่วยให้ครบทุกขั้น');else if(mismatch)result(false,'','ตรวจประโยคสัญลักษณ์และคำตอบในขั้นที่ '+mismatch);else if(!eq(stepAnswer(a,count),problem.total)||a['unit'+count]?.trim()!=='บาท')result(false,'','ลองตรวจคำตอบและหน่วยในขั้นสุดท้าย');else message='การคำนวณแต่ละขั้นและคำตอบสุดท้ายตรงกัน ส่วนความสัมพันธ์ของวิธีทำและภาพวาดรอครูตรวจ';}
if(i===4){if(!eq(a.reverse,problem.subtotal)||!checks.every(v=>(a.peer||[]).includes(v))||!a.comment?.trim())result(false,'','ตรวจรายการร่วมกับเพื่อนและการคิดย้อนกลับให้ครบ');else message=state.peerReviews?.length?'การคิดย้อนกลับถูกต้องและมีไฟล์ข้อเสนอแนะจากเพื่อน รอครูยืนยัน':'การคิดย้อนกลับถูกต้อง กรุณาแลกเปลี่ยนผลงานหรือให้ครูยืนยันกิจกรรมร่วมกับเพื่อน'}
if(i===5){const v=Number(a.estimate),error=estimateError(v,problem.total);if(!String(a.estimate??'').trim()||!Number.isFinite(v)||v<0||!a.reason?.trim()||!a.conclusion?.trim())result(false,'','เติมค่าประมาณ เหตุผล และคำตอบให้ครบ');else if(error>problem.tolerance)result(false,'','คลาดเคลื่อน '+error.toFixed(2)+'% ลองทบทวนวิธีประมาณ');else message='ค่าประมาณใกล้เคียง คลาดเคลื่อน '+error.toFixed(2)+'% · '+thaiCues(a.reason,'reason')+' · '+thaiCues(a.conclusion,'conclusion')}
state.results[i]={status,message};state.attempts.push({step:i+1,status,marks:{...state.marks},answers:JSON.parse(JSON.stringify(a)),at:new Date().toISOString()});$('feedback').textContent=message;const verifiedPart=status==='correct'||(status==='review'&&(i===3||i===5));coach.show(status==='retry'?coachHint(i,a,problem,state.attempts.filter(x=>x.step===i+1&&!x.hint).length):status==='correct'?'ยอดเยี่ยม! ตรวจข้อมูลถูกต้องแล้ว':'ทำได้ดีในส่วนที่ตรวจได้ ลองอ่านข้อเสนอแนะและให้ครูตรวจส่วนที่เหลือ',verifiedPart?'correct':status,true);save();updateNav();
if(verifiedPart) celebrate();
if(i===0&&status==='correct'){
 const checkedState=state,checkedResult=state.results[0];
 setTimeout(()=>{if(state===checkedState&&state.step===0&&state.results[0]===checkedResult)go(1)},850);
}
}
$('check').onclick=check;$('hint').onclick=()=>{const tip=coachHint(state.step,state.answers,problem,state.attempts.filter(x=>x.step===state.step+1&&!x.hint).length);$('feedback').textContent=tip;coach.show(tip,'neutral',true);state.attempts.push({step:state.step+1,hint:true,at:new Date().toISOString()});save()};$('prev').onclick=()=>go(state.step-1);$('next').onclick=()=>{if(!completed(state.step))return;if(state.step<5)go(state.step+1);else{save();const s=$('summary');s.hidden=false;s.replaceChildren();const h=document.createElement('h2');h.textContent='สรุปผลการฝึก';s.append(h);titles.forEach((t,i)=>{const p=document.createElement('p');p.textContent=t+' : '+(state.results[i]?.message||'ยังไม่ได้ตรวจ');s.append(p)});const random=document.createElement('button');random.type='button';random.textContent='สุ่มโจทย์ใหม่';random.onclick=randomPractice;s.append(random);s.scrollIntoView({behavior:'smooth'})}};
$('export').onclick=()=>{save();const previews={};let drawingPreview=null;const wasHidden=$('drawing').hidden,previous=initialized?editor.snapshot():null;$('drawing').hidden=false;try{for(const [n,snap] of Object.entries(state.stepDrawings||{})){if(!snap?.blocks?.some(b=>b.type==='drawing'&&b.value?.length))continue;editor.restore(snap);const canvas=editor.createExportCanvas();const scaled=document.createElement('canvas');const ratio=Math.min(1,1200/canvas.width,1800/canvas.height);scaled.width=Math.max(1,Math.round(canvas.width*ratio));scaled.height=Math.max(1,Math.round(canvas.height*ratio));scaled.getContext('2d').drawImage(canvas,0,0,scaled.width,scaled.height);previews[n]=scaled.toDataURL('image/png');}drawingPreview=previews[drawIndex]||null}finally{if(previous)editor.restore(previous);$('drawing').hidden=wasHidden}const url=URL.createObjectURL(new Blob([JSON.stringify({schema:'wat-practice-1',problem:problem.id,problemName:problem.name,level:problem.level,story:problem.story,learnerCode:identity.learner,roomCode:identity.room,...state,drawingPreview,drawingPreviews:previews},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='wat-'+identity.room+'-'+identity.learner+'-'+problem.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
selector.onchange=()=>{save();load(selector.value);$('learnerCode').value=identity.learner;if(initialized){initialized=false;}render();save()};
const scratch=document.createElement('details');scratch.className='wat-scratch';scratch.innerHTML='<summary>📝 กระดาษทด (เปิด/ซ่อน)</summary><div class="tools"><button type="button" data-pen>ปากกา</button><button type="button" data-erase>ยางลบ</button><button type="button" data-clear>ล้างกระดาษทด</button></div><canvas width="800" height="300" aria-label="กระดาษทด"></canvas>';$('activity').append(scratch);
const scratchCanvas=scratch.querySelector('canvas'),scratchCtx=scratchCanvas.getContext('2d');let drawingScratch=false,eraseScratch=false;scratch.querySelector('[data-pen]').onclick=()=>eraseScratch=false;scratch.querySelector('[data-erase]').onclick=()=>eraseScratch=true;scratch.querySelector('[data-clear]').onclick=()=>scratchCtx.clearRect(0,0,scratchCanvas.width,scratchCanvas.height);
function scratchPoint(e){const r=scratchCanvas.getBoundingClientRect();return [(e.clientX-r.left)*scratchCanvas.width/r.width,(e.clientY-r.top)*scratchCanvas.height/r.height]}
scratchCanvas.onpointerdown=e=>{drawingScratch=true;scratchCanvas.setPointerCapture(e.pointerId);const [x,y]=scratchPoint(e);scratchCtx.beginPath();scratchCtx.moveTo(x,y)};scratchCanvas.onpointermove=e=>{if(!drawingScratch)return;const [x,y]=scratchPoint(e);scratchCtx.globalCompositeOperation=eraseScratch?'destination-out':'source-over';scratchCtx.strokeStyle='#312b4e';scratchCtx.lineWidth=eraseScratch?30:3;scratchCtx.lineCap='round';scratchCtx.lineTo(x,y);scratchCtx.stroke()};scratchCanvas.onpointerup=scratchCanvas.onpointercancel=()=>{drawingScratch=false;scratchCtx.globalCompositeOperation='source-over'};
const pdfButton=document.createElement('button');pdfButton.type='button';pdfButton.textContent='📄 พิมพ์ / บันทึกใบงานเป็น PDF';$('export').after(pdfButton);
const submitButton=document.createElement('button');submitButton.type='button';submitButton.textContent='✅ ส่งผลงานในเครื่องนี้';pdfButton.before(submitButton);
submitButton.onclick=()=>{if(!Array.from({length:6},(_,i)=>i).every(completed)){$('storage').textContent='กรุณาทำและตรวจให้ครบทั้ง 6 ขั้นก่อนส่ง';return}state.submittedAt=new Date().toISOString();save();$('storage').textContent='ส่งผลงานในเครื่องนี้แล้ว ผลตรวจวิธีคิดและภาพวาดรอครูยืนยัน';};
pdfButton.onclick=()=>{save();const report=document.createElement('article');report.className='wat-print-report';const add=(tag,text,parent=report)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};add('h1','ใบงานฝึกคิด WAT Model');add('p','ห้อง '+identity.room+'   รหัสผู้เรียน '+identity.learner+'   คะแนน ______ / 20');add('h2',problem.name);add('p',problem.story);add('h3',titles[0]);add('p',(state.answers.question||[]).join(', '));add('h3',titles[1]);add('p',(state.answers.facts||[]).join(' · '));add('h3',titles[2]);const count=Math.max(0,Math.min(8,Number(state.answers.planCount)||0));add('p','จำนวน '+count+' ขั้นตอน');for(let n=1;n<=count;n++)add('p','ขั้นที่ '+n+' '+(state.answers['plan'+n]||'—'));add('h3',titles[3]);const previous=initialized?editor.snapshot():null,wasHidden=$('drawing').hidden;$('drawing').hidden=false;try{for(let n=1;n<=count;n++){const block=document.createElement('section');report.append(block);add('h4','ขั้นที่ '+n+' '+(state.answers['plan'+n]||''),block);const snap=state.stepDrawings?.[n];if(snap?.blocks?.some(b=>b.type==='drawing'&&b.value?.length)){editor.restore(snap);const img=document.createElement('img');img.alt='ภาพวาดขั้นที่ '+n;img.src=editor.createExportCanvas(true).toDataURL('image/png');block.append(img)}add('p','ประโยคสัญลักษณ์: '+(state.answers['equation'+n]||'—')+'   ตอบ: '+displayAnswer(state.answers,n)+' '+(state.answers['unit'+n]||''),block)}}finally{if(previous)editor.restore(previous);$('drawing').hidden=wasHidden}add('h3',titles[4]);add('p',state.answers.comment||'—');add('h3',titles[5]);add('p','ประโยคประมาณ: '+(state.answers.estimateEquation||'—')+' = '+(state.answers.estimate||'—'));add('p','เหตุผล: '+(state.answers.reason||'—'));add('p','คำตอบ: '+(state.answers.conclusion||'—'));add('p','หมายเหตุ: ระบบตรวจเฉพาะส่วนที่คำนวณได้ ส่วนภาพและคำอธิบายรอครูตรวจ');document.body.append(report);document.body.classList.add('wat-printing');window.addEventListener('afterprint',()=>{document.body.classList.remove('wat-printing');report.remove()},{once:true});window.print()};
$('teacherForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);const p={id:'custom-'+crypto.randomUUID(),name:String(f.get('name')),level:String(f.get('level')),count:Number(f.get('count')),price:Math.round(Number(f.get('price'))*100),paper:Math.round(Number(f.get('paper'))*100),threshold:Math.round(Number(f.get('threshold'))*100),discount:Math.round(Number(f.get('discount'))*100),extra:String(f.get('extra')||''),tolerance:Number(f.get('tolerance'))};if(!validProblem(p)){$('teacherStatus').textContent='ตรวจสอบข้อมูลและเงื่อนไขส่วนลด';return}try{localStorage.setItem('barbew.wat.bank',JSON.stringify([...custom,p]));custom.push(p);save();load(p.id);$('learnerCode').value=identity.learner;initialized=false;populate();render();save();$('teacherStatus').textContent='เพิ่มโจทย์ในเครื่องนี้แล้ว';e.currentTarget.reset()}catch{$('teacherStatus').textContent='บันทึกโจทย์ไม่ได้'}};
$('identityForm').onsubmit=e=>{e.preventDefault();const room=$('roomCode').value.trim().toUpperCase(),learner=$('learnerCode').value.trim().toUpperCase();if(!/^[A-Z0-9_-]{1,30}$/.test(room)||!/^[A-Z0-9_-]{1,30}$/.test(learner)){$('identityStatus').textContent='ใช้ตัวอักษรอังกฤษ ตัวเลข ขีดกลาง หรือขีดล่างเท่านั้น';return}save();const id=problem.id;identity={room,learner};try{localStorage.setItem('barbew.wat.identity',JSON.stringify(identity))}catch{}initialized=false;load(id);render();save();$('identityStatus').textContent='กำลังฝึก: '+room+' / '+learner+' (เฉพาะเครื่องนี้)';};
$('identityStatus').textContent='กำลังฝึก: '+identity.room+' / '+identity.learner+' (เฉพาะเครื่องนี้)';
window.addEventListener('pagehide',save);setInterval(()=>{if(initialized)save()},5000);render();
