import {api,member} from './member.js'
import './cloud-work.css'

export function cloudWork(tool, snapshot, restore) {
  const user=member()
  const mount=document.createElement('div')
  mount.className='cloudWork'
  document.querySelector('header').after(mount)
  if(!user){
    for(const a of document.querySelectorAll('a[href="/decimal/"]')) {a.target='_blank';a.rel='noopener'}
    mount.innerHTML='<a href="/club/">เข้าสู่ระบบเพื่อเก็บงานข้ามเครื่อง</a>'
    return ()=>{}
  }
  const label=tool==='board'?'กระดาน':'สไลด์ทศนิยม 16 หน้า'
  const existing=new URLSearchParams(location.search).get('book')
  mount.innerHTML='<input maxlength="86" aria-label="ชื่อผลงาน" placeholder="ตั้งชื่อผลงาน"><button id="saveCloud">บันทึกเข้าคลัง</button><span role="status"></span><button id="copyCloud" hidden>บันทึกเป็นสำเนา</button><a href="/club/#books">คลังงาน</a><a href="./">งานใหม่</a>'
  const [title,save,status,copy]=mount.children
  let id=existing||crypto.randomUUID(),ver=0,timer,dirty=false,busy=false,ready=!existing,blocked=false
  const key=label+' • '
  title.value=new Date().toLocaleString('th-TH')
  function changed(){
    if(!ready)return
    dirty=true
    if(blocked)return
    status.textContent='รอบันทึก'
    clearTimeout(timer)
    timer=setTimeout(write,1300)
  }
  let pending
  function write(){
    if(busy)return pending
    pending=commit()
    return pending
  }
  async function commit(){
    if(!ready||busy||blocked)return
    clearTimeout(timer)
    busy=true
    dirty=false
    save.disabled=true
    status.textContent='กำลังบันทึก…'
    try{
      const result=await api('write',{id,ver,kind:'bar',title:key+(title.value.trim()||'ไม่มีชื่อ'),body:{tool,work:snapshot()},send:false})
      ver=result.ver
      history.replaceState(null,'','?book='+id)
      status.textContent=dirty?'รอบันทึก':'✓ บันทึกเข้าคลังแล้ว'
      copy.hidden=true
      if(dirty)changed()
    }catch(e){
      clearTimeout(timer)
      dirty=true
      blocked=e.message.includes('ข้อมูลเปลี่ยน')
      status.textContent=e.message
      copy.hidden=false
    }finally{busy=false;save.disabled=blocked}
  }
  save.onclick=write
  copy.onclick=()=>{
    if(busy)return
    id=crypto.randomUUID();ver=0;blocked=false
    title.value=('สำเนา '+title.value).slice(0,86)
    write()
  }
  title.oninput=changed
  window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}})
  document.addEventListener('click',async e=>{
    const link=e.target.closest('a[href]')
    if(!link||link.target==='_blank'||(!dirty&&!busy))return
    e.preventDefault()
    if(busy) await pending
    if(dirty && !blocked)await write()
    if(!dirty&&!busy)location.href=link.href
  })
  if(existing){
    document.body.inert=true
    status.textContent='กำลังเปิดงาน…'
    api('read',{id}).then(async b=>{
      if(b.kind!=='bar'||b.body.tool!==tool||b.sent)throw Error('เปิดงานนี้เพื่อแก้ไขไม่ได้')
      ver=b.ver
      title.value=b.title.startsWith(key)?b.title.slice(key.length):b.title
      await restore(b.body.work)
      await Promise.resolve()
      ready=true
      status.textContent='เปิดงานจากคลังแล้ว'
    }).catch(e=>{alert(e.message);location.replace('/club/#books')})
      .finally(()=>{document.body.inert=false})
  }
  return changed
}
