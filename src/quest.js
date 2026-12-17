import "./lesson-clock.js";
import { drawingView, settings, mountPencil } from "./pencil.js";
import { paintInk } from "./wat-ink.js";
import { api, member } from "./member.js";
let visitStatus = "";
async function enterLesson() {
  const account = member();
  if (!account?.login || !account.token) return location.replace("/club/#wat");
  app.innerHTML = '<main style="text-align:center;padding:3rem" role="status">กำลังตรวจสอบสมาชิกและเวลาเข้าเรียน…</main>';
  try {
    const current = await api("me");
    if (current.login !== account.login || !!current.staff !== !!account.staff)
      throw Error("สมาชิกไม่ตรงกัน");
    if (!current.staff) {
      const { arrived } = await api("visit");
      if (!arrived || !Number.isFinite(Date.parse(arrived))) throw Error("ไม่มีเวลาเข้าเรียน");
      visitStatus = "✓ เช็กเวลาสำเร็จ " + new Date(arrived).toLocaleTimeString("th-TH", {
        timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit",
      }) + " น.";
    }
  } catch {
    app.innerHTML = '<main style="text-align:center;padding:3rem"><p role="alert">ยังยืนยันสมาชิกหรือเวลาเข้าเรียนไม่ได้</p><button id="retryVisit">ลองอีกครั้ง</button> <button id="loginAgain">เข้าสู่ระบบใหม่</button></main>';
    $("retryVisit").onclick = enterLesson;
    $("loginAgain").onclick = () => { cloud.logout(); location.replace("/club/#wat"); };
    return;
  }
  home();
}
window.addEventListener("pageshow", event => {
  if (event.persisted) location.reload();
});
import * as cloud from "./classroom.js";
import { mascot, react, motionLabel, toggleMotion } from "./reader.js";
import { teacherPage, teacherPDF } from "./quest-key.js";
import { blankPDF } from "./blank-worksheets.js";
import { bank, match, draw, optionsFor, cardAnswers } from "./quest-bank.js";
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
  "เรียงป้ายสิ่งที่ต้องหาจากลำดับแรกไปลำดับสุดท้าย",
  "เขียนประโยคสัญลักษณ์ วาดบาร์ แล้วตอบทีละลำดับ",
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
let user = cloud.session() || {},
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
const key = () =>
  cloud.slot() || "wat.v3." + JSON.stringify([user.name, user.grade]);
function save() {
  try {
    if (w && run?.items?.[index] === w) run.focusItem = index;
    cloud.queue(run);
    cloud.store().setItem(key(), JSON.stringify(run));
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

let sound = localStorage.getItem("wat.sound") !== "off",
  audio;
function placed(i) {
  react("nod");
  const box = document.querySelector('[data-target="' + i + '"]');
  box.classList.add("placed");
  box.scrollIntoView({ block: "nearest" });
  if (!sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    for (const [delay, hz] of [
      [0, 523.25],
      [0.085, 783.99],
    ]) {
      const t = audio.currentTime + delay,
        o = audio.createOscillator(),
        g = audio.createGain();
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + 0.21);
    }
  } catch {}
}
let autoLock;
function renewLock() {
  clearTimeout(autoLock);
  if ($("solutions") || $("classroom"))
    autoLock = setTimeout(teacher, 15 * 60 * 1000);
}
for (const event of ["pointerdown", "keydown"])
  document.addEventListener(event, renewLock);
function top() {
  queueMicrotask(renewLock);
  actions = [];
  queueMicrotask(() => cloud.bind(() => run));
  selected = null;
  focus = null;
  note("");
  if (preview) URL.revokeObjectURL(preview);
  return (
    '<header><a class="brand fram-brand" href="/" title="ไปหน้าวาดบาร์โมเดล"><span class="fram-badge"><img src="/frammath.jpeg" alt="ครูบิว FramMATH"></span>BarBew</a><span class="grow">' +
    esc(user.name) +
    " " +
    esc(user.grade) +
    '</span><a href="/board/" target="_blank" rel="noopener">กระดานคณิตศาสตร์</a>' +
    ' <a href="/club/">สมาชิก</a> ' +
    (visitStatus ? '<strong id="visitStatus" role="status" style="background:#dcfce7;color:#14532d;padding:6px 10px;border-radius:12px">' + esc(visitStatus) + '</strong>' : '') +
    cloud.status() +
    btn(
      sound ? "🔊" : "🔇",
      (el) => {
        sound = !sound;
        localStorage.setItem("wat.sound", sound ? "on" : "off");
        el.textContent = sound ? "🔊" : "🔇";
        el.setAttribute("aria-pressed", String(sound));
      },
      "sound",
      'aria-label="เสียงวางป้าย" aria-pressed="' + sound + '"',
    ) +
    btn(
      motionLabel(),
      toggleMotion,
      "motion",
      'aria-label="เปิดหรือหยุดการเคลื่อนไหวของน้องบาร์บิว"',
    ) +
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

async function leave() {
  try {
    await cloud.flush(run);
  } catch (e) {
    if (!confirm(e.message + " • จะออกโดยไม่เก็บการเปลี่ยนแปลงในแท็บนี้หรือไม่")) return;
  }
  if (cloud.connected() && !confirm("ออกจากระบบบนเครื่องนี้หรือไม่?")) return;
  cloud.logout();
  user = {};
  run = null;
  location.replace("/club/#wat");
}
function sendButton(items) {
  const ready = items.filter((a) => a.done && !a.sent);
  if (!ready.length) return "<strong>✓ ส่งแล้ว</strong>";
  return btn(
    cloud.connected()
      ? "ส่งงานให้ครู • " + ready.length + " ข้อ"
      : "เข้าสู่ระบบก่อนเริ่มเพื่อส่งงาน",
    async (b) => {
      if (!cloud.connected()) {
        home();
        $("cloudBox").scrollIntoView();
        return;
      }
      if (!confirm("ส่งใบงานให้ครู " + ready.length + " ข้อ? เมื่อส่งแล้วจะเก็บฉบับนี้ไว้"))
        return;
      app.inert = true;
      b.disabled = true;
      try {
        await cloud.submit(run, ready);
        save();
        b.textContent = "✓ ส่งแล้ว";
        note("ครูเปิดดูใบงานได้แล้ว");
      } catch (e) {
        alert(e.message);
        b.disabled = false;
      } finally {
        app.inert = false;
      }
    },
    "on",
    "data-send",
  );
}
function home(n = 0, stageChoice = false) {
  stage = n;
  let h = top();
  if (user.name) run = JSON.parse(cloud.store().getItem(key()) || "null");
  for (const item of run?.items || []) {
    if (item.cardVersion === 3) continue;
    const q = problem(item);
    item.picks = item.picks.map((row, k) =>
      row.map((value) => {
        const idx = q.previous[k].indexOf(value);
        return idx >= 0 ? cardAnswers(q, k)[idx] : null;
      }),
    );
    item.options = [];
    item.cardVersion = 3;
    item.units = item.eq.map((_, i) =>
      item.done || item.step > 2 ? q.s[i].unit : "",
    );
    item.reverseUnits = item.back.map((_, i) =>
      item.done ? q.s[q.l - 1 - i].reverseUnit : "",
    );
  }
  let opts = [domains, levels, [3, 5, 7, 10]];
  let body =
    n === 1 && !stageChoice
      ? '<h1>เลือกด่าน</h1><div class="subjectChoices"><a href="/club/#thai"><b>วิเคราะห์การอ่าน</b><span>ภาษาไทย ป.6</span><small>อ่านเรื่อง • จับใจความ • หาเหตุผล</small><strong>เข้าสู่ยอดนักอ่าน →</strong></a>' +
        btn(
          "<b>วิเคราะห์การคิด</b><span>คณิตศาสตร์</span><small>แก้โจทย์ • วาดบาร์ • ตรวจคำตอบ</small><strong>เลือกโจทย์คณิตศาสตร์ →</strong>",
          () => home(1, true),
        ) +
        "</div>" +
        (!cloud.connected() ? "<p>ภาษาไทยใช้บัญชีสมาชิกของโรงเรียน</p>" : "") +
        btn("← ย้อนกลับ", () => home())
      : n === 0
        ? cloud.connected()
          ? "<h1>บัญชีคลาวด์</h1><p>" +
            esc(user.name) +
            " • " +
            esc(user.grade) +
            "</p>" +
            btn("ไปเลือกด่าน", () => home(1), "go") +
            '<p><a href="/club/#books">คลังงาน</a> · <a href="/club/#game">เกาะนักคิด</a> · <a href="/club/#thai-game">เกาะยอดนักอ่าน</a> · <a href="/club/#thai">ยอดนักอ่าน</a></p>' +
            btn("โหลดงานล่าสุดจากคลาวด์", async () => {
              app.inert = true;
              try {
                if (await cloud.latest()) home(1);
              } catch (e) {
                alert(e.message);
              } finally {
                app.inert = false;
              }
            }) +
            btn("ออกจากระบบ", leave) +
            "<p>ย้ายเครื่องโดยเข้าสู่ระบบสมาชิก • ออกจากระบบทุกครั้งเมื่อใช้เครื่องร่วมกัน</p>"
          : "<h1>BarBew Kingdom<br>อาณาจักรนักอ่านและนักคิด</h1><label>ชื่อ–นามสกุล" +
            field("student", user.name, "ชื่อและนามสกุล") +
            "</label><label>ระดับชั้น" +
            field("grade", user.grade, "เช่น ป.5/1", 15) +
            '</label><div class="cloudBox" id="cloudBox">' +
            '<a href="/club/#wat">เข้าสู่ระบบสมาชิก • เช็กเวลาและส่งงาน</a></div><small>ทดลองเล่นโดยไม่บันทึก</small> ' +
            btn(
              "เริ่มเรียน →",
              () => {
                let name = $("student").value.trim(),
                  grade = $("grade").value.trim();
                if (!name || !grade) return note("กรอกชื่อและระดับชั้นก่อนนะครับ");
                user = { name, grade };

                home(1);
              },
              "go",
            ) +
            " " +
            btn("เปลี่ยนผู้เล่น", () => {
              user = {};
              run = null;

              home();
            })
        : "<h1>" +
          ["", "เลือกโจทย์คณิตศาสตร์", "เลือกระดับ", "วันนี้จะทำกี่ข้อดี?"][n] +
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
          btn("← ย้อนกลับ", () => home(n === 1 ? 1 : n - 1, n === 2));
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
async function start(k) {
  if (run && cloud.connected())
    try {
      await cloud.flush(run);
    } catch (e) {
      return alert(e.message);
    }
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
    seen = JSON.parse(cloud.store().getItem(id) || "[]");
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
      cardVersion: 3,
      options: [],
      units: [],
      reverseUnits: [],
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
  cloud.store().setItem(id, JSON.stringify(seen));
  save();
  overview();
}
const problem = (a) => bank.find((x) => x.id === a.id);
function reached() {
  return w.done ? 6 : (w.passed ?? w.step);
}
function openItem(i) {
  index = i;
  w = run.items[i];
  p = problem(w);
  w.partIndex ??= 0;
  w.passed = reached();
  if (w.done || w.onMap) journey();
  else show(w.step);
}
function journey(celebrate = false) {
  const progress = reached(),
    complete = progress === 6;
  w.onMap = true;
  w.passed = progress;
  w.step = Math.min(progress, 5);
  save();
  const h = top();
  const points = [
    [670, 462],
    [430, 485],
    [201, 427],
    [202, 255],
    [444, 260],
    [688, 210],
  ];
  const track =
    "M670 462 Q550 421 430 485 T201 427 C75 423 80 282 202 255 S350 294 444 260 S567 184 688 210";
  const path =
    '<svg class="route" aria-hidden="true" viewBox="0 0 900 640">' +
    [
      ["#ac6a35", 42],
      ["#ffe89f", 35],
      ["#fffbed", 10],
    ]
      .map(
        ([color, width], i) =>
          '<path d="' +
          track +
          '" fill="none" stroke="' +
          color +
          '" stroke-width="' +
          width +
          '" stroke-linecap="round" ' +
          (i === 2 ? 'stroke-dasharray="6 23"' : "") +
          "/>",
      )
      .join("") +
    "</svg>";
  const nodes = points
    .map(([x, y], i) => {
      const status =
        i < progress ? "passed" : i === progress ? "current" : "locked";
      const caption =
        i < progress ? "ผ่านแล้ว" : i === progress ? "ทำต่อ" : "ยังไม่เปิด";
      const attr =
        'style="left:' +
        x / 9 +
        "%;top:" +
        y / 6.4 +
        '%" aria-label="ขั้นที่ ' +
        (i + 1) +
        " " +
        titles[i] +
        " " +
        caption +
        '" ' +
        (i > progress
          ? "disabled"
          : i === progress
            ? 'aria-current="step"'
            : "");
      return btn(
        '<span class="medal">' +
          (i + 1) +
          '</span><span class="place">' +
          titles[i] +
          "</span>" +
          (i < progress
            ? '<span class="stars">★★★</span>'
            : i > progress
              ? '<span class="lock">🔒</span>'
              : '<span class="pointer">▼</span>'),
        () => show(i),
        "station " + status,
        attr,
      );
    })
    .join("");
  const nextIndex = run.items.findIndex((a, i) => !a.done && i > index);
  const other = nextIndex < 0 ? run.items.findIndex((a) => !a.done) : nextIndex;
  const heading = complete
    ? "พิชิตครบ 6 ขั้นแล้ว!"
    : celebrate
      ? "ผ่านขั้นที่ " + progress + " แล้ว!"
      : "แผนที่การผจญภัย";
  const action = complete
    ? btn("ดาวน์โหลด PDF ข้อนี้", () => download([w]), "go", 'id="map-pdf"') +
      (other < 0
        ? btn("ดาวน์โหลด PDF ทั้งชุด", () => download(run.items), "on")
        : btn("ทำข้อที่ " + (other + 1) + " ต่อ →", () => openItem(other), "on"))
    : btn(
        "ขั้นที่ " + (progress + 1) + " • " + titles[progress] + " →",
        () => show(progress),
        "go",
      );
  app.innerHTML =
    h +
    '<main class="adventure"><div class="atlas"><div class="isle">' +
    path +
    nodes +
    "</div></div>" +
    '<section class="checkpoint"><div class="ribbon">แผนที่ผจญภัย • ข้อ ' +
    (index + 1) +
    " / " +
    run.items.length +
    "</div>" +
    mascot +
    '<h2 tabindex="-1">' +
    heading +
    '</h2><div class="meters" aria-label="ผ่านแล้ว ' +
    progress +
    ' ขั้น">' +
    titles
      .map((_, i) => '<i class="' + (i < progress ? "filled" : "") + '"></i>')
      .join("") +
    "</div>" +
    "<p>" +
    (complete
      ? "บันทึกคำตอบในเครื่องนี้แล้ว เลือกดาวน์โหลดใบงานเพื่อส่งครูได้เลย"
      : prompts[progress]) +
    "</p>" +
    action +
    (complete ? sendButton([w]) : "") +
    btn("กลับหน้ารวมข้อ", overview, "", 'id="map-overview"') +
    "</section></main>";
  if (celebrate) react("cheer");
  document.querySelector(".checkpoint h2").focus({ preventScroll: true });
}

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
          openItem(i);
        }),
      )
      .join("") +
    '</div><div class="row">' +
    (done.length
      ? btn("ดาวน์โหลด PDF • " + done.length + " ข้อ", () => download(done), "go")
      : "") +
    (done.length ? sendButton(done) : "") +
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
const expected = () => cardAnswers(p, step);
function invalidate() {
  w.passed = Math.min(reached(), step);
  if (step < 5) {
    w.done = false;
    w.ticks = [];
    w.names = [user.name, ""];
    w.back = [];
    w.reverseUnits = [];
    w.values.estimate = "";
    w.values.reason = "";
    w.choices = [];
  }
  if (step === 5) w.done = false;
  save();
}
function cards() {
  const correct = expected();
  const a = w.picks[step];
  w.options[step] ??= optionsFor(p, step);
  function put(i, v) {
    if (v && a.includes(v)) return;
    a[i] = v || null;
    invalidate();
    show(step);
    if (v) placed(i);
  }
  return (
    '<div class="row">' +
    correct
      .map((_, i) =>
        btn(
          i + 1 + " · " + (a[i] ? a[i] + " ×" : "วางป้ายที่นี่"),
          () => put(i, selected),
          a[i] ? "slot occupied" : "slot",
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
  if (!back) {
    v[i][3] = "=";
    v[i][4] = "?";
  }
  return (
    '<div class="eq">' +
    ["จำนวนแรก", "เครื่องหมาย", "จำนวนถัดไป", "เท่ากับ", "ผลลัพธ์"]
      .map((t, j) =>
        !back && j >= 3
          ? '<input readonly tabindex="-1" class="fixedEq" id="e' +
            i +
            j +
            '" aria-label="' +
            (j === 3 ? "เท่ากับ" : "จำนวนที่ต้องหา") +
            '" value="' +
            v[i][j] +
            '">'
          : field(
              "e" + i + j,
              v[i][j],
              ["จำนวน", "+ − × ÷", "จำนวน", "=", "คำตอบ"][j],
              j % 2 ? 1 : 10,
            ),
      )
      .join("") +
    field("unitRow" + i, (back ? w.reverseUnits : w.units)[i], "หน่วย", 18) +
    "</div>"
  );
}
function keypad() {
  return (
    '<div class="row tools">' +
    [...(step === 3 ? "1234567890.+−×÷" : "1234567890.+−×÷="), "⌫"]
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
const part = () =>
  w.partIndex === p.l - 1
    ? w
    : (w.parts[w.partIndex] ??= { ink: [], values: {} });
function turnPart(i) {
  capture();
  w.partIndex = i;
  show(3);
  app.querySelector("main").scrollTop = 0;
}
function work() {
  w.parts ??= [];
  if (!w.units) w.units = [];
  const i = w.partIndex,
    a = part();
  return (
    '<div class="workProgress">' +
    p.s
      .map((x, j) =>
        btn(
          (j < i ? "✓ " : "") + (j + 1) + " " + esc(w.picks[2][j]),
          () => turnPart(j),
          j === i ? "on" : "",
          j > i ? "disabled" : "",
        ),
      )
      .join("") +
    "</div><h3>ลำดับที่ " +
    (i + 1) +
    " จาก " +
    p.l +
    " • " +
    esc(w.picks[2][i]) +
    "</h3>" +
    (i
      ? "<p>คำตอบก่อนหน้า " +
        esc(w.parts[i - 1].values.answer) +
        " " +
        esc(w.parts[i - 1].values.unit) +
        "</p>"
      : "") +
    "<h3>ประโยคสัญลักษณ์</h3>" +
    equation(i) +
    keypad() +
    "<p>ข้อมูลจากโจทย์ • " +
    esc(w.picks[1].join(" · ")) +
    "</p>" +
    '<div class="row tools">' +
    [
      ...w.picks[1],
      ...(i
        ? [w.parts[i - 1].values.answer + " " + w.parts[i - 1].values.unit]
        : []),
    ]
      .map((v) =>
        btn(esc(v), () => {
          editor.setPendingSymbol(v);
          editor.setTool("symbol");
          note("แตะตำแหน่งวางข้อความบนบาร์");
        }),
      )
      .join("") +
    '</div><h3>บาร์โมเดล</h3><div id="pencilSettings"></div><div class="row tools">' +
    [
      ["วาดบาร์", "bar"],
      ["ปากกา", "ink"],
      ["ยางลบ", "rubber"],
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
          `data-writing-tool="${t}"`,
        ),
      )
      .join("") +
    [
      ["ฟ้า", "#60b9ef"],
      ["เขียว", "#159b81"],
      ["ส้ม", "#ed8836"],
      ["ม่วง", "#9363d7"],
    ]
      .map(([name, color], i) =>
        btn(
          "✓",
          (b) => {
            document
              .querySelectorAll(".barColor")
              .forEach((el) =>
                el.setAttribute("aria-pressed", String(el === b)),
              );
            editor.setColor(color);
            capture();
          },
          "barColor",
          'aria-label="สีบาร์' +
            name +
            '" aria-pressed="' +
            !i +
            '" style="--paint:' +
            color +
            '"',
        ),
      )
      .join("") +
    [..."+−×÷=?"]
      .map((symbol) =>
        btn(
          symbol,
          (b) => {
            editor.setPendingSymbol(symbol);
            editor.setTool("symbol");
            document
              .querySelectorAll(".tool")
              .forEach((el) => el.classList.toggle("on", el === b));
            note("แตะกระดานเพื่อวาง " + symbol);
          },
          "tool mathStamp",
        ),
      )
      .join("") +
    btn("ย้อนกลับ", () => {
      editor.undo();
      capture();
    }, "", 'id="modelUndo"') +
    btn("คัดลอก · Ctrl+C", copyObject, "", 'title="Ctrl+C"') +
    btn("วาง · Ctrl+V", pasteObject, "", 'title="Ctrl+V"') +
    btn("ลบ", () => {
      editor.deleteSelected();
      capture();
    }) +
    '<div class="workZoom">' +
    btn("−", () => editor.zoomBy(-0.1), "", 'aria-label="ย่อบาร์"') +
    '<span id="workScale">100%</span>' +
    btn("+", () => editor.zoomBy(0.1), "", 'aria-label="ขยายบาร์"') +
    '</div>' +
    btn("เต็มพื้นที่", () => {
      $("grid").classList.toggle("grid");
      $("coach").hidden = !$("coach").hidden;
    }) +
    '</div><div id="draw"></div>' +
    '<h3>กระดาษทด · เขียนแสดงวิธีทำ</h3><div id="padSettings"></div><div class="row tools"><input type="color" id="pen" value="#193460" aria-label="สีปากกา">' +
    btn("ปากกา", () => padTool(false), "on", 'id="padPen" aria-pressed="true"') +
    btn("ยางลบ", () => padTool(true), "", 'id="eraser" aria-pressed="false"') +
    btn("ย้อนกลับ", () => {
      part().ink.pop();
      paint();
      invalidate();
    }, "", 'id="padUndo"') +
    btn("ล้าง", () => {
      if (confirm("ล้างลายมือทั้งหมด?")) {
        part().ink = [];
        paint();
        invalidate();
      }
    }) +
    btn(
      "ขยาย / ย่อ",
      () =>
        ($("padView").style.width =
          $("padView").style.width === "65%" ? "100%" : "65%"),
    ) +
    '</div><div id="padView"><canvas id="pad" width="1200" height="480"></canvas></div><div class="row">ตอบ ' +
    field("answer", a.values.answer, "จำนวน", 12) +
    field("unit", a.values.unit ?? w.units[i], "หน่วย", 18) +
    "</div>"
  );
}
function copyObject() {
  note(
    editor.copySelected()
      ? "คัดลอกรูปแล้ว • กด Ctrl+V เพื่อวาง"
      : "ใช้เครื่องมือย้ายแล้วเลือกรูปก่อน",
  );
}
function pasteObject() {
  if (!editor.pasteClipboard()) return note("เลือกรูปแล้วคัดลอกก่อนนะครับ");
  capture();
  note("วางรูปแล้ว");
}
document.addEventListener("keydown", (e) => {
  if (
    !$("draw") ||
    !(e.ctrlKey || e.metaKey) ||
    e.altKey ||
    e.shiftKey ||
    e.target.closest?.("input,textarea,select,[contenteditable]")
  )
    return;
  if (!["KeyC", "KeyV"].includes(e.code)) return;
  e.preventDefault();
  if (e.code === "KeyC") copyObject();
  else pasteObject();
});
function capture() {
  if (!$("draw") || step !== 3) return;
  let snap = editor.snapshot();
  if (JSON.stringify(snap) !== JSON.stringify(part().model)) {
    part().model = snap;
    delete part().image;
    invalidate();
  }
}
function syncWork() {
  if (!run || !cloud.connected()) return;
  capture();
  cloud.flush(run).catch(() => {
    if ($("cloudStatus")) $("cloudStatus").textContent = "⚠ ยังไม่บันทึก · แตะเพื่อลองใหม่";
  });
}
window.addEventListener("online", syncWork);
document.addEventListener("visibilitychange", () => { if (document.hidden) syncWork(); });

function padTool(erase) {
  for (const button of [$("padPen"), $("eraser")]) {
    const chosen = (button.id === "eraser") === erase;
    button.classList.toggle("on", chosen);
    button.setAttribute("aria-pressed", String(chosen));
  }
}
function paint() {
  paintInk($("pad").getContext("2d"), part().ink);
}
function mount() {
  mountPencil($("pencilSettings"));
  mountPencil($("padSettings"), "pad");
  $("draw").append(root);
  editor ??= createPageBuilder(root, () => {
    if ($("workScale") && editor) $("workScale").textContent = Math.round(editor.scale * 100) + "%";
  });
  editor.restore(part().model);
  editor.setTool("bar");
  editor.setColor("#60b9ef");
  // The drawing editor commits the shape on window.pointerup, after bubbling
  // through root. A microtask here can still see the previous drawing.
  root.onpointerup = () => setTimeout(capture, 0);
  root.onlostpointercapture = () => setTimeout(capture, 0);
  root.onkeyup = capture;
  root.onfocusout = () => queueMicrotask(capture);
  const pad = $("pad");
  const view = drawingView(pad, $("padView"));
  paint();
  let line, active;
  pad.onpointerdown = (e) => {
    if (e.button !== 0 || line) return;
    active = e.pointerId;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    line = [$("eraser").classList.contains("on") ? null : $("pen").value];
    part().ink.push(line);
    pad.onpointermove(e);
  };
  pad.onpointermove = (e) => {
    if (!line || active !== e.pointerId) return;
    const rect = pad.getBoundingClientRect();
    for (const sample of [...(e.getCoalescedEvents?.() || []), e]) {
      const x = Math.round(((sample.clientX - rect.left) / view.scale - pad.clientLeft) * 1200 / pad.clientWidth);
      const y = Math.round(((sample.clientY - rect.top) / view.scale - pad.clientTop) * 480 / pad.clientHeight);
      if (line.length === 1) line.push([x, y, line[0] ? settings.pen : settings.rubber]);
      else if (line.at(-1)[0] !== x || line.at(-1)[1] !== y) line.push([x,y]);
    }
    paint();
  };
  pad.onpointerup = pad.onlostpointercapture = pad.onpointercancel = (e) => {
    if (active !== e.pointerId) return;
    if (e.type === "pointercancel") {
      part().ink.pop();
      line = active = null;
      paint();
      return;
    }
    if (e.type === "pointerup") pad.onpointermove(e);
    active = null;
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
          p.s[p.l - i - 1].reverseUnit +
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
  w.onMap = false;
  step = w.step = n;
  if (n === 3) w.partIndex ??= 0;
  let h =
    top() +
    "<nav>" +
    titles
      .map((t, i) =>
        btn(
          i + 1 + " " + t,
          () => (i <= reached() ? show(i) : note("ทำขั้นปัจจุบันให้ครบก่อนนะครับ")),
          step === i ? "on" : "",
        ),
      )
      .join("") +
    '</nav><div class="story"><span>' +
    p.id +
    "</span> " +
    p.q +
    "</div>";
  let content =
    n < 3 ? cards() : n === 3 ? work() : n === 4 ? review() : conclusion();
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
    btn("ขอคำใบ้", () => {
      react("think");
      note(hints[n]);
    }) +
    "</aside></div></main><footer>" +
    btn("ทุกข้อ", overview) +
    btn("แผนที่", () => journey()) +
    (n
      ? btn("← กลับ", () =>
          n === 3 && w.partIndex ? turnPart(w.partIndex - 1) : show(n - 1),
        )
      : "") +
    '<span class="grow"></span>' +
    (w.done ? btn("PDF", () => download([w])) : "") +
    btn(
      n === 5
        ? "ส่งคำตอบ ✓"
        : n === 3 && w.partIndex < p.l - 1
          ? "ตรวจและไปลำดับถัดไป →"
          : "ตรวจและไปต่อ →",
      next,
      "go",
    ) +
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
        if (id === "unit") {
          w.units[w.partIndex] = e.target.value.trim();
          $("unitRow" + w.partIndex).value = e.target.value;
        }
        (n === 3 ? part() : w).values[id] = e.target.value.trim();
        invalidate();
      };
  if (n === 3 || n === 5)
    p.s.forEach((x, i) => {
      const unit = $("unitRow" + i);
      if (!unit) return;
      unit.setAttribute("aria-label", "หน่วยแถวที่ " + (i + 1));
      unit.onfocus = () => (focus = null);
      unit.oninput = () => {
        note("");
        (n === 3 ? w.units : w.reverseUnits)[i] = unit.value.trim();
        if (n === 3) {
          $("unit").value = unit.value;
          part().values.unit = unit.value.trim();
        }
        unit.classList.remove("bad");
        invalidate();
      };
      for (let j = 0; j < 5; j++) {
        let el = $("e" + i + j);
        if (el.readOnly) {
          el.onfocus = () => (focus = null);
          continue;
        }
        el.onfocus = () => (focus = el);
        el.oninput = () => {
          (n === 3 ? w.eq : w.back)[i][j] = el.value.trim();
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
      }).catch(() => {
        if (frame.isConnected) note("สร้างตัวอย่างไม่ได้ กรุณากดเปิด PDF ตรวจทานอีกครั้ง");
    });
    document.querySelectorAll("input[type=checkbox]").forEach(
      (b, i) =>
        (b.onchange = () => {
          w.ticks[i] = b.checked;
          w.done = false;
          w.passed = 4;
          save();
        }),
    );
    ["self", "peer"].forEach(
      (id, i) =>
        ($(id).oninput = (e) => {
          w.names[i] = e.target.value.trim();
          w.done = false;
          w.passed = 4;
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
  if (step === 2) w.partIndex = 0;
  if (step === 3 || step === 5) {
    const rows = step === 3 ? w.eq : w.back;
    for (let i = 0; i < p.l; i++) {
      if (step === 3 && i !== w.partIndex) continue;
      let e = step === 3 ? [...p.s[i].e.slice(0, 4), "?"] : p.inverse[i];
      const need = step === 3 ? p.s[i].unit : p.s[p.l - 1 - i].reverseUnit;
      if ((step === 3 ? w.units : w.reverseUnits)[i] !== need) {
        const box = $("unitRow" + i);
        box.classList.add("bad");
        box.focus();
        box.scrollIntoView({ block: "center" });
        return note("ตรวจหน่วยของคำตอบแถวที่ " + (i + 1) + " อีกครั้ง");
      }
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
    if (!part().model.blocks.some((b) => b.value.some((o) => o.type === "bar")))
      return note("วาดบาร์อย่างน้อยหนึ่งแท่งก่อนนะครับ");
    const current = part(),
      expectedRow = p.s[w.partIndex];
    if (
      !match([current.values.answer], [expectedRow.e[4]]) ||
      current.values.unit !== expectedRow.unit
    )
      return note("ตรวจจำนวนและหน่วยอีกครั้ง");
    let canvas = editor.createExportCanvas(),
      scaled = document.createElement("canvas"),
      r = Math.min(1, 1000 / canvas.width, 650 / canvas.height);
    scaled.width = canvas.width * r;
    scaled.height = canvas.height * r;
    scaled
      .getContext("2d")
      .drawImage(canvas, 0, 0, scaled.width, scaled.height);
    current.image = scaled.toDataURL();
    if (w.partIndex < p.l - 1) return turnPart(w.partIndex + 1);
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
    journey(true);
    return;
  }
  w.passed = Math.max(reached(), step + 1);
  journey(true);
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
          const credential = pin.value;
          let res = await fetch("/api/wat-key", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pin: pin.value }),
          });
          pin.value = "";
          if (!pin.isConnected) return;
          if (res.ok && (await res.json()).valid) return answers(credential);
          note(res.status === 429 ? "ลองใหม่ใน 1 นาที" : "ตรวจรหัสอีกครั้ง");
        } catch {
          note("เชื่อมต่อห้องครูไม่ได้");
        }
      },
      "on",
    ) +
    "</div></main>";
}
function answers(credential) {
  let visible = [],
    busy = false;
  app.innerHTML =
    top() +
    '<main class="keys"><div class="filters row"><a href="/club/#admin">จัดการสมาชิกและข้อสอบ</a>' +
    field("query", "", "ค้นหารหัสหรือโจทย์") +
    '<select id="group" aria-label="ชุดโจทย์"><option value="">ทุกชุด</option>' +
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
    btn("PDF", () => exportKeys(visible), "go", 'id="batch"') +
    btn("ใบงานนักเรียน", () => exportKeys(visible, true), "blankPdf", 'id="blankBatch"') +
    btn(
      "ผลงานนักเรียน",
      () => {
        app.innerHTML =
          top() +
          '<main class="keys"><div class="row">' +
          btn("กลับหน้าเฉลย", () => answers(credential)) +
          btn("ล็อก", teacher, "on") +
          '</div><div id="classroom"></div></main>';
        cloud.classroom($("classroom"), credential);
      },
      "on",
    ) +
    btn("ล็อก", teacher, "on") +
    '</div><div id="keyStatus" role="status"></div><div id="solutions"></div></main>';
  const host = $("solutions"),
    status = $("keyStatus");
  async function exportKeys(items, blank = false) {
    if (!items.length || busy) return;
    busy = true;
    const name =
      items.length === 1 ? items[0].id : items[0].id + "_" + items.at(-1).id;
    const kind = blank ? "ใบงานนักเรียน (ไม่มีเฉลย)" : "เฉลยครู";
    status.textContent = "กำลังจัดหน้า" + kind + "…";
    const controls = app.querySelectorAll(".keys .filters input, .keys .filters select, #batch, #blankBatch, [data-download], [data-blank]");
    controls.forEach(el => el.disabled = true);
    try {
      const bytes = blank ? await blankPDF(items) : await teacherPDF(items, (n) => {
        if (!host.isConnected) throw Error("locked");
        status.textContent = "กำลังจัดหน้า " + n + " / " + items.length;
      });
      if (!host.isConnected) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([bytes], { type: "application/pdf" }),
      );
      a.download = (blank ? "BarBew_student_" : "BarBew_teacher_") + name + ".pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      status.textContent = "สร้าง PDF " + kind + " แล้ว " + items.length + " หน้า";
    } catch (error) {
      if (host.isConnected)
        status.textContent = "สร้างไฟล์ไม่ได้ กรุณาลองอีกครั้งหรือเลือกชุดเล็กลง";
    } finally {
      busy = false;
      controls.forEach(el => el.disabled = false);
    }
  }
  function toggle(article, open) {
    const preview = article.querySelector(".key-page"),
      control = article.querySelector("[data-view]");
    const oldPage = preview.querySelector("canvas");
    if (oldPage) oldPage.width = oldPage.height = 1;
    preview.replaceChildren();
    control.setAttribute("aria-expanded", String(open));
    control.textContent = open ? "ย่อเฉลย" : "ดูเฉลย";
    if (open)
      preview.append(teacherPage(bank.find((p) => p.id === article.id)));
  }
  host.onclick = (e) => {
    const article = e.target.closest("article");
    if (!article) return;
    if (e.target.closest("[data-download]"))
      exportKeys([bank.find((p) => p.id === article.id)]);
    if (e.target.closest("[data-blank]"))
      exportKeys([bank.find((p) => p.id === article.id)], true);
    if (e.target.closest("[data-view]"))
      toggle(article, !article.querySelector("canvas"));
  };
  $("query").oninput = $("group").onchange = () => {
    for (const page of host.querySelectorAll(".key-page canvas"))
      page.width = page.height = 1;
    visible = bank.filter(
      (p) =>
        p.id.startsWith($("group").value) &&
        (p.id + p.q).includes($("query").value.trim().toUpperCase()),
    );
    $("batch").textContent = "PDF เฉลยครู • " + visible.length + " ข้อ";
    $("blankBatch").textContent = "PDF ใบงานนักเรียน • " + visible.length + " ข้อ";
    $("blankBatch").disabled = !visible.length;
    $("batch").disabled = !visible.length;
    if (!busy)
      status.textContent = visible.length
        ? "ใบงานนักเรียนไม่มีเฉลย • A4 ข้อละ 1 หน้า • เลือกชุดหรือค้นหาเพื่อดาวน์โหลดเฉพาะข้อที่แสดง"
        : "ไม่พบโจทย์";
    host.innerHTML = visible
      .map(
        (p) =>
          '<article class="box" id="' +
          p.id +
          '"><div class="row"><b>' +
          p.id +
          " • " +
          (p.d ? "ทศนิยม" : "จำนวนนับ") +
          " " +
          p.l +
          ' ขั้นตอน</b><span class="grow"></span><button data-view aria-expanded="false">ดูเฉลย</button><button class="go" data-download>PDF เฉลยครู</button><button class="blankPdf" data-blank>PDF ใบงานนักเรียน</button></div><p>' +
          esc(p.q) +
          '</p><div class="key-page"></div></article>',
      )
      .join("");
    if (visible.length) toggle(host.firstElementChild, true);
  };
  $("query").oninput();
}
enterLesson();

document.addEventListener("click", async (e) => {
  const a = e.target.closest('a[href^="/"]');
  if (!a || !cloud.connected() || !run) return;
  e.preventDefault();
  try {
    await cloud.flush(run);
    location.href = a.href;
  } catch (err) {
    alert(err.message);
  }
});
