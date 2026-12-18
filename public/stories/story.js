import { defaults, lesson, validate, format, checkAnswer } from './lesson-model.mjs';

const $ = id => document.getElementById(id);
const keys = ['add', 'sub', 'mul', 'div'];
const shortSteps = ['สถานการณ์', 'บาร์แรก', 'บาร์ถัดไป', 'จัดบาร์', 'ลองคิด', 'คำตอบ'];
let saved = {}; try { saved = JSON.parse(localStorage.getItem('barbew-stories-v1') || '{}'); } catch { /* Storage is optional. */ }
const state = { kind: 'sub', values: structuredClone(defaults), position: 0, playing: false, speed: 1, seen: saved, last: 0 };
let current = lesson(state.kind);
const clamp = v => Math.max(0, Math.min(1, v));
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const txt = (x, y, text, cls = 'svg-label', anchor = 'middle', extra = '') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}" ${extra}>${esc(text)}</text>`;

function child(x, base, h, orange, name) {
  return `<g transform="translate(${x},${base-h}) scale(${h/300})"><ellipse cx="0" cy="307" rx="61" ry="12" fill="#365d46" opacity=".10"/>
  <path d="M-30 204L-35 279Q-23 293-9 279L-6 210M7 210L10 279Q25 290 36 278L30 203" fill="#304e68"/>
  <path d="M-37 275Q-60 291-32 295L-9 294L-9 278M11 278L11 294L43 294Q60 289 36 275" fill="#344735"/>
  <path d="M-40 112Q-59 122-68 177Q-69 190-57 190Q-46 187-37 150M40 112Q59 122 68 177Q69 190 57 190Q46 187 37 150" fill="url(#skin)"/>
  <path d="M-37 105Q0 92 37 105L45 204Q0 219-45 204Z" fill="url(#${orange ? 'shirt2' : 'shirt'})"/>
  <path d="M-14 92L-14 112Q0 130 14 112L14 92" fill="url(#skin)"/>
  <ellipse cy="55" rx="47" ry="51" fill="url(#skin)"/>
  <ellipse cx="-46" cy="60" rx="8" ry="12" fill="#eeb38e"/><ellipse cx="46" cy="60" rx="8" ry="12" fill="#eeb38e"/>
  <path d="M-47 49Q-56 5-18 2Q10-12 39 9Q54 20 47 52L35 30Q15 39-11 21Q-25 42-43 35Z" fill="#384737"/>
  <ellipse cx="-16" cy="58" rx="4" ry="5" fill="#3a4034"/><ellipse cx="16" cy="58" rx="4" ry="5" fill="#3a4034"/>
  <path d="M-9 79Q0 86 10 79" stroke="#a16b57" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="-29" cy="75" rx="8" ry="4" fill="#e7977e" opacity=".5"/><ellipse cx="29" cy="75" rx="8" ry="4" fill="#e7977e" opacity=".5"/>
  <path d="M-29 118L-21 198" stroke="#fff" stroke-width="5" opacity=".12"/>
  </g>${txt(x, base+40, name, 'svg-label')}`;
}
function bar(x, y, width, color = 'teal', label = '', progress = 1, height = 42) {
  const w = Math.max(0, width * clamp(progress)); if (w < .2) return '';
  const colors = color === 'orange' ? ['#f8cc8e', '#cd7c32'] : ['#a1e0cb', '#167163'];
  return `<g transform="translate(${x},${y})" filter="url(#soft-shadow)"><path d="M0 0L9 -8H${w+9}L${w} 0Z" fill="${colors[0]}"/>
    <path d="M${w} 0L${w+9} -8V${height-8}L${w} ${height}Z" fill="${colors[1]}"/>
    <rect width="${w}" height="${height}" rx="3" fill="url(#bar-${color})"/>
    ${label && progress > .92 ? txt(w/2, height/2+7, label, 'svg-white', 'middle', `style="font-size:${width < 75 ? 14 : 20}px"`) : ''}</g>`;
}
function bracket(x, y, width, label, question = false) {
  return `<path d="M${x} ${y}v9q${width/2} 18 ${width} 0v-9" stroke="${question ? '#c5853e' : '#66897b'}" stroke-width="2" fill="none"/>
    ${txt(x+width/2, y+48, label, question ? 'svg-question' : 'svg-label')}`;
}
function bottle(x, y, size, label = '') {
  return `<g transform="translate(${x},${y}) scale(${size})"><ellipse cx="0" cy="109" rx="26" ry="6" fill="#48735b" opacity=".12"/>
    <path d="M-10 4V17L-23 34V96Q-23 107-13 107H13Q23 107 23 96V34L10 17V4Z" fill="#e8f9f5" stroke="#a2c8b8" stroke-width="2"/>
    <path d="M-20 51Q0 45 20 51V96Q20 103 12 103H-12Q-20 103-20 96Z" fill="#7acabc"/>
    <rect x="-13" y="-2" width="26" height="10" rx="3" fill="#438d75"/><rect x="-20" y="61" width="40" height="23" rx="3" fill="#f8faf0"/>
    <path d="M-13 34V49" stroke="white" stroke-width="4" opacity=".8"/></g>${label ? txt(x, y+size*137, label, 'svg-small') : ''}`;
}
function glass(x,y,scale=1,label='') {
  return `<g transform="translate(${x},${y}) scale(${scale})"><ellipse cy="88" rx="32" ry="7" fill="#48735b" opacity=".1"/>
  <path d="M-31 0H31L23 78Q0 86-23 78Z" fill="#f9fffa" stroke="#8ebbad" stroke-width="2"/><path d="M-27 23H27L21 75Q0 81-21 75Z" fill="#f2bf79" opacity=".85"/>
  <ellipse rx="31" ry="6" fill="#e5f4ed" stroke="#8ebbad" stroke-width="2"/><path d="M-18 11L-15 65" stroke="#fff" stroke-width="4" opacity=".8"/></g>${label ? txt(x,y+scale*118,label,'svg-small') : ''}`;
}
function baseScene() {
  return `<rect width="1100" height="580" fill="url(#sky)"/><rect width="1100" height="580" fill="url(#grid)"/>
  <ellipse cx="550" cy="463" rx="470" ry="53" fill="#dce8d7" opacity=".45"/>
  <path d="M0 480Q550 455 1100 480V580H0Z" fill="#f1f3e9" opacity=".65"/>
  <g fill="#b8d4b7" opacity=".65"><ellipse cx="1020" cy="380" rx="13" ry="38" transform="rotate(-35 1020 380)"/><ellipse cx="1044" cy="380" rx="13" ry="38" transform="rotate(30 1044 380)"/><path d="M1032 373V450" stroke="#91b091" stroke-width="4"/></g>
  <g fill="#bac9ba" opacity=".6"><circle cx="82" cy="83" r="3"/><circle cx="100" cy="83" r="3"/><circle cx="118" cy="83" r="3"/><circle cx="82" cy="102" r="3"/><circle cx="100" cy="102" r="3"/><circle cx="118" cy="102" r="3"/></g>`;
}
function subScene(step, phase) {
  const { a,b,result,formatted:{A,B,R} } = current;
  const rotation = step < 3 ? 0 : step === 3 ? ease(phase) : 1;
  const draw1 = step < 1 ? 0 : step === 1 ? ease(phase) : 1;
  const draw2 = step < 2 ? 0 : step === 2 ? ease(phase) : 1;
  const full = lerp(290,760,rotation); const small = full * result/a;
  let s = `<g opacity="${1-rotation}">${child(220,425,290,false,'ต้นกล้า')}${child(650,425,290*result/a,true,'นัท')}
    ${txt(220,99,`${A} ซม.`)}${step>=2 ? txt(650,100,`เตี้ยกว่า ${B} ซม.`,'svg-small') : ''}</g>`;
  const x1=lerp(305,155,rotation), y1=lerp(425,170,rotation), x2=lerp(735,155,rotation), y2=lerp(425,305,rotation);
  s+=`<g transform="translate(${x1},${y1}) rotate(${-90*(1-rotation)})">${bar(0,0,full,'teal',rotation>.95?`${A} ซม.`:'',draw1)}</g>`;
  s+=`<g transform="translate(${x2},${y2}) rotate(${-90*(1-rotation)})">${bar(0,0,small,'orange',rotation>.95?(step===5?`${R} ซม.`:'? ซม.'):'',draw2)}</g>`;
  if(rotation>.75){
    s+=`<g opacity="${(rotation-.75)*4}">${txt(130,198,'ต้นกล้า','svg-small','end')}${txt(130,332,'นัท','svg-small','end')}
    <path d="M155 156V367M915 156V367" stroke="#9eb9aa" stroke-width="1.5" stroke-dasharray="5 5"/>
    <rect x="${155+small}" y="305" width="${full-small}" height="42" rx="2" fill="#fff9ee" stroke="#d49c5e" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="M${155+small} 288V228H${915}V288" fill="none" stroke="#c48a49" stroke-width="2"/>
    ${txt(155+small+(full-small)/2,245,`${B} ซม.`,'svg-label','middle','fill="#ad7135"')}
    ${bracket(155,367,small,step===5?`นัทสูง ${R} ซม.`:'ความสูงนัท = ?',step!==5)}
    ${txt(550,520,step===5?`${A} − ${B} = ${R} เซนติเมตร`:'ส่วนต่างที่ทราบแล้วอยู่ตรงปลายบาร์','svg-label')}</g>`;
  } else if(step===0) s+=txt(550,532,'เริ่มจากภาพจริง แล้วค่อยแทนด้วยบาร์','svg-small');
  return s;
}
function addScene(step, phase) {
  const { a,b,formatted:{A,B,R} }=current, unit=760/(a+b), w1=a*unit,w2=b*unit;
  const move=step<3?0:step===3?ease(phase):1;
  let s=child(905,465,155,false,'ต้นกล้า')+child(1020,465,145,true,'นัท');
  if(step===0) return s+`<path d="M150 195Q330 130 560 200" stroke="#3fa88e" stroke-width="16" fill="none"/><path d="M200 315Q350 265 520 322" stroke="#ecaa5c" stroke-width="16" fill="none"/>${txt(350,150,`ริบบิ้นต้นกล้า ${A} เมตร`)}${txt(350,275,`ริบบิ้นนัท ${B} เมตร`)}${txt(490,470,'ต่อกันโดยไม่ซ้อนทับ จะยาวเท่าไร?','svg-small')}`;
  s+=bar(130,190,w1,'teal',`${A} ม.`,step===1?ease(phase):1);
  if(step>=2) s+=bar(lerp(130,130+w1,move),lerp(325,190,move),w2,'orange',`${B} ม.`,step===2?ease(phase):1);
  if(step>=3) s+=`<g opacity="${move}">${bracket(130,260,760,step===5?`รวม ${R} เมตร`:'ความยาวทั้งหมด = ?',step!==5)}</g>`;
  if(step>=4)s+=txt(510,420,step===5?`${A} + ${B} = ${R} เมตร`:'รู้แต่ละส่วน แล้วหาทั้งหมด','svg-label');
  return s;
}
function mulScene(step,phase) {
  const {a,b,formatted:{A,B,R}}=current, w=760/b;
  const move=step<3?0:step===3?ease(phase):1;
  const count=step<2?1:step===2?1+Math.floor(ease(phase)*(b-1)):b;
  let s=child(1000,450,170,false,'ต้นกล้า');
  for(let i=0;i<(step===0?b:count);i++){
    const x=150+(i+.5)*w;
    s+=bottle(x,355,Math.min(.85,w/80),step<3?`${A} ล.`:'');
    if(step>=1)s+=bar(130+i*(w+lerp(7,0,move)),185,w,i%2?'orange':'teal',w>65?`${A} ล.`:'',step===1?ease(phase):1);
  }
  if(step===0)s+=txt(510,230,`${B} ขวด ขวดละ ${A} ลิตร`,'svg-label');
  if(step>=3)s+=bracket(130,250,760,step===5?`ทั้งหมด ${R} ลิตร`:'น้ำทั้งหมด = ?',step!==5);
  if(step>=4)s+=txt(510,510,step===5?`${B} × ${A} = ${R} ลิตร`:`${B} กลุ่มเท่า ๆ กัน กลุ่มละ ${A} ลิตร`);
  return s;
}
function divScene(step,phase) {
  const {a,b,result,formatted:{A,B,R}}=current,w=760/result;
  let s='';
  if(step===0) return child(220,450,250,true,'นัท')+bottle(485,215,1.65,`น้ำทั้งหมด ${A} ลิตร`)+glass(750,285,1.05,`แก้วละ ${B} ลิตร`)+txt(600,480,'จะแบ่งได้กี่แก้วเต็ม?','svg-label');
  s+=bar(155,175,760,'teal',`${A} ลิตร`,step===1?ease(phase):1);
  if(step===2){s+=bar(155,315,w,'orange',`${B} ล.`,ease(phase));s+=txt(550,425,'บาร์สีส้มแทนน้ำหนึ่งแก้ว','svg-small');}
  if(step>=3){
    const n=step===3?Math.max(1,Math.ceil(ease(phase)*result)):result;
    for(let i=0;i<n;i++){
      s+=bar(155+i*w,290,w,'orange',w>65?`${B} ล.`:'');
      s+=glass(155+(i+.5)*w,425,Math.min(.65,w/75),'');
      s+=`<path d="M${155+i*w} 171V339" stroke="#6a9681" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    }
    s+=bracket(155,350,760,step===5?`${R} กลุ่ม = ${R} แก้ว`:'จำนวนกลุ่ม = ?',step!==5);
    s+=txt(535,535,step===5?`${A} ÷ ${B} = ${R} แก้ว`:`ทาบส่วนขนาด ${B} ลิตรให้เต็มน้ำทั้งหมด`,'svg-label');
  }
  return s;
}
let renderedStep=-1;
function draw() {
  const step=Math.min(5,Math.floor(state.position)),phase=state.position>=5?1:state.position-step;
  const fn={add:addScene,sub:subScene,mul:mulScene,div:divScene}[state.kind];
  $('scene').innerHTML=baseScene()+fn(step,phase);
  if(step!==renderedStep){
    renderedStep=step;
    $('caption-number').textContent=String(step+1).padStart(2,'0');
    $('caption-title').textContent=current.steps[step][0];$('caption-text').textContent=current.steps[step][1];
    $('stage-title').textContent=current.title;$('stage-desc').textContent=current.steps[step].join(' ');
    $('solution').hidden=step!==5;
    $('previous').disabled=step===0;$('next').disabled=step===5;
    document.querySelectorAll('[data-step]').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.step)===step?'step':'false'));
    $('player-note').textContent=step===4?'หยุดให้คิด • เขียนคำตอบ หรือกดดูคำอธิบายเมื่อพร้อม':'ภาพสไตล์ 3 มิติ • หยุดอัตโนมัติก่อนเฉลย เพื่อให้นักเรียนลองคิด';
  }
  $('timeline').value=state.position;
}
function syncPlay(){ $('play').textContent=state.playing?'Ⅱ หยุดภาพ':state.position>=4&&state.position<5?'▶ ดูคำตอบ':'▶ เล่นเรื่องราว'; }
function jump(step){state.playing=false;state.position=step;state.last=0;renderedStep=-1;draw();syncPlay();}
function reveal(){jump(5);state.seen[state.kind]=true;try{localStorage.setItem('barbew-stories-v1',JSON.stringify(state.seen));}catch{} $('completed').textContent='✓ ดูบทเรียนแล้ว';}
function load(kind){
  state.kind=kind;current=lesson(kind,state.values[kind]);renderedStep=-1;
  document.querySelectorAll('[data-lesson]').forEach(b=>b.setAttribute('aria-current',b.dataset.lesson===kind?'true':'false'));
  for(const [id,text] of Object.entries({'lesson-number':`บทเรียน ${current.number} / 04`,'lesson-title':current.title,'problem':current.problem,'question':current.question,'scene-label':current.label,'legend-a':current.legends[0],'legend-b':current.legends[1],'answer-unit':current.unit,'equation':current.equation,'solution-text':current.explanation,'prompt':current.prompt,'a-label':current.aLabel,'b-label':current.bLabel}))$(id).textContent=text;
  $('value-a').value=current.a;$('value-b').value=current.b;$('value-b').step=kind==='mul'?'1':'0.01';
  $('value-b').max=kind==='mul'?'10':'1000';$('value-a').max='1000';
  $('editor-hint').textContent=kind==='div'?'แบ่งได้เต็มแก้ว 1–12 แก้ว • ทศนิยมไม่เกิน 2 ตำแหน่ง':kind==='mul'?'จำนวนขวด 1–10 ขวด • น้ำต่อขวดทศนิยมไม่เกิน 2 ตำแหน่ง':'ตัวเลขไม่เกิน 1,000 • ทศนิยมไม่เกิน 2 ตำแหน่ง';
  $('answer').value='';$('feedback').textContent='';$('feedback').className='feedback';$('editor-error').textContent='';
  $('completed').textContent=state.seen[kind]?'✓ ดูบทเรียนแล้ว':'';jump(0);
}
function toggle(){
  if(state.position>=4&&state.position<5){reveal();return;}
  if(state.position>=5)state.position=0;
  state.playing=!state.playing;state.last=0;syncPlay();
}
function frame(now){
  if(state.playing){
    const dt=state.last?Math.min(now-state.last,100):0;state.last=now;
    state.position+=dt/4800*state.speed;
    if(state.position>=4){state.position=4;state.playing=false;syncPlay();}
    draw();
  }
  requestAnimationFrame(frame);
}
$('step-buttons').innerHTML=shortSteps.map((s,i)=>`<button data-step="${i}" aria-label="ขั้น ${i+1} ${s}">${String(i+1).padStart(2,'0')} ${s}</button>`).join('');
document.querySelectorAll('[data-lesson]').forEach(b=>b.addEventListener('click',()=>load(b.dataset.lesson)));
document.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>Number(b.dataset.step)===5?reveal():jump(Number(b.dataset.step)+.999)));
$('play').addEventListener('click',toggle);$('next').addEventListener('click',()=>Math.floor(state.position)>=4?reveal():jump(Math.min(4,Math.floor(state.position)+1)+.999));
$('previous').addEventListener('click',()=>jump(Math.max(0,Math.floor(state.position)-1)+.999));
$('reset').addEventListener('click',()=>{jump(0);$('answer').value='';$('feedback').textContent='';});
$('timeline').addEventListener('input',e=>{const n=Number(e.target.value);if(n>=5)reveal();else jump(n);});
$('speed').addEventListener('change',e=>state.speed=Number(e.target.value));$('reveal').addEventListener('click',reveal);
$('answer-form').addEventListener('submit',e=>{
  e.preventDefault();const value=$('answer').value;
  if(!value.trim()){$('feedback').textContent='ลองพิมพ์คำตอบเป็นตัวเลขก่อนนะ';$('feedback').className='feedback error';return;}
  if(checkAnswer(value,current.result)){$('feedback').textContent='ถูกต้อง! ลองอธิบายจากบาร์ว่าเพราะอะไร';$('feedback').className='feedback success';reveal();}
  else{$('feedback').textContent='ลองอีกครั้ง: '+current.prompt;$('feedback').className='feedback error';jump(4);}
});
$('editor').addEventListener('submit',e=>{
  e.preventDefault();const a=Number($('value-a').value),b=Number($('value-b').value),error=validate(state.kind,a,b);
  if(error){$('editor-error').textContent=error;return;}
  state.values[state.kind]={a,b};load(state.kind);
});
$('restore').addEventListener('click',()=>{state.values[state.kind]={...defaults[state.kind]};load(state.kind);});
$('fullscreen').addEventListener('click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{$('player-note').textContent='เบราว์เซอร์นี้ไม่รองรับปุ่มเต็มหน้าจอ ใช้คำสั่งเต็มหน้าจอของเบราว์เซอร์ได้';}
});
document.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(e.target.tagName)||e.target.isContentEditable)return;
  if(e.code==='Space'){e.preventDefault();toggle();}
  if(e.key==='ArrowRight'){e.preventDefault();$('next').click();}
  if(e.key==='ArrowLeft'){e.preventDefault();$('previous').click();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.playing){state.playing=false;syncPlay();}});
load('sub');requestAnimationFrame(frame);
