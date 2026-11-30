// Transparent Thai language cues, not an AI model or a grading decision.
export function thaiCues(text,kind){
 const t=String(text||'').normalize('NFKC').replace(/\s+/g,'');
 const payment=/จ่าย|ชำระ|เสียเงิน|เงินที่ต้องใช้|เงินที่ใช้ซื้อ/.test(t);
 const amount=/เงิน|บาท|เท่าไร|เท่าไหร่|จำนวน/.test(t);
 const estimate=/ประมาณ|ปัด|ใกล้เคียง|คร่าว|หลักสิบ|หลักหน่วย/.test(t);
 const compare=/ต่าง|ใกล้|เทียบ|สมเหตุ|มากกว่า|น้อยกว่า/.test(t);
 if(kind==='goal')return payment&&amount?'พบคำที่เกี่ยวข้องกับเป้าหมายการจ่ายเงิน ครูควรตรวจความหมายอีกครั้ง':'ลองระบุจำนวนเงินที่ต้องการหาให้ชัดเจน';
 if(kind==='reason')return estimate&&compare?'พบคำเกี่ยวกับการประมาณและเปรียบเทียบ ครูควรตรวจเหตุผลอีกครั้ง':'ลองอธิบายว่าประมาณอย่างไร และเปรียบเทียบกับคำตอบจริงอย่างไร';
 return payment&&amount?'พบคำเกี่ยวกับเงินที่ต้องจ่าย':'ลองเขียนตอบทวนคำถามให้ครบ';
}
export const rubric=['ยังไม่สามารถปฏิบัติได้','ปฏิบัติได้บางส่วน','ปฏิบัติได้เป็นส่วนใหญ่','ปฏิบัติได้ถูกต้องครบถ้วนด้วยตนเอง'];
export function summarize(record){
 const attempts=Array.isArray(record.attempts)?record.attempts:[];
 return Array.from({length:6},(_,i)=>{const history=attempts.filter(a=>a.step===i+1);return {step:i+1,checks:history.filter(a=>!a.hint).length,hints:history.filter(a=>a.hint).length,first:history.find(a=>!a.hint)?.status||'none',last:record.results?.[i]?.status||'none',score:Number.isInteger(record.teacherScores?.[i])&&record.teacherScores[i]>=0&&record.teacherScores[i]<=3?record.teacherScores[i]:null};});
}
