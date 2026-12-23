import {PDFDocument, PageSizes} from 'pdf-lib'
import {api, member} from './member.js'
import {model,weightLesson} from './bar-solution.js'
import {paperImage} from './paper-image.js'

const sets=['โจทย์หน้าแรก','จำนวนนับ','ทศนิยม']
const group=id=>id.startsWith('natural')?1:id.startsWith('decimal')?2:0
const ink='#143458', teal='#07675e', blue='#2256a0'
let fonts
function loadFonts(){
  return fonts ||= Promise.all(['thai','latin'].map(async lang=>{
    const face=new FontFace('BarPDF'+lang,'url(/team-game/sarabun/files/sarabun-'+lang+'-700-normal.woff2)',{weight:'700'})
    document.fonts.add(await face.load())
  })).catch(err=>{fonts=null;throw err})
}

function renderPage(item,steps,page,count) {
  const canvas=document.createElement('canvas')
  canvas.width=1240
  canvas.height=1754
  const g=canvas.getContext('2d')
  function box(x,y,w,h,color,r=0){
    g.fillStyle=color
    g.beginPath()
    g.roundRect(x,y,w,h,r)
    g.fill()
  }
  function font(size){g.font='700 '+size+'px BarPDFthai, BarPDFlatin, sans-serif'}
  function text(value,x,y,size,color=ink,max=1060,align='left'){
    font(size)
    g.fillStyle=color
    g.textAlign=align
    g.fillText(String(value),x,y,max)
  }
  box(0,0,1240,1754,'white')
  box(72,65,1096,114,ink,22)
  text('เฉลยบาร์โมเดล',108,140,49,'white')
  text(sets[group(item.model)]+'   /   ข้อ '+item.number,1132,137,35,'#acf2df',520,'right')
  font(34)
  let line='', y=246
  const words=new Intl.Segmenter('th',{granularity:'word'}).segment(item.question)
  for(const {segment} of words){
    if(g.measureText(line+segment).width>1050){
      text(line.trim(),90,y,34)
      line='';y+=53
    }
    line+=segment
  }
  text(line.trim(),90,y,34)
  if(item.weight)text('น้ำหนักที่ใช้คำนวณ '+item.weight+' กิโลกรัม',90,y+53,32,teal)
  const start=Math.max(400,y+(item.weight?110:55))
  const pitch=Math.min(362,(1500-start)/steps.length)
  steps.forEach((step,i)=>{
    const top=start+i*pitch
    const {title,a,b,op,result,unit,remainder}=step
    const {parts,labels,total,hint,ticks}=model(step,true)
    box(72,top,1096,pitch-20,'#eff5fc',22)
    box(100,top+23,67,55,blue,14)
    text(i+1,134,top+63,34,'white',60,'center')
    text(title,188,top+64,37,ink,920)
    text(hint,106,top+123,30,ink,1020)
    let x=108
    const sum=parts.reduce((s,v)=>s+v,0)
    if(total!=null){
      box(x,top+145,1024,43,ink,6)
      text(total,620,top+178,28,'white',990,'center')
    }
    const barY=top+(total==null?164:194)
    parts.forEach((v,j)=>{
      const w=1024*v/sum
      box(x,barY,Math.max(.3,w-2),56,j%2?teal:blue,Math.min(5,w/4))
      if(ticks && j===0){
        for(let k=1;k<ticks;k++)box(x+k*w/ticks,barY,1.5,56,'white')
      }
      font(28)
      if(labels[j]!=='' && g.measureText(String(labels[j])).width<w-8)
        text(labels[j],x+w/2,barY+38,28,'white',w-6,'center')
      x+=w
    })
    const answer=result+' '+unit+(remainder===undefined?'':' เหลือ '+remainder+' กิโลกรัม')
    text(a+' '+op+' '+b+(remainder?' ได้เต็ม ':' = ')+answer,108,top+pitch-52,36,teal,1020)
    if(i===steps.length-1){
      box(72,1512,1096,99,'#ddf5ef',20)
      text('ตอบ   '+title+'  '+answer,106,1576,37,teal,1020)
    }
  })
  text('BarBew   /   FramMATH     •     สำหรับครู',82,1678,26,'#476482')
  text('หน้า '+page+' / '+count,1158,1678,26,'#476482',300,'right')
  return canvas
}

export function mountKeyPrint(panel,items,selected,keys){
  const token=member()?.token
  const tool=document.createElement('div')
  tool.className='key-print'
  tool.innerHTML=`<button type="button" class="key-open">พิมพ์เฉลย PDF</button>
    <dialog aria-label="พิมพ์เฉลยบาร์โมเดล">
      <form>
        <strong>เฉลยบาร์โมเดล · A4 หนึ่งข้อต่อหน้า</strong>
        <label>เลือกข้อที่จะพิมพ์<select name="scope"></select></label>
        <div class="weights"></div>
        <div role="status"></div>
        <div class="print-actions"><button type="submit">สร้าง PDF</button><button type="button" class="key-close">ปิด</button></div>
        <div class="print-links"></div>
      </form>
    </dialog>`
  panel.append(tool)
  const dialog=tool.querySelector('dialog'),form=dialog.querySelector('form')
  const scope=form.elements.scope, weights=form.querySelector('.weights')
  const status=form.querySelector('[role=status]'),links=form.querySelector('.print-links')
  const submit=form.querySelector('[type=submit]')
  const groups=sets.map((_,n)=>items.filter(x=>group(x.model)===n).map((x,i)=>({...x,number:i+1})))
  const current=groups.flat().find(x=>x.model===selected.model)
  const options=[[current],...groups,groups.flat()]
  const names=['ข้อปัจจุบัน · '+sets[group(current.model)]+' ข้อ '+current.number,
    ...sets.map((s,i)=>s+' ทั้งชุด ('+groups[i].length+' ข้อ)'),'ครบทุกชุด (62 ข้อ)']
  names.forEach((s,i)=>scope.add(new Option(s,String(i))))
  let url,run=0
  function clear(){
    run++
    if(url) URL.revokeObjectURL(url)
    url=null
    links.replaceChildren()
    status.textContent=''
    scope.disabled=submit.disabled=false
    weights.inert=false
  }
  function configure(){
    clear()
    weights.replaceChildren()
    for(const {model:id} of options[scope.selectedIndex]){
      const person=keys[id].weight
      if(!person)continue
      const label=document.createElement('label')
      label.textContent='น้ำหนักตัวแทนคนที่ '+person+' (กก.)'
      const input=document.createElement('input')
      Object.assign(input,{type:'number',step:'0.001',min:'0.001',max:'1000',required:true,autocomplete:'off',name:id,inputMode:'decimal'})
      if(id===current.model)input.value=panel.querySelector('.bar-demo input')?.value||''
      input.oninput=clear
      label.append(input)
      weights.append(label)
    }
  }
  scope.onchange=configure
  tool.querySelector('.key-open').onclick=()=>{scope.selectedIndex=0;configure();dialog.showModal()}
  form.querySelector('.key-close').onclick=()=>dialog.close()
  dialog.onclose=()=>{clear();weights.replaceChildren()}
  tool.dispose=()=>{clear();dialog.close();tool.remove()}
  form.onsubmit=async event=>{
    event.preventDefault()
    clear()
    const job=run
    const active=()=>job===run && dialog.open && tool.isConnected && token===member()?.token
    const pages=options[scope.selectedIndex]
    scope.disabled=submit.disabled=weights.inert=true
    status.textContent='กำลังตรวจสิทธิ์ครู…'
    try{
      if(!active())throw Error()
      const fresh=await api('barKeys')
      if(!active() || !pages.every(p=>fresh[p.model]))throw Error()
      await loadFonts()
      const pdf=await PDFDocument.create()
      pdf.setTitle('เฉลยบาร์โมเดล — '+names[scope.selectedIndex])
      for(const [index,item] of pages.entries()){
        if(!active())return
        status.textContent='กำลังสร้างหน้า '+(index+1)+' / '+pages.length
        const {lesson,weight}=fresh[item.model]
        const value=weight?form.elements[item.model].valueAsNumber:null
        const image=await paperImage(renderPage({...item,weight:value},lesson||weightLesson(weight,value),index+1,pages.length))
        const jpg=await pdf.embedJpg(image)
        const page=pdf.addPage(PageSizes.A4)
        page.drawImage(jpg,{x:0,y:0,width:page.getWidth(),height:page.getHeight()})
        await pdf.flush()
      }
      const bytes=await pdf.save()
      if(!active())return
      url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
      const open=document.createElement('a')
      open.href=url
      open.target='_blank'
      open.rel='noopener'
      open.textContent='เปิด PDF เพื่อพิมพ์'
      const download=document.createElement('a')
      download.href=url
      download.download='BarBew-'+(pages.length===1?current.model:['','home','natural','decimal','all'][scope.selectedIndex])+'-answers.pdf'
      download.textContent='ดาวน์โหลด PDF'
      links.append(open,download)
      status.textContent='พร้อมพิมพ์ '+pages.length+' หน้า'
    }catch{
      if(job===run)status.textContent='สร้างไฟล์ไม่ได้ กรุณาตรวจการเชื่อมต่อและเข้าสู่ระบบ Admin อีกครั้ง'
    }finally{
      if(job===run)scope.disabled=submit.disabled=weights.inert=false
    }
  }
}
