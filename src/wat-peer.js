// File-based peer assessment. Codes are labels, not authenticated identities.
export const criteria=['ตัวเลขและเครื่องหมาย','ตำแหน่งจุดทศนิยม','หน่วยของคำตอบ','เงื่อนไขส่วนลด','ความสัมพันธ์ของบาร์และวิธีคิด'];
const code=x=>typeof x==='string'&&/^[A-Z0-9_-]{1,30}$/.test(x)&&x!=='GUEST';
export function validWork(r,identity,problem){
 return r?.schema==='wat-practice-1'&&r.problem===problem&&r.roomCode===identity.room&&code(r.learnerCode)&&r.learnerCode!==identity.learner&&r.answers&&typeof r.answers.equation==='string'&&r.answers.equation.trim()&&String(r.answers.total??'').trim()&&Number.isFinite(Number(r.answers.total));
}
export function validReview(r,identity,problem){
 return r?.schema==='wat-peer-review-1'&&r.problem===problem&&r.roomCode===identity.room&&r.recipient===identity.learner&&code(r.reviewer)&&r.reviewer!==identity.learner&&Array.isArray(r.criteria)&&r.criteria.length===criteria.length&&r.criteria.every(v=>['ผ่าน','ควรแก้ไข','ไม่แน่ใจ'].includes(v))&&typeof r.comment==='string'&&r.comment.trim().length>0&&r.comment.length<=2000;
}
function node(tag,text,parent){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;parent?.append(e);return e}
function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=node('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function read(input){const f=input.files[0];if(!f||f.size>8e6)throw Error('invalid');return JSON.parse(await f.text())}
export function mountPeer(root,identity,problem,state,onSave){
 const box=node('section',undefined,root);box.className='peer-exchange';node('h3','🤝 แลกเปลี่ยนผลงานกับเพื่อน',box);
 node('p','ส่งไฟล์ผลงาน JSON ของตนเองให้เพื่อนในห้องเดียวกัน แล้วรับไฟล์ข้อเสนอแนะกลับมา ใช้รหัสแทนชื่อจริง',box);
 if(!code(identity.learner)){node('p','กรุณากำหนดรหัสผู้เรียนก่อนเริ่ม',box);return}
 const l=node('label','เปิดผลงานของเพื่อน',box),input=node('input',undefined,l);input.type='file';input.accept='.json,application/json';
 const status=node('p','',box);status.setAttribute('role','status');const preview=node('div',undefined,box);
 input.onchange=async()=>{preview.replaceChildren();try{const r=await read(input);if(!validWork(r,identity,problem))throw Error();node('h4','ผลงานของ '+r.learnerCode,preview);node('p','โจทย์: '+String(r.story||''),preview);node('p','วิธีทำ: '+r.answers.equation,preview);node('p','คำตอบ: '+String(r.answers.total)+' '+String(r.answers.unit||''),preview);
 if(typeof r.drawingPreview==='string'&&r.drawingPreview.length<5000000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(r.drawingPreview)){const img=node('img',undefined,preview);img.src=r.drawingPreview;img.alt='ภาพบาร์ของเพื่อน';img.style.maxWidth='100%'}
 const form=node('form',undefined,preview),selects=criteria.map(t=>{const label=node('label',t,form),s=node('select',undefined,label);for(const v of ['ไม่แน่ใจ','ผ่าน','ควรแก้ไข'])node('option',v,s);return s});const cl=node('label','ข้อเสนอแนะอย่างสุภาพ',form),comment=node('textarea',undefined,cl);comment.required=true;comment.maxLength=2000;node('button','ส่งออกข้อเสนอแนะให้เพื่อน',form).type='submit';form.onsubmit=e=>{e.preventDefault();if(!comment.value.trim())return;download({schema:'wat-peer-review-1',roomCode:identity.room,problem,recipient:r.learnerCode,reviewer:identity.learner,criteria:selects.map(s=>s.value),comment:comment.value.trim(),at:new Date().toISOString()},'wat-peer-'+r.learnerCode+'.json');status.textContent='สร้างไฟล์ข้อเสนอแนะแล้ว ให้นำส่งเพื่อนด้วยตนเอง'};status.textContent='เปิดผลงานเพื่อนแล้ว'}catch{status.textContent='ไฟล์ไม่ถูกต้อง ต้องเป็นผลงานของเพื่อนในห้องและโจทย์เดียวกัน'}finally{input.value=''}};
 const rl=node('label','รับข้อเสนอแนะจากเพื่อน',box),ri=node('input',undefined,rl);ri.type='file';ri.accept='.json,application/json';const received=node('div',undefined,box);
 function show(){received.replaceChildren();for(const r of state.peerReviews||[]){node('h4','จาก '+r.reviewer,received);criteria.forEach((t,i)=>node('p',t+' : '+r.criteria[i],received));node('p',r.comment,received)}}show();
 ri.onchange=async()=>{try{const r=await read(ri);if(!validReview(r,identity,problem))throw Error();state.peerReviews=(state.peerReviews||[]).filter(x=>x.reviewer!==r.reviewer);state.peerReviews.push(r);onSave();show();status.textContent='บันทึกข้อเสนอแนะแล้ว ลองกลับไปแก้ไขวิธีทำ'}catch{status.textContent='ไฟล์ข้อเสนอแนะไม่ตรงกับรหัสผู้เรียน ห้อง หรือโจทย์'}finally{ri.value=''}};
}
