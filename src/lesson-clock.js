import "./quick-tools.js";
import "./lesson-clock.css";

const clock = document.createElement("div");
clock.id = "lessonClock";
clock.innerHTML = `
  <button class="toggleClock" aria-expanded="false" aria-controls="clockFace">⏱ แสดงเวลา</button>
  <section id="clockFace" hidden aria-label="นาฬิกาหน้ากระดาน">
    <div class="clockRow clockHead"><button class="grip" title="ลากซ้ายขวาบนแถบด้านบน" aria-label="ลากนาฬิกา">⠿ ลากย้าย</button><button class="dockClock" hidden>ตั้งค่า</button><button class="hideClock">ซ่อน</button></div>
    <div class="clockRow"><button data-mode="down">นับถอยหลัง</button><button data-mode="up">จับเวลา</button></div>
    <div class="digits" role="timer"></div>
    <div class="duration">
      <label><input type="number" min="0" max="99" value="3" inputmode="numeric"> นาที</label>
      <label><input type="number" min="0" max="59" value="0" inputmode="numeric"> วินาที</label>
    </div>
    <div class="clockRow"><button class="startClock">เริ่ม</button><button class="resetClock">เริ่มใหม่</button></div>
    <div class="clockMessage" role="status"></div>
  </section>`;
document.body.prepend(clock);
const find = selector => clock.querySelector(selector);
const toggle = find(".toggleClock"), face = find("#clockFace");
const [minutes, seconds] = clock.querySelectorAll("input");
let down = true, elapsed = 0, started = null, timer;
const duration = () => (60 * Number(minutes.value) + Number(seconds.value)) * 1000;
let drag = null;
const grip = find(".grip"), dockButton = find(".dockClock");
let position = 0.5;
function compact(enabled) {
  clock.classList.toggle("compact", enabled);
  dockButton.hidden = !enabled;
  fit();
}
function dock() {
  drag = null;
  compact(false);
}
function fit() {
  const space = Math.max(0, clock.clientWidth - face.offsetWidth - 12);
  clock.style.setProperty("--shift", (position - .5) * space + "px");
  document.documentElement.style.setProperty("--clock-space", clock.parentElement === document.body ? clock.offsetHeight+"px" : "0px");
}
const observer = new ResizeObserver(fit);
observer.observe(clock);
observer.observe(face);
window.addEventListener("resize",fit);
window.visualViewport?.addEventListener("resize",fit);
window.visualViewport?.addEventListener("scroll",fit);
dockButton.onclick = dock;
grip.ondragstart = () => false;
grip.onpointerdown = e => {
  if (drag || e.button !== 0) return;
  e.preventDefault();
  drag = {id:e.pointerId, x:e.clientX, moved:false};
  grip.setPointerCapture(e.pointerId);
};
grip.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  if (!drag.moved && Math.abs(e.clientX - drag.x) < 4) return;
  if (!drag.moved) compact(true);
  drag.moved = true;
  const room = Math.max(1, clock.clientWidth - face.offsetWidth - 12);
  position = Math.max(0, Math.min(1, (e.clientX - clock.getBoundingClientRect().left - 6 - grip.offsetWidth / 2) / room));
  fit();
};
grip.onlostpointercapture = grip.onpointerup = grip.onpointercancel = e => {
  if (drag?.id === e.pointerId) drag = null;
};
function show(visible) {
  if (!visible) dock();
  face.hidden = !visible;
  toggle.hidden = visible;
  toggle.setAttribute("aria-expanded", String(visible));
}
toggle.onclick = () => show(true);
find(".hideClock").onclick = () => show(false);
function stop() {
  clearInterval(timer);
  if (started !== null) elapsed += Date.now() - started;
  started = null;
}
function render() {
  const passed = elapsed + (started === null ? 0 : Date.now() - started);
  const value = down ? Math.max(0, Math.ceil((duration() - passed) / 1000)) : Math.floor(passed / 1000);
  if (down && !value && (started !== null || elapsed)) {
    stop();
    elapsed = 0;
    dock();
    show(true);
    find(".clockMessage").textContent = "หมดเวลาแล้ว";
  }
  find(".digits").textContent = [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2,"0")).join(":");
  find(".startClock").textContent = started !== null ? "พัก" : elapsed ? "ทำต่อ" : "เริ่ม";
  minutes.disabled = seconds.disabled = started !== null || elapsed > 0;
}
function reset() {
  stop();
  elapsed = 0;
  find(".clockMessage").textContent = "";
  render();
}
function selectMode(mode) {
  down = mode === "down";
  find(".duration").hidden = !down;
  for (const button of clock.querySelectorAll("[data-mode]"))
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  reset();
}
for (const button of clock.querySelectorAll("[data-mode]"))
  button.onclick = () => { if (button.getAttribute("aria-pressed") !== "true") selectMode(button.dataset.mode); };
for (const input of [minutes, seconds]) {
  input.oninput = () => {
    if (input.value && !input.validity.valid) input.value = Math.min(+input.max, Math.max(0, Math.trunc(+input.value)));
    reset();
  };
  input.onblur = () => { if (!input.value) input.value = 0; };
}
find(".resetClock").onclick = reset;
find(".startClock").onclick = () => {
  if (started !== null) stop();
  else {
    if (down && !duration()) {
      find(".clockMessage").textContent = "กรุณาตั้งเวลาอย่างน้อย 1 วินาที";
      return;
    }
    find(".clockMessage").textContent = "";
    compact(true);
    started = Date.now();
    timer = setInterval(render, 150);
  }
  render();
};
selectMode("down");

const toolsButton = document.createElement("button");
toolsButton.id = "toggleTools";
toolsButton.type = "button";
const swap = document.createElement("button");
swap.id = "swapPaper";
swap.type = "button";
clock.prepend(toolsButton, swap);

const body = document.body;
const nextProblem = document.querySelector("#btnNextProblem");
const slides = document.querySelector('header a[href="/decimal/"]');
const actions = document.createElement("div");
if (slides) {
  actions.className = "slideActions";
  slides.before(actions);
  actions.append(slides);
}
function alignControls(writing) {
  if (!slides) return;
  if (writing) {
    body.prepend(clock);
    clock.prepend(toolsButton);
  } else {
    actions.append(toolsButton);
    if (nextProblem) nextProblem.after(clock);
  }
}
// Pan the fixed-aspect sheet on its longer axis without stretching the drawing.
let currentView;
const pan = document.createElement("input");
pan.className = "sheetPan";
pan.type = "range";
pan.value = 0;
pan.hidden = true;
function panSheet() {
  if (!currentView) return;
  const surface = currentView.querySelector("canvas,svg");
  const dx = Math.max(0, surface.clientWidth - currentView.clientWidth);
  const dy = Math.max(0, surface.clientHeight - currentView.clientHeight);
  const ratio = Number(pan.value) / 100;
  currentView.scrollLeft = dx * ratio;
  currentView.scrollTop = dy * ratio;
  pan.setAttribute("aria-label", dx > dy ? "เลื่อนกระดาษซ้ายขวา" : "เลื่อนกระดาษขึ้นลง");
}
pan.oninput = panSheet;
const sheetSize = new ResizeObserver(panSheet);
function setSheet(view) {
  sheetSize.disconnect();
  if (currentView) currentView.scrollLeft = currentView.scrollTop = 0;
  currentView = view;
  pan.remove();
  if (!view) return;
  pan.value = 0;
  pan.hidden = false;
  view.after(pan);
  sheetSize.observe(view);
  sheetSize.observe(view.querySelector("canvas,svg"));
  panSheet();
}
function writingMode(enabled, pad = false) {
  alignControls(enabled);
  body.classList.toggle("writingMode", enabled);
  body.classList.toggle("writingPad", enabled && pad);
  toolsButton.textContent = enabled ? "แสดงเครื่องมือ" : "ซ่อนเครื่องมือ";
  toolsButton.setAttribute("aria-pressed", String(enabled));
  setSheet(enabled ? document.querySelector(pad ? "#padView" : ".paperView") : null);
  window.dispatchEvent(new Event("writingmodechange"));
  swap.textContent = pad ? "บาร์โมเดล" : "กระดาษทด";
  fit();
}
writingMode(false);
let previousScroll;
toolsButton.onclick = () => {
  const entering = !body.classList.contains("writingMode");
  const area = document.querySelector(".quest #app main") || document.scrollingElement;
  if (entering) previousScroll = area.scrollTop;
  const pad = document.getElementById("padView")?.getBoundingClientRect();
  writingMode(entering, pad && pad.top < innerHeight * .65 && pad.bottom > clock.offsetHeight);
  area.scrollTop = entering ? 0 : previousScroll || 0;
};
swap.onclick = () => {
  writingMode(true, !body.classList.contains("writingPad"));
  document.querySelector("#app main").scrollTop = 0;
};
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && body.classList.contains("writingMode")) toolsButton.click();
});
if (body.classList.contains("quest")) {
  new MutationObserver(() => {
    if (body.classList.contains("writingMode") && !document.querySelector("#draw")) writingMode(false);
  }).observe(document.getElementById("app"), {childList:true, subtree:true});
}
