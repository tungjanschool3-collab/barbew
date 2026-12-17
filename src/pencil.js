import "./pencil.css";


const views = new WeakMap();
function resetViews() {
  for (const viewport of document.querySelectorAll(".touchViewport")) views.get(viewport)?.reset();
}
export const settings = { only: false, pen: 4, rubber: 26 };
export function mountPencil(panel, prefix = "") {
  if (!panel) return;
  panel.innerHTML = `
    <label><input type="checkbox" id="pencilOnly"> เฉพาะ Apple Pencil</label>
    <label>ปากกา <input id="penWidth" type="range" min="1" max="24"><output></output></label>
    <label>ยางลบ <input id="rubberWidth" type="range" min="6" max="96" step="2"><output></output></label>
    <div class="viewHelp">สองนิ้วเลื่อนและซูม <button type="button">คืนมุมมอง</button></div>`;
  panel.querySelector(".viewHelp button").onclick = resetViews;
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
      if (option && !settings.only) resetViews();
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

// Keep the camera outside the worksheet, undo history and exported images.
export function drawingView(surface, viewport, onChange) {
  if (views.has(viewport)) return views.get(viewport);
  viewport.classList.add("touchViewport");
  const touches = new Map();
  let start, pen, blocked = false;
  const view = { x:0, y:0, scale:1, reset: () => apply(0,0,1) };
  views.set(viewport, view);

  function apply(x,y,scale) {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    // Leave a reachable strip even at the edge of a very wide or tall drawing.
    const margin = Math.min(60, w/3, h/3);
    view.x = Math.max(margin - w*scale, Math.min(w-margin, x));
    view.y = Math.max(margin - h*scale, Math.min(h-margin, y));
    view.scale = scale;
    if (scale === 1 && !x && !y) {
      view.x = view.y = 0;
      surface.style.removeProperty("transform");
    } else {
      surface.style.transform = "translate("+view.x+"px,"+view.y+"px) scale("+scale+")";
    }
    onChange?.();
  }
  function pair() {
    const [a,b] = touches.values();
    const rect = viewport.getBoundingClientRect();
    return {
      x:(a.x+b.x)/2 - rect.left, y:(a.y+b.y)/2 - rect.top,
      distance:Math.max(1, Math.hypot(a.x-b.x,a.y-b.y))
    };
  }
  function consume(e) {
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  }
  viewport.addEventListener("pointerdown", e => {
    if (!settings.only) return;
    if (e.pointerType === "pen") {
      pen = e.pointerId;
      start = null;
      blocked = touches.size > 0;
      return;
    }
    consume(e);
    if (e.pointerType !== "touch") return;
    viewport.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (pen != null || touches.size > 2) blocked = true;
    if (!blocked && touches.size === 2) {
      start = { ...pair(), tx:view.x, ty:view.y, scale:view.scale };
    }
  },true);
  viewport.addEventListener("pointermove", e => {
    if (!touches.has(e.pointerId)) return;
    consume(e);
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (!settings.only || !start || pen != null || blocked || touches.size !== 2) return;
    const next = pair();
    const scale = Math.min(4,Math.max(0.5,start.scale*next.distance/start.distance));
    const ratio = scale/start.scale;
    apply(next.x-(start.x-start.tx)*ratio,next.y-(start.y-start.ty)*ratio,scale);
  },true);
  function finish(e) {
    if (pen === e.pointerId) pen = null;
    if (!touches.delete(e.pointerId)) return;
    consume(e);
    start = null;
    if (!touches.size) blocked = false;
  }
  for (const type of ["pointerup","pointercancel","lostpointercapture"])
    viewport.addEventListener(type,finish,true);
  return view;
}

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
