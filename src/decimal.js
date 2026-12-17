import {cloudWork} from './cloud-work.js'
import {member} from './member.js'
let notifyCloud
const $ = (id) => document.getElementById(id),
  C = $("screen"),
  ctx = C.getContext("2d");
const source = Array.from(
  { length: 16 },
  (_, i) => "/decimal/page-" + String(i + 1).padStart(2, "0") + ".jpg",
);
const titles = [
  "โจทย์ปัญหาทศนิยม",
  "ทบทวน 4 วิธีคำนวณ",
  "ตัวอย่างการคำนวณ",
  "ชั่งน้ำหนัก",
  "ข้าวสาร 3 เท่า",
  "วาดบาร์ 3 ส่วน",
  "แบ่งข้าวสารใส่ถุง",
  "หาจำนวนถุงเต็ม",
  "กิจกรรมที่ 2",
  "ชวนคิดเรื่องเงินทอน",
  "คำนวณเงินทอน",
  "ชวนคิดเรื่องแบ่งน้ำ",
  "แบ่งน้ำใส่แก้ว",
  "สรุปขั้นตอน",
  "ถามตอบ",
  "เกมคณิตศาสตร์",
];
const imgs = source.map((src) => {
  let im = new Image();
  im.src = src;
  return im;
});
const key = "barbew.decimal.v1";
let data = { pages: source.map(() => []), weights: ["", ""], page: 0 };
try {
  let old = JSON.parse(localStorage.getItem(key));
  if (!member() && old?.pages?.length === 16) data = old;
} catch {}
let p = data.page,
  mode = "type",
  historyBack = [],
  future = [],
  draft,
  action,
  revealed = 0,
  token = 0;
function persist() {
  if(member()){notifyCloud?.(); return}
  try {
    localStorage.setItem(key, JSON.stringify(data));
    $("status").textContent = "บันทึกในเครื่องแล้ว";
  } catch {
    $("status").textContent = "เก็บอัตโนมัติไม่ได้ โปรดบันทึกภาพ";
  }
}
function fit() {
  const r = C.parentElement.getBoundingClientRect(),
    w = Math.max(0, Math.min(r.width - 8, ((r.height - 6) * 16) / 9));
  C.style.width = w + "px";
  C.style.height = (w * 9) / 16 + "px";
}
new ResizeObserver(fit).observe(C.parentElement);
function draw(c, i) {
  c.fillStyle = "white";
  c.fillRect(0, 0, 1920, 1080);
  if (!imgs[i].naturalWidth) return;
  c.drawImage(imgs[i], 0, 0, 1920, 1080);
  if (i === 2) {
    c.fillStyle = "#fff";
    c.fillRect(1101, 640, 46, 55);
    c.fillRect(1170, 640, 48, 55);
    c.fillStyle = "#155bb8";
    c.font = "36px Arial";
    c.fillText("9", 1115, 678);
    c.fillText("6", 1185, 678);
  }
  for (const o of data.pages[i]) {
    c.fillStyle = c.strokeStyle = o.color;
    if (o.text) {
      c.font = "bold " + o.size + "px Tahoma, sans-serif";
      c.textBaseline = "alphabetic";
      o.text
        .split("\n")
        .forEach((line, j) =>
          c.fillText(line, o.x, o.y + j * o.size * 1.38, 1920 - o.x),
        );
    } else {
      c.lineWidth = o.size / 7;
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      c.moveTo(...o.pts[0]);
      for (let pt of o.pts) c.lineTo(...pt);
      c.stroke();
    }
  }
}
function redraw() {
  draw(ctx, p);
  $("undo").disabled = !historyBack.length;
  $("redo").disabled = !future.length;
}
function checkpoint() {
  historyBack.push(structuredClone(data.pages[p]));
  if (historyBack.length > 40) historyBack.shift();
  future = [];
}
function restore(a, b) {
  if (!a.length) return;
  b.push(data.pages[p]);
  data.pages[p] = a.pop();
  redraw();
  persist();
}
$("undo").onclick = () => restore(historyBack, future);
$("redo").onclick = () => restore(future, historyBack);
$("clear").onclick = () => {
  if (data.pages[p].length && confirm("ล้างเฉพาะข้อความและลายมือหน้านี้หรือไม่")) {
    checkpoint();
    data.pages[p] = [];
    redraw();
    persist();
  }
};
const steps = [
  ["วันนี้เราจะหาคำตอบและอธิบายว่าทำไมจึงเลือกวิธีนั้น"],
  [
    "บวกและลบ ตั้งจุดทศนิยมให้ตรงกัน",
    "คูณ นับตำแหน่งทศนิยมรวมกัน",
    "หาร เลื่อนจุดทั้งสองจำนวนเท่ากันจนตัวหารเป็นจำนวนเต็ม",
  ],
  [
    "5.31 + 4.20 = 9.51",
    "5.31 − 4.20 = 1.11",
    "1.2 × 0.8 = 0.96 เพราะ 12 × 8 = 96 และมีทศนิยมรวม 2 ตำแหน่ง",
    "6.4 ÷ 0.8 = 64 ÷ 8 = 8",
  ],
  ["ให้ตัวแทนเลือกหมายเลข แล้วพิมพ์น้ำหนักบนสไลด์"],
  [],
  [],
  [],
  [],
  ["ลองประมาณคำตอบก่อน แล้วเทียบกับผลคำนวณจริง"],
  [
    "นม 3 กล่อง ราคา 3 × 8 = 24 บาท",
    "รวมขนมปัง 24 + 13 = 37 บาท",
    "เงินทอน 50 − 37 = 13 บาท",
  ],
  [
    "ค่านม 3 × 7.50 = 22.50 บาท",
    "จ่ายทั้งหมด 22.50 + 12.75 = 35.25 บาท",
    "เงินทอน 50 − 35.25 = 14.75 บาท",
    "ตรวจกลับ 35.25 + 14.75 = 50 บาท",
  ],
  [
    "รวมน้ำ 8 + 6 = 14 ลิตร",
    "เหลือน้ำ 14 − 4 = 10 ลิตร",
    "แบ่งใส่เหยือก 10 ÷ 2 = 5 เหยือก",
  ],
  [
    "รวมน้ำ 1.8 + 0.9 = 2.7 ลิตร",
    "เหลือน้ำ 2.7 − 0.7 = 2 ลิตร",
    "แบ่งใส่แก้ว 2 ÷ 0.2 = 10 แก้วเต็ม",
    "ตรวจกลับ 10 × 0.2 + 0.7 = 2.7 ลิตร",
  ],
  [
    "โจทย์ให้ข้อมูลอะไรและต้องการหาอะไร",
    "จะคำนวณอะไรก่อน เพราะอะไร",
    "ลองคิดย้อนกลับเพื่อตรวจคำตอบ",
  ],
  ["ลองเปลี่ยนจำนวนหนึ่งในโจทย์ แล้วอธิบายว่าคำตอบเปลี่ยนอย่างไร"],
  ["สรุปวิธีตรวจคำตอบให้เพื่อนฟังหนึ่งวิธี"],
];
function help() {
  const group = p < 6 ? 0 : 1,
    x = Math.round(Number(data.weights[group]) * 100);
  $("kg").hidden = p < 4 || p > 7;
  const list = steps[p].length
    ? steps[p]
    : !x || !$("weight").validity.valid
      ? []
      : group === 0
        ? [
            "หนึ่งส่วนหนัก " + x / 100 + " กก.",
            "สามส่วนหนัก " + x / 100 + " × 3 = " + (3 * x) / 100 + " กก.",
          ]
        : [
            "หนึ่งถุงหนัก 0.5 กก.",
            "เต็มถุง " + Math.floor(x / 50) + " ถุง",
            "เหลือข้าวสาร " + (x % 50) / 100 + " กก.",
          ];
  const question = {
    2: "ลองตรวจผลคูณ 1.2 × 0.8",
    9: "โจทย์ชวนคิดแบบจำนวนนับ",
    10: "โจทย์ทศนิยม • จะได้เงินทอนเท่าไร",
    11: "โจทย์ชวนคิดแบบจำนวนนับ",
    12: "โจทย์ทศนิยม • จะได้กี่แก้วเต็ม",
  }[p];
  $("step").textContent = revealed
    ? list[revealed - 1]
    : !list.length
      ? "กรอกน้ำหนักเพื่อเริ่มคำนวณ"
      : question || "ชวนคิดก่อนดูคำตอบ";
  $("reveal").disabled = !list.length;
  $("reveal").textContent =
    revealed === list.length && revealed
      ? "ดูซ้ำ"
      : revealed
        ? "ขั้นถัดไป"
        : "เปิดทีละขั้น";
  $("reveal").onclick = () => {
    revealed = (revealed % list.length) + 1;
    help();
  };
  $("hide").hidden = !revealed;
}
$("weight").oninput = () => {
  data.weights[p < 6 ? 0 : 1] = $("weight").value;
  revealed = 0;
  help();
  persist();
};
$("hide").onclick = () => {
  revealed = 0;
  help();
};
async function go(i) {
  if (i < 0 || i > 15 || action) return;
  let id = ++token;
  p = data.page = i;
  historyBack = [];
  future = [];
  revealed = 0;
  $("title").textContent = titles[i];
  $("count").textContent = i + 1 + " / 16";
  $("prev").disabled = !i;
  $("next").disabled = i === 15;
  $("weight").value = data.weights[p < 6 ? 0 : 1];
  help();
  if(!member()) persist();
  redraw();
  await imgs[i].decode();
  if (id !== token) return;
  redraw();
  C.classList.remove("show");
  void C.offsetWidth;
  C.classList.add("show");
}
$("next").onclick = () => go(p + 1);
$("prev").onclick = () => go(p - 1);
imgs.forEach((im, i) => {
  let b = document.createElement("button");
  b.append(im, i + 1 + " " + titles[i]);
  b.onclick = () => {
    $("menu").close();
    go(i);
  };
  $("tiles").append(b);
});
$("grid").onclick = () => $("menu").showModal();
function choose(m) {
  prefix = "";
  mode = m;
  redraw();
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.classList.toggle("on", m === b.dataset.mode));
  $("hint").textContent = {
    type: "แตะเพื่อพิมพ์หรือแก้ข้อความเดิม",
    move: "ลากข้อความหรือลายมือ",
    ink: "ลากเพื่อเขียนบนสไลด์",
    laser: "เลื่อนเมาส์หรือแตะเพื่อชี้",
    erase: "แตะเพื่อลบทีละรายการ",
  }[m];
}
document
  .querySelectorAll("[data-mode]")
  .forEach((b) => (b.onclick = () => choose(b.dataset.mode)));
let prefix = "";
document.querySelectorAll("[data-label]").forEach(button => {
  button.onclick = () => {
    choose("type");
    prefix = button.dataset.label + " ";
    $("hint").textContent = "แตะตำแหน่งบนสไลด์เพื่อเพิ่ม " + prefix;
  };
});
function pos(e) {
  const r = C.getBoundingClientRect();
  return [
    Math.round(((e.clientX - r.left) * 1920) / r.width),
    Math.round(((e.clientY - r.top) * 1080) / r.height),
  ];
}
function hit(x, y) {
  return data.pages[p].findLast((o) =>
    o.text
      ? x >= o.x - 10 &&
        x <= o.x + o.w + 10 &&
        y >= o.y - o.size &&
        y < o.y + o.h
      : o.pts.some(([a, b]) => Math.hypot(x - a, y - b) < 22),
  );
}
C.onpointerdown = (e) => {
  if (action || !e.isPrimary || e.button !== 0) return;
  let [x, y] = pos(e),
    o = hit(x, y);
  if (mode === "type") {
    e.preventDefault();
    draft = !prefix && o?.text ? o : { x, y };
    $("words").value = draft.text || prefix;
    choose("type");
    if (draft.text) {
      $("color").value = o.color;
      $("size").value = o.size;
    }
    $("editor").returnValue = "";
    $("editor").showModal();
    const field = $("words");
    field.focus();
    field.setSelectionRange(field.value.length,field.value.length);
    return;
  }
  if (mode === "erase") {
    if (o) {
      checkpoint();
      data.pages[p].splice(data.pages[p].indexOf(o), 1);
      redraw();
      persist();
    }
    return;
  }
  if (mode === "laser") {
    point(x, y);
    return;
  }
  if (mode === "move" && !o) return;
  checkpoint();
  C.setPointerCapture(e.pointerId);
  if (mode === "ink") {
    o = {
      pts: [
        [x, y],
        [x + 0.1, y],
      ],
      size: +$("size").value,
      color: $("color").value,
    };
    data.pages[p].push(o);
  }
  action = { o, x, y };
  redraw();
};
$("editor").onclose = () => {
  const text = $("words").value.trim();
  if ($("editor").returnValue !== "ok" || !text) return;
  const size = +$("size").value,
    lines = text.split("\n");
  ctx.font = "bold " + size + "px Tahoma, sans-serif";
  const w = Math.min(
      1900,
      Math.ceil(Math.max(...lines.map((s) => ctx.measureText(s).width))),
    ),
    h = (lines.length - 1) * size * 1.38 + size * 0.35;
  if (h + size > 1070) {
    alert("ข้อความสูงเกินหน้า ลองลดขนาดหรือจำนวนบรรทัด");
    $("editor").showModal();
    return;
  }
  checkpoint();
  if (!draft.text) data.pages[p].push(draft);
  Object.assign(draft, {
    text,
    w,
    h,
    size,
    x: Math.min(1910 - w, draft.x),
    y: Math.max(size, Math.min(1070 - h, draft.y)),
    color: $("color").value,
  });
  redraw();
  persist();
};
function point(x, y) {
  redraw();
  ctx.save();
  ctx.shadowBlur = 26;
  ctx.shadowColor = "red";
  ctx.fillStyle = "#fa2147";
  ctx.strokeStyle = "white";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
C.onpointermove = (e) => {
  if (!e.isPrimary) return;
  const [x, y] = pos(e);
  if (mode === "laser") return point(x, y);
  if (!action) return;
  const { o } = action,
    dx = x - action.x,
    dy = y - action.y;
  if (mode === "ink") o.pts.push([x, y]);
  else if (o.text) {
    o.x = Math.max(0, Math.min(1920 - o.w, o.x + dx));
    o.y = Math.max(o.size, Math.min(1080 - o.h, o.y + dy));
  } else o.pts = o.pts.map(([a, b]) => [a + dx, b + dy]);
  action.x = x;
  action.y = y;
  redraw();
};
C.onpointerleave = () => {
  if (mode === "laser") redraw();
};
C.onpointerup =
  C.onpointercancel =
  C.onlostpointercapture =
    () => {
      if (action) {
        action = null;
        persist();
      }
    };
document.onkeydown = (e) => {
  if (
    document.querySelector("dialog[open]") ||
    e.target.matches("select,input,textarea")
  )
    return;
  if (e.key === "ArrowLeft") go(p - 1);
  if (e.key === "ArrowRight") go(p + 1);
  if (e.ctrlKey && e.key === "z") {
    e.preventDefault();
    $("undo").click();
  }
  if (e.ctrlKey && e.key === "p") {
    e.preventDefault();
    $("print").click();
  }
};
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
document.onfullscreenchange = () =>
  ($("full").textContent = document.fullscreenElement ? "ออกเต็มจอ" : "เต็มจอ");
let timer;
$("timer").onclick = () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
    $("timer").textContent = "◷ 60 วินาที";
    return;
  }
  let end = Date.now() + 60000;
  $("timer").textContent = "หยุด 60";
  timer = setInterval(() => {
    let t = Math.ceil((end - Date.now()) / 1000);
    $("timer").textContent = "หยุด " + t;
    if (t <= 0) {
      clearInterval(timer);
      timer = null;
      $("timer").textContent = "หมดเวลา!";
    }
  }, 250);
};
$("save").onclick = () => {
  redraw();
  const a = document.createElement("a");
  a.href = C.toDataURL();
  a.download = "BarBew-" + (p + 1) + ".png";
  a.click();
};
$("print").onclick = () => $("printing").showModal();
async function printPages(ids) {
  $("printing").close();
  $("paper").replaceChildren();
  const temp = document.createElement("canvas");
  temp.width = 1920;
  temp.height = 1080;
  for (const i of ids) {
    await imgs[i].decode();
    draw(temp.getContext("2d"), i);
    const pic = new Image();
    pic.src = temp.toDataURL("image/jpeg", 0.95);
    $("paper").append(pic);
    await pic.decode();
  }
  window.print();
}
$("single").onclick = () => printPages([p]);
$("all").onclick = () => printPages(source.map((_, i) => i));
window.onbeforeprint = () => {
  if (!$("paper").children.length) {
    const pic = new Image();
    pic.src = C.toDataURL();
    $("paper").append(pic);
  }
};
window.onafterprint = () => $("paper").replaceChildren();
fit();
choose("type");
if (!member() || !new URLSearchParams(location.search).has("book")) go(p);
notifyCloud=cloudWork('decimal',()=>data,async saved=>{
  if(saved?.pages?.length!==16 || !Number.isInteger(saved.page) || saved.page<0 || saved.page>15)throw Error('ข้อมูลสไลด์ไม่ครบ')
  data=saved
  await go(data.page)
});

async function downloadPDF(indices) {
  const buttons = $("printing").querySelectorAll("button");
  const label = $("printing").querySelector("h3");
  const original = label.textContent;
  buttons.forEach((b) => (b.disabled = true));
  try {
    const { PDFDocument, PageSizes } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    const temp = document.createElement("canvas");
    temp.width = 1920;
    temp.height = 1080;
    const [h, w] = PageSizes.A4;
    for (const i of indices) {
      label.textContent =
        "กำลังสร้าง PDF หน้า " + (pdf.getPageCount() + 1) + " / " + indices.length;
      await imgs[i].decode();
      draw(temp.getContext("2d"), i);
      const blob = await new Promise((resolve) =>
        temp.toBlob(resolve, "image/jpeg", 0.95),
      );
      const image = await pdf.embedJpg(await blob.arrayBuffer());
      const width = w - 32,
        height = (width * 9) / 16;
      pdf
        .addPage([w, h])
        .drawImage(image, { x: 16, y: (h - height) / 2, width, height });
    }
    const url = URL.createObjectURL(
      new Blob([await pdf.save()], { type: "application/pdf" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download =
      "BarBew-Decimal-" +
      (indices.length === 1 ? indices[0] + 1 : "All") +
      ".pdf";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    $("printing").close();
  } catch (error) {
    console.error(error);
    alert("สร้าง PDF ไม่สำเร็จ ลองเลือกพิมพ์ผ่านเครื่องพิมพ์");
  } finally {
    buttons.forEach((b) => (b.disabled = false));
    label.textContent = original;
  }
}
$("pdfOne").onclick = () => downloadPDF([p]);
$("pdfAll").onclick = () => downloadPDF(source.map((_, i) => i));
