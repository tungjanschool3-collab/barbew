import bear from "./reader.svg?raw";
import "./reader.css";
export const mascot =
  '<button class="reader" type="button" aria-label="ทักทายน้องบาร์บิว หมีนักอ่าน" title="แตะเพื่อทักทาย">' +
  bear +
  "</button>";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const paused = () =>
  localStorage.getItem("reader.motion") === "off" ||
  (localStorage.getItem("reader.motion") === null && reduced.matches);
export const motionLabel = () => (paused() ? "▶" : "Ⅱ");
function sync() {
  document.body.classList.toggle("reader-still", paused());
  const b = document.querySelector(".motion");
  if (b) b.textContent = motionLabel();
}
export function toggleMotion() {
  localStorage.setItem("reader.motion", paused() ? "on" : "off");
  sync();
}
sync();
reduced.addEventListener("change", sync);
let timer;
export function react(mood) {
  const pet = document.querySelector(".reader");
  if (!pet) return;
  clearTimeout(timer);
  delete pet.dataset.mood;
  void pet.offsetWidth;
  pet.dataset.mood = mood;
  timer = setTimeout(
    () => delete pet.dataset.mood,
    mood === "cheer" ? 2250 : mood === "nod" ? 750 : 1650,
  );
}
document.addEventListener("click", (e) => {
  if (e.target.closest(".reader")) react("wave");
});
let frame;
document.addEventListener(
  "pointermove",
  (e) => {
    if (
      e.pointerType !== "mouse" ||
      frame ||
      document.body.classList.contains("reader-still")
    )
      return;
    frame = requestAnimationFrame(() => {
      frame = null;
      const pet = document.querySelector(".reader");
      if (!pet) return;
      const r = pet.getBoundingClientRect();
      if (!r.width) return;
      const dx = e.clientX - r.left - r.width / 2,
        dy = e.clientY - r.top - r.height * 0.38;
      const distance = Math.max(125, Math.hypot(dx, dy));
      pet.style.setProperty("--look-x", (9 * dx) / distance + "px");
      pet.style.setProperty("--look-y", (7 * dy) / distance + "px");
    });
  },
  { passive: true },
);
