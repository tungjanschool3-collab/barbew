import {cloudWork} from './cloud-work.js'
import "./lesson-clock.js";
import { drawingView, settings, sweep, cut } from "./pencil.js";
const $ = id => document.getElementById(id);
const paper = $('paper');
const ink = $('ink');
drawingView(paper, paper.parentElement);
const tools = {
  pen:'ปากกา', rubber:'ยางลบ', move:'ย้าย', erase:'ลบรูป', measure:'วัดระยะ',
  line:'เส้นตรง', segment:'ส่วนของเส้นตรง', parallel:'เส้นขนาน', ray:'รังสี',
  rect:'สี่เหลี่ยมผืนผ้า', square:'จัตุรัส', triangle:'สามเหลี่ยม', circle:'วงกลม',
  oval:'วงรี', trapezoid:'สี่เหลี่ยมคางหมู', cube:'ลูกบาศก์', cylinder:'ทรงกระบอก',
  cone:'กรวย', sphere:'ทรงกลม',
};
let mode, drag, pending, field = $('problem');
let selected, clipboard;
function selectShape(group) {
  selected?.removeAttribute('data-selected');
  selected = group;
  selected?.setAttribute('data-selected', 'true');
}
paper.setAttribute('tabindex','0');
document.addEventListener('keydown', event => {
  if (drag || !(event.ctrlKey || event.metaKey) || event.altKey ||
      event.target.closest('input,textarea,select,[contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key === 'c' && selected?.parentNode === ink) {
    event.preventDefault();
    clipboard = selected.cloneNode(true);
    message('คัดลอกแล้ว · กด Ctrl+V เพื่อวาง');
  }
  if (key === 'v' && clipboard) {
    event.preventDefault();
    const copy = clipboard.cloneNode(true);
    ink.append(copy);
    const box = copy.getBoundingClientRect();
    const bounds = paper.getBoundingClientRect();
    const step = $('snap').checked ? 40 : 24;
    const offset = step * bounds.width / 1200;
    const dx = box.right + offset <= bounds.right ? step : -step;
    const dy = box.bottom + offset <= bounds.bottom ? step : -step;
    copy.setAttribute('transform','translate('+dx+' '+dy+') '+(copy.getAttribute('transform') || ''));
    selectShape(copy);
    clipboard = copy.cloneNode(true);
    change(null,copy);
    message('วางแล้ว · กดค้างแล้วลากเพื่อย้าย');
  }
});
const undo = [], redo = [];
const message = text => { $('hint').textContent = text; };
function choose(key) {
  mode = key;
  for (const button of $('tools').children)
    button.setAttribute('aria-pressed', String(button.value === key));
  message(key === 'stamp' ? 'แตะตำแหน่งที่ต้องการวาง' :
    key === 'rubber' ? 'ลากเพื่อลบเฉพาะลายปากกา' :
    key === 'erase' ? 'แตะรูปหรือเส้นเพื่อลบ' :
    key === 'move' ? 'ลากสิ่งที่ต้องการย้าย' : tools[key] + ' · ลากบนกระดาน');
}
for (const [key, label] of Object.entries(tools)) {
  const button = document.createElement('button');
  button.textContent = label;
  button.value = key;
  button.onclick = () => choose(key);
  $('tools').append(button);
}
choose('pen');

function updateHistory() {
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
}
function change(before, after) {
  if (before === after) return;
  undo.push({before, after});
  if (undo.length > 100) undo.shift();
  redo.length = 0;
  updateHistory();
}
function travel(source, destination, side) {
  if (drag || !source.length) return;
  const action = source.pop();
  selectShape(null);
  destination.push(action);
  if (action.strokes) {
    ink.replaceChildren(...action[side]);
    updateHistory();
    return;
  }
  if (action.cleared) {
    ink.replaceChildren(...(side === 'before' ? action.cleared : []));
    updateHistory();
    return;
  }
  const previous = action[side];
  const current = side === 'before' ? action.after : action.before;
  if (current && previous) current.replaceWith(previous);
  else if (current) current.remove();
  else ink.insertBefore(previous, action.next?.parentNode === ink ? action.next : null);
  selectShape(previous);
  updateHistory();
}
$('undo').onclick = () => travel(undo, redo, 'before');
$('redo').onclick = () => travel(redo, undo, 'after');
$('clear').onclick = () => {
  if (!drag && ink.childElementCount && confirm('ล้างภาพวาดทั้งหมดบนกระดาน?')) {
    selectShape(null);
    undo.push({cleared:[...ink.children]});
    ink.replaceChildren();
    redo.length = 0;
    updateHistory();
  }
};
updateHistory();
$('background').onchange = () => {
  const grid = $('background').value === 'grid';
  $('surface').setAttribute('fill', grid ? 'url(#grid)' : 'white');
  $('snap').checked = grid;
};
$('snap').onchange = () => {
  if ($('snap').checked) {
    $('background').value = 'grid';
    $('background').onchange();
  }
};
$('print').onclick = () => window.print();
window.onbeforeprint = () => { $('printed').textContent = $('problem').value; };

for (const input of [$('problem'), $('expression')]) input.onfocus = () => { field = input; };
function insert(target, value) {
  target.setRangeText(value, target.selectionStart, target.selectionEnd, 'end');
  target.focus();
}
for (const symbol of '＋−×÷=≠≈<>≤≥±√π%²³°∠∥⊥△□○∞') {
  const button = document.createElement('button');
  button.textContent = symbol;
  button.onclick = () => insert(field, symbol);
  $('symbols').append(button);
}
$('formulas').onchange = event => {
  if (event.target.value) insert(field, event.target.value);
  event.target.selectedIndex = 0;
};
function stamp(value) {
  if (!value) return message('กรอกข้อความก่อนวาง');
  pending = value;
  choose('stamp');
}
$('place').onclick = () => stamp($('expression').value.trim());
function fraction(asText) {
  const [whole, num, den] = ['whole','num','den'].map(id => $(id).value.trim());
  if ((whole && !/^-?\d+$/.test(whole)) || !/^\d+$/.test(num) || !/^\d+$/.test(den) || Number(den) === 0)
    return message('กรอกจำนวนเต็ม ตัวเศษ และตัวส่วนให้ถูกต้อง ตัวส่วนต้องมากกว่า 0');
  if (asText) insert($('problem'), (whole ? whole + ' ' : '') + num + '/' + den);
  else stamp({whole, num, den});
}
$('toProblem').onclick = () => fraction(true);
$('toBoard').onclick = () => fraction(false);

const units = {
  ความยาว:{'มม.':1,'ซม.':10,'ม.':1000,'กม.':1000000},
  มวล:{'มก.':1,'กรัม':1000,'กก.':1000000,'ตัน':1000000000},
  ปริมาตร:{'มล.':1,'ลิตร':1000,'ซม.³':1,'ม.³':1000000},
  พื้นที่:{'ซม.²':1,'ม.²':10000,'ไร่':16000000,'กม.²':10000000000},
  เวลา:{วินาที:1,นาที:60,ชั่วโมง:3600,วัน:86400},
};
const format = value => value.toLocaleString('th-TH',{maximumSignificantDigits:12});
function convert() {
  const factors = units[$('category').value];
  const from = $('from').value, to = $('to').value;
  const amount = $('amount').valueAsNumber;
  const result = amount * factors[from] / factors[to];
  $('showResult').disabled = !Number.isFinite(result);
  $('result').value = Number.isFinite(result)
    ? format(amount) + ' ' + from + ' = ' + format(result) + ' ' + to : 'กรุณาระบุตัวเลข';
}
for (const key of Object.keys(units)) $('category').add(new Option(key,key));
$('category').onchange = () => {
  for (const select of [$('from'),$('to')]) {
    select.replaceChildren();
    for (const key of Object.keys(units[$('category').value])) select.add(new Option(key,key));
  }
  $('to').selectedIndex = 1;
  convert();
};
$('category').onchange();
for (const id of ['amount','from','to']) $(id).oninput = convert;
$('showResult').onclick = () => stamp($('result').value);

function node(tag, attrs, parent) {
  const element = document.createElementNS(paper.namespaceURI,tag);
  for (const [name,value] of Object.entries(attrs)) element.setAttribute(name,value);
  parent.append(element);
  return element;
}
function label(group, text, x, y, size = 32) {
  const item = node('text',{x,y,stroke:'none',fill:group.getAttribute('stroke'),
    'font-size':size,'text-anchor':'middle'},group);
  item.textContent = text;
  return item;
}
function point(event) {
  const p = new DOMPoint(event.clientX,event.clientY).matrixTransform(paper.getScreenCTM().inverse());
  const step = $('snap').checked && mode !== 'pen' && mode !== 'rubber' ? 40 : 1;
  return [Math.round(p.x/step)*step,Math.round(p.y/step)*step];
}
function paint(group, start, end) {
  group.replaceChildren();
  const [x,y] = start, [u,v] = end;
  const dx = u-x, dy = v-y, length = Math.hypot(dx,dy);
  const left = Math.min(x,u), top = Math.min(y,v);
  const w = Math.abs(dx), h = Math.abs(dy), cx = (x+u)/2, cy = (y+v)/2;
  const path = d => node('path',{d},group);
  const ellipse = (a,b,rx,ry) => node('ellipse',{cx:a,cy:b,rx,ry},group);
  const dot = (a,b) => node('circle',{cx:a,cy:b,r:5,fill:group.getAttribute('stroke')},group);
  const edge = Math.min(w,h);
  if (mode === 'stamp') {
    if (typeof pending === 'string') label(group,pending,x,y);
    else {
      const {whole,num,den} = pending;
      const radius = 10*Math.max(num.length,den.length)+5;
      label(group,num,x,y-7);
      label(group,den,x,y+32);
      path('M'+(x-radius)+' '+y+'h'+radius*2);
      if (whole) label(group,whole,x-radius-12*whole.length-6,y+12,38);
    }
    const box = group.getBBox();
    const scale = Math.min(1,1170/box.width);
    const tx = Math.max(10-box.x*scale,Math.min(x*(1-scale),1190-(box.x+box.width)*scale));
    const ty = Math.max(10-box.y*scale,Math.min(y*(1-scale),830-(box.y+box.height)*scale));
    group.setAttribute('transform','translate('+tx+' '+ty+') scale('+scale+')');
    return;
  }
  if (!length) return;
  if (['line','ray','parallel','segment','measure'].includes(mode)) {
    const angle = Math.atan2(dy,dx)*180/Math.PI;
    const axis = node('g',{transform:'translate('+x+' '+y+') rotate('+angle+')'},group);
    const arrow = (a,sign) => node('path',{d:'M'+(a-sign*16)+' -9L'+a+' 0l'+(-sign*16)+' 9'},axis);
    const infinite = mode === 'line' || mode === 'parallel';
    node('path',{d:'M0 0H'+length},axis);
    if (infinite) arrow(0,-1); else dot(x,y);
    if (infinite || mode === 'ray') arrow(length,1); else dot(u,v);
    if (mode === 'parallel') {
      const second = axis.cloneNode(true);
      second.setAttribute('transform',axis.getAttribute('transform')+' translate(0 '+(cy>420?-80:80)+')');
      group.append(second);
    }
    if (mode === 'measure') {
      const distance = format(length/40*Number($('scale').value))+' ซม.';
      label(group,distance,Math.max(85,Math.min(1115,cx)),cy<45?cy+35:cy-12,26);
      message(distance);
    }
    return;
  }
  const depth = edge/4;
  switch(mode) {
    case 'rect': node('rect',{x:left,y:top,width:w,height:h},group); break;
    case 'square': node('rect',{x:dx<0?x-edge:x,y:dy<0?y-edge:y,width:edge,height:edge},group); break;
    case 'triangle': path('M'+cx+' '+top+'L'+left+' '+(top+h)+'h'+w+'Z'); break;
    case 'trapezoid': path('M'+(left+w/4)+' '+top+'h'+w/2+'l'+w/4+' '+h+'h'+(-w)+'Z'); break;
    case 'oval': ellipse(cx,cy,w/2,h/2); break;
    case 'circle': case 'sphere':
      ellipse(cx,cy,edge/2,edge/2);
      if (mode==='sphere') ellipse(cx,cy,edge/2,edge/7).setAttribute('stroke-dasharray','9 6');
      break;
    case 'cube': {
      const s = edge-depth;
      node('rect',{x:left,y:top+depth,width:s,height:s},group);
      path('M'+left+' '+(top+depth)+'l'+depth+' '+(-depth)+'h'+s+'v'+s+'l'+(-depth)+' '+depth+'M'+(left+s)+' '+(top+depth)+'l'+depth+' '+(-depth));
      break;
    }
    case 'cone': case 'cylinder': {
      const r = depth/2;
      ellipse(cx,top+h-r,w/2,r);
      if (mode==='cone') path('M'+left+' '+(top+h-r)+'L'+cx+' '+top+'L'+(left+w)+' '+(top+h-r));
      else {
        ellipse(cx,top+r,w/2,r);
        path('M'+left+' '+(top+r)+'v'+(h-2*r)+'M'+(left+w)+' '+(top+r)+'v'+(h-2*r));
      }
      break;
    }
  }
}

function eraseAt(end) {
  const radius = settings.rubber / 2;
  const active = drag.strokes;
  sweep(drag.last, end, radius, (x,y) => {
    for (const stroke of [...active]) {
      const { group, dx, dy } = stroke;
      const parts = cut(stroke.points, x-dx, y-dy, radius);
      if (!parts) continue;
      drag.changed = true;
      active.delete(stroke);
      for (const points of parts) {
        const copy = group.cloneNode(true);
        copy.querySelector('path').setAttribute('d','M'+points.map(p=>p.join(' ')).join('L'));
        group.before(copy);
        active.add({group:copy, points, dx, dy});
      }
      group.remove();
    }
  });
  drag.last = end;
}
paper.addEventListener('pointerdown', event => {
  if (drag || event.button !== 0) return;
  paper.focus({preventScroll:true});
  const start = point(event);
  let group = event.target;
  while (group && group.parentNode !== ink) group = group.parentNode;
  selectShape(null);
  if (mode === 'rubber') {
    const strokes = new Set();
    for (const group of ink.querySelectorAll('g[data-pen]')) {
      const transform = paper.getScreenCTM().inverse().multiply(group.getScreenCTM());
      const path = group.querySelector('path').getAttribute('d').replace('l0.1 0','');
      const points = path.slice(1).split('L').map(p=>p.split(' ').map(Number))
        .filter((p,i,a)=>!i || p[0]!==a[i-1][0] || p[1]!==a[i-1][1]);
      strokes.add({ group, points, dx:transform.e, dy:transform.f });
    }
    drag = { id:event.pointerId, last:start, strokes, original:[...ink.children] };
    paper.setPointerCapture(event.pointerId);
    eraseAt(start);
    return;
  }
  if (mode === 'erase' || mode === 'move' || (group && mode !== 'pen' && mode !== 'stamp' && !event.shiftKey)) {
    if (!group) return;
    if (mode === 'erase') {
      change(group,null);
      undo.at(-1).next = group.nextSibling;
      group.remove();
      return;
    }
    const copy = group.cloneNode(true);
    group.replaceWith(copy);
    selectShape(copy);
    drag = {start, group:copy, before:group, transform:group.getAttribute('transform') || ''};
  } else {
    group = node('g',{stroke:$('color').value,'stroke-width':$('weight').value,
      fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},ink);
    if (mode === 'stamp') {
      paint(group,start,start);
      selectShape(group);
      change(null,group);
      choose('move');
      return;
    }
    drag = {start,group};
    if (mode === 'pen') {
      group.setAttribute('data-pen','');
      group.setAttribute('stroke-width',settings.pen);
      drag.path = node('path',{d:'M'+start.join(' ')+'l0.1 0'},group);
    }
  }
  drag.id = event.pointerId;
  paper.setPointerCapture(event.pointerId);
});
function draw(event) {
  if (drag?.id !== event.pointerId) return;
  const end = point(event);
  if (drag.strokes) return eraseAt(end);
  const {group,start,path,before} = drag;
  if (before) {
    const dx = end[0]-start[0], dy = end[1]-start[1];
    group.setAttribute('transform','translate('+dx+' '+dy+') '+drag.transform);
  } else if (path) {
    path.setAttribute('d',path.getAttribute('d') + [...(event.getCoalescedEvents?.() || []), event].map(e => 'L' + point(e).join(' ')).join(''));
  } else paint(group,start,end);
}
paper.addEventListener('pointermove',draw);
paper.addEventListener('pointerup',event => {
  if (drag?.id !== event.pointerId) return;
  draw(event);
  if (drag.strokes) {
    if (drag.changed) {
      change(drag.original, [...ink.children]);
      undo.at(-1).strokes = true;
    }
    drag = null;
    return;
  }
  const {group,before} = drag;
  if (!group.childElementCount) group.remove();
  else if (before && point(event).every((value,i) => value === drag.start[i])) {
    group.replaceWith(before);
    selectShape(before);
  } else {
    selectShape(group);
    change(before,group);
  }
  drag = null;
});
paper.addEventListener('lostpointercapture', event => {
  if (drag?.id !== event.pointerId) return;
  if (drag.strokes) { ink.replaceChildren(...drag.original); drag = null; return; }
  if (drag.before) drag.group.replaceWith(drag.before);
  else drag.group.remove();
  selectShape(drag.before);
  drag = null;
});

document.querySelectorAll('[data-label]').forEach(button => {
  button.onclick = () => {
    const input = $('expression');
    input.value = button.dataset.label + ' ';
    input.focus();
    input.setSelectionRange(input.value.length,input.value.length);
  };
});

const boardKey = 'barbew.board.latest';
$('saveBoard').onclick = () => {
  try {
    if(localStorage.getItem(boardKey) && !confirm('แทนที่งานกระดานล่าสุดในเบราว์เซอร์นี้หรือไม่?')) return;
    localStorage.setItem(boardKey,JSON.stringify(boardSnapshot()));
    message('บันทึกในเบราว์เซอร์นี้แล้ว • กดเปิดงานล่าสุดเพื่อเรียกคืน');
  } catch { alert('บันทึกไม่ได้ กรุณาดาวน์โหลด PDF เพื่อเก็บงาน'); }
};
$('loadBoard').onclick = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(boardKey));
    if(!saved) return alert('ยังไม่มีงานที่บันทึกในเบราว์เซอร์นี้');
    if((ink.children.length || $('problem').value) && !confirm('เปิดงานที่บันทึกไว้แทนกระดานปัจจุบัน?')) return;
    restoreBoard(saved);
    message('เปิดงานแล้ว');
  } catch {alert('ไม่สามารถเปิดไฟล์ที่บันทึกได้')}
};
$('color').addEventListener('change',()=>{
  if(!selected?.isConnected || mode!=='move'||!selected.querySelector('text'))return;
  const copy=selected.cloneNode(true), original=selected;
  copy.setAttribute('stroke',$('color').value);
  copy.querySelectorAll('text').forEach(el=>el.setAttribute('fill',$('color').value));
  original.replaceWith(copy);
  selectShape(copy);
  change(original,copy);
});
$('boardPDF').onclick=async()=>{
  const button=$('boardPDF');
  button.disabled=true;
  try {
    const {PDFDocument}=await import('pdf-lib');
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
    for(const char of $('problem').value.trim()){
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
    const pdf=await PDFDocument.create();
    const png=await pdf.embedPng(canvas.toDataURL());
    pdf.addPage([841.89,595.28]).drawImage(png,{width:841.89,height:595.28});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}));
    link.download='BarBew-board.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  } catch {alert('สร้าง PDF ไม่สำเร็จ กรุณาใช้ปุ่มพิมพ์')} finally {button.disabled=false}
};

function boardSnapshot(){
  const copy=ink.cloneNode(true)
  copy.querySelectorAll('[data-selected]').forEach(el=>el.removeAttribute('data-selected'))
  return {problem:$('problem').value, drawing:new XMLSerializer().serializeToString(copy), color:$('color').value,scale:$('scale').value,expression:$('expression').value,snap:$('snap').checked,weight:$('weight').value}
}
function restoreBoard(saved){
    const parsed = new DOMParser().parseFromString(saved.drawing,'image/svg+xml');
    for(const el of parsed.querySelectorAll('*')){
      if(!['g','rect','ellipse','path','text'].includes(el.tagName)||el.namespaceURI!==paper.namespaceURI) throw Error();
      for(const attr of [...el.attributes]){
        if(!/^(xmlns|x|y|cx|cy|rx|ry|width|height|d|transform|fill|stroke|stroke-width|stroke-dasharray|stroke-linecap|stroke-linejoin|font-size|text-anchor|data-pen)$/.test(attr.name)||/url|\\/i.test(attr.value))el.removeAttribute(attr.name)
      }
    }
    selectShape(null);
    ink.replaceChildren(...parsed.documentElement.children);
    $('problem').value=saved.problem;
    $('color').value=saved.color;
    $('scale').value=saved.scale;
    undo.length=redo.length=0;
    updateHistory();

  $('expression').value=saved.expression||''
  $('snap').checked=!!saved.snap
  $('weight').value=saved.weight||'4'
}
const syncBoard=cloudWork('board',boardSnapshot,restoreBoard)
for(const id of ['problem','expression','snap','scale','weight','color']) $(id).addEventListener('input',syncBoard)
new MutationObserver(changes=>{
  if(!drag && changes.some(c=>c.attributeName!=='data-selected'))syncBoard()
}).observe(ink,{attributes:true,childList:true,subtree:true})
paper.addEventListener('pointerup',syncBoard)
