import { api, member } from "./member.js";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

const label = document.querySelector(".problem-label");
const launch = document.createElement("button");
launch.id = "presentPdf";
launch.type = "button";
launch.textContent = "▶ นำเสนอ PDF";
const picker = document.createElement("input");
picker.id = "pdfPicker";
picker.type = "file";
picker.accept = ".pdf,application/pdf";
picker.hidden = true;
label.after(launch, picker);

const dialog = document.createElement("dialog");
dialog.id = "pdfShow";
dialog.setAttribute("aria-label", "นำเสนอ PDF");
dialog.innerHTML = `
<section>
  <nav>
    <strong><span id="pdfName" style="display:block;overflow:hidden;text-overflow:ellipsis"></span><small id="pdfStorage" style="display:block;font:500 clamp(11px,1vw,15px)/1.3 Kanit,sans-serif" aria-live="polite"></small></strong>
    <button id="pdfGrid" aria-haspopup="dialog">▦ ดูทุกหน้า</button>
    <button id="pdfFile">เปลี่ยนไฟล์</button>
    <button id="pdfFull">เต็มจอ</button>
    <a target="_blank" rel="noopener noreferrer">แท็บใหม่ ↗</a>
    <button id="pdfSave" title="บันทึกภาพหน้านี้พร้อมรอยเขียน">บันทึกภาพ</button>
    <button id="pdfDownload">ดาวน์โหลด PDF</button>
    <button id="pdfPrint">พิมพ์ PDF</button>
    <button id="pdfClose">ปิด</button>
  </nav>
  <div class="pdfTools" role="group" aria-label="เครื่องมือเขียนบน PDF">
    <button data-mode="pen">✎ ปากกา</button>
    <button data-mode="line">╱ เส้นตรง</button>
    <button data-mode="box">▭ กรอบ</button>
    <button data-mode="text">T ข้อความ</button>
    <button data-mode="move">✥ ย้าย</button>
    <button data-mode="erase">ยางลบ</button>
    <button id="pdfUndo">↶ ย้อนกลับ</button>
    <button id="pdfRedo">↷ ทำซ้ำ</button>
    <button id="pdfClear">ล้างหน้านี้</button>
    <label>สี <input type="color" value="#db174c" aria-label="สีปากกาและข้อความ"></label>
    <select aria-label="ขนาดเส้นและข้อความ"><option value="0">เล็ก</option><option value="1" selected>กลาง</option><option value="2">ใหญ่</option><option value="3">ใหญ่มาก</option></select>
  </div>
  <div class="pdfView">
    <div class="pdfPaper" hidden><canvas></canvas><canvas aria-label="พื้นที่เขียนบน PDF"></canvas></div>
    <span role="status"></span>
  </div>
  <div class="pdfPages">
    <button id="pdfPrev">◀ ก่อนหน้า</button>
    <label>หน้า <input type="number" min="1" aria-label="ไปหน้าที่"> / <span></span></label>
    <button id="pdfNext">ถัดไป ▶</button>
    <button id="pdfOut">− ย่อ</button>
    <button id="pdfFit" title="พอดีหน้า">พอดีหน้า</button>
    <button id="pdfIn">+ ขยาย</button>
    <button id="pdfLibrary" hidden>บันทึกเข้าคลัง</button>
  </div>
  <dialog aria-label="พิมพ์ข้อความ">
    <form method="dialog">
      <textarea aria-label="ข้อความบน PDF" placeholder="พิมพ์ข้อความที่นี่" rows="3" autofocus></textarea>
      <button value="cancel">ยกเลิก</button><button value="ok">วางข้อความ</button>
    </form>
  </dialog>
  <dialog id="pdfOutput" aria-labelledby="pdfOutputHeading">
    <h2 id="pdfOutputHeading"></h2>
    <p role="status"></p>
    <button id="outputOne"></button>
    <button id="outputAll"></button>
    <button id="outputCancel">ยกเลิก</button>
  </dialog>
  <dialog id="pdfGallery" aria-labelledby="pdfGalleryTitle">
    <div class="galleryHeading">
      <h2 id="pdfGalleryTitle"></h2>
      <button id="pdfGridClose">ปิด ✕</button>
    </div>
    <div id="pdfTiles"></div>
  </dialog>
</section>`;
document.body.append(dialog);
const $ = s => dialog.querySelector(s);
const stage = $("section"), view = $(".pdfView"), paper = $(".pdfPaper");
const [base, ink] = paper.querySelectorAll("canvas");
const ctx = ink.getContext("2d"), pageInput = $('input[type="number"]');
const color = $('input[type="color"]'), size = $("select");
const editor = $("dialog"), words = $("textarea"), status = $('[role="status"]');
let pdf, url, sequence = 0, render, current, number, zoom, action, mode;
const pages = new Map();
const clamp = (v, max) => Math.min(max, Math.max(0,v));
let notebook;
const saveLabel = $("#pdfStorage");
function reportSave() {
  const failed = !notebook?.db || notebook.errors.size;
  saveLabel.textContent = failed ? "บันทึกไม่ได้" : notebook.writes.size ? "กำลังบันทึก…" : "✓ บันทึกในเครื่อง";
  saveLabel.style.color = failed ? "#ffae9f" : "#8ff5cc";
  saveLabel.title = failed ? "กรุณาดาวน์โหลด PDF ก่อนปิด" : "บันทึกอัตโนมัติในเบราว์เซอร์นี้";
}
async function identify(bytes) {
  try {
    const digest = await crypto.subtle.digest("SHA-256",bytes);
    const id = Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
    return JSON.stringify([member()?.login ?? null,id]);
  } catch { return null; }
}
async function restore(key,count) {
  const book = {key,writes:new Set(),errors:new Set(),last:1,notes:[]};
  if (!key) return book;
  try {
    book.db = await new Promise((resolve,reject)=>{
      const req = indexedDB.open("barbew.pdf.notes",1);
      req.onupgradeneeded = () => req.result.createObjectStore("pages");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    book.db.onversionchange = () => book.db.close();
    const rows = await new Promise((resolve,reject)=>{
      const tx = book.db.transaction("pages");
      const req = tx.objectStore("pages").getAll(IDBKeyRange.bound([key,0],[key,count]));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
    for (const row of rows) {
      if (Number.isInteger(row.last) && row.last>=1 && row.last<=count) book.last = row.last;
      if (row.page && Array.isArray(row.items)) book.notes.push(row);
    }
  } catch {
    book.db?.close();
    book.db = null;
  }
  return book;
}

// Start a transaction immediately on each completed edit. Page zero stores the reading position.
function persist(notes=false) {
  const book = notebook;
  if (!syncing) queueCloud();
  if (!book?.db) return;
  const n = number, row = notes ? n : 0;
  const items = notes ? current.items : null;
  const write = new Promise((resolve,reject)=>{
    const tx = book.db.transaction("pages","readwrite");
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
    const store = tx.objectStore("pages");
    if (!notes) store.put({last:n},[book.key,0]);
    else if (items.length) store.put({page:n,items},[book.key,n]);
    else store.delete([book.key,n]);
  }).then(()=>{
    book.errors.delete(row);
  },()=>book.errors.add(row)).finally(()=>{
    book.writes.delete(write);
    if (notebook===book) reportSave();
  });
  book.writes.add(write);
  reportSave();
}
async function canLeave() {
  const book = notebook;
  if (!book) return true;
  while (book.writes.size) await Promise.all(book.writes);
  if (book !== notebook) return false;
  const unsaved = book.db ? book.errors.size : [...pages.values()].some(p=>p.items.length && p.saved!==p.items);
  return !unsaved || confirm("บันทึกอัตโนมัติไม่สำเร็จ การแก้ไขอาจหายไป กด ยกเลิก เพื่อดาวน์โหลด PDF ก่อน หรือ ตกลง เพื่อออก");
}

launch.onclick = $("#pdfFile").onclick = () => picker.click();
const full = $("#pdfFull");
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement === stage) await document.exitFullscreen();
    else await stage.requestFullscreen();
  } catch { alert("เบราว์เซอร์นี้เปิดเต็มจอไม่ได้"); }
};
document.addEventListener("fullscreenchange", () => {
  full.textContent = document.fullscreenElement === stage ? "ออกเต็มจอ" : "เต็มจอ";
});
let switching = false;
async function closePresentation() {
  if (switching) return;
  switching = stage.inert = true;
  try {
    if (await finishCloud() && await canLeave()) dialog.close();
  } finally { switching = stage.inert = false; }
}
dialog.oncancel = e => {
  if (e.target === dialog) { e.preventDefault(); closePresentation(); }
};
$("#pdfClose").onclick = closePresentation;
function release() {
  clearTimeout(syncTimer);
  sourceFile = cloud = null;
  drawId++;
  notebook?.db?.close();
  notebook = null;
  render?.cancel();
  pdf?.destroy();
  URL.revokeObjectURL(url);
  pages.clear();
  pdf = current = action = render = null;
  ink.width = base.width = 1;
  paper.hidden = true;
}
dialog.onclose = () => {
  sequence++;
  if (new URLSearchParams(location.search).has("pdfBook")) history.replaceState(null,"","/");
  if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
  release();
  $("a").removeAttribute("href");
};
picker.onchange = async () => {
  const file = picker.files[0];
  picker.value = "";
  if (file) await openPdf(file);
};
async function openPdf(file,record=null) {
  const revision = ++sequence;
  launch.disabled = $("#pdfFile").disabled = true;
  launch.textContent = "กำลังเปิด PDF…";
  try {
    const lib = await import("pdfjs-dist");
    lib.GlobalWorkerOptions.workerSrc = worker;
    const data = await file.arrayBuffer();
    const key = record ? JSON.stringify(["pdfBook",login,record.id]) : await identify(data);
    const next = await lib.getDocument({data, isEvalSupported:false}).promise;
    if (revision !== sequence || !next.numPages) { next.destroy(); return; }
    switching = stage.inert = true;
    if (!await finishCloud() || !await canLeave() || revision !== sequence) { next.destroy(); return; }
    const book = await restore(key,next.numPages);
    if (revision !== sequence) { book.db?.close(); next.destroy(); return; }
    release();
    if (!record && libraryId) history.replaceState(null,"","/");
    resetCloud(file,record);
    if (record) {
      const previous = book.notes;
      book.notes = record.notes;
      book.last = Math.max(1,Math.min(record.last,next.numPages));
      delete record.notes;
      if (book.db) {
        const tx = book.db.transaction("pages","readwrite");
        const store = tx.objectStore("pages");
        for (const {page} of previous) store.delete([key,page]);
        for (const row of book.notes) store.put(row,[key,row.page]);
        tx.onabort = () => { book.errors.add(-1); if (book===notebook) reportSave(); };
      }
    }
    notebook = book;
    for (const {page,items} of book.notes) pages.set(page,{items,undo:[],redo:[]});
    book.notes = [];
    reportSave();
    pdf = next;
    url = URL.createObjectURL(file.slice(0,file.size,"application/pdf"));
    $("#pdfName").textContent = $("strong").title = file.name;
    $("a").href = url;
    pageInput.max = $(".pdfPages span").textContent = pdf.numPages;
    if (!dialog.open) dialog.showModal();
    choose("pen");
    syncing = true;
    show(book.last);
    syncing = false;
  } catch {
    if (revision === sequence) alert("เปิดไฟล์ไม่ได้ กรุณาเลือก PDF ที่สมบูรณ์และไม่มีรหัสผ่าน");
  } finally {
    switching = stage.inert = false;
    launch.disabled = $("#pdfFile").disabled = false;
    launch.textContent = "▶ นำเสนอ PDF";
  }
};
function fit() {
  if (paper.hidden) return;
  const scale = zoom * Math.min((view.clientWidth-12)/base.width,(view.clientHeight-12)/base.height);
  paper.style.width = base.width * scale + "px";
  paper.style.height = base.height * scale + "px";
  $("#pdfOut").disabled = zoom <= 1;
  $("#pdfIn").disabled = zoom >= 4;
}
new ResizeObserver(fit).observe(view);
$("#pdfIn").onclick = () => { zoom = Math.min(4,zoom*1.4); fit(); };
$("#pdfOut").onclick = () => { zoom = Math.max(1,zoom/1.4); fit(); };
$("#pdfFit").onclick = () => { zoom = 1; fit(); };
$("#pdfNext").onclick = () => show(number+1);
$("#pdfPrev").onclick = () => show(number-1);
pageInput.onchange = () => show(Math.max(1,clamp(Math.round(+pageInput.value),pdf.numPages)));
let drawId = 0;
async function show(n) {
  if (!pdf || n < 1 || n > pdf.numPages) return;
  const id = ++drawId;
  render?.cancel();
  action = current = null;
  number = n;
  persist();
  zoom = 1;
  pageInput.value = n;
  $("#pdfPrev").disabled = n === 1;
  $("#pdfNext").disabled = n === pdf.numPages;
  paper.hidden = true;
  status.textContent = "กำลังแสดงหน้า " + n;
  controls();
  try {
    const page = await pdf.getPage(n);
    if (id !== drawId || !pdf) return;
    const viewport = pageViewport(page);
    const buffer = document.createElement("canvas");
    buffer.width = Math.max(1,Math.round(viewport.width));
    buffer.height = Math.max(1,Math.round(viewport.height));
    render = page.render({canvas:buffer,viewport});
    await render.promise;
    if (id !== drawId || !pdf) return;
    render = null;
    ink.width = base.width = buffer.width;
    ink.height = base.height = buffer.height;
    base.getContext("2d").drawImage(buffer,0,0);
    page.cleanup();
    if (!pages.has(n)) pages.set(n,{items:[],undo:[],redo:[]});
    current = pages.get(n);
    status.textContent = "";
    paper.hidden = false;
    fit();
    view.scrollTo(0,0);
    paint();
  } catch {
    if (id === drawId && pdf) status.textContent = "แสดงหน้านี้ไม่ได้ ลองเปิดในแท็บใหม่";
  }
}
function controls() {
  $("#pdfUndo").disabled = !current?.undo.length;
  $("#pdfRedo").disabled = !current?.redo.length;
  $("#pdfClear").disabled = !current?.items.length;
  cloudButton.disabled = !!writing || !current;
  $("#pdfSave").disabled = $("#pdfPrint").disabled = $("#pdfDownload").disabled = !current;
}
function choose(value) {
  mode = value;
  for (const key of dialog.querySelectorAll("[data-mode]"))
    key.setAttribute("aria-pressed",String(key.dataset.mode === mode));
  ink.style.cursor = ({text:"text",move:"move",erase:"pointer"})[mode] || "crosshair";
}
for (const key of dialog.querySelectorAll("[data-mode]")) key.onclick = () => choose(key.dataset.mode);
function change(items) {
  current.undo.push(current.items);
  if (current.undo.length > 80) current.undo.shift();
  current.items = items;
  current.redo = [];
  persist(true);
  paint();
}
function step(from,to) {
  if (!current?.[from].length || action) return;
  current[to].push(current.items);
  current.items = current[from].pop();
  persist(true);
  paint();
}
$("#pdfUndo").onclick = () => step("undo","redo");
$("#pdfRedo").onclick = () => step("redo","undo");
$("#pdfClear").onclick = () => change([]);
function path(o) {
  const p = new Path2D();
  if (o.kind === "box") p.rect(o.x,o.y,o.w,o.h);
  else {
    p.moveTo(o.x,o.y);
    for (const [x,y] of o.points) p.lineTo(o.x+x,o.y+y);
  }
  return p;
}
function paint(items=current.items) {
  ctx.clearRect(0,0,ink.width,ink.height);
  drawNotes(ctx,items);
  controls();
}
function drawNotes(ctx,items) {
  ctx.lineJoin = ctx.lineCap = "round";
  for (const o of items) {
    ctx.strokeStyle = ctx.fillStyle = o.color;
    if (o.kind === "text") {
      ctx.font = "bold "+o.size+"px Tahoma,sans-serif";
      o.lines.forEach((s,i)=>ctx.fillText(s,o.x,o.y+o.size*(1+1.4*i),o.w));
    } else {
      ctx.lineWidth = o.size;
      ctx.stroke(path(o));
    }
  }
}
function hit(items,x,y) {
  return items.findLast(o=>{
    if (o.kind === "text") return x>=o.x && x<=o.x+o.w && y>=o.y && y<=o.y+o.h;
    ctx.lineWidth = o.size + 32;
    return ctx.isPointInStroke(path(o),x,y);
  });
}
function position(e) {
  const r = ink.getBoundingClientRect();
  return [clamp((e.clientX-r.left)*ink.width/r.width,ink.width),clamp((e.clientY-r.top)*ink.height/r.height,ink.height)];
}
function typeAt(x,y,old) {
  if (old?.kind !== "text") old = null;
  const sizes = [46,68,92,124];
  words.value = old ? old.lines.join("\n") : "";
  if (old) { color.value = old.color; size.value = sizes.indexOf(old.size); }
  editor.returnValue = "";
  editor.onclose = () => {
    if (editor.returnValue !== "ok" || !words.value.trim()) return;
    const lines = words.value.trim().split("\n");
    const font = sizes[size.value];
    ctx.font = "bold "+font+"px Tahoma,sans-serif";
    const w = Math.min(ink.width,Math.ceil(Math.max(...lines.map(s=>ctx.measureText(s).width)))+2);
    const h = font*1.4*lines.length;
    if (h>ink.height) { alert("ข้อความยาวเกินหน้า กรุณาลดจำนวนบรรทัด"); editor.returnValue=""; editor.showModal(); return; }
    const item = {kind:"text",x:clamp(old?.x??x,ink.width-w),y:clamp(old?.y??(y-font),ink.height-h),lines,w,h,size:font,color:color.value};
    change([...current.items.filter(o=>o!==old),item]);
  };
  editor.showModal();
  words.focus();
}
ink.onpointerdown = e => {
  if (!current || action || !e.isPrimary || e.button !== 0) return;
  e.preventDefault();
  const [x,y] = position(e), old = hit(current.items,x,y);
  if (mode==="text") return typeAt(x,y,old);
  if (mode==="move" && !old) return;
  ink.setPointerCapture(e.pointerId);
  const obj = mode==="move" ? {...old} : {kind:mode,x,y,w:0,h:0,points:[[.1,.1]],color:color.value,size:[5,10,18,32][size.value]};
  action = {id:e.pointerId,kind:mode,x,y,obj,old,items:mode==="erase" ? current.items : [...current.items.filter(o=>mode!=="move"||o!==old),obj]};
  update(e);
};
function update(e) {
  const a = action;
  if (!a || a.id !== e.pointerId) return;
  const [x,y] = position(e), dx=x-a.x, dy=y-a.y, o=a.obj;
  if (a.kind==="erase") {
    const target = hit(a.items,x,y);
    if (target) a.items = a.items.filter(item=>item!==target);
  } else if (a.kind==="move") {
    o.x = a.old.x+dx;
    o.y = a.old.y+dy;
    if (o.kind==="text") {o.x=clamp(o.x,ink.width-o.w);o.y=clamp(o.y,ink.height-o.h);}
  } else if (a.kind==="box") { o.w=dx; o.h=dy; }
  else if (a.kind==="line") o.points=[[dx,dy]];
  else o.points.push([dx,dy]);
  paint(a.items);
}
ink.onpointermove = update;
ink.onpointerup = e => {
  if (action?.id!==e.pointerId) return;
  if (action.kind !== "erase") update(e);
  const items = action.items;
  action = null;
  if (items!==current.items) change(items);
};
ink.onlostpointercapture = ink.onpointercancel = e => {
  if (action?.id===e.pointerId) { action=null; paint(); }
};
dialog.onkeydown = e => {
  e.stopPropagation();
  if (gallery.open) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==="p") {
    e.preventDefault();
    if (!editor.open && !output.open && current && !action) $("#pdfPrint").click();
    return;
  }
  if (output.open || editor.open || e.target.matches("input,select,textarea") || action) return;
  if (e.ctrlKey || e.metaKey) {
    if (e.key.toLowerCase()==="z") {e.preventDefault(); $(e.shiftKey?"#pdfRedo":"#pdfUndo").click();}
    return;
  }
  if (["ArrowRight","PageDown","ArrowLeft","PageUp"].includes(e.key)) {
    e.preventDefault();
    $(["ArrowRight","PageDown"].includes(e.key)?"#pdfNext":"#pdfPrev").click();
  }
};
$("#pdfSave").onclick = () => {
  const output = document.createElement("canvas");
  output.width = ink.width;
  output.height = ink.height;
  const c = output.getContext("2d");
  c.drawImage(base,0,0);
  c.drawImage(ink,0,0);
  const link = document.createElement("a");
  link.download = $("#pdfName").textContent.replace(/\.pdf$/i,"")+"-หน้า-"+number+".png";
  link.href = output.toDataURL();
  link.click();
  current.saved = current.items;
};

function pageViewport(page) {
  const {width,height} = page.getViewport({scale:1});
  return page.getViewport({scale:2400/Math.max(width,height)});
}

const output = $("#pdfOutput");
const info = $("#pdfOutput p");
const one = $("#outputOne"), all = $("#outputAll"), cancel = $("#outputCancel");
let printing = false, busy = false;
function openOutput(print) {
  if (!current || action || output.open) return;
  printing = print;
  $("#pdfOutputHeading").textContent = print ? "พิมพ์ PDF" : "ดาวน์โหลด PDF";
  info.textContent = "รวมรอยเขียนและข้อความที่เพิ่มไว้";
  one.textContent = "หน้าปัจจุบัน (หน้า " + number + ")";
  all.textContent = "ทุกหน้า (" + pdf.numPages + " หน้า)";
  output.showModal();
}
$("#pdfDownload").onclick = () => openOutput(false);
$("#pdfPrint").onclick = () => openOutput(true);
cancel.onclick = () => output.close();
output.oncancel = e => { if (busy) e.preventDefault(); };
one.onclick = () => generate(false);
all.onclick = () => generate(true);

function progress(i,total) {
  info.textContent = "กำลังเตรียมหน้า " + (i+1) + " / " + total;
}
async function downloadPages(indices,whole) {
  const {PDFDocument,degrees} = await import("pdf-lib");
  const original = await PDFDocument.load(await pdf.getData(),{updateMetadata:false});
  const result = whole ? original : await PDFDocument.create();
  if (!whole) result.addPage((await result.copyPages(original,[number-1]))[0]);
  const layer = document.createElement("canvas");
  for (const [i,n] of indices.entries()) {
    const items = pages.get(n)?.items;
    if (!items?.length) continue;
    progress(i,indices.length);
    const page = await pdf.getPage(n);
    const viewport = pageViewport(page);
    layer.width = Math.max(1,Math.round(viewport.width));
    layer.height = Math.max(1,Math.round(viewport.height));
    drawNotes(layer.getContext("2d"),items);
    const blob = await new Promise(resolve=>layer.toBlob(resolve,"image/png"));
    const image = await result.embedPng(await blob.arrayBuffer());
    // Map the lower-left corner of the displayed overlay back into PDF coordinates.
    const [x,y] = viewport.convertToPdfPoint(0,viewport.height);
    const natural = page.getViewport({scale:1/page.userUnit});
    result.getPage(i).drawImage(image,{x,y,width:natural.width,height:natural.height,rotate:degrees(viewport.rotation)});
  }
  info.textContent = "กำลังสร้างไฟล์ PDF…";
  const bytes = await result.save();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
  link.download = $("#pdfName").textContent.replace(/\.pdf$/i,"") + (whole ? "-ทุกหน้า" : "-หน้า-"+number) + ".pdf";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  for (const n of indices) {
    const state = pages.get(n);
    if (state) state.saved = state.items;
  }
}

const sheets = document.createElement("div");
sheets.id = "pdfPrintSheets";
document.body.append(sheets);
function clearSheets() {
  for (const img of sheets.children) URL.revokeObjectURL(img.src);
  sheets.replaceChildren();
}
window.addEventListener("afterprint",clearSheets);
dialog.addEventListener("close",clearSheets);
async function printPages(indices) {
  clearSheets();
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  for (const [i,n] of indices.entries()) {
    progress(i,indices.length);
    const page = await pdf.getPage(n);
    const viewport = pageViewport(page);
    canvas.width = Math.max(1,Math.round(viewport.width));
    canvas.height = Math.max(1,Math.round(viewport.height));
    await page.render({canvas,viewport}).promise;
    drawNotes(context,pages.get(n)?.items || []);
    const blob = await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.96));
    const img = new Image();
    img.className = canvas.width > canvas.height ? "landscape" : "portrait";
    img.src = URL.createObjectURL(blob);
    sheets.append(img);
    await img.decode();
    page.cleanup();
  }
  window.print();
}
async function generate(whole) {
  if (busy || !current) return;
  busy = one.disabled = all.disabled = cancel.disabled = true;
  const indices = whole ? Array.from({length:pdf.numPages},(_,i)=>i+1) : [number];
  try {
    await document.fonts.ready;
    if (printing) await printPages(indices);
    else await downloadPages(indices,whole);
    output.close();
  } catch (error) {
    console.error(error);
    clearSheets();
    info.textContent = printing ? "เตรียมพิมพ์ไม่ได้ ลองดาวน์โหลด PDF" : "สร้างไฟล์ไม่ได้ ลองพิมพ์ PDF แล้วเลือกบันทึกเป็น PDF";
  } finally {
    busy = one.disabled = all.disabled = cancel.disabled = false;
  }
}

const gallery = $("#pdfGallery");
const tiles = $("#pdfTiles");
$("#pdfGrid").onclick = () => {
  if (!pdf || action || gallery.open) return;
  const group = document.createDocumentFragment();
  let selected;
  for (let n=1; n<=pdf.numPages; n++) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.dataset.page = n;
    const preview = document.createElement("span");
    preview.setAttribute("aria-hidden","true");
    preview.textContent = "กำลังโหลด…";
    const caption = document.createElement("b");
    caption.textContent = "หน้า " + n;
    if (pages.get(n)?.items.length) {
      const note = document.createElement("small");
      note.textContent = "✎ มีบันทึก";
      caption.append(note);
    }
    if (n === number) {
      tile.setAttribute("aria-current","page");
      selected = tile;
    }
    tile.append(preview,caption);
    tile.onclick = () => {
      gallery.close();
      if (n !== number || !current) show(n);
    };
    group.append(tile);
  }
  tiles.replaceChildren(group);
  $("#pdfGalleryTitle").textContent = "ทุกหน้า (" + pdf.numPages + ")";
  gallery.showModal();
  selected.focus({preventScroll:true});
  selected.scrollIntoView({block:"center",behavior:"instant"});

  // Only rasterize cards near the visible rows, with one active PDF.js task.
  const pending = new Set();
  let stopped = false, running = false, task;
  async function fill() {
    if (running || stopped) return;
    running = true;
    while (pending.size && !stopped) {
      const tile = pending.values().next().value;
      pending.delete(tile);
      const n = Number(tile.dataset.page);
      const preview = tile.firstElementChild;
      try {
        const page = await pdf.getPage(n);
        if (stopped) return;
        const fullView = pageViewport(page);
        const viewport = page.getViewport({scale:fullView.scale/4});
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1,Math.round(viewport.width));
        canvas.height = Math.max(1,Math.round(viewport.height));
        task = page.render({canvas,viewport});
        await task.promise;
        if (stopped) return;
        const c = canvas.getContext("2d");
        c.scale(canvas.width/Math.max(1,Math.round(fullView.width)),canvas.height/Math.max(1,Math.round(fullView.height)));
        drawNotes(c,pages.get(n)?.items || []);
        preview.replaceChildren(canvas);
        page.cleanup();
      } catch {
        if (!stopped) preview.textContent = "แตะเพื่อเปิดหน้า";
      } finally {
        task = null;
      }
    }
    running = false;
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting) pending.add(target);
      else {
        pending.delete(target);
        if (target.querySelector("canvas")) target.firstElementChild.textContent = "กำลังโหลด…";
      }
    }
    fill();
  },{root:tiles,rootMargin:"300px 0px"});
  gallery.onclose = () => {
    stopped = true;
    observer.disconnect();
    task?.cancel();
    pending.clear();
    tiles.replaceChildren();
  };
  for (const tile of tiles.children) observer.observe(tile);
};
$("#pdfGridClose").onclick = () => gallery.close();

// The library stores an editable presentation record and immutable PDF parts.
// Only a deliberate first save uploads a local file. Later edits reuse those parts.
const cloudButton = $("#pdfLibrary");
const login = member()?.login;
let sourceFile, cloud, writing, syncTimer, syncing = false;
const partBytes = 1500000;
function base64(blob) {
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
function bytes(text) {
  return Uint8Array.from(atob(text),ch=>ch.charCodeAt(0));
}
function cloudStatus(label,detail=label) {
  cloudButton.textContent = label;
  cloudButton.title = detail;
  cloudButton.disabled = !!writing || !current;
}
function resetCloud(file,record) {
  clearTimeout(syncTimer);
  sourceFile = file;
  cloud = record;
  cloudButton.hidden = !login;
  cloudStatus(record ? "✓ ในคลัง" : "บันทึกเข้าคลัง",
    record ? "บันทึกการแก้ไขเข้าคลังอัตโนมัติ" : "เก็บไฟล์ PDF และบันทึกในบัญชีสมาชิกเพื่อเปิดต่อจากเครื่องอื่น");
}
function queueCloud() {
  if (!cloud) return;
  cloud.dirty = true;
  if (writing || cloud.conflict || cloud.failed) return;
  cloudStatus("รอบันทึก");
  clearTimeout(syncTimer);
  syncTimer = setTimeout(sync,1300);
}
async function store(c) {
  if (member()?.login !== login) throw Error("กรุณาเข้าสู่ระบบด้วยบัญชีเดิม");
  const count = Math.ceil(sourceFile.size/partBytes);
  while (c.parts.length < count) {
    const i = c.parts.length;
    cloudStatus("อัปโหลด "+(i+1)+"/"+count);
    const id = crypto.randomUUID();
    const data = await base64(sourceFile.slice(i*partBytes,(i+1)*partBytes));
    await api("write",{id,ver:0,kind:"bar",title:"[PDFPart] "+id,send:false,
      body:{tool:"pdf-part",owner:login,index:i,data}});
    c.parts.push(id);
  }
  cloudStatus("กำลังบันทึก…");
  const notes = [];
  for (const [page,state] of pages) {
    if (state.items.length) notes.push({page,items:state.items});
  }
  const last = number;
  c.dirty = false;
  const raw = new Blob([JSON.stringify(notes)]);
  const gzip = typeof CompressionStream !== "undefined";
  const payload = gzip ? await new Response(raw.stream().pipeThrough(new CompressionStream("gzip"))).blob() : raw;
  if (payload.size > 2850000) throw Error("รอยเขียนมีขนาดเกินพื้นที่ต่องาน กรุณาดาวน์โหลด PDF สำรอง");
  const body = {tool:"pdf",owner:login,name:sourceFile.name,parts:c.parts,
    size:sourceFile.size,last,gzip,notes:await base64(payload)};
  const result = await api("write",{id:c.id,ver:c.ver,kind:"bar",send:false,
    title:("PDF • "+(c.copy?"สำเนา • ":"")+sourceFile.name).slice(0,120),body});
  c.ver = result.ver;
  if (libraryId && new URLSearchParams(location.search).has("pdfBook")) history.replaceState(null,"","/?pdfBook="+c.id);
}
function sync() {
  clearTimeout(syncTimer);
  if (writing) return writing;
  if (!cloud || cloud.conflict || !cloud.dirty) return Promise.resolve();
  const c = cloud;
  c.failed = false;
  cloudButton.disabled = true;
  writing = store(c).then(()=>{
    cloudStatus("✓ ในคลัง","บันทึกแล้ว • เปิดต่อจากคลังงานด้วยบัญชีเดิม");
  }).catch(error=>{
    c.dirty = c.failed = true;
    c.conflict = error.message.includes("ข้อมูลเปลี่ยน");
    cloudStatus(c.conflict ? "เก็บสำเนา" : "ลองอีกครั้ง",error.message);
    alert(c.conflict ? "งานนี้เปลี่ยนบนเครื่องอื่นแล้ว กดเก็บสำเนาเพื่อรักษางานทั้งสองฉบับ" :
      "บันทึกเข้าคลังไม่สำเร็จ • "+error.message+" กรุณาลองอีกครั้งหรือดาวน์โหลด PDF");
  }).finally(()=>{
    writing = null;
    cloudButton.disabled = !current;
    if (c.dirty && !c.failed) queueCloud();
  });
  return writing;
}
cloudButton.onclick = () => {
  if (!login || !current || writing) return;
  if (!cloud || cloud.conflict) {
    cloud = {id:crypto.randomUUID(),ver:0,copy:!!cloud,parts:cloud?.parts.slice() || [],dirty:true};
  }
  cloud.dirty = true;
  sync();
};
async function finishCloud() {
  while (writing || (cloud?.dirty && !cloud.failed)) await sync();
  return !cloud?.dirty || confirm("ยังไม่ได้บันทึกการเปลี่ยนแปลงเข้าคลัง ออกโดยไม่บันทึกเข้าคลังหรือไม่");
}
window.addEventListener("beforeunload",e=>{
  if (writing || cloud?.dirty) { e.preventDefault(); e.returnValue=""; }
});
async function openLibraryPdf(id) {
  if (!login) { location.replace("/club/#books"); return; }
  launch.disabled = true;
  launch.textContent = "กำลังเปิดจากคลัง…";
  try {
    const b = await api("read",{id});
    const v = b.body;
    if (b.kind!=="bar" || b.sent || v?.tool!=="pdf" || v.owner!==login ||
        !Array.isArray(v.parts) || !v.parts.length || v.parts.length!==Math.ceil(v.size/partBytes))
      throw Error("ไม่พบ PDF ของบัญชีนี้");
    const chunks = [];
    for (const [i,part] of v.parts.entries()) {
      launch.textContent = "กำลังเปิด "+(i+1)+"/"+v.parts.length;
      const item = await api("read",{id:part});
      if (item.owner_id!==b.owner_id || item.body?.tool!=="pdf-part" ||
          item.body.owner!==login || item.body.index!==i) throw Error("ส่วนประกอบของ PDF ไม่ตรงกัน");
      chunks.push(bytes(item.body.data));
    }
    const file = new File(chunks,v.name,{type:"application/pdf"});
    if (file.size!==v.size) throw Error("ข้อมูลไฟล์ PDF ไม่ครบ");
    const raw = new Blob([bytes(v.notes)]);
    const notes = JSON.parse(await (v.gzip ? new Response(raw.stream().pipeThrough(new DecompressionStream("gzip"))) : raw).text());
    if (!Array.isArray(notes) || !Number.isInteger(v.last)) throw Error("ข้อมูลรอยเขียนไม่ครบ");
    await openPdf(file,{id,ver:b.ver,copy:b.title.startsWith("PDF • สำเนา • "),parts:v.parts,notes,last:v.last});
  } catch (error) {
    alert("เปิดงานจากคลังไม่ได้ • "+error.message);
  } finally {
    launch.disabled = false;
    launch.textContent = "▶ นำเสนอ PDF";
  }
}
const libraryId = new URLSearchParams(location.search).get("pdfBook");
if (libraryId) openLibraryPdf(libraryId);
