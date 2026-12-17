import "./pencil.css";


export const settings = { only: false, pen: 4, rubber: 26 };
export function mountPencil(panel, prefix = "") {
  if (!panel) return;
  panel.innerHTML = `
    <label><input type="checkbox" id="pencilOnly"> เฉพาะ Apple Pencil</label>
    <label>ปากกา <input id="penWidth" type="range" min="1" max="24"><output></output></label>
    <label>ยางลบ <input id="rubberWidth" type="range" min="6" max="96" step="2"><output></output></label>`;
  for (const input of panel.querySelectorAll("input")) input.id = prefix + input.id;
  for (const [id, key] of [["pencilOnly","only"],["penWidth","pen"],["rubberWidth","rubber"]]) {
    const input = panel.querySelector("#" + prefix + id);
    input.dataset.pencilSetting = key;
    const option = input.type === "checkbox";
    const storage = "barbew.pencil." + key;
    let saved;
    try { saved = localStorage.getItem(storage); } catch {}
    if (option) input.checked = saved === "true";
    else input.value = saved || settings[key];
    function sync() {
      settings[key] = option ? input.checked : input.valueAsNumber;
      if (option) document.body.classList.toggle("pencil-only", input.checked);
      else input.nextElementSibling.value = input.value;
    }
    sync();
    input.oninput = () => {
      sync();
      for (const peer of document.querySelectorAll('[data-pencil-setting="' + key + '"]')) {
        if (peer === input) continue;
        if (option) peer.checked = input.checked;
        else peer.value = peer.nextElementSibling.value = input.value;
      }
      try { localStorage.setItem(storage, String(settings[key])); } catch {}
    };
  }
}

mountPencil(document.querySelector("#pencilSettings"));
document.addEventListener("pointerdown", event => {
    if (settings.only && event.pointerType !== "pen" &&
        event.target.closest?.(".drawing-canvas, .scratch-canvas, #paper, #pad")) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
}, true);

// Sample the rubber's travel so fast pen movements do not leave gaps.
export function sweep(from, to, radius, erase) {
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0]-from[0], to[1]-from[1]) / radius * 1.5));
  for (let i=1; i<=steps; i++)
    erase(from[0]+(to[0]-from[0])*i/steps, from[1]+(to[1]-from[1])*i/steps);
}

// Clip each segment against the eraser circle. Null means the stroke was untouched.
export function cut(points, x, y, r) {
  if (points.length === 1)
    return Math.hypot(points[0][0]-x, points[0][1]-y) <= r ? [] : null;
  const parts = [];
  let start = 0, first = null;
  for (let i=1; i<points.length; i++) {
    const [ax,ay] = points[i-1], [bx,by] = points[i];
    const u=bx-ax, v=by-ay, a=u*u+v*v;
    if (!a) continue;
    const b=(ax-x)*u+(ay-y)*v;
    const d=b*b-a*((ax-x)**2+(ay-y)**2-r*r);
    if (d<=0) continue;
    const lo=(-b-Math.sqrt(d))/a, hi=(-b+Math.sqrt(d))/a;
    if (hi<=1e-8 || lo>=1-1e-8) continue;
    const piece = points.slice(start,i);
    if (first) piece.unshift(first);
    if (lo>0) piece.push([ax+lo*u,ay+lo*v]);
    if (piece.length>1) parts.push(piece);
    first = hi<1 ? [ax+hi*u,ay+hi*v] : null;
    start = i;
  }
  if (!start) return null;
  const tail = points.slice(start);
  if (first) tail.unshift(first);
  if (tail.length>1) parts.push(tail);
  return parts;
}
