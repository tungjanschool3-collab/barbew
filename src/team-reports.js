import { PDFDocument } from 'pdf-lib';

// Use the browser's Thai shaping and line breaking for both exports.
const W=1240,H=1754,navy='#15214a',teal='#006758',red='#a61f42';
function sheet(h){
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=h;
  const c=canvas.getContext('2d');
  function box(y,height,color){c.fillStyle=color;c.fillRect(0,y,W,height)}
  function text(t,y,size=31,color=navy,x=64,width=W-x-50){
    c.fillStyle=color;c.font='bold '+size+'px Sarabun, sans-serif';c.fillText(t,x,y,width);
  }
  box(0,h,'white');box(0,144,navy);
  return {canvas,c,box,text};
}
function summary({date,rows,champions,slowest}){
  const {canvas,box,text}=sheet(490+rows.length*116);
  text('บาร์เกมโชว์   /   ผลการแข่งขัน',92,49,'white',64,680);
  text(date,88,28,'#abf1ee',778);
  text('ผู้ชนะ   '+champions.map(t=>t.name).join('  และ  '),230,49,teal);
  const xs=[64,443,565,680,807,1030];
  const row=(list,y,color)=>list.forEach((v,i)=>text(String(v),y,32,color,xs[i],(xs[i+1]||1200)-xs[i]-16));
  row(['ชื่อทีม','ดาว','ถูก','ผิด','เฉลี่ย (วิ.)','แต้มเร็ว'],322,navy);
  rows.forEach((r,i)=>{
    const y=350+116*i;
    box(y,108,i%2?'#f4f7fc':'#e3f7f3');
    row([r.name,r.score,r.correct,r.turns-r.correct,r.correct?(r.avg/1000).toFixed(3):'–',r.correct?slowest-r.avg:0],y+68,navy);
  });
  text('ทีมละ '+rows[0].turns+' ตา   •   รวมหมดเวลาในข้อผิด   •   คิดเวลาเฉลี่ยเฉพาะคำตอบที่ถูก',canvas.height-61,29);
  return canvas;
}
async function report(data){
  const doc=await PDFDocument.create();
  async function add(canvas){
    const image=await doc.embedJpg(canvas.toDataURL('image/jpeg',.93));
    const page=doc.addPage([595,842]);
    const height=595*canvas.height/W;
    page.drawImage(image,{x:0,y:842-height,width:595,height});
  }
  await add(summary(data));
  const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('th',{granularity:'word'}):null;
  const {canvas,c,text,box}=sheet(H);
  let y;

  const students=data.students||[];
  for(let start=0;start<students.length;start+=20){
    box(0,H,'white');box(0,144,navy);
    text('สรุปผลรายบุคคล',87,48,'white');
    text(data.date,85,26,'white',800);
    const cols=[60,370,755,885,1010];
    function line(cells,Y,color){
      cells.forEach((v,i)=>text(String(v),Y,30,color,cols[i],(cols[i+1]||1200)-cols[i]-14));
    }
    line(['ทีม','ลำดับและชื่อ','ตอบ','ถูก','ผิด'],213,navy);
    students.slice(start,start+20).forEach((p,i)=>{
      const Y=286+i*68;
      box(Y-45,64,i%2?'#f0f4fe':'#e4f8f5');
      line([p.team,p.number+'. '+p.name,p.turns,p.turns?p.correct:'–',p.turns?p.turns-p.correct:'–'],Y,navy);
    });
    text('นับแต่ละคำถามย่อยเป็น 1 ตา • หมดเวลานับเป็นผิด • เครื่องหมาย – หมายถึงยังไม่ถึงตาตอบ',1670,25);
    text('บาร์เกมโชว์   •   หน้า '+(doc.getPageCount()+1),1718,25,navy);
    await add(canvas);
  }
  const details=[...students.filter(p=>p.turns), ...data.rows.filter(r=>!r.members.length)];
  for(const team of details){
    function header(){
      box(0,144,navy);
      box(144,H-144,'white');
      text(team.team?team.number+'. '+team.name:team.name+'   /   รายงานรายข้อ',70,43,'white',64,795);
      text('ถูก '+team.correct+'   ผิด '+(team.turns-team.correct),81,32,'#b7f8ed',878);
      text((team.team?team.team+'   •   ':'')+data.date,117,26,'white');
      text('บาร์เกมโชว์   •   หน้า '+(doc.getPageCount()+1),1718,25,navy);
      y=211;
    }
    function lines(str){
      c.font='bold 31px Sarabun, sans-serif';
      const parts=segmenter?Array.from(segmenter.segment(str),x=>x.segment):Array.from(str);
      const out=[];let line='';
      for(const part of parts){
        if(c.measureText(line+part).width>1100){if(line)out.push(line);line=''}
        line+=part;
      }
      return out.concat(line);
    }
    header();
    for(const item of team.history){
      const title='รอบ '+item.round+'   /   ข้อ '+(item.stage+1)+'   '+['โจทย์กำหนดอะไร','โจทย์ถามอะไร','บาร์และคำตอบ'][item.stage]+'    •    '+item.status;
      const fields=[[item.problem,navy],['เลือก   '+item.picked,item.ok?teal:red],['เฉลย   '+item.answer,teal]];
      const body=fields.flatMap(([str,color])=>lines(str).map(t=>[t,color]));
      if(y>211 && y+112+body.length*47>1660){await add(canvas);header()}
      const heading=()=>{box(y-39,58,item.ok?'#def8ed':'#ffe5ec');text(title,y,32,item.ok?teal:red);y+=68};
      heading();
      for(const [t,color] of body){
        if(y>1650){await add(canvas);header();heading()}
        text(t,y,31,color);y+=47;
      }
      y+=52;
    }
    await add(canvas);
  }
  return new Blob([await doc.save()],{type:'application/pdf'});
}
document.addEventListener('export-results',async({detail:{data,format,done}})=>{
  try{
    // Measure and paint with the same local fonts, even on the first export.
    const faces=await document.fonts.load('700 31px Sarabun','กข ABC 123');
    if(!faces.length)throw Error('Sarabun unavailable');
    await document.fonts.ready;
    const blob=format==='png'?await new Promise(resolve=>summary(data).toBlob(resolve)):await report(data);
    if(!blob)throw Error('empty export');
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;link.download='BarBew-'+Date.now()+'.'+format;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),120000);
    done(true);
  }catch(err){console.error(err);done(false)}
});
