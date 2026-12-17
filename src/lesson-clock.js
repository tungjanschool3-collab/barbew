import "./lesson-clock.css";

const clock = document.createElement("div");
clock.id = "lessonClock";
clock.innerHTML = `
  <button class="toggleClock" aria-expanded="false" aria-controls="clockFace">⏱ แสดงเวลา</button>
  <section id="clockFace" hidden aria-label="นาฬิกาหน้ากระดาน">
    <div class="clockRow"><b>เวลาหน้ากระดาน</b><button class="hideClock">ซ่อน</button></div>
    <div class="clockRow"><button data-mode="down">นับถอยหลัง</button><button data-mode="up">จับเวลา</button></div>
    <div class="digits" role="timer"></div>
    <div class="duration">
      <label><input type="number" min="0" max="99" value="3" inputmode="numeric"> นาที</label>
      <label><input type="number" min="0" max="59" value="0" inputmode="numeric"> วินาที</label>
    </div>
    <div class="clockRow"><button class="startClock">เริ่ม</button><button class="resetClock">เริ่มใหม่</button></div>
    <div class="clockMessage" role="status"></div>
  </section>`;
document.body.append(clock);
const find = selector => clock.querySelector(selector);
const toggle = find(".toggleClock"), face = find("#clockFace");
const [minutes, seconds] = clock.querySelectorAll("input");
let down = true, elapsed = 0, started = null, timer;
const duration = () => (60 * Number(minutes.value) + Number(seconds.value)) * 1000;
function show(visible) {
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
