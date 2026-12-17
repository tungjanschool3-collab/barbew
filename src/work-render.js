export function drawSlide(c,i,data,img) {
  c.fillStyle = "white";
  c.fillRect(0, 0, 1920, 1080);
  if (!img.naturalWidth) return;
  c.drawImage(img, 0, 0, 1920, 1080);
  if (i === 2) {
    c.fillStyle = "#fff";
    c.fillRect(1101, 640, 46, 55);
    c.fillRect(1170, 640, 48, 55);
    c.fillStyle = "#155bb8";
    c.font = "36px Arial";
    c.fillText("9", 1115, 678);
    c.fillText("6", 1185, 678);
  }
  for (const o of data.pages[i]) {
    c.fillStyle = c.strokeStyle = o.color;
    if (o.text) {
      c.font = "bold " + o.size + "px Tahoma, sans-serif";
      c.textBaseline = "alphabetic";
      o.text
        .split("\n")
        .forEach((line, j) =>
          c.fillText(line, o.x, o.y + j * o.size * 1.38, 1920 - o.x),
        );
    } else {
      c.lineWidth = o.size / 7;
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      c.moveTo(...o.pts[0]);
      for (let pt of o.pts) c.lineTo(...pt);
      c.stroke();
    }
  }
}
export function cleanDrawing(saved){
    const parsed = new DOMParser().parseFromString(saved.drawing,'image/svg+xml');
    for(const el of parsed.querySelectorAll('*')){
      if(!['g','rect','ellipse','path','text'].includes(el.tagName)||el.namespaceURI!=='http://www.w3.org/2000/svg') throw Error();
      for(const attr of [...el.attributes]){
        if(!/^(xmlns|x|y|cx|cy|rx|ry|width|height|d|transform|fill|stroke|stroke-width|stroke-dasharray|stroke-linecap|stroke-linejoin|font-size|text-anchor|data-pen)$/.test(attr.name)||/url|\\/i.test(attr.value))el.removeAttribute(attr.name)
      }
    }
    return parsed.documentElement
}
export async function renderBoard(paper,problem){
    const svg=paper.cloneNode(true);
    svg.removeAttribute('style');
    svg.setAttribute('width',1200);
    svg.setAttribute('height',840);
    svg.style.fontFamily='Tahoma, sans-serif';
    const image=new Image();
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=2400;canvas.height=1697;
    const ctx=canvas.getContext('2d');
    ctx.scale(2,2);
    ctx.fillStyle='white';ctx.fillRect(0,0,1200,850);
    ctx.fillStyle='#192f58';ctx.font='bold 23px Tahoma,sans-serif';
    let line='',lines=[];
    for(const char of problem.trim()){
      if(char==='\n'||ctx.measureText(line+char).width>1120){lines.push(line);line=''}
      if(char!=='\n')line+=char;
    }
    if(line)lines.push(line);
    const height=Math.min(270,lines.length*34);
    if(lines.length){
      ctx.save();ctx.scale(1,height/(lines.length*34));
      lines.forEach((l,i)=>ctx.fillText(l,40,34+i*34));ctx.restore();
    }
    const h=812-height,w=h*1200/840;
    ctx.drawImage(image,(1200-w)/2,height+18,w,h);
    return canvas
}
