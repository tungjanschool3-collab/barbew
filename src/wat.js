import {createPageBuilder} from './page-builder.js';
const $=id=>document.getElementById(id);
const titles=['W1 ระบุสิ่งที่ต้องการหา','W2 คัดกรองสิ่งที่กำหนด','A3 วิเคราะห์สิ่งที่ยังไม่ทราบค่า','A4 วางแผนและแสดงวิธีทำ','T5 ตรวจสอบร่วมกับเพื่อน','T6 คาดคะเนและสรุป'];
const hints=['อ่านประโยคสุดท้าย แล้วคิดว่าต้องหาจำนวนอะไร','อย่าลืมเงื่อนไขยอดซื้อขั้นต่ำ','หาค่าแฟ้มทั้งหมดก่อน แล้วจึงหายอดรวม','ตรวจว่าต้องได้ส่วนลดหรือไม่ก่อนลบ','นำส่วนลดบวกกลับเข้าไปในยอดจ่าย','ลองปัดราคาเป็นจำนวนที่คำนวณง่าย แล้วอธิบายเหตุผล'];
const key='barbew.wat.practice.v1';
let state={step:0,answers:{},attempts:[],results:{},drawing:null};
try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&saved.answers&&Array.isArray(saved.attempts)&&saved.results&&Number.isInteger(saved.step)&&saved.step>=0&&saved.step<6)state=saved}catch{}
const editor=createPageBuilder($('pageBlocks'),()=>{});
let initialized=false;
const tools=$('tools');
function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;tools.append(b);return b}
for(const [name,tool] of [['เลือก/ย้าย','select'],['สร้างบาร์','bar'],['ข้อความ','text'],['เส้นตรง','line'],['เส้นประ','dashed'],['วงเล็บ','bracket'],['ปีกกา','brace'],['แบ่งช่อง','scissors-solid']]){button(name,e=>{tools.querySelectorAll('button').forEach(b=>b.classList.remove('active'));e.currentTarget.classList.add('active');editor.setTool(tool)})}
for(const [name,fn] of [['เพิ่มกล่องวาด',()=>editor.addDrawing()],['เพิ่มข้อความ',()=>editor.addText()],['กรอบข้อความ',()=>editor.toggleTextBorder()],['คัดลอก',()=>editor.copySelected()],['วาง',()=>editor.pasteClipboard()],['ลบ',()=>editor.deleteSelected()],['ย้อนกลับ',()=>editor.undo()]])button(name,fn);
const color=document.createElement('input');color.type='color';color.value='#85b6ef';color.setAttribute('aria-label','สีบาร์');color.oninput=()=>editor.setColor(color.value);tools.append(color);
function save(){if(initialized)state.drawing=editor.snapshot();try{localStorage.setItem(key,JSON.stringify(state));$('storage').textContent='บันทึกในเบราว์เซอร์นี้แล้ว'}catch{$('storage').textContent='บันทึกอัตโนมัติไม่ได้ กรุณาส่งออกผลงาน'}}
const facts=['ซื้อครบ 200 บาท','ลด 25.50 บาท','แฟ้ม 6 อัน','แฟ้มอันละ 28.50 บาท','กระดาษ A4 ราคา 115.00 บาท'];
const checks=['ตัวเลขและเครื่องหมาย','ตำแหน่งจุดทศนิยม','หน่วยของคำตอบ','เงื่อนไขส่วนลด','คำนวณย้อนกลับ'];
function field(name,label,type='text',opts=[]){const l=document.createElement('label');l.textContent=label;let el=document.createElement(type==='textarea'?'textarea':type==='select'?'select':'input');if(type==='select'){for(const v of ['กรุณาเลือก',...opts]){const o=document.createElement('option');o.textContent=v;o.value=v==='กรุณาเลือก'?'':v;el.append(o)}}else if(type!=='textarea'){el.type=type;if(type==='number')el.step='any'}el.value=state.answers[name]??'';el.oninput=()=>{state.answers[name]=el.value;delete state.results[state.step];$('feedback').textContent='';save();updateNav()};l.append(el);$('fields').append(l)}
function choices(name,values){for(const v of values){const l=document.createElement('label'),el=document.createElement('input');el.type='checkbox';el.checked=(state.answers[name]||[]).includes(v);el.onchange=()=>{const s=new Set(state.answers[name]||[]);el.checked?s.add(v):s.delete(v);state.answers[name]=[...s];delete state.results[state.step];save();updateNav()};l.append(el,document.createTextNode(' '+v));$('fields').append(l)}}
function updateNav(){ $('steps').replaceChildren();titles.forEach((t,i)=>{const b=document.createElement('button');b.textContent=(state.results[i]?.status==='correct'?'✓ ':'')+t;b.setAttribute('aria-current',i===state.step?'step':'false');b.onclick=()=>go(i);$('steps').append(b)});}
function render(){const i=state.step;$('title').textContent=titles[i];$('fields').replaceChildren();$('drawing').hidden=i!==2&&i!==3;$('prev').disabled=i===0;$('next').textContent=i===5?'สรุปผล':'ขั้นถัดไป →';$('summary').hidden=true;$('feedback').textContent=state.results[i]?.message||'';updateNav();
if(i===0){choices('question',['ร้านค้ามีโปรโมชัน','บีมซื้อแฟ้ม 6 อัน','บีมต้องจ่ายเงินกี่บาท']);field('goal','เขียนสิ่งที่โจทย์ต้องการทราบด้วยภาษาของตนเอง','textarea')}
if(i===1){choices('facts',facts);field('quality','ข้อมูลเป็นอย่างไร','select',['ครบถ้วน','เกินความจำเป็น','ไม่เพียงพอ'])}
if(i===2){field('folders','ค่าแฟ้มทั้งหมด (บาท)','number');field('subtotal','ยอดรวมก่อนลด (บาท)','number')}
if(i===3){field('equation','ประโยคสัญลักษณ์และวิธีทำ','textarea');field('total','เงินที่ต้องจ่าย','number');field('unit','หน่วยคำตอบ')}
if(i===4){choices('peer',checks);field('reverse','ยอดจ่าย + ส่วนลด ได้เท่าไร (บาท)','number');field('comment','ข้อเสนอแนะจากเพื่อน','textarea')}
if(i===5){field('estimate','ค่าประมาณ (บาท)','number');field('reason','อธิบายวิธีประมาณและความสมเหตุสมผล','textarea');field('conclusion','เขียนตอบทวนคำถาม','textarea')}
if(!$('drawing').hidden&&!initialized){initialized=true;editor.restore(state.drawing);editor.setColor(color.value)}
}
function go(i){save();state.step=i;render();save()}
const eq=(v,n)=>String(v??'').trim()!==''&&Number.isFinite(Number(v))&&Math.abs(Number(v)-n)<1e-8;
function check(){const a=state.answers,i=state.step;let status='review',message='รอครูตรวจสอบคำอธิบาย';const result=(ok,good,bad)=>{status=ok?'correct':'retry';message=ok?good:bad};
if(i===0){if((a.question||[]).length!==1||a.question[0]!=='บีมต้องจ่ายเงินกี่บาท'||!a.goal?.trim())result(false,'','ลองเลือกคำถามและเขียนสรุปอีกครั้ง');else message='เลือกคำถามถูกต้องแล้ว รอครูตรวจสอบความหมายของข้อความ'}
if(i===1)result(facts.every(v=>(a.facts||[]).includes(v))&&a.quality==='ครบถ้วน','ข้อมูลครบถ้วน ถูกต้อง!','ลองตรวจตัวเลขและเงื่อนไขส่วนลดอีกครั้ง');
if(i===2){if(!eq(a.folders,171)||!eq(a.subtotal,286))result(false,'','ลองตรวจค่าตัวกลางอีกครั้ง');else if(!editor.snapshot().blocks.some(b=>b.type==='drawing'&&Array.isArray(b.value)&&b.value.length))result(false,'','ค่าตัวกลางถูกต้องแล้ว ลองวาดบาร์ประกอบ');else message='ค่าตัวกลางถูกต้องและมีภาพวาด รอครูตรวจความสัมพันธ์ของบาร์'}
if(i===3){if(!eq(a.total,260.5)||a.unit?.trim()!=='บาท'||!a.equation?.trim())result(false,'','ตรวจผลคำนวณ หน่วย และวิธีทำอีกครั้ง');else message='ผลคำนวณและหน่วยถูกต้อง รอครูตรวจวิธีทำ'}
if(i===4){if(!eq(a.reverse,286)||!checks.every(v=>(a.peer||[]).includes(v))||!a.comment?.trim())result(false,'','ตรวจรายการร่วมกับเพื่อนและการคิดย้อนกลับให้ครบ');else message='การคิดย้อนกลับถูกต้อง รอครูตรวจหลักฐานการแลกเปลี่ยน'}
if(i===5){const v=Number(a.estimate),error=Math.abs(v-260.5)/260.5*100;if(!String(a.estimate??'').trim()||!Number.isFinite(v)||v<0||!a.reason?.trim()||!a.conclusion?.trim())result(false,'','เติมค่าประมาณ เหตุผล และคำตอบให้ครบ');else if(error>5)result(false,'','คลาดเคลื่อน '+error.toFixed(2)+'% ลองทบทวนวิธีประมาณ');else message='ค่าประมาณใกล้เคียง คลาดเคลื่อน '+error.toFixed(2)+'% รอครูตรวจเหตุผลและข้อสรุป'}
state.results[i]={status,message};state.attempts.push({step:i+1,status,answers:JSON.parse(JSON.stringify(a)),at:new Date().toISOString()});$('feedback').textContent=message;save();updateNav()}
$('check').onclick=check;$('hint').onclick=()=>{$('feedback').textContent=hints[state.step];state.attempts.push({step:state.step+1,hint:true,at:new Date().toISOString()});save()};$('prev').onclick=()=>go(state.step-1);$('next').onclick=()=>{if(state.step<5)go(state.step+1);else{save();const s=$('summary');s.hidden=false;s.replaceChildren();const h=document.createElement('h2');h.textContent='สรุปผลการฝึก';s.append(h);titles.forEach((t,i)=>{const p=document.createElement('p');p.textContent=t+' : '+(state.results[i]?.message||'ยังไม่ได้ตรวจ');s.append(p)});s.scrollIntoView({behavior:'smooth'})}};
$('export').onclick=()=>{save();const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='wat-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
window.addEventListener('pagehide',save);setInterval(()=>{if(initialized)save()},5000);render();
