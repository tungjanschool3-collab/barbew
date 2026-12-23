import {isDeepStrictEqual} from 'node:util'
import {createHash} from 'node:crypto'
const prefix='[TeamShow] '
const docId=(login,key)=>{
  const h=createHash('sha256').update(JSON.stringify(['barbew-team-v1',login,key])).digest('hex')
  return [h.slice(0,8),h.slice(8,12),'4'+h.slice(13,16),'a'+h.slice(17,20),h.slice(20,32)].join('-')
}
export async function teamStore(call,arg,fail,res){
  const who=await call('me',{})
  if(!who?.login)return fail(403,'กรุณาเข้าสู่ระบบสมาชิกอีกครั้ง')
  const {slot,data,rev}=arg
  if(arg.action!==undefined){
    if(!who.staff)return fail(403,'เฉพาะครูและ Admin')
    if(arg.action!=='deleteMatch'||typeof slot!=='string'||!/^match-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(slot)
      ||data!==undefined||![rev,arg.idTime].every(n=>Number.isSafeInteger(n)&&n>0))return fail(400,'ข้อมูลเกมไม่ถูกต้อง')
    const deleted=await call('teamDelete',{id:docId(who.login,slot),match:slot.slice(6),ver:rev,idTime:arg.idTime})
    return deleted===true?res.json({deleted:true}):fail(409,'ไม่พบเกมหรือข้อมูลเปลี่ยนไป กรุณาโหลดหน้าใหม่')
  }
  const match=/^match-[a-f0-9-]{36}$/.test(slot)
  if(slot==='list'){
    const items=[]
    for(let offset=0;;offset+=200){
      const page=await call('books',{offset})
      for(const row of page){
        if(row.login!==who.login || !row.title.startsWith(prefix+'match-'))continue
        const key=row.title.slice(prefix.length)
        if(docId(who.login,key)===row.id)items.push(key)
      }
      if(page.length<200)break
    }
    return res.json({teacher:!!who.staff,items})
  }
  if(!match && !['bank','rooms','active','lineups'].includes(slot))return fail(400,'รายการไม่ถูกต้อง')
  if(['bank','rooms'].includes(slot)&&!who.staff)return fail(403,'เฉพาะบัญชีครู')
  const id=docId(who.login,slot)
  // A reload may interrupt the response after the previous write committed.
  // Only accept an exact predecessor recorded in this browser's pending queue.
  const writeId=typeof arg.writeId==='string'&&/^[0-9a-f-]{36}$/.test(arg.writeId)?arg.writeId:null
  for(let attempt=0;attempt<2;attempt++){
  const old=await call('read',{id})
  if(old && (old.kind!=='bar'||old.body?.tool!=='teamShow'||old.title!==prefix+slot))return fail(409,'ไม่สามารถใช้รายการนี้')
  if(data===undefined)return res.json({rev:old?.ver||0,data:old?.body?.data??null})
  if(old && isDeepStrictEqual(old.body.data,data))return res.json({rev:old.ver})
  const predecessor=old?.body?.writeId&&Array.isArray(arg.pendingIds)&&arg.pendingIds.includes(old.body.writeId)
  if((match&&old)||(!predecessor&&rev!==(old?.ver||0)))return fail(409,'มีการบันทึกจากเครื่องอื่นแล้ว โหลดใหม่ก่อนแก้ไข')
  if(Buffer.byteLength(JSON.stringify(data))>3900000)return fail(413,'ข้อมูลเกินขนาดที่บันทึกได้')
  const result=await call('write',{id,ver:old?.ver||0,kind:'bar',title:prefix+slot,body:{tool:'teamShow',data,writeId},send:false})
  if(result?.ver)return res.json({rev:result.ver})
  }
  return fail(409,'บันทึกไม่ได้ กรุณาตรวจฉบับล่าสุด')
}
