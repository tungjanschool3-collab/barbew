import {summary,line,headers} from './stats.mjs'
const el=id=>document.getElementById(id)
const account=JSON.parse(sessionStorage.getItem('bb.account')||'null')
const prefix='team-show-v2:'+ (account?.login||'guest')+':'
const state=new Map(),pending=new Set()
let teacher=false,running=false
export const isTeacher=()=>teacher
const tell=msg=>el('syncNote').textContent=msg
async function request(slot,body={}){
  const r=await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'teamStore',token:account.token,arg:{slot,...body}}),signal:AbortSignal.timeout(20000)})
  const data=await r.json()
  if(!r.ok)throw Object.assign(Error(data.error||'กรุณาเข้าสู่ระบบใหม่'),{status:r.status})
  return data
}
function store(k){
  try{localStorage.setItem(prefix+k,JSON.stringify(state.get(k)))}
  catch{tell('พื้นที่ไม่พอ • โปรดส่งออกข้อมูลสำรอง')}
}
export const read=k=>state.get(k)?.data
export function put(k,data){
  if(['rooms','bank'].includes(k)&&account&&!teacher)return false
  const prev=state.get(k)
  const pendingIds=prev?.dirty?[...(prev.pendingIds||[]),prev.writeId].filter(Boolean).slice(-32):[]
  const item={data:structuredClone(data),rev:prev?.rev||0,dirty:!!account,writeId:crypto.randomUUID(),pendingIds}
  state.set(k,item)
  store(k)
  if(account){pending.add(k);flush()}else tell('เก็บในเครื่องนี้')
  return true
}
async function flush(){
  if(running||!pending.size)return
  if(!navigator.onLine){tell("ออฟไลน์ • เก็บไว้ในเครื่องแล้ว");return}
  running=true
  tell('กำลังบันทึก…')
  try{
    while(pending.size){
      const k=pending.values().next().value,item=state.get(k)
      const result=await request(k,item)
      const current=state.get(k)
      current.rev=result.rev
      current.pendingIds=[]
      if(current===item){pending.delete(k);current.dirty=false}
      store(k)
      if(k.startsWith('match-'))window.dispatchEvent(new Event('match-synced'))
    }
    tell('✓ บันทึกในคลังแล้ว')
  }catch(e){
    if(e.status===409){
      const k=pending.values().next().value
      if(confirm('ข้อมูล '+({bank:'คลังโจทย์',rooms:'ห้องเรียน',active:'การแข่งขัน'}[k]||'ประวัติ')+' ถูกเปลี่ยนจากเครื่องอื่น ต้องการละทิ้งเฉพาะการแก้ไขบนเครื่องนี้ และโหลดฉบับในคลังเมื่อเปิดใหม่หรือไม่?')){
        pending.delete(k)
        localStorage.removeItem(prefix+k)
        window.dispatchEvent(new Event('team-reload'))
        return
      }
    }
    tell(navigator.onLine?'รอซิงก์ • '+e.message:'ออฟไลน์ • เก็บไว้ในเครื่องแล้ว')}
  finally{running=false}
}
window.addEventListener('online',flush)
export function historyList(){return [...state].filter(([k,v])=>k.startsWith('match-')&&v.data).map(([,v])=>v.data).sort((a,b)=>b.idTime-a.idTime)}
export async function initCloud(){
  el('memberLink').textContent=account?account.profile.name+' · สมาชิก':'เข้าสู่ระบบ'
  el('memberLink').href=account?'/club/':'/club/#team'
  try{
    for(const key of Object.keys(localStorage))if(key.startsWith(prefix)){
      const k=key.slice(prefix.length),item=JSON.parse(localStorage.getItem(key))
      state.set(k,item)
      if(item.dirty)pending.add(k)
    }
    if(!account){tell('ทดลองเล่น • บันทึกในเครื่อง');return}
    if(!navigator.onLine){tell('ออฟไลน์ • เล่นต่อในเครื่องได้');return}
    const list=await request('list')
    teacher=list.teacher
    // A successful account listing is authoritative for already synchronized matches.
    const remote=new Set(list.items)
    for(const key of state.keys()){
      if(!key.startsWith('match-')||pending.has(key)||remote.has(key))continue
      state.delete(key)
      localStorage.removeItem(prefix+key)
    }
    const keys=['active',...(teacher?['rooms','bank']:[]),...list.items.filter(k=>!read(k))]
    for(let i=0;i<keys.length;i+=5)await Promise.all(keys.slice(i,i+5).map(async k=>{
      if(pending.has(k))return
      const item=await request(k)
      if(!pending.has(k)&&(item.data!==null||!k.startsWith('match-'))){state.set(k,item);store(k)}
    }))
    tell('พร้อมใช้ • '+(teacher?'ครู':'สมาชิก'))
    flush()
  }catch{tell('เชื่อมคลังไม่ได้ • ใช้ข้อมูลในเครื่อง')}
}
export function installReports(){
  const modal=el('archive'),out=el('archiveBody'),filter=el('roomFilter')
  const escape=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const table=rows=>'<div class="tableScroll"><table>'+rows.map((r,i)=>'<tr>'+r.map(v=>i?'<td>'+escape(v)+'</td>':'<th>'+escape(v)+'</th>').join('')+'</tr>').join('')+'</table></div>'
  let sheets=[]
  const panel=el('manageGames'),confirmBox=el('deleteGame'),ok=el('deleteYes'),cancel=el('deleteNo')
  const describe=g=>[g.room,g.date,g.teams.map(t=>t.name+' ('+t.score+' ดาว)').join(' / '),g.teams.reduce((n,t)=>n+t.turns,0)+' ตา','#'+g.id.slice(0,8)].join(' · ')
  cancel.onclick=()=>confirmBox.close()
  confirmBox.oncancel=e=>{if(ok.disabled)e.preventDefault()}
  function ask(g){
    const key='match-'+g.id,item=state.get(key)
    if(!teacher||item?.data!==g||item.dirty)return
    el('deleteInfo').textContent=describe(g)
    el('deleteError').textContent=''
    ok.onclick=async()=>{
      if(ok.disabled)return
      ok.disabled=cancel.disabled=true
      ok.textContent='กำลังลบ…'
      try{
        const result=await request(key,{action:'deleteMatch',rev:item.rev,idTime:g.idTime})
        if(result.deleted!==true)throw Error()
        state.delete(key)
        try{localStorage.removeItem(prefix+key)}catch{tell('โปรดโหลดข้อมูลใหม่')}
        confirmBox.close()
        rooms()
        draw()
        el('deleteStatus').textContent='ลบเกม #'+g.id.slice(0,8)+' แล้ว'
      }catch(e){
        el('deleteError').textContent=e.status?e.message:'ยังยืนยันผลไม่ได้ โปรดตรวจการเชื่อมต่อและโหลดใหม่'
      }finally{
        ok.disabled=cancel.disabled=false
        ok.textContent='ลบถาวร'
      }
    }
    confirmBox.showModal()
    cancel.focus()
  }
  function rooms(){
    const before=filter.value
    filter.replaceChildren(new Option('ทุกห้อง',''),...[...new Set(historyList().map(g=>g.room))].map(x=>new Option(x,x)))
    if(before&&historyList().some(g=>g.room===before))filter.value=before
  }
  window.addEventListener('match-synced',()=>{if(modal.open)draw()})
  function draw(){
    const games=historyList().filter(g=>!filter.value||g.room===filter.value)
    panel.hidden=!teacher||!games.length
    const list=el('gameList')
    list.replaceChildren()
    const q=el('whoFilter').value.trim()
    if(teacher)for(const g of games){
      if(q&&!g.teams.some(t=>t.members?.some(n=>String(n).includes(q))||t.history?.some(h=>h.player?.includes(q))))continue
      const row=document.createElement('div'),label=document.createElement('span'),btn=document.createElement('button')
      label.textContent=describe(g)
      const item=state.get('match-'+g.id)
      btn.disabled=item?.data!==g||item.dirty||!item.rev
      btn.textContent=btn.disabled?'รอซิงก์':'ลบเกม'
      btn.onclick=()=>ask(g)
      row.append(label,btn)
      list.append(row)
    }
    if(!list.childElementCount)list.textContent='ไม่พบเกมที่ตรงกับชื่อ'
    const report=summary(games)
    const names=report.students.filter(r=>r.name.includes(el('whoFilter').value.trim()))
    const teams=games.flatMap(g=>g.teams.map(t=>[g.date,g.room,t.name,t.score,t.correct,t.turns,t.correct?Number((t.ms/t.correct/1000).toFixed(3)):'–',g.winners.includes(t.name)?'ชนะ':'']))
    sheets=[
      {title:'รายห้อง',rows:[headers,...report.rooms.map(line)]},
      {title:'รายบุคคล',rows:[headers,...names.map(line)]},
      {title:'การแข่งขัน',rows:[['วันเวลา','ห้อง','ทีม','ดาว','ถูก','ตา','วินาทีเฉลี่ย','ผล'],...teams]},
      {title:'รายข้อ',rows:[['วันเวลา','ห้อง','ทีม','ผู้ตอบ','รอบ','ขั้น','โจทย์','คำตอบ','เฉลย','ผล'],...report.answers.filter(r=>r[3].includes(el('whoFilter').value.trim()))]}
    ]
    el('xlsx').disabled=!games.length
    out.innerHTML=games.length?sheets.map(({title,rows},i)=>'<details '+(i<2?'open':'')+'><summary>'+title+' · '+(rows.length-1)+'</summary>'+(rows.length>1?table(rows):'ไม่มีรายชื่อผู้ตอบ')+'</details>').join(''):'ยังไม่มีการแข่งขันที่จบแล้ว'
  }
  filter.onchange=draw
  el('whoFilter').oninput=draw
  el('archiveOpen').onclick=el('winnerStats').onclick=()=>{
    filter.value=''
    rooms()
    el('deleteStatus').textContent=''
    el('whoFilter').value=''
    draw();modal.showModal()
  }
  el('xlsx').onclick=async()=>{
    el('xlsx').disabled=true
    try{await (await import('./excel.js')).excel(sheets)}
    catch(e){console.error(e);alert('ส่งออกไม่สำเร็จ กรุณาตรวจการเชื่อมต่อ')}
    finally{el('xlsx').disabled=false}
  }
  el('syncNote').onclick=flush
}
