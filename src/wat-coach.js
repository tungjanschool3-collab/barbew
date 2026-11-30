// Deterministic, local tutoring cues. No external AI or student data transfer.
export function coachHint(step,a,p,attempt=0){
 const same=(v,n)=>String(v??'').trim()!==''&&Number.isFinite(Number(v))&&Math.abs(Number(v)-n)<1e-8;
 switch(step){
 case 0:return !a.question?.includes(p.question)?'อ่านช่วงท้ายของโจทย์ แล้วเลือกประโยคที่ถามถึงสิ่งที่ต้องหา':'ลองอธิบายด้วยคำของตนเองว่าต้องหาจำนวนเงินอะไร';
 case 1:return a.facts?.length>p.facts.length?'ลองตัดข้อมูลที่ไม่ส่งผลต่อราคาสินค้าออก':'ตรวจจำนวนสินค้า ราคาต่อชิ้น และเงื่อนไขส่วนลดให้ครบ';
 case 2:return !same(a.folders,p.folders)?'วาดบาร์จำนวนช่องเท่ากับจำนวนแฟ้ม แต่ละช่องแทนราคาต่อชิ้น':!same(a.subtotal,p.subtotal)?'นำค่าแฟ้มทั้งหมดมารวมกับราคากระดาษ':'ตรวจว่าภาพบาร์แสดงความสัมพันธ์ของยอดรวมได้ชัดเจน';
 case 3:return a.unit&&a.unit.trim()!=='บาท'?'โจทย์ถามจำนวนเงิน ลองตรวจหน่วยคำตอบ':attempt>1?'เปรียบเทียบยอดรวมกับยอดซื้อขั้นต่ำก่อนเลือกว่าจะลบส่วนลดหรือไม่':'ตรวจลำดับการคูณ การบวก และเงื่อนไขส่วนลด';
 case 4:return 'นำยอดที่จ่ายมาบวกกับส่วนลดที่ได้รับจริง แล้วเปรียบเทียบกับยอดก่อนลด';
 case 5:return 'ลองปัดราคาเป็นจำนวนที่คำนวณง่าย คำนวณด้วยวิธีเดิม แล้วอธิบายว่าค่าประมาณต่างจากคำตอบจริงเพียงใด';
 default:return 'อ่านโจทย์อีกครั้ง แล้วค่อย ๆ คิดทีละขั้น';
 }
}
export function makeCoach(root){
 const message=root.querySelector('[data-coach-message]'),avatar=root.querySelector('[data-coach-avatar]'),sound=root.querySelector('[data-coach-sound]'),speak=root.querySelector('[data-coach-speak]');
 let current='พร้อมแล้ว ลองอ่านโจทย์ให้ครบก่อนนะ';
 let owl=null;import('./wat-owl.js').then(m=>{owl=m.mountOwl(avatar)}).catch(()=>{});
 function say(){if(!('speechSynthesis' in window))return;const voice=window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('th')&&v.localService);if(!voice){message.textContent=current+' (อุปกรณ์นี้ไม่มีเสียงภาษาไทยแบบออฟไลน์)';return}window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(current);u.voice=voice;u.lang='th-TH';u.rate=.9;window.speechSynthesis.speak(u)}
 function chime(ok){if(!sound.checked)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C();const osc=ctx.createOscillator(),gain=ctx.createGain();osc.connect(gain);gain.connect(ctx.destination);osc.frequency.setValueAtTime(ok?660:440,ctx.currentTime);osc.frequency.setValueAtTime(ok?880:520,ctx.currentTime+.12);gain.gain.setValueAtTime(.045,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.28);osc.start();osc.stop(ctx.currentTime+.3);osc.onended=()=>ctx.close()}catch{}}
 speak.onclick=say;
 return {show(text,kind='neutral',play=false){current=text;message.textContent=text;avatar.dataset.mood=kind;if(play){avatar.classList.remove('bounce');void avatar.offsetWidth;avatar.classList.add('bounce');owl?.react(kind);chime(kind==='correct')}}};
}
