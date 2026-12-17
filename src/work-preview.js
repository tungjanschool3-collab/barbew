import {drawSlide,cleanDrawing,renderBoard} from './work-render.js'
import {download} from './member.js'
import {PDFDocument} from 'pdf-lib'

export async function previewWork(host,{tool,work}){
  const slides=tool==='decimal'
  const count=slides?16:1
  host.innerHTML='<div class="row"><button id="workPDF" class="primary">ดาวน์โหลด PDF</button><span role="status"></span></div><div class="workPages"></div><div class="workCanvas"></div>'
  const nav=host.querySelector('.workPages'),view=host.querySelector('.workCanvas')
  const status=host.querySelector('span'),save=host.querySelector('#workPDF')
  async function render(i){
    if(!slides){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
      svg.setAttribute('viewBox','0 0 1200 840')
      svg.append(cleanDrawing(work))
      return renderBoard(svg,work.problem)
    }
    const img=new Image()
    img.src='/decimal/page-'+String(i+1).padStart(2,'0')+'.jpg'
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=1920
    canvas.height=1080
    drawSlide(canvas.getContext('2d'),i,work,img)
    return canvas
  }
  let current
  async function show(i){
    current=i
    for(const [j,b] of Array.from(nav.children).entries()) b.setAttribute('aria-pressed',String(j===i))
    view.textContent='กำลังโหลด…'
    try{
      const canvas=await render(i)
      if(current!==i)return
      canvas.style.cssText='display:block;width:100%;height:auto'
      canvas.setAttribute('aria-label',slides?'ผลงานสไลด์หน้า '+(i+1):'ผลงานกระดาน')
      view.replaceChildren(canvas)
    }catch{if(current===i)view.textContent='เปิดผลงานไม่ได้ กรุณาลองอีกครั้ง'}
  }
  if(slides)for(let i=0;i<count;i++){
    const b=document.createElement('button')
    b.textContent=i+1
    b.onclick=()=>show(i)
    nav.append(b)
  }
  save.onclick=async()=>{
    save.disabled=true
    try{
      const pdf=await PDFDocument.create()
      for(let i=0;i<count;i++){
        status.textContent='กำลังสร้าง PDF '+(i+1)+' / '+count
        const c=await render(i)
        const image=slides?await pdf.embedJpg(c.toDataURL('image/jpeg',.93)):await pdf.embedPng(c.toDataURL())
        const w=841.89,h=595.28,dh=w*c.height/c.width
        pdf.addPage([w,h]).drawImage(image,{width:w,height:dh,y:(h-dh)/2})
      }
      download(new Blob([await pdf.save()],{type:'application/pdf'}),'BarBew-'+tool+'.pdf')
      status.textContent='สร้าง PDF แล้ว • '+count+' หน้า'
    }catch{status.textContent='สร้าง PDF ไม่สำเร็จ กรุณาลองใหม่'}
    finally{save.disabled=false}
  }
  await show(0)
}
