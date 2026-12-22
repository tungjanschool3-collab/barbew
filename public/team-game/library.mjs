import {LABELS,OPS,validateQuestion,calculate,fmt,makeBank,upgradeBank} from './model.mjs?v=decimal38'
import {levelBank,upgradeTwoStep} from './levels.mjs?v=decimal39'
export const depthOf=q=>q.steps?.length||1
export const defaults=()=>[...makeBank(),...levelBank(2),...levelBank(3)]
export const restoreBank=saved=>Array.isArray(saved)?[...upgradeBank(saved),...levelBank(2),...levelBank(3)]:upgradeTwoStep(upgradeBank(saved.questions))
export const answerLine=q=>(q.steps||[q]).map(s=>fmt(s.a)+' '+OPS[s.op]+' '+fmt(s.b)+' = '+fmt(calculate(s.op,s.a,s.b))+' '+s.unit).join(' → ')
export function compose(base,parts,goals=[]){
 const steps=[]
 let a=base.a
 for(const [i,p] of parts.entries()){
   const step={mode:base.mode,a,b:p.b,op:p.op,unit:p.unit,goal:p.goal,why:p.why||''}
   if(i===parts.length-1){step.goal=base.ask;step.unit=base.unit}
   steps.push(step)
   a=calculate(step.op,step.a,step.b)
 }
 if(steps.length===1)return {...base,op:steps[0].op,b:steps[0].b,...(steps[0].why?{why:steps[0].why}:{}),...(goals.length?{goals}:{})}
 return {...base,...steps.at(-1),steps,goals:[...new Set([...steps.slice(0,-1).map(s=>s.goal),...goals])].filter(t=>t&&t!==base.ask)}
}
export function check(q){
 if(!q.id||!String(q.id).trim()||typeof q.id!=='string'||q.id.length>160)return 'ตรวจรหัสโจทย์'
 if(q.steps&&![2,3].includes(q.steps.length))return 'จำนวนขั้นไม่ถูกต้อง'
 for(const [i,s] of (q.steps||[q]).entries()){
   const err=validateQuestion({...q,...s})
   const value=calculate(s.op,s.a,s.b)
   if(err)return 'ขั้น '+(i+1)+' • '+err
   if(q.steps&&(!s.goal?.trim()||s.goal.length>200||s.why.length>700))return 'ตรวจชื่อและเหตุผลขั้น '+(i+1)
   if(![s.a,s.b,value].every(n=>n<=50&&Number.isInteger(n*10))||Math.abs(({add:s.a+s.b,sub:s.a-s.b,mul:s.a*s.b,div:s.a/s.b})[s.op]-value)>1e-7)return 'ขั้น '+(i+1)+' • ใช้จำนวนและผลลัพธ์ไม่เกิน 50 ทศนิยมไม่เกิน 1 ตำแหน่ง'
 }
 return ''
}
const headersCSV=['รหัส','ขั้นตอน','ชนิดจำนวน','การคำนวณ','จำนวนที่ 1','จำนวนที่ 2','โจทย์','สิ่งที่ถาม','หน่วย','ข้อมูล 1','ข้อมูล 2','ข้อมูล 3','ข้อมูล 4','เฉลยตามลำดับ'];
const columns=[...headersCSV,'จำนวนเริ่มต้น','ขั้น 1 เครื่องหมาย','ขั้น 1 จำนวนถัดไป','ขั้น 1 หน่วย','ขั้น 1 หาอะไร','ขั้น 1 เหตุผล','ขั้น 2 เครื่องหมาย','ขั้น 2 จำนวนถัดไป','ขั้น 2 หน่วย','ขั้น 2 หาอะไร','ขั้น 2 เหตุผล','เหตุผลขั้นสุดท้าย','ตัวลวงสิ่งที่ถาม (คั่นด้วย |)']
function csvRow(q){
 const row=[q.id,depthOf(q),q.mode==='decimal'?'ทศนิยม':'จำนวนนับ',LABELS[q.op],q.a,q.b,q.problem,q.ask,q.unit,...Array.from({length:4},(_,i)=>q.givens[i]||''),answerLine(q)]
 const prior=q.steps?.slice(0,-1)||[]
 row.push(prior[0]?.a??'')
 for(const s of [prior[0],prior[1]])row.push(...(s?[LABELS[s.op],s.b,s.unit,s.goal,s.why]:['','','','','']))
 return [...row,q.why||'',q.goals?.join('|')||'']
}
export const exportRows=bank=>[columns,...bank.map(csvRow)].map(row=>row.map(csvCell).join(',')).join('\r\n')
function csvCell(v){ const t=String(v);
 return '"'+(/^[\s]*[=+@\-\t\r']/.test(t)?"'":"")+t.replaceAll('"','""')+'"';
}
export function importRows(source){
 const rows=[];let row=[],text='',quoted=false; const invalid=()=>{throw Error('ตรวจหัวตารางและข้อมูล CSV ให้ตรงกับไฟล์ที่ส่งออก')};
 const data=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
 for(let i=0;i<data.length;i++){
   const ch=data[i];
   if(ch==='"'&&quoted&&data[i+1]==='"'){text+='"';i++;continue}
   if(ch==='"'){quoted=!quoted;continue}
   if(!quoted&&(ch===','||ch==='\n')){
     row.push(text.replace(/^'/,''));text='';
     if(ch==='\n'){if(row.length>1||row[0])rows.push(row);row=[]}
   }else text+=ch;
 }
 if(quoted)invalid();
 if(row.length||text)rows.push([...row,text]);
 const head=rows.shift()
 const old=head?.join(',')===headersCSV.join(',')
 if(!old&&head?.join(',')!==columns.join(','))invalid()
 const standard=new Map(defaults().map(q=>[q.id,q])),ids=new Set()
 const op=t=>Object.keys(LABELS).find(k=>LABELS[k]===t||OPS[k]===t||k===t)
 if(!rows.length||rows.length>1000)invalid()
 return rows.map((r,i)=>{
  const [id,n,type,last,a,b,problem,ask,unit]=r
  const fail=t=>{throw Error('แถว '+(i+2)+' • '+t)}
  if(r.length!==head.length||!['1','2','3'].includes(n)||!['ทศนิยม','จำนวนนับ'].includes(type))fail('ตรวจจำนวนช่อง ระดับ และชนิดจำนวน')
  if(ids.has(id))fail('รหัสซ้ำ '+id)
  ids.add(id)
  if(old&&n!=='1'){
    const q=standard.get(id)
    if(!q||csvRow(q).slice(0,14).some((x,j)=>String(x)!==r[j]))fail('กรุณาส่งออกแม่แบบใหม่เพื่อแก้ไขขั้นย่อย')
    return q
  }
  const parts=[]
  for(let k=0;k<Number(n)-1;k++){
   const j=15+5*k
   parts.push({op:op(r[j]),b:Number(r[j+1]),unit:r[j+2],goal:r[j+3],why:r[j+4]})
  }
  parts.push({op:op(last),b:Number(b),why:r[25]})
  if(parts.some(p=>!p.op))fail('ตรวจเครื่องหมายการคำนวณ')
  const q=compose({id,mode:type==='ทศนิยม'?'decimal':'integer',a:Number(n==='1'?a:r[14]),problem,ask,unit,givens:r.slice(9,13).filter(Boolean)},parts,(r[26]||'').split('|'))
  const err=check(q)
  if(err)fail(err)
  return q
 })
}

// A team plays one problem per round. Check only its own submitted stages.
export function questionResult(history,round,order){
 const attempts=history.filter(a=>a.round===round)
 if(attempts.some(a=>!a.ok))return 'miss'
 return attempts.length===order.length && order.every((s,i)=>attempts[i].stage===s)
   ? 'star' : 'pending'
}
