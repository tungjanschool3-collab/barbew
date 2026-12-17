import { BarModelEditor } from "./editor.js";
import { paintInk } from "./wat-ink.js";
import "./wat-review.css";

function append(parent, tag, text) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  parent.append(el);
  return el;
}

function modelPreview(host, sheet) {
  const blocks = Array.isArray(sheet.model) ? [{value: sheet.model}] : sheet.model?.blocks || [];
  if (!blocks.some(block => block.value?.length)) {
    if (/^data:image\/(png|jpeg);base64,/.test(sheet.image)) {
      const img = append(host, "img");
      img.alt = "ภาพบาร์โมเดล";
      img.src = sheet.image;
    } else append(host, "small", "ยังไม่ได้วาดบาร์");
    return;
  }
  for (const {value} of blocks) {
    if (typeof value === "string") { append(host,"p",value); continue; }
    if (!Array.isArray(value) || !value.length) continue;
    let width = 640;
    for (const o of value) {
      width = Math.max(width, o.x1 || 0, o.x2 || 0, (o.x || 0) + (o.w || 0));
      if (o.type === "ink") for (const pt of o.points) width = Math.max(width, o.x+pt[0]);
    }
    const wrap = append(host,"div");
    wrap.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;width:" + Math.min(3200,width+90) + "px";
    const editor = new BarModelEditor(append(wrap,"canvas"), wrap, 260);
    try {
      editor.loadObjects(value);
      const canvas = editor.createExportCanvas();
      canvas.setAttribute("aria-label","บาร์โมเดลและลายมือ");
      host.append(canvas);
    } finally {
      editor.destroy();
      wrap.remove();
    }
  }
}

export function showSolutions(root, items) {
  for (const host of root.querySelectorAll(".watSolution")) {
    const item = items[Number(host.dataset.item)];
    const sheets = [...(item.parts || []),item];
    let count = 0;
    for (const [i,sheet] of sheets.entries()) {
      if (!sheet || !(sheet.model || sheet.image || sheet.ink?.length || sheet.values?.answer)) continue;
      count++;
      const section = append(host,"details");
      section.open = items.length === 1;
      append(section,"summary","ดูวิธีทำ · ลำดับที่ " + (i+1) + " · บาร์โมเดลและกระดาษทด");
      const render = () => {
        if (!section.open || section.querySelector("figure")) return;
        const bar = append(section,"figure");
        append(bar,"figcaption","บาร์โมเดล");
        try { modelPreview(bar,sheet); } catch { append(bar,"small","อ่านภาพบาร์ไม่ได้"); }
        const pad = append(section,"figure");
        append(pad,"figcaption","กระดาษทด");
        if (sheet.ink?.length) {
          const canvas = append(pad,"canvas");
          canvas.width=1200;
          canvas.height=480;
          canvas.setAttribute("aria-label","ลายมือบนกระดาษทด");
          paintInk(canvas.getContext("2d"),sheet.ink);
        } else append(pad,"small","ยังไม่ได้เขียนบนกระดาษทด");
        append(section,"p","คำตอบ " + (sheet.values?.answer || "—") + " " + (sheet.values?.unit || ""));
      };
      section.ontoggle = render;
      render();
    }
    if (!count) append(host,"p","ยังไม่มีวิธีทำที่บันทึกไว้");
  }
}
