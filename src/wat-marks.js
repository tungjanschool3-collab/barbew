// Touch-friendly marking of meaningful text fragments, with separate modes.
export function storyParts(story){
 return String(story).split(/(\bA4\b\s*|\d+(?:[.,]\d+)*\s*(?:บาท|อัน|น\.|ชั้น)?|บีมต้องจ่ายเงินกี่บาท)/u).filter(Boolean);
}
export function renderMarks(root,story,marks={},mode,onChange){
 root.replaceChildren();
 storyParts(story).forEach((part,i)=>{
  const span=document.createElement('span');span.textContent=part;
  const mark=marks[i];
  if(['underline','circle','strike','highlight'].includes(mark))span.classList.add('wat-'+mark);
  if(mode){span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-label',part+' '+(mark||''));const toggle=()=>onChange(i,mode==='erase'||mark===mode?null:mode);span.onclick=toggle;span.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}}}
  root.append(span);
 });
}
