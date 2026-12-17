import "./lesson-clock.css";

const clock = document.createElement("div");
clock.id = "lessonClock";
clock.innerHTML = `
  <button class="toggleClock" aria-expanded="false" aria-controls="clockFace">⏱ แสดงเวลา</button>
  <section id="clockFace" hidden aria-label="นาฬิกาหน้ากระดาน">
    <div class="clockRow clockHead"><button class="grip" title="ลากนาฬิกาเพื่อย้ายตำแหน่ง" aria-label="ลากนาฬิกา">⠿ ลากย้าย</button><button class="dockClock" hidden>คืนด้านบน</button><button class="hideClock">ซ่อน</button></div>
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
function dock() {
  drag = null;
  clock.classList.remove("floating");
  dockButton.hidden = true;
  clock.style.removeProperty("left");
  clock.style.removeProperty("top");
}
function place(x,y) {
  const v = window.visualViewport;
  const left = v?.offsetLeft || 0, top = v?.offsetTop || 0;
  const width = v?.width || document.documentElement.clientWidth;
  const height = v?.height || window.innerHeight;
  clock.style.left = Math.max(left,Math.min(x,left+width-clock.offsetWidth)) + "px";
  clock.style.top = Math.max(top,Math.min(y,top+height-clock.offsetHeight)) + "px";
}
function fit() {
  const rect = clock.getBoundingClientRect();
  if (clock.classList.contains("floating")) place(rect.left,rect.top);
  document.documentElement.style.setProperty("--clock-space", clock.classList.contains("floating") ? "0px" : clock.offsetHeight+"px");
}
new ResizeObserver(fit).observe(clock);
window.addEventListener("resize",fit);
window.visualViewport?.addEventListener("resize",fit);
window.visualViewport?.addEventListener("scroll",fit);
dockButton.onclick = dock;
grip.ondragstart = () => false;
grip.onpointerdown = e => {
  if (drag || e.button !== 0) return;
  e.preventDefault();
  const rect = grip.getBoundingClientRect();
  drag = { id:e.pointerId, x:e.clientX-rect.left, y:e.clientY-rect.top };
  grip.setPointerCapture(e.pointerId);
};
grip.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  clock.classList.add("floating");
  dockButton.hidden = false;
  const handle = grip.getBoundingClientRect(), box = clock.getBoundingClientRect();
  place(e.clientX-drag.x-(handle.left-box.left),e.clientY-drag.y-(handle.top-box.top));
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
    started = Date.now();
    timer = setInterval(render, 150);
  }
  render();
};
selectMode("down");
