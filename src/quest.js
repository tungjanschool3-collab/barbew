import { bank, match, draw } from "./quest-bank.js";
import { createPageBuilder } from "./page-builder.js";
import "./style.css";
import "./quest.css";
import { pdf, checks } from "./quest-paper.js";
const $ = (id) => document.getElementById(id),
  app = $("app"),
  esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
const titles = [
  "อ่านโจทย์",
  "คัดกรอง",
  "วิเคราะห์",
  "แสดงวิธีทำ",
  "ตรวจร่วมกัน",
  "สรุปผล",
];
const prompts = [
  "เลือกสิ่งที่โจทย์ถาม แล้วแตะช่องว่างหรือลากป้ายไปวาง",
  "เลือกข้อมูลที่โจทย์บอกให้ครบ ไม่ต้องเรียงลำดับ",
  "เรียงสิ่งที่ต้องหา แล้วพิมพ์ประโยคสัญลักษณ์ทีละช่อง",
  "ลากเพื่อวาดบาร์ เขียนทด แล้วตอบพร้อมหน่วย",
  "อ่านใบงานกับเพื่อน ตรวจทีละรายการและลงชื่อทั้งคู่",
  "ประมาณคำตอบ แล้วคำนวณย้อนจากขั้นสุดท้ายขึ้นมา",
];
const hints = [
  "อ่านประโยคคำถามท้ายโจทย์",
  "มองหาจำนวนและหน่วยที่ใช้จริง",
  "เริ่มจากสิ่งที่ต้องรู้ก่อนตอบคำถามหลัก",
  "ใช้บาร์ยาวแทนทั้งหมด แบ่งเป็นส่วนตามข้อมูล",
  "เทียบหน่วยและตัวเลขในภาพกับโจทย์",
  "ย้อนบวกด้วยลบ ย้อนคูณด้วยหาร",
];
const colors = [
  "#71dafa",
  "#82edc2",
  "#ffcc58",
  "#ffab86",
  "#c6acff",
  "#ffa9d1",
];
const levels = ["ง่าย", "ปานกลาง", "ยาก"],
  domains = ["จำนวนนับ", "ทศนิยม"];
let user = JSON.parse(localStorage.getItem("wat.player") || "{}"),
  run,
  index = 0,
  p,
  w,
  step,
  selected,
  editor,
  preview,
  focus,
  timer,
  stage = 0,
  d,
  l,
  wide = false;
const key = () => "wat.v3." + JSON.stringify([user.name, user.grade]);
function save() {
  try {
    localStorage.setItem(key(), JSON.stringify(run));
  } catch {
    alert("พื้นที่จัดเก็บเต็ม กรุณาดาวน์โหลดใบงานก่อนออก");
  }
}
function note(s) {
  clearTimeout(timer);
  $("notice").textContent = s;
  timer = setTimeout(() => ($("notice").textContent = ""), 3200);
}
let actions = [];
function btn(text, fn, c = "", attr = "") {
  return (
    '<button class="' +
    c +
    '" data-n="' +
    (actions.push(fn) - 1) +
    '" ' +
    attr +
    ">" +
    text +
    "</button>"
  );
}
app.onclick = (e) => {
  let b = e.target.closest("[data-n]");
  if (b) actions[b.dataset.n](b);
};
const tile = (s, i, f) =>
  btn(s, f, "tile big", 'style="--c:' + colors[i % 6] + '"');
const field = (id, v = "", ph = "", len = 50) =>
  '<input autocomplete="off" maxlength="' +
  len +
  '" aria-label="' +
  ph +
  '" placeholder="' +
  ph +
  '" id="' +
  id +
  '" value="' +
  esc(v) +
  '">';
function top() {
  actions = [];
  selected = null;
  focus = null;
  note("");
  if (preview) URL.revokeObjectURL(preview);
  return (
    '<header><a class="brand" href="/wat/">BarBew</a><span class="grow">' +
    esc(user.name) +
    " " +
    esc(user.grade) +
    "</span>" +
    btn("หน้าหลัก", () => home(0)) +
    btn("ห้องครู", teacher) +
    btn("⛶ เต็มจอ", () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen?.(),
    ) +
    "</header>"
  );
}
const mascot = '<img src="/reader.svg" alt="น้องบาร์บิว หมีนักอ่าน">';
function home(n = 0) {
  stage = n;
  let h = top();
  if (user.name) run = JSON.parse(localStorage.getItem(key()) || "null");
  let opts = [domains, levels, [3, 5, 7, 10]];
  let body =
    n === 0
      ? "<h1>น้องนักอ่าน<br>พิชิตโจทย์ปัญหา</h1><label>ชื่อ–นามสกุล" +
        field("student", user.name, "ชื่อและนามสกุล") +
        "</label><label>ระดับชั้น" +
        field("grade", user.grade, "เช่น ป.5/1", 15) +
        "</label>" +
        btn(
          "เริ่มเรียน →",
          () => {
            let name = $("student").value.trim(),
              grade = $("grade").value.trim();
            if (!name || !grade) return note("กรอกชื่อและระดับชั้นก่อนนะครับ");
            user = { name, grade };
            localStorage.setItem("wat.player", JSON.stringify(user));
            home(1);
          },
          "go",
        ) +
        " " +
        btn("เปลี่ยนผู้เล่น", () => {
          user = {};
          run = null;
          localStorage.removeItem("wat.player");
          home();
        }) +
        '<p><a href="/wat/classic.html">เปิด WAT รุ่นเดิม</a></p>'
      : "<h1>" +
        ["", "เลือกด่าน", "เลือกระดับ", "วันนี้จะทำกี่ข้อดี?"][n] +
        "</h1><p>" +
        (n > 1 ? domains[d] : "") +
        (n > 2 ? " • " + levels[l - 1] : "") +
        '</p><div class="row">' +
        opts[n - 1]
          .map((x, i) =>
            tile(
              n === 1
                ? ["123", "12.50"][i] + "<br>" + x
                : n === 2
                  ? x + "<br><small>" + (i + 1) + " ขั้นตอน</small>"
                  : x + " ข้อ",
              i,
              () => {
                if (n === 1) d = i;
                if (n === 2) l = i + 1;
                if (n === 3) return start(x);
                home(n + 1);
              },
            ),
          )
          .join("") +
        "</div>" +
        btn("← ย้อนกลับ", () => home(n - 1));
  if (run && n < 2)
    body +=
      "<hr>" +
      btn(
        "เปิดชุดเดิม • " +
          run.items.filter((a) => a.done).length +
          "/" +
          run.items.length +
          " ข้อ",
        overview,
        "on",
      );
  app.innerHTML =
    h +
    '<main class="home"><div class="island">' +
    mascot +
    'น้องบาร์บิว • โรงเรียนวัดทุ่งจาน</div><div class="box">' +
    body +
    "</div></main>";
}
function start(k) {
  if (
    run &&
    run.items.some((x) => !x.done) &&
    !confirm("เริ่มชุดใหม่แทนชุดเดิมที่ยังทำไม่ครบหรือไม่?")
  )
    return;
  if (
    run &&
    run.items.every((x) => x.done) &&
    !confirm("บันทึก PDF แล้วหรือยัง? ชุดใหม่จะแทนที่ชุดเดิม")
  )
    return;
  const id = key() + "." + d + l,
    seen = JSON.parse(localStorage.getItem(id) || "[]");
  run = {
    d,
    l,
    items: draw(
      bank.filter((x) => x.d === d && x.l === l),
      k,
      seen,
    ).map((id) => ({
      id,
      step: 0,
      picks: [[], [], []],
      eq: [],
      back: [],
      ink: [],
      ticks: [],
      names: [user.name, ""],
      values: {},
      choices: [],
    })),
  };
  localStorage.setItem(id, JSON.stringify(seen));
  save();
  overview();
}
const problem = (a) => bank.find((x) => x.id === a.id);
function overview() {
  let h = top(),
    done = run.items.filter((a) => a.done);
  app.innerHTML =
    h +
    '<main class="home"><div class="island">' +
    mascot +
    '</div><div class="box"><small>' +
    domains[run.d] +
    " • " +
    levels[run.l - 1] +
    "</small><h1>" +
    (done.length === run.items.length ? "เก่งมาก ทำครบแล้ว!" : "เลือกข้อที่จะทำ") +
    "</h1>สำเร็จ " +
    done.length +
    " / " +
    run.items.length +
    ' ข้อ<div class="row">' +
    run.items
      .map((a, i) =>
        tile((a.done ? "✓ " : "") + (i + 1), i, () => {
          index = i;
          w = a;
          p = problem(a);
          show(w.step);
        }),
      )
      .join("") +
    '</div><div class="row">' +
    (done.length
      ? btn("ดาวน์โหลด PDF • " + done.length + " ข้อ", () => download(done), "go")
      : "") +
    btn("สุ่มชุดใหม่", () => home(1)) +
    "</div></div></main>";
}
async function download(items) {
  const bytes = await pdf(
    items.map((a) => [problem(a), a]),
    user,
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  a.download =
    "BarBew_" +
    user.name +
    "_" +
    domains[run.d] +
    "_" +
    levels[run.l - 1] +
    "_" +
    items.map((x) => x.id).join("_") +
    ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const expected = () => [[p.goal], p.facts, p.s.map((x) => x.label)][step];
function invalidate() {
  if (step < 5) {
    w.done = false;
    w.ticks = [];
    w.names = [user.name, ""];
    w.back = [];
    w.values.estimate = "";
    w.values.reason = "";
    w.choices = [];
  }
  if (step === 5) w.done = false;
  save();
}
function cards() {
  let correct = expected(),
    a = w.picks[step],
    count = step ? [6, 10, 12][p.l - 1] : 6;
  if (!w.options) w.options = [];
  let related = [
    ...new Set(
      bank
        .filter((x) => x.d === p.d)
        .flatMap((x) => (step === 0 ? [x.goal] : x.s.map((r) => r.label))),
    ),
  ].filter(
    (x) =>
      !correct.includes(x) &&
      !["ปริมาณทั้งหมด", "ปริมาณที่เหลือ", "หลังรับเพิ่ม", "หลังขาย"].includes(x),
  );
  let distract =
    step === 1
      ? correct.flatMap((t) =>
          [1, 2, 3, 4, 5].map((n) => t.replace(/[\d.]+/, (v) => Number(v) + n)),
        )
      : [
          ...related,
          "ระยะทางขนส่ง",
          "ราคาต่อกล่อง",
          "ยอดขายเดือนก่อน",
          "ค่าเดินทาง",
          "จำนวนลูกค้า",
        ];
  w.options[step] ??= shuffle([
    ...correct,
    ...shuffle(
      [...new Set(distract)].filter((v) => !correct.includes(v)),
    ).slice(0, count - correct.length),
  ]);
  function put(i, v) {
    if (v && a.includes(v)) return;
    a[i] = v || null;
    invalidate();
    show(step);
  }
  return (
    '<div class="row">' +
    correct
      .map((_, i) =>
        btn(
          i + 1 + " · " + (a[i] ? a[i] + " ×" : "วางป้ายที่นี่"),
          () => put(i, selected),
          "slot",
          'data-target="' + i + '"',
        ),
      )
      .join("") +
    '</div><div class="row">' +
    w.options[step]
      .map((v, i) =>
        a.includes(v)
          ? ""
          : btn(
              v,
              (b) => {
                document
                  .querySelectorAll(".picked")
                  .forEach((t) => t.classList.remove("picked"));
                selected = v;
                b.classList.add("picked");
              },
              "tile",
              'draggable="true" style="--c:' + colors[i % 6] + '"',
            ),
      )
      .join("") +
    "</div>"
  );
}

function equation(i, back = false) {
  const v = back ? w.back : w.eq;
  v[i] ??= back ? [String(p.inverse[i][0])] : [];
  return (
    '<div class="eq">' +
    ["จำนวนแรก", "เครื่องหมาย", "จำนวนถัดไป", "เท่ากับ", "ผลลัพธ์"]
      .map((t, j) =>
        field(
          "e" + i + j,
          v[i][j],
          ["จำนวน", "+ − × ÷", "จำนวน", "=", "คำตอบ"][j],
          j % 2 ? 1 : 10,
        ),
      )
      .join("") +
    "</div>"
  );
}
function keypad() {
  return (
    '<div class="row tools">' +
    [..."1234567890.+−×÷=", "⌫"]
      .map((v) =>
        btn(v, () => {
          if (!focus) return note("แตะช่องที่จะกรอกก่อน");
          focus.value =
            v === "⌫"
              ? focus.value.slice(0, -1)
              : focus.maxLength === 1
                ? v
                : (focus.value + v).slice(0, 10);
          focus.oninput();
          focus.focus();
        }),
      )
      .join("") +
    "</div>"
  );
}
const root = document.createElement("div");
function work() {
  return (
    "<p>" +
    p.goal +
    " • " +
    w.picks[1].join(" · ") +
    "</p>" +
    w.eq
      .map(
        (a, i) => "<div>" + p.s[i].label + "　" + esc(a.join(" ")) + "</div>",
      )
      .join("") +
    '<div class="row tools">' +
    [...w.picks[1], ...w.eq.map((r) => r[4]), "?"]
      .map((v) =>
        btn(esc(v), () => {
          editor.setPendingSymbol(v);
          editor.setTool("symbol");
          note("แตะตำแหน่งวางข้อความบนบาร์");
        }),
      )
      .join("") +
    '</div><h3>บาร์โมเดล</h3><div class="row tools">' +
    [
      ["วาดบาร์", "bar"],
      ["ย้าย", "select"],
      ["แบ่ง", "scissors-solid"],
      ["ข้อความ", "text"],
      ["เส้น", "line"],
      ["วงเล็บ", "bracket"],
      ["ปีกกา", "brace"],
    ]
      .map(([s, t]) =>
        btn(
          s,
          (b) => {
            editor.setTool(t);
            document
              .querySelectorAll(".tool")
              .forEach((a) => a.classList.remove("on"));
            b.classList.add("on");
          },
          "tool " + (t === "bar" ? "on" : ""),
        ),
      )
      .join("") +
    '<input type="color" id="color" value="#60b9ef" aria-label="สีบาร์">' +
    btn("ย้อนกลับ", () => {
      editor.undo();
      capture();
    }) +
    btn("ลบ", () => {
      editor.deleteSelected();
      capture();
    }) +
    btn("ขยาย / ย่อ", () => {
      $("grid").classList.toggle("grid");
      $("coach").hidden = !$("coach").hidden;
    }) +
    '</div><div id="draw"></div>' +
    '<h3>กระดาษทด</h3><div class="row tools"><input type="color" id="pen" value="#193460" aria-label="สีปากกา">' +
    btn("ปากกา / ยางลบ", (b) => b.classList.toggle("on"), "", 'id="eraser"') +
    btn("ย้อนกลับ", () => {
      w.ink.pop();
      paint();
      invalidate();
    }) +
    btn("ล้าง", () => {
      if (confirm("ล้างลายมือทั้งหมด?")) {
        w.ink = [];
        paint();
        invalidate();
      }
    }) +
    btn(
      "ขยาย / ย่อ",
      () =>
        ($("pad").style.width =
          $("pad").style.width === "65%" ? "100%" : "65%"),
    ) +
    '</div><canvas id="pad" width="1200" height="480"></canvas><div class="row">ตอบ ' +
    field("answer", w.values.answer, "จำนวน", 12) +
    field("unit", w.values.unit, "หน่วย", 18) +
    "</div>"
  );
}
function capture() {
  if (!$("draw")) return;
  let snap = editor.snapshot();
  if (JSON.stringify(snap) !== JSON.stringify(w.model)) {
    w.model = snap;
    delete w.image;
    invalidate();
  }
}
function paint() {
  let ctx = $("pad").getContext("2d");
  ctx.clearRect(0, 0, 1200, 480);
  for (let [color, ...pts] of w.ink) {
    ctx.globalCompositeOperation = color ? "source-over" : "destination-out";
    ctx.strokeStyle = color || "black";
    ctx.lineWidth = color ? 4 : 30;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke();
  }
}
function mount() {
  $("draw").append(root);
  editor ??= createPageBuilder(root, () => {});
  editor.restore(w.model);
  editor.setTool("bar");
  editor.setColor($("color").value);
  $("color").oninput = (e) => editor.setColor(e.target.value);
  root.onpointerup = () => setTimeout(capture, 30);
  root.onkeyup = capture;
  root.onfocusout = () => setTimeout(capture, 50);
  const pad = $("pad");
  paint();
  let line;
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    line = [$("eraser").classList.contains("on") ? null : $("pen").value];
    w.ink.push(line);
    pad.onpointermove(e);
  };
  pad.onpointermove = (e) => {
    if (!line) return;
    line.push([
      Math.round((e.offsetX * 1200) / pad.clientWidth),
      Math.round((e.offsetY * 480) / pad.clientHeight),
    ]);
    paint();
  };
  pad.onlostpointercapture = () => {
    line = null;
    invalidate();
  };
}
function review() {
  return (
    '<div class="split"><div><iframe title="ตัวอย่าง PDF" id="preview"></iframe>' +
    btn("เปิด PDF ตรวจทาน", () => download([w])) +
    "</div><div><table><tr><th>รายการตรวจ</th><th>ตนเอง</th><th>เพื่อน</th></tr>" +
    checks
      .map(
        (s, i) =>
          "<tr><td>" +
          s +
          "</td>" +
          [2 * i, 2 * i + 1]
            .map(
              (j) =>
                '<td><input aria-label="' +
                s +
                (j % 2 ? " เพื่อน" : " ตนเอง") +
                '" type="checkbox" ' +
                (w.ticks[j] ? "checked" : "") +
                "></td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table><label>ลงชื่อตนเอง" +
    field("self", w.names[0], "ชื่อผู้ทำ") +
    "</label><label>ลงชื่อเพื่อน" +
    field("peer", w.names[1], "ชื่อเพื่อน") +
    "</label></div></div>"
  );
}
function conclusion() {
  return (
    "คำตอบของฉัน " +
    esc(w.values.answer) +
    " " +
    p.unit +
    "<p>ประมาณเป็น" +
    (p.d || p.ans < 5 ? "จำนวนเต็ม" : "พหุคูณของ 5") +
    "ที่ใกล้ที่สุด ถ้าอยู่กึ่งกลางให้ปัดขึ้น</p>" +
    field("estimate", w.values.estimate, "ค่าประมาณ", 10) +
    "<p>คำตอบจริงใกล้ค่าประมาณหรือไม่?</p>" +
    ["สมเหตุสมผล", "ไม่สมเหตุสมผล"]
      .map((v) =>
        btn(
          v,
          () => {
            w.values.reason = v;
            invalidate();
            show(5);
          },
          w.values.reason === v ? "on" : "",
        ),
      )
      .join(" ") +
    "<h3>คิดย้อนกลับ</h3>" +
    p.inverse
      .map(
        (e, i) =>
          "ย้อนขั้นที่ " +
          (p.l - i) +
          " • " +
          p.s[p.l - i - 1].label +
          equation(i, true) +
          "เทียบกับค่าเดิม " +
          e[4] +
          " " +
          ["ตรงกัน", "ไม่ตรงกัน"]
            .map((v) =>
              btn(
                v,
                () => {
                  w.choices[i] = v;
                  invalidate();
                  show(5);
                },
                w.choices[i] === v ? "on" : "",
              ),
            )
            .join(" "),
      )
      .join("<hr>") +
    keypad()
  );
}
function show(n) {
  step = w.step = n;
  let h =
    top() +
    "<nav>" +
    titles
      .map((t, i) =>
        btn(
          i + 1 + " " + t,
          () => (i <= step ? show(i) : note("ทำขั้นปัจจุบันให้ครบก่อนนะครับ")),
          step === i ? "on" : "",
        ),
      )
      .join("") +
    '</nav><div class="story">' +
    p.id +
    "　" +
    p.q +
    "</div>";
  let content =
    n < 3
      ? cards() +
        (n === 2
          ? "<h3>ประโยคสัญลักษณ์</h3>" +
            p.s.map((x, i) => "ลำดับที่ " + (i + 1) + equation(i)).join("") +
            keypad()
          : "")
      : n === 3
        ? work()
        : n === 4
          ? review()
          : conclusion();
  app.innerHTML =
    h +
    '<main><div id="grid" class="grid"><section class="box"><small>' +
    domains[p.d] +
    " / " +
    levels[p.l - 1] +
    " • ข้อ " +
    (index + 1) +
    " จาก " +
    run.items.length +
    "</small><h2>" +
    titles[n] +
    "</h2>" +
    content +
    '</section><aside id="coach">' +
    mascot +
    '<div class="badge">' +
    ["📖", "🔍", "💡", "✏️", "📋", "🏆"][n] +
    " น้องบาร์บิว</div><h3>เราต้องทำอะไร</h3><p>" +
    prompts[n] +
    "</p>" +
    btn("ขอคำใบ้", () => note(hints[n])) +
    "</aside></div></main><footer>" +
    btn("ทุกข้อ", overview) +
    (n ? btn("← กลับ", () => show(n - 1)) : "") +
    '<span class="grow"></span>' +
    (w.done ? btn("PDF", () => download([w])) : "") +
    btn(n === 5 ? "ส่งคำตอบ ✓" : "ตรวจและไปต่อ →", next, "go") +
    "</footer>";
  document.querySelectorAll(".tile").forEach(
    (b) =>
      (b.ondragstart = (e) => {
        selected = b.textContent;
        e.dataTransfer.setData("text/plain", selected);
      }),
  );
  document.querySelectorAll(".slot").forEach((b) => {
    b.ondragover = (e) => e.preventDefault();
    b.ondrop = (e) => {
      e.preventDefault();
      if (selected) b.click();
    };
  });
  if (n === 3) mount();
  for (let id of ["answer", "unit", "estimate"])
    if ($(id))
      $(id).oninput = (e) => {
        w.values[id] = e.target.value.trim();
        invalidate();
      };
  if (n === 2 || n === 5)
    p.s.forEach((x, i) => {
      for (let j = 0; j < 5; j++) {
        let el = $("e" + i + j);
        el.onfocus = () => (focus = el);
        el.oninput = () => {
          (n === 2 ? w.eq : w.back)[i][j] = el.value.trim();
          el.classList.remove("bad");
          invalidate();
        };
      }
    });
  if (n === 4) {
    let frame = $("preview");
    pdf([[p, w]], user, true).then((bytes) => {
      if (frame.isConnected)
        frame.src = preview = URL.createObjectURL(
          new Blob([bytes], { type: "application/pdf" }),
        );
    });
    document.querySelectorAll("input[type=checkbox]").forEach(
      (b, i) =>
        (b.onchange = () => {
          w.ticks[i] = b.checked;
          w.done = false;
          save();
        }),
    );
    ["self", "peer"].forEach(
      (id, i) =>
        ($(id).oninput = (e) => {
          w.names[i] = e.target.value.trim();
          w.done = false;
          save();
        }),
    );
  }
  save();
}
function next() {
  if (
    step < 3 &&
    !expected().every((v, i) =>
      step === 1 ? w.picks[step].includes(v) : w.picks[step][i] === v,
    )
  )
    return note("ตรวจแผ่นป้ายอีกครั้ง • " + hints[step]);
  if (step === 2 || step === 5) {
    const rows = step === 2 ? w.eq : w.back;
    for (let i = 0; i < p.l; i++) {
      let e = step === 2 ? p.s[i].e : p.inverse[i];
      if (!match(rows[i], e)) {
        e.forEach((v, j) => {
          if (!match([rows[i][j]], [v])) $("e" + i + j).classList.add("bad");
        });
        $("e" + i + 0).scrollIntoView({ block: "center" });
        return note("ลองตรวจแถวที่ " + (i + 1) + " อีกครั้ง");
      }
    }
  }
  if (step === 3) {
    capture();
    if (!w.model.blocks.some((b) => b.value.some((o) => o.type === "bar")))
      return note("วาดบาร์อย่างน้อยหนึ่งแท่งก่อนนะครับ");
    if (!match([w.values.answer], [p.ans]) || w.values.unit !== p.unit)
      return note("ตรวจจำนวนและหน่วยอีกครั้ง");
    let canvas = editor.createExportCanvas(),
      scaled = document.createElement("canvas"),
      r = Math.min(1, 1000 / canvas.width, 650 / canvas.height);
    scaled.width = canvas.width * r;
    scaled.height = canvas.height * r;
    scaled
      .getContext("2d")
      .drawImage(canvas, 0, 0, scaled.width, scaled.height);
    w.image = scaled.toDataURL();
  }
  if (
    step === 4 &&
    (!checks.every((_, i) => w.ticks[2 * i] && w.ticks[2 * i + 1]) ||
      w.names[0] !== user.name ||
      !w.names[1] ||
      w.names[0] === w.names[1])
  )
    return note("ตรวจให้ครบ ลงชื่อผู้ทำตามชื่อเริ่มต้นและชื่อเพื่อนคนละคน");
  if (step === 5) {
    if (
      !match([w.values.estimate], [p.estimate]) ||
      w.values.reason !== "สมเหตุสมผล" ||
      !p.s.every((_, i) => w.choices[i] === "ตรงกัน")
    )
      return note("ตรวจค่าประมาณและผลการเปรียบเทียบให้ครบ");
    w.done = true;
    save();
    overview();
    note("ส่งคำตอบแล้ว • บันทึกในเครื่องนี้");
    return;
  }
  show(step + 1);
  note("ผ่านแล้ว เก่งมาก!");
}

function teacher() {
  app.innerHTML =
    top() +
    '<main class="home"><div class="island">' +
    mascot +
    '</div><div class="box"><h1>ห้องเฉลยครู</h1><label>รหัสครู<input id="pin" type="password" maxlength="9" inputmode="numeric"></label>' +
    btn(
      "เข้าสู่ระบบ",
      async () => {
        const pin = $("pin");
        try {
          let res = await fetch("/api/wat-key", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pin: pin.value }),
          });
          pin.value = "";
          if (!pin.isConnected) return;
          if (res.ok && (await res.json()).valid) return answers();
          note(res.status === 429 ? "ลองใหม่ใน 1 นาที" : "ตรวจรหัสอีกครั้ง");
        } catch {
          note("เชื่อมต่อห้องครูไม่ได้");
        }
      },
      "on",
    ) +
    "</div></main>";
}
function answers() {
  app.innerHTML =
    top() +
    '<main><div class="filters row">' +
    field("query", "", "ค้นหารหัสหรือโจทย์") +
    '<select id="group"><option value="">ทุกชุด</option>' +
    domains
      .flatMap((v, i) =>
        levels.map(
          (a, j) =>
            '<option value="' +
            "ND"[i] +
            (j + 1) +
            '">' +
            v +
            " " +
            a +
            "</option>",
        ),
      )
      .join("") +
    "</select>" +
    btn("พิมพ์", () => window.print()) +
    btn("ล็อก", teacher, "on") +
    '</div><div id="solutions"></div></main>';
  $("query").oninput = $("group").onchange = () => {
    $("solutions").innerHTML = bank
      .filter(
        (x) =>
          x.id.startsWith($("group").value) &&
          (x.id + x.q).includes($("query").value.toUpperCase()),
      )
      .map(
        (x) =>
          '<article class="box"><b>' +
          x.id +
          " • " +
          x.q +
          "</b><p>① หา " +
          x.goal +
          "</p>② " +
          x.facts.join(" · ") +
          "<p>③ ลำดับการคิดและ ④ วิธีทำ</p>" +
          x.s
            .map(
              ({ label, e }) =>
                label +
                "　" +
                e.join(" ") +
                '<div style="display:flex;height:24px;margin:6px 0">' +
                segments(e)
                  .map(
                    (v, i) =>
                      '<span style="text-align:center;flex:' +
                      v +
                      ";background:" +
                      colors[i % 6] +
                      '">' +
                      v +
                      "</span>",
                  )
                  .join("") +
                "</div>",
            )
            .join("") +
          "<p>⑤ ตรวจคำตอบ " +
          x.ans +
          " " +
          x.unit +
          "</p>⑥ ประมาณ " +
          x.estimate +
          " • ย้อนกลับ " +
          x.inverse.map((e) => e.join(" ")).join(" → ") +
          "</article>",
      )
      .join("");
  };
  $("query").oninput();
}
function segments([a, o, b, , v]) {
  return o === "+"
    ? [a, b]
    : o === "−"
      ? [v, b]
      : Array(o === "×" ? a : Number.isInteger(b) && b <= 8 ? b : v).fill(
          o === "×" ? b : Number.isInteger(b) && b <= 8 ? v : b,
        );
}
home();
