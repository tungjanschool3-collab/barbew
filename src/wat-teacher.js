import {criteria} from './wat-peer.js';
import {renderMarks} from './wat-marks.js';
import {summarize,rubric} from './wat-review.js';
const $=id=>document.getElementById(id);
const titles=['ระบุสิ่งที่ต้องการหา','คัดกรองข้อมูล','วิเคราะห์และวางแผน','แสดงวิธีทำ','ตรวจร่วมกับเพื่อน','คาดคะเนและสรุป'];
const fields=[['question','goal'],['facts','quality'],['folders','subtotal'],['equation','total','unit'],['peer','reverse','comment'],['estimate','reason','conclusion']];
const labels={question:'คำถาม',goal:'เป้าหมาย',facts:'ข้อมูล',quality:'ประเภทข้อมูล',folders:'ค่าแฟ้ม',subtotal:'ยอดก่อนลด',equation:'วิธีทำ',total:'ยอดจ่าย',unit:'หน่วย',peer:'รายการตรวจ',reverse:'คิดย้อนกลับ',comment:'ข้อเสนอแนะ',estimate:'ค่าประมาณ',reason:'เหตุผล',conclusion:'ข้อสรุป'};
const status={correct:'ถูกต้อง',retry:'ควรทบทวน',review:'รอครูตรวจ',none:'ยังไม่ตรวจ'};
let records=[];
const archiveKey='barbew.wat.teacher.archive.v1';
function persist(){try{localStorage.setItem(archiveKey,JSON.stringify(records));$('archiveStatus').textContent='บันทึกผลตรวจในเครื่องนี้แล้ว'}catch{$('archiveStatus').textContent='พื้นที่จัดเก็บไม่พอ กรุณาดาวน์โหลดสำรองข้อมูล'}}
function recordKey(r){return JSON.stringify([r.roomCode||'LOCAL',r.learnerCode||'GUEST',r.problem])}
function mergeRecord(r,restore=false){const old=records.findIndex(x=>recordKey(x)===recordKey(r));const clean={...r,teacherScores:restore?Object.fromEntries(Object.entries(r.teacherScores||{}).filter(([k,v])=>/^[0-5]$/.test(k)&&Number.isInteger(v)&&v>=0&&v<=3)): {}};if(old<0)records.push(clean);else if(restore||confirm('พบผลงานรหัสและโจทย์เดิม ต้องการแทนที่หรือไม่? คะแนนเดิมจะถูกล้างเมื่อรับงานใหม่'))records[old]=clean;}
function refreshList(){const filter=$('roomFilter');const old=filter.value;filter.replaceChildren();let o=node('option','ทุกห้อง',filter);o.value='';for(const room of [...new Set(records.map(r=>r.roomCode||'LOCAL'))].sort()){o=node('option',room,filter);o.value=room}filter.value=Array.from(filter.options).some(o=>o.value===old)?old:'';refreshRecords()}
function refreshRecords(){const list=$('records');list.replaceChildren();const room=$('roomFilter').value;records.forEach((r,i)=>{if(room&&(r.roomCode||'LOCAL')!==room)return;const o=node('option',(r.roomCode||'LOCAL')+' / '+(r.learnerCode||'ไม่ระบุรหัส')+' — '+(r.problemName||r.problem),list);o.value=i});render();}

function node(tag,txt,parent){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;parent?.append(el);return el}
function valid(r){return r&&typeof r==='object'&&typeof r.problem==='string'&&r.answers&&typeof r.answers==='object'&&Array.isArray(r.attempts)&&r.attempts.length<=10000&&r.attempts.every(a=>a&&Number.isInteger(a.step)&&a.step>=1&&a.step<=6)&&r.results&&typeof r.results==='object'}
$('files').onchange=async()=>{let bad=0;for(const f of $('files').files){try{if(f.size>8e6)throw Error();const r=JSON.parse(await f.text());if(!valid(r))throw Error();mergeRecord(r)}catch{bad++}}$('status').textContent='รวม '+records.length+' ผลงาน · ไฟล์ไม่ถูกต้อง '+bad+' ไฟล์';persist();refreshList();$('files').value=''};
function render(){const root=$('report');root.replaceChildren();const r=$('records').value===''?null:records[Number($('records').value)];if(!r)return;const head=node('section',undefined,root);node('h2',(r.learnerCode||'ไม่ระบุรหัส')+' · '+(r.problemName||r.problem),head);node('p','ห้อง '+(r.roomCode||'LOCAL')+' · '+(r.level||''),head);const story=node('p','',head);renderMarks(story,r.story||'',r.marks||{},null);const total=node('h3','',head);
function refresh(){const scores=summarize(r).map(s=>s.score);const count=scores.filter(s=>s!==null).length;total.textContent='ตรวจแล้ว '+count+'/6 ขั้น · คะแนน '+scores.reduce((a,b)=>a+(b??0),0)+'/18'+(count<6?' (ยังไม่ครบ)':'')}
for(const s of summarize(r)){const i=s.step-1,sec=node('section',undefined,root);node('h3',(i+1)+'. '+titles[i],sec);node('p','ตรวจ '+s.checks+' ครั้ง · คำใบ้ '+s.hints+' ครั้ง · ครั้งแรก '+(status[s.first]||'ไม่ทราบ')+' · ล่าสุด '+(status[s.last]||'ไม่ทราบ'),sec);for(const k of fields[i]){if(r.answers.planCount&&(i===2||i===3))continue;node('strong',labels[k],sec);const v=r.answers[k];node('pre',Array.isArray(v)?v.join('\n'):String(v??'ยังไม่ตอบ'),sec)}
const planCount=Math.max(0,Math.min(8,Number(r.answers.planCount)||0));if(i===2&&planCount){node('p','จำนวนขั้นตอน '+planCount,sec);for(let n=1;n<=planCount;n++)node('p','ขั้นที่ '+n+' หา '+String(r.answers['plan'+n]||'ยังไม่ระบุ'),sec)}
if(i===3&&planCount){for(let n=1;n<=planCount;n++){node('h4','ขั้นที่ '+n+' '+String(r.answers['plan'+n]||''),sec);const direct=String(r.answers['answer'+n]??'').trim();const fraction=r.answers['numerator'+n]&&r.answers['denominator'+n]?String(r.answers['whole'+n]||'')+' '+r.answers['numerator'+n]+'/'+r.answers['denominator'+n]:'';node('p','ประโยคสัญลักษณ์: '+String(r.answers['equation'+n]||'—')+' · คำตอบ: '+(direct||fraction||'—')+' '+String(r.answers['unit'+n]||''),sec);const data=r.drawingPreviews?.[n];if(typeof data==='string'&&data.length<5000000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(data)){const img=node('img',undefined,sec);img.src=data;img.alt='ภาพบาร์ขั้นที่ '+n;img.style.maxWidth='100%';img.style.height='auto'}}}
if(i===2&&!r.answers.planCount&&typeof r.drawingPreview==='string'&&r.drawingPreview.length<5000000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(r.drawingPreview)){const img=node('img',undefined,sec);img.src=r.drawingPreview;img.alt='ภาพบาร์โมเดลของผู้เรียน';img.style.maxWidth='100%';img.style.height='auto';img.style.border='1px solid #ddd';}if(i===2&&!r.answers.planCount&&r.drawing){const details=node('details',undefined,sec);node('summary','ข้อมูลโครงสร้างภาพบาร์ (JSON)',details);node('pre',JSON.stringify(r.drawing,null,2),details)}
if(i===4&&Array.isArray(r.peerReviews)){for(const feedback of r.peerReviews){if(!feedback||!Array.isArray(feedback.criteria))continue;const d=node('details',undefined,sec);node('summary','ข้อเสนอแนะจากเพื่อน '+String(feedback.reviewer||''),d);criteria.forEach((t,j)=>node('p',t+' : '+String(feedback.criteria[j]||'ไม่ระบุ'),d));node('p',String(feedback.comment||''),d)}}
const first=r.attempts.find(a=>a.step===s.step&&!a.hint);if(first?.answers){const d=node('details',undefined,sec);node('summary','คำตอบครั้งแรก',d);for(const k of fields[i])if(first.answers[k]!==undefined)node('p',labels[k]+': '+String(first.answers[k]),d)}
const l=node('label','คะแนนที่ครูประเมิน ',sec),sel=node('select',undefined,l);const empty=node('option','ยังไม่ประเมิน',sel);empty.value='';rubric.forEach((t,n)=>{const o=node('option',n+' — '+t,sel);o.value=n});sel.value=s.score??'';sel.onchange=()=>{if(sel.value==='')delete r.teacherScores[i];else r.teacherScores[i]=Number(sel.value);persist();refresh()};}
refresh()}
$('records').onchange=render;
$('print').onclick=()=>window.print();
function cell(v){let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
$('csv').onclick=()=>{if(!records.length)return;const rows=[['ห้องเรียน','รหัส','โจทย์','ระดับ','ขั้น','จำนวนตรวจ','คำใบ้','ผลครั้งแรก','ผลล่าสุด','คะแนนครู']];for(const r of records)for(const s of summarize(r))rows.push([r.roomCode||'LOCAL',r.learnerCode,r.problemName||r.problem,r.level,s.step,s.checks,s.hints,status[s.first],status[s.last],s.score]);const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=node('a');a.href=url;a.download='wat-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};

$('roomFilter').onchange=refreshRecords;
$('backup').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({schema:'wat-teacher-backup-1',records},null,2)],{type:'application/json'}));const a=node('a');a.href=url;a.download='wat-teacher-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('restore').onchange=async()=>{try{const f=$('restore').files[0];if(!f||f.size>50e6)throw Error();const data=JSON.parse(await f.text());if(data.schema!=='wat-teacher-backup-1'||!Array.isArray(data.records)||!data.records.every(valid))throw Error();if(confirm('นำเข้าข้อมูลสำรองและแทนที่รายการที่มีรหัสเดียวกันหรือไม่?')){data.records.forEach(r=>mergeRecord(r,true));persist();refreshList()}}catch{$('archiveStatus').textContent='ไฟล์สำรองไม่ถูกต้อง'}finally{$('restore').value=''}};
$('removeRecord').onclick=()=>{const value=$('records').value;if(value===''||!confirm('ลบผลงานและคะแนนรายการนี้จากเครื่องหรือไม่?'))return;records.splice(Number(value),1);persist();refreshList()};
try{const saved=JSON.parse(localStorage.getItem(archiveKey)||'[]');if(Array.isArray(saved))saved.filter(valid).forEach(r=>mergeRecord(r,true))}catch{}
refreshList();

// AI review is optional, teacher-authorized, and never includes learner identifiers.
let teacherToken=null,reviewPayload=null,reviewRecord=null;
const aiStatus=$('ai-status'),aiSend=$('ai-send'),aiData=$('ai-data');
function clearAI(){reviewPayload=null;reviewRecord=null;aiSend.disabled=true;$('ai-consent').checked=false;aiData.replaceChildren();$('ai-result').textContent='';}
$('records').addEventListener('change',clearAI);
$('roomFilter').addEventListener('change',clearAI);
$('files').addEventListener('change',clearAI);
$('ai-consent').onchange=()=>{aiSend.disabled=!(teacherToken&&reviewPayload&&$('ai-consent').checked)};
$('ai-preview').onclick=()=>{
 clearAI();const r=$('records').value===''?null:records[Number($('records').value)];
 if(!r){aiStatus.textContent='เลือกไฟล์ผลงานก่อน';return}
 const count=Math.max(0,Math.min(8,Number(r.answers.planCount)||0));
 if(!count){aiStatus.textContent='ผลงานนี้ยังไม่มีแผนแบบทีละขั้น';return}
 const steps=Array.from({length:count},(_,j)=>{const n=j+1,a=r.answers;const mixed=a['numerator'+n]&&a['denominator'+n]?[a['whole'+n]||'',a['numerator'+n]+'/'+a['denominator'+n]].filter(Boolean).join(' '):'';return {plan:String(a['plan'+n]||'').slice(0,700),equation:String(a['equation'+n]||'').slice(0,700),answer:String(a['answer'+n]||mixed).slice(0,700),unit:String(a['unit'+n]||'').slice(0,700)}});
 const images=[];for(let n=1;n<=count;n++){const data=r.drawingPreviews?.[n];if(typeof data==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(data)){const encoded=data.split(',')[1];if(encoded.length<=350000)images.push({step:n,data:encoded});else{aiStatus.textContent='ภาพขั้นที่ '+n+' ใหญ่เกินกำหนด จึงไม่รวมภาพนี้';}}}
 reviewPayload={story:String(r.story||'').slice(0,4000),steps,images,consent:true};reviewRecord=r;
 const preview=node('pre',JSON.stringify({โจทย์:reviewPayload.story,ขั้นตอน:steps},null,2),aiData);preview.setAttribute('aria-label','ข้อความที่จะส่ง');
 for(const image of images){node('p','ภาพขั้นที่ '+image.step,aiData);const img=node('img',undefined,aiData);img.alt='ภาพที่จะส่ง ขั้นที่ '+image.step;img.src='data:image/png;base64,'+image.data;img.style.maxWidth='100%';}
 node('p','ภาพที่แนบ '+images.length+' จาก '+count+' ขั้น โปรดตรวจข้อความและภาพด้านบนทั้งหมดก่อนยืนยัน',aiData);
 aiStatus.textContent=teacherToken?'ตรวจข้อมูลและยืนยันก่อนส่ง':'ตรวจข้อมูล จากนั้นเข้าสู่ระบบด้วยบัญชีครู';
};
$('ai-send').onclick=async()=>{
 if(!teacherToken||!reviewPayload||!$('ai-consent').checked||reviewRecord!==records[Number($('records').value)])return;
 aiSend.disabled=true;aiStatus.textContent='กำลังส่งข้อมูลที่ตรวจแล้วให้ Gemini';
 try{const response=await fetch('/api/teacher-review',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+teacherToken},body:JSON.stringify(reviewPayload)});const result=await response.json();if(!response.ok){const errors={unauthorized:'การเข้าสู่ระบบหมดอายุ กรุณาเข้าสู่ระบบใหม่',forbidden:'บัญชีนี้ไม่ได้รับสิทธิ์ครู',not_configured:'ยังไม่ได้ตั้งค่าระบบ Gemini',quota_exceeded:'โควตาการใช้งาน Gemini หมด กรุณาลองภายหลัง',image_too_large:'ภาพรวมมีขนาดใหญ่เกินกำหนด'};throw Error(errors[result.error]||'ไม่สามารถตรวจได้ กรุณาลองภายหลัง')}$('ai-result').textContent=result.feedback;aiStatus.textContent='เป็นคำแนะนำจาก AI ครูต้องตรวจและให้คะแนนเอง';}catch(err){aiStatus.textContent=err.message||'ไม่สามารถตรวจได้';}finally{aiSend.disabled=!(teacherToken&&reviewPayload&&$('ai-consent').checked)}
};
async function initTeacherSignIn(){try{const response=await fetch('/api/teacher-config',{cache:'no-store'});const config=await response.json();if(!config.clientId){aiStatus.textContent='ยังไม่ได้ตั้งค่าเข้าสู่ระบบครูและ Gemini';return}const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=()=>{google.accounts.id.initialize({client_id:config.clientId,callback:credential=>{teacherToken=credential.credential;aiStatus.textContent='เข้าสู่ระบบแล้ว กรุณาตรวจข้อมูลที่จะส่ง';aiSend.disabled=!(reviewPayload&&$('ai-consent').checked)}});google.accounts.id.renderButton($('teacher-signin'),{theme:'outline',size:'large',text:'signin_with'})};script.onerror=()=>{aiStatus.textContent='โหลดระบบเข้าสู่ระบบไม่สำเร็จ'};document.head.append(script)}catch{aiStatus.textContent='ยังไม่ได้ตั้งค่าระบบครู'}}
initTeacherSignIn();
