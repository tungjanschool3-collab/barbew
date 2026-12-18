import "./quick-tools.css";

const bar = document.createElement("div");
bar.id = "quickTools";
bar.setAttribute("role", "group");
bar.setAttribute("aria-label", "เครื่องมือเขียนแบบลอย");
bar.innerHTML = `
  <button class="handle" aria-label="ย่อแถบเครื่องมือ หรือลากเพื่อย้าย" aria-expanded="true">−</button>
  <button data-action="pen" aria-label="ปากกา"><svg viewBox="0 0 24 24"><path d="m4 16 12-12 4 4-12 12-5 1z M13 7l4 4"/></svg></button>
  <button data-action="erase" aria-label="ยางลบ"><svg viewBox="0 0 24 24"><path d="m3 14 11-11 7 7-10 10H9z M8 9l7 7 M10 20h11"/></svg></button>
  <button class="colors" aria-label="เลือกสี" aria-expanded="false"><i></i></button>
  <button data-action="undo" aria-label="ย้อนกลับ"><svg viewBox="0 0 24 24"><path d="M9 4 3 10l6 6M4 10h10q7 0 7 8"/></svg></button>
  <button type="button" class="pencilMode" aria-label="เฉพาะ Apple Pencil" aria-pressed="false">Pencil<span>ปิด</span></button>
  <div class="swatches" hidden></div>`;
document.body.append(bar);
const find = s => bar.querySelector(s);
const grip = find(".handle"), palette = find(".swatches"), colors = find(".colors");
for (const button of bar.querySelectorAll("[aria-label]")) button.title = button.getAttribute("aria-label");

function controls() {
  const get = s => document.querySelector(s);
  if (document.body.classList.contains("writingPad"))
    return {pen:get("#padPen"), erase:get("#eraser"), undo:get("#padUndo"), input:get("#pen")};
  if (get("#paper"))
    return {pen:get('#tools [value="pen"]'), erase:get('#tools [value="rubber"]'), undo:get("#undo"), input:get("#color")};
  if (get("#draw"))
    return {pen:get('[data-writing-tool="ink"]'), erase:get('[data-writing-tool="rubber"]'), undo:get("#modelUndo"), swatches:document.querySelectorAll(".barColor")};
  return {pen:get('#toolbar [data-tool="ink"]'), erase:get('#toolbar [data-tool="rubber"]'), undo:get("#btnUndo"), swatches:document.querySelectorAll("#colorPalette button")};
}
const active = el => el?.matches('.active,.on,[aria-pressed="true"]');
const paint = el => el?.style.getPropertyValue("--paint") || el?.style.backgroundColor;
const pencilMode = find(".pencilMode");
function syncMode() {
  const enabled = document.body.classList.contains("pencil-only");
  pencilMode.setAttribute("aria-pressed", String(enabled));
  pencilMode.querySelector("span").textContent = enabled ? "เปิด" : "ปิด";
}
pencilMode.onclick = () => {
  closePanel();
  // Use the main control so palm rejection, gestures and saved settings stay in sync.
  document.querySelector('[data-pencil-setting="only"]')?.click();
  syncMode();
};
// Handle a short finger tap even if the browser suppresses the synthetic click after drawing.
let tap;
pencilMode.addEventListener("touchstart", event => {
  tap = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
pencilMode.addEventListener("touchcancel", () => { tap = null; });
pencilMode.addEventListener("touchend", event => {
  const start = tap;
  tap = null;
  if (!start || !event.cancelable) return;
  event.preventDefault();
  const end = event.changedTouches[0];
  if (!event.touches.length && start.identifier === end.identifier &&
      Math.hypot(end.clientX-start.clientX, end.clientY-start.clientY) < 10)
    pencilMode.click();
}, {passive:false});
document.addEventListener("input", event => {
  if (event.target.matches('[data-pencil-setting="only"]')) syncMode();
});
function sync() {
  syncMode();
  const tools = controls();
  for (const action of ["pen","erase"])
    find("[data-action="+action+"]").setAttribute("aria-pressed",String(!!active(tools[action])));
  colors.style.setProperty("--ink-color",tools.input?.value || paint([...tools.swatches].find(active)) || "#193460");
}
function closePanel() {
  palette.hidden = true;
  palette.removeAttribute("data-size");
  for (const trigger of bar.querySelectorAll("[aria-expanded]"))
    trigger.setAttribute("aria-expanded","false");
}
function showPanel(trigger) {
  palette.hidden = false;
  trigger.setAttribute("aria-expanded","true");
  palette.classList.toggle("above",bar.getBoundingClientRect().bottom + palette.offsetHeight + 12 > innerHeight);
}
function showSize(button) {
  const key = button.dataset.action === "pen" ? "pen" : "rubber";
  const source = document.querySelector('[data-pencil-setting="'+key+'"]');
  if (!source) return;
  palette.dataset.size = key;
  const label = document.createElement("label");
  label.htmlFor = "quickWidth";
  label.textContent = "ขนาด" + button.getAttribute("aria-label");
  const slider = document.createElement("input");
  slider.type = "range";
  slider.id = label.htmlFor;
  slider.min = source.min;
  slider.max = source.max;
  slider.step = source.step || "1";
  slider.value = source.value;
  const value = document.createElement("output");
  value.value = slider.value;
  slider.oninput = () => {
    value.value = source.value = slider.value;
    source.dispatchEvent(new Event("input",{bubbles:true}));
  };
  palette.replaceChildren(label,value,slider);
  showPanel(button);
}
for (const button of bar.querySelectorAll("[data-action]")) {
  const adjustable = button.dataset.action !== "undo";
  if (adjustable) {
    button.setAttribute("aria-expanded","false");
    button.title += " · ปรับขนาด";
  }
  button.onclick = () => {
    const wasOpen = button.getAttribute("aria-expanded") === "true";
    closePanel();
    if (wasOpen) return;
    controls()[button.dataset.action]?.click();
    sync();
    if (adjustable) showSize(button);
  };
}
colors.onclick = () => {
  if (colors.getAttribute("aria-expanded") === "true") return closePanel();
  closePanel();
  const tools = controls();
  palette.replaceChildren();
  const choices = tools.input ? ["#193460","#dc2626","#047857","#2563eb","#9333ea","#ea580c","#0e7490","#db2777","#000000","#ffffff"] : [...tools.swatches];
  choices.forEach(choice => {
    const button = document.createElement("button");
    const color = tools.input ? choice : paint(choice);
    button.style.backgroundColor = color;
    button.setAttribute("aria-label", "สี " + (choice.getAttribute?.("aria-label") || color));
    button.onclick = () => {
      tools.pen.click();
      if (tools.input) {
        tools.input.value = color;
        tools.input.dispatchEvent(new Event("change",{bubbles:true}));
      } else choice.click();
      closePanel();
      sync();
    };
    palette.append(button);
  });
  showPanel(colors);
};
document.addEventListener("pointerdown",e => {
  if (!palette.hidden && !bar.contains(e.target)) closePanel();
  // Leave the original pointer event and capture to the drawing surface.
  if (e.pointerType !== "pen" || e.button !== 0 || drag ||
      !document.body.classList.contains("writingMode") || bar.classList.contains("folded")) return;
  if (e.target.closest(".drawing-canvas, #pad, #paper, .scratch-canvas")) toggleBar();
},true);
document.addEventListener("keydown",e => {
  if (e.key === "Escape" && !palette.hidden) {
    closePanel();
    e.stopImmediatePropagation();
  }
});

const layoutKey = "barbew.quickTools.layout.v1";
let drag, position;
function saveLayout() {
  if (!position) return;
  try {
    localStorage.setItem(layoutKey, JSON.stringify({...position, folded:bar.classList.contains("folded")}));
  } catch { /* Keep the current layout in memory if storage is unavailable. */ }
}
function restoreLayout() {
  try {
    const state = JSON.parse(localStorage.getItem(layoutKey));
    if (!state || typeof state.folded !== "boolean" ||
        ![state.x,state.y].every(n => Number.isFinite(n) && n >= 0 && n <= 1)) return;
    position = {x:state.x, y:state.y};
    setFolded(state.folded);
  } catch { /* Ignore unreadable preferences. */ }
}
function bounds() {
  const top = document.getElementById("lessonClock").getBoundingClientRect().bottom + 6;
  const reserve = document.querySelector(".sheetPan") ? 32 : 0;
  const bottom = Math.max(6,innerHeight-bar.offsetHeight-6-reserve);
  return {top:Math.min(top,bottom), right:innerWidth-bar.offsetWidth-6, bottom};
}
function place(x,y) {
  const b = bounds();
  bar.style.left = Math.max(6,Math.min(x,b.right))+"px";
  bar.style.top = Math.max(b.top,Math.min(y,b.bottom))+"px";
}
function fit() {
  if (!bar.offsetWidth) return;
  closePanel();
  const b = bounds();
  place(position ? 6 + position.x*(b.right-6) : b.right,
        position ? b.top + position.y*(b.bottom-b.top) : b.top);
}
function setFolded(folded) {
  bar.classList.toggle("folded", folded);
  grip.textContent = folded ? "+" : "−";
  grip.title = (folded ? "ขยาย" : "ย่อ") + "แถบเครื่องมือ หรือลากเพื่อย้าย";
  grip.setAttribute("aria-label", grip.title);
  grip.setAttribute("aria-expanded", String(!folded));
}
function toggleBar() {
  closePanel();
  setFolded(!bar.classList.contains("folded"));
  fit();
  saveLayout();
}
// Pointer taps are handled on release. Keyboard and assistive clicks have no pointer sequence.
grip.onclick = e => { if (e.detail === 0) toggleBar(); };
grip.onpointerdown = e => {
  if (drag || e.button !== 0) return;
  e.preventDefault();
  closePanel();
  drag = {id:e.pointerId,startX:e.clientX,startY:e.clientY,moved:false,x:e.clientX-bar.offsetLeft,y:e.clientY-bar.offsetTop};
  grip.setPointerCapture(e.pointerId);
};
grip.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  if (!drag.moved && Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY) < 6) return;
  drag.moved = true;
  place(e.clientX-drag.x,e.clientY-drag.y);
};
// Compare gaps in screen pixels, then keep the coordinate along the chosen edge proportional.
function dockNearest() {
  const b = bounds();
  const ratio = (offset, range) => Math.max(0,Math.min(1,offset / Math.max(1,range)));
  const left = bar.offsetLeft - 6, right = b.right - bar.offsetLeft;
  const top = bar.offsetTop - b.top, bottom = b.bottom - bar.offsetTop;
  position = {x:ratio(left,b.right-6), y:ratio(top,b.bottom-b.top)};
  if (Math.min(left,right) <= Math.min(top,bottom)) position.x = left <= right ? 0 : 1;
  else position.y = top <= bottom ? 0 : 1;
  fit();
  saveLayout();
}
grip.onpointerup = e => {
  if (drag?.id !== e.pointerId) return;
  const tapped = !drag.moved && Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY) < 6;
  if (!tapped) place(e.clientX-drag.x,e.clientY-drag.y);
  drag = null;
  if (tapped) toggleBar();
  else dockNearest();
};
grip.onlostpointercapture = grip.onpointercancel = e => {
  if (drag?.id !== e.pointerId) return;
  if (drag.moved) dockNearest();
  drag = null;
};
window.addEventListener("resize",fit);
window.addEventListener("writingmodechange",() => {
  closePanel();
  if (!document.body.classList.contains("writingMode")) return;
  restoreLayout();
  sync();
  fit();
  // Snap older free-position preferences once, including the default top-right corner.
  if (!position || (position.x > 0 && position.x < 1 && position.y > 0 && position.y < 1))
    dockNearest();
});
const observer = new ResizeObserver(fit);
observer.observe(bar);
window.addEventListener("DOMContentLoaded", () => observer.observe(document.getElementById("lessonClock")));
