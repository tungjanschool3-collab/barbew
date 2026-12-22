import { showSolutions } from "./wat-solutions.js";
import { starCount, attemptStars, readingProgress } from "./island-report.js";
import "./club.css";
import bear from "./reader.svg";
import {
  member,
  clearSession,
  api,
  esc as E,
  signIn,
  allBooks,
  csvFile,
  parseCSV,
  download,
} from "./member.js";
import { missions, levels, stories, task, steps, rubric } from "./thai.js";
import { bank } from "./quest-bank.js";
import { pdf } from "./quest-paper.js";
import { PDFDocument } from "pdf-lib";
import { readingPDF } from "./reading-pdf.js";
const $ = (id) => document.getElementById(id),
  hub = $("hub"),
  modal = $("modal"),
  time = (v) => new Date(v).toLocaleString("th-TH");
let me = member(),
  admin,
  timeout,
  lock,
  actions = [],
  busy = false,
  dirty = false,
  leaving = null;
const staff = () => !!(admin || me?.staff),
  call = (op, arg) => api(op, arg, admin);
const tone = () => {
  if (localStorage.getItem("wat.sound") === "off") return;
  try {
    const c = new AudioContext(),
      o = c.createOscillator(),
      g = c.createGain();
    o.frequency.value = 700;
    g.gain.setValueAtTime(0.06, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.19);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.2);
    o.onended = () => c.close();
  } catch {}
};
function notify(s) {
  clearTimeout(timeout);
  $("toast").textContent = s;
  timeout = setTimeout(() => ($("toast").textContent = ""), 4500);
}
function fail(e) {
  if (modal.open) alert(e.message);
  else notify(e.message);
}
const btn = (label, fn, c = "", extra = "") =>
  '<button type="button" class="' +
  c +
  '" data-action="' +
  (actions.push(fn) - 1) +
  '" ' +
  extra +
  ">" +
  E(label) +
  "</button>";
const link = (label, url, c = "") =>
  '<a class="btn ' + c + '" href="' + E(url) + '">' + E(label) + "</a>";
const input = (id, label, value = "", type = "text", extra = "") =>
  "<label>" +
  E(label) +
  '<input id="' +
  id +
  '" type="' +
  type +
  '" value="' +
  E(value) +
  '" ' +
  extra +
  "></label>";
const val = (id) => $(id).value.trim();
const area = (id, label, v = "", max = 3000) =>
  "<label>" +
  E(label) +
  '<textarea id="' +
  id +
  '" maxlength="' +
  max +
  '">' +
  E(v) +
  "</textarea></label>";
const select = (id, label, options, active = "") =>
  "<label>" +
  E(label) +
  '<select id="' +
  id +
  '">' +
  options
    .map(
      ([k, v]) =>
        '<option value="' +
        E(k) +
        '" ' +
        (String(active) === String(k) ? "selected" : "") +
        ">" +
        E(v) +
        "</option>",
    )
    .join("") +
  "</select></label>";
const wrap = (s, c = "panel") =>
  '<section class="' + c + '">' + s + "</section>";
const row = (s) => '<div class="actions">' + s + "</div>";
const hero = (title, desc) =>
  wrap(
    "<div><small>BARBEW • ห้องเรียนของเรา</small><h1>" +
      E(title) +
      "</h1><p>" +
      E(desc) +
      '</p></div><img alt="หมีนักอ่าน" src="' +
      bear +
      '">',
    "hero",
  );
function pop(s) {
  modal.innerHTML = s + row(btn("ปิด", () => modal.close()));
  if (!modal.open) modal.showModal();
}
modal.onclose = () => {
  modal.innerHTML = "";
};
function renew() {
  clearTimeout(lock);
  if (staff())
    lock = setTimeout(() => {
      clearSession();
      location.replace("/club/");
    }, 900000);
}
for (const event of ["pointerdown", "keydown"])
  document.addEventListener(event, renew);
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b || busy) return;
  const f = actions[+b.dataset.action];
  if (!f) return;
  try {
    busy = true;
    b.disabled = true;
    await f(b);
  } catch (err) {
    fail(err);
  } finally {
    busy = false;
    if (b.isConnected) b.disabled = false;
  }
});
const logout = () => {
  if (dirty && !confirm("ยังไม่ได้บันทึก ต้องการออกหรือไม่")) return;
  dirty = false;
  clearSession();
  location.replace("/club/");
};
function page() {
  stopReport?.();
  stopReport = null;
  actions = [];
  renew();
  leaving = null;
  $("nav").innerHTML =
    (me || admin ? btn("หน้าสมาชิก", dashboard) + btn("คลังงาน", library) : "") +
    link("บาร์เกมโชว์","/team-game/") + link("BarBew", "/") +
    link("น้องนักอ่าน", "/wat/") +
    (me || admin ? btn("ออกจากระบบ", logout, "warn") : "");
  hub.innerHTML = "";
  window.scrollTo(0, 0);
}
function auth(mode = "signin") {
  page();
  const signup = mode === "signup",
    activate = mode === "activate",
    master = mode === "admin",
    reading = location.hash === "#thai" && mode === "signin";
  hub.innerHTML =
    hero(
      reading ? "ยอดนักอ่าน • ภาษาไทย ป.6" : master ? "ผู้ดูแลระบบ" : "สมาชิก BarBew",
      location.hash === "#wat" ? "เข้าสู่ระบบสมาชิกก่อนเข้าเรียน WAT ระบบจะเช็กเวลาให้อัตโนมัติ" : reading ? "ฝึกอ่านให้เหตุผลและสรุปใจความสำคัญได้ทันที หรือเข้าสู่ระบบเพื่อเก็บงานและส่งครู" : "ใช้บัญชีเดียวกันทั้งห้องวาดบาร์และน้องนักอ่าน",
    ) +
    (reading ? wrap(
      "<h2>ฝึกอ่านฟรี ไม่ต้องสมัครสมาชิก</h2><p>เลือกได้ 60 เรื่อง ครบ 6 ขั้น ดาวน์โหลด PDF ได้ก่อนออกจากหน้า ระบบไม่เก็บงานข้ามครั้ง</p>" +
      btn("เริ่มอ่านโดยไม่เข้าสู่ระบบ", () => thaiList({ guest: true }), "primary", 'id="guestThai"')
    ) : "") +
    '<div class="pair">' +
    wrap(
      "<h2>" +
        (signup ? "สมัครสมาชิกนักเรียน" : master ? "ยืนยันรหัสผู้ดูแล" : activate ? "เปิดใช้บัตรจากครู" : "เข้าสู่ระบบ") +
        '</h2><form id="loginForm">' +
        (master
          ? input(
              "adminPin",
              "รหัสครูผู้ดูแล",
              "",
              "password",
              'inputmode="numeric" required maxlength="9"',
            )
          : (signup ?
              input("studentName","ชื่อ–นามสกุล","","text",'required maxlength="50" autocomplete="name"') +
              '<div class="student-fields">' +
              input("studentRoom","ชั้น / ห้อง","","text",'required maxlength="15" placeholder="เช่น ป.6/1"') +
              input("studentSeat","เลขที่","","text",'required inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3"') + '</div>' : "") +
            input(
              "login",
              signup ? "รหัสนักเรียน" : "รหัสนักเรียน / รหัสสมาชิก",
              "",
              "text",
              signup ? 'required autocomplete="username" minlength="3" maxlength="32" placeholder="ใช้เข้าสู่ระบบครั้งถัดไป"' : 'required autocomplete="username"',
            ) +
            (signup ? input("studentSchool","โรงเรียน","","text",'required maxlength="100" autocomplete="organization"') : "") +
            (activate
              ? input(
                  "activation",
                  "รหัสเปิดใช้ครั้งเดียวจากครู",
                  "",
                  "password",
                  'required autocomplete="off"',
                )
              : "") +
            input(
              "password",
              activate || signup ? "ตั้งรหัสผ่านอย่างน้อย 8 ตัว" : "รหัสผ่าน",
              "",
              "password",
              'required minlength="8" maxlength="120" autocomplete="' + (signup || activate ? "new-password" : "current-password") + '"',
            ) +
            (activate
              ? input("again", "ยืนยันรหัสผ่าน", "", "password", "required")
              : "")) +
        '<p id="loginError" role="alert"></p><button class="primary" id="go">' +
        (signup ? "สมัครและเข้าสู่ระบบ" : activate ? "เปิดใช้และเข้าสู่ระบบ" : "เข้าสู่ระบบ") +
        "</button></form>" +
        (activate || master || signup ? row(btn("กลับไปเข้าสู่ระบบ", () => auth())) :
          '<div id="joinArea" hidden>' + row(btn("สมัครสมาชิกนักเรียน", () => auth("signup"),"primary",'id="joinStudent"')) + '</div>'),
    ) +
    wrap(
      '<span class="fram-emblem fram-greeting"><img src="/fram-teacher.jpeg" alt="ครูบิว FramMATH"></span>' +
        (signup ? "<h2>เริ่มเรียนได้ทันที</h2><p>ใช้รหัสนักเรียนและรหัสผ่านที่ตั้งเองเพื่อกลับมาดูงานของคุณ ไม่ต้องใช้อีเมลหรือรหัสเปิดใช้</p>" :
        "<h2>บัญชีของโรงเรียน</h2><p>ใช้บัญชีเดิมเพื่อดูงานที่บันทึกไว้ หากลืมรหัสผ่านให้ติดต่อครู เมื่อใช้เครื่องร่วมกันอย่าลืมออกจากระบบ</p>" +
        '<details><summary>ช่วยเหลือบัญชีเดิม</summary>' + row(btn("ใช้บัตรเปิดบัญชีหรือกู้บัญชีเดิม", () => auth("activate"))) + '</details>') +
        row(btn("Admin • จัดการระบบ", () => auth("admin"))) +
        row(link("ทดลองวาดบาร์", "/")) +
        "<small>การทดลองไม่เก็บงานหลังปิดหน้า</small>",
    ) +
    "</div>";
  if (!master && !activate) {
    const field = $("password"), label = field.parentElement;
    const wrap = document.createElement("div");
    wrap.className = "passwordField";
    label.htmlFor = field.id;
    label.after(wrap);
    const eye = document.createElement("button");
    eye.type = "button";
    eye.setAttribute("aria-controls", field.id);
    eye.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3L21 21"/></svg>';
    wrap.append(field, eye);
    const visibility = show => {
      field.type = show ? "text" : "password";
      eye.title = show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน";
      eye.setAttribute("aria-label", eye.title);
      eye.classList.toggle("visible", show);
    };
    visibility(false);
    eye.onclick = () => visibility(field.type === "password");
    $("loginForm").addEventListener("submit", () => visibility(false));
  }
  const joinArea=$("joinArea");
  if(joinArea) api("signupStatus").then(s=>{joinArea.hidden=!s.ready}).catch(()=>{});
  $("loginForm").onsubmit = async (e) => {
    e.preventDefault();
    $("go").disabled = true;
    try {
      if (master) {
        const p = val("adminPin");
        if (!/^\d{9}$/.test(p)) throw Error("กรอกรหัสครูให้ครบ");
        await signIn({ login: "admin", password: p });
        me = member();
        if (!me?.staff || !me.adminVerified) throw Error("กรุณาเข้าสู่ระบบ Admin");
        admin = p;
        dashboard();
        return;
      }
      if (activate && $("password").value !== $("again").value)
        throw Error("รหัสผ่านไม่ตรงกัน");
      const password = $("password").value;
      await signIn({
        login: val("login").toLowerCase(),
        password,
        code: activate ? val("activation") : "",
        ...(signup ? {signup:true,name:val("studentName"),room:val("studentRoom"),seat:val("studentSeat"),school:val("studentSchool")} : {}),
      });
      me = member();
      if(location.hash==="#team"){location.replace("/team-game/");return}
      if (me?.staff && me.adminVerified) {
        admin = password;
        history.replaceState(null, "", "/club/");
        dashboard();
        return;
      }
      if (location.hash === "#wat") location.replace("/wat/");
      else if (location.hash === "#thai") location.reload();
      else location.replace("/club/");
    } catch (e) {
      $("loginError").textContent = e.message;
      $("go").disabled = false;
    }
  };
}
function dashboard() {
  if (dirty && !confirm("ออกโดยไม่บันทึกการแก้ไขหรือไม่")) return;
  dirty = false;
  page();
  const card = (title, desc, b) =>
    wrap("<h2>" + title + "</h2><p>" + desc + "</p>" + row(b), "card");
  hub.innerHTML =
    hero(
      admin ? "ห้องควบคุม Admin" : "สวัสดี " + me.profile.name,
      admin
        ? "จัดการสมาชิก คลังข้อสอบ และงานที่ส่ง"
        : me.room + " • ปี " + me.yr + " • " + me.login,
    ) +
    '<div class="grid">' +
    (staff()
      ? card(
          "ทะเบียนสมาชิก",
          "สร้างบัตร นำเข้ารายชื่อ และรีเซ็ตบัญชี",
          btn("จัดการสมาชิก", roster, "primary"),
        ) +
        card(
          "ตรวจงานและคะแนน",
          "ดูสถานะตามห้อง คืนงานพร้อมคำแนะนำ",
          btn("ตรวจวิธีทำ WAT", liveClass, "primary") + btn("งานนักเรียน", library) + btn("รายงานรายห้อง", report) +
          btn("เวลาเข้าเรียน ป.6", () => attendance()) +
          btn("รายงานรายเดือน", () => monthlyAttendance(), "primary"),
        )
      : card(
          "คลังงานของฉัน",
          "กลับมาทำต่อ ดูงานเก่า และข้อเสนอแนะจากครู",
          btn("เปิดคลังงาน", library, "primary"),
        )) +
    (admin
      ? card(
          "ยอดนักอ่าน ภาษาไทย ป.6",
          "บทอ่าน คำถาม ป้าย เฉลย และเกณฑ์ตรวจ",
          btn("จัดการบทอ่าน", thaiList, "primary"),
        )
      : "") +
    (admin
      ? card(
          "คลังเกมคณิตศาสตร์และภาษาไทย",
          "เกาะนักคิด • คณิตศาสตร์ และเกาะยอดนักอ่าน • ภาษาไทย ป.6",
          btn("จัดการข้อสอบ", () => editStage(1), "primary") +
            btn("จัดการเกาะยอดนักอ่าน", () => editStage(11), "primary") +
            btn("ประวัติ", audit),
        )
      : "") +
    (!admin
      ? card(
          "BarBew",
          "วาดบาร์โมเดล เขียนทด และบันทึกเป็นเล่ม",
          link("เปิดสมุดวาด", "/", "primary") + link("กระดานคณิตศาสตร์","/board/") + link("สไลด์ทศนิยม","/decimal/"),
        ) +
        card(
          "น้องนักอ่าน",
          "แก้โจทย์คณิตศาสตร์ 6 ขั้น 120 ข้อ",
          link("เลือกโจทย์", "/wat/", "primary"),
        ) +
        card(
          "เกาะนักคิด",
          "ฝึกวางป้าย 10 ด่าน เก็บดาวและทำลายสถิติ",
          btn("แผนที่ด่าน", () => gameMap(), "primary"),
        ) +
        card(
          "เกาะยอดนักอ่าน",
          "ภาษาไทย ป.6 • 10 ด่าน 100 ข้อ ฝึกอ่านตามแนว O-NET",
          btn("เล่นเกมภาษาไทย", () => gameMap(10), "primary"),
        ) +
        card(
          "ยอดนักอ่าน ป.6",
          "ฝึกให้เหตุผลและสรุปใจความสำคัญ 6 ขั้น",
          btn("เลือกบทอ่าน", thaiList, "primary"),
        )
      : "") +
    "</div>";
}
function tickets(cards) {
  pop(
    "<h2>บัตรเปิดใช้ • แสดงครั้งนี้เท่านั้น</h2><p>พิมพ์และตัดแจกเฉพาะเจ้าของบัญชี</p>" +
      cards
        .map((c) =>
          wrap(
            "<b>" +
              E(c.name) +
              "</b><br>barbew.vercel.app/club/ • " +
              E(c.login) +
              "<br>รหัสเปิดใช้ <code>" +
              E(c.code.match(/.{4}/g).join("-")) +
              "</code><br><small>เลือก ช่วยเหลือบัญชีเดิม → ใช้บัตรเปิดบัญชีหรือกู้บัญชีเดิม แล้วตั้งรหัสผ่าน</small>",
            "panel ticket",
          ),
        )
        .join("") +
      row(
        btn("พิมพ์บัตร", () => window.print(), "primary") +
          btn("คัดลอกบัตร", () =>
            navigator.clipboard
              .writeText(
                cards
                  .map((c) => [c.name, c.login, c.code].join(" • "))
                  .join("\n"),
              )
              .then(() => alert("คัดลอกแล้ว")),
          ),
      ),
  );
}
const cols = ["ชื่อ", "ชั้น/ห้อง", "เลขที่", "ปีการศึกษา", "รหัสสมาชิก"];
async function roster() {
  const list = await call("roster2");
  page();
  hub.innerHTML =
    hero(
      "ทะเบียนสมาชิก",
      admin
        ? "กำหนดครูประจำห้อง จัดชั้น และดูแลรหัส"
        : "ห้อง " + me.room + " • ปี " + me.yr,
    ) +
    wrap(
      row(
        btn("เพิ่มสมาชิก", () => registration(), "primary") +
          btn("นำเข้า CSV", uploadStudents) +
          btn("ดาวน์โหลดแม่แบบ", () =>
            csvFile(
              [
                cols,
                [
                  "ตัวอย่าง",
                  admin ? "ป.6/1" : me.room,
                  "1",
                  admin ? "2569" : me.yr,
                  "p60101",
                ],
              ],
              "members",
            ),
          ),
      ) +
        input("find", "ค้นชื่อ ห้อง เลขที่ หรือรหัสสมาชิก") +
        '<div id="rows"></div>',
    );
  $("find").oninput = () => {
    $("rows").innerHTML =
      list
        .filter((r) =>
          [r.profile.name, r.room, r.login, r.seat]
            .join(" ")
            .toLowerCase()
            .includes(val("find").toLowerCase()),
        )
        .map((r) =>
          wrap(
            "<b>" +
              E(r.profile.name) +
              "</b> • " +
              E(r.room || r.profile.grade) +
              " • " +
              E(r.seat) +
              " • " +
              E(r.yr) +
              "<br>" +
              E(r.login || "บัญชีเดิม") +
              " · " +
              (r.staff ? "ครู" : "นักเรียน") +
              " • " +
              (!r.login
                ? "รอผูกทะเบียน"
                : !r.active
                  ? "ปิดใช้งาน"
                  : r.ready
                    ? "เปิดใช้แล้ว"
                    : "รอเปิดใช้") +
              " • #" +
              r.id.slice(0, 8) +
              row(
                !r.login
                  ? btn("ผูกบัญชีเดิม", () => registration(r))
                  : btn(r.active ? "รีเซ็ตรหัส" : "เปิดใช้อีกครั้ง", () =>
                      manage(r, "reset"),
                    ) +
                      (r.active
                        ? btn("ปิดใช้งาน", () => manage(r, "disable"), "warn")
                        : "") +
                      (admin ? btn("ย้ายห้อง", () => registration(r, true)) : ""),
              ),
          ),
        )
        .join("") || "ยังไม่มีสมาชิก";
  };
  $("find").oninput();
}
function registration(r, move = false) {
  pop(
    "<h2>" +
      (move ? "ย้ายห้อง" : r ? "ผูกบัญชีเดิม" : "ลงทะเบียน") +
      "</h2>" +
      input(
        "name",
        "ชื่อผู้ใช้ในห้อง",
        r?.profile.name,
        "text",
        r ? "readonly" : 'maxlength="50"',
      ) +
      '<div class="formgrid">' +
      input(
        "room",
        "ชั้น/ห้อง",
        r?.room || r?.profile.grade || me?.room,
        "text",
        admin ? 'maxlength="15"' : "readonly",
      ) +
      input("seat", "เลขที่ / รหัสครู", r?.seat) +
      input(
        "yr",
        "ปีการศึกษา",
        r?.yr || me?.yr || "2569",
        "text",
        admin ? 'maxlength="4"' : "readonly",
      ) +
      "</div>" +
      input(
        "login",
        "รหัสสมาชิก (a–z, 0–9, จุด, ขีด 3–32 ตัว)",
        r?.login,
        "text",
        move ? "readonly" : "",
      ) +
      (admin && !r
        ? select("role", "บทบาท", [
            [0, "นักเรียน"],
            [1, "ครูประจำห้อง"],
          ])
        : "") +
      row(
        btn(
          "ตรวจข้อมูล",
          async () => {
            const a = {
              id: r?.id,
              name: val("name"),
              room: val("room"),
              seat: val("seat"),
              yr: val("yr"),
              login: val("login").toLowerCase(),
              staff: $("role")?.value === "1",
            };
            if (move) {
              if (!a.room || !a.seat || !/^\d{4}$/.test(a.yr))
                throw Error("กรอกข้อมูลให้ครบ");
              if (
                !confirm(
                  "ย้าย " +
                    a.name +
                    " ไป " +
                    a.room +
                    " ปี " +
                    a.yr +
                    " พร้อมประวัติงานเดิม?",
                )
              )
                return;
              await call("manage", { ...a, mode: "move" });
              modal.close();
              await roster();
              return;
            }
            await register([a]);
          },
          "primary",
        ),
      ),
  );
}
async function register(rows) {
  if (
    !rows.length ||
    rows.length > 100 ||
    rows.some(
      (r) =>
        !r.name ||
        !r.room ||
        !r.seat ||
        !/^\d{4}$/.test(r.yr) ||
        !/^[a-z0-9._-]{3,32}$/.test(r.login),
    )
  )
    throw Error("ตรวจชื่อ เลขที่ ปี ห้อง และรหัสสมาชิกให้ครบ สูงสุด 100 คน");
  for (const f of [(r) => r.login, (r) => [r.yr, r.room, r.seat].join("/")])
    if (new Set(rows.map(f)).size !== rows.length)
      throw Error("ชื่อผู้ใช้หรือเลขที่ในห้องซ้ำ");
  pop(
    "<h2>ตรวจสอบก่อนสร้าง " +
      rows.length +
      " บัญชี</h2>" +
      rows
        .map(
          (r) =>
            "<p>" +
            E(
              [
                r.staff ? "ครู" : "นักเรียน",
                r.name,
                r.room,
                r.seat,
                r.yr,
                r.login,
              ].join(" • "),
            ) +
            "</p>",
        )
        .join("") +
      row(
        btn(
          "ยืนยันและออกบัตร",
          async () => {
            const cards = await call("register", { rows });
            await roster();
            tickets(cards);
          },
          "primary",
        ),
      ),
  );
}
function uploadStudents() {
  pop(
    "<h2>นำเข้ารายชื่อนักเรียน</h2><p>ใช้ CSV UTF-8 ตามแม่แบบ เรียง " +
      cols.join(" • ") +
      '</p><input id="csv" type="file" accept=".csv">' +
      row(
        btn("ตรวจรายชื่อ", async () => {
          const f = $("csv").files[0];
          if (!f) throw Error("เลือกไฟล์ CSV");
          const [head, ...rows] = parseCSV(await f.text());
          if (head?.join() !== cols.join()) throw Error("ใช้หัวตารางตามแม่แบบ");
          await register(
            rows.map(([name, room, seat, yr, login]) => ({
              name,
              room,
              seat,
              yr,
              login: login?.toLowerCase(),
            })),
          );
        }),
      ),
  );
}
async function manage(r, mode) {
  const text =
    mode === "reset"
      ? "ยกเลิกรหัสเดิมและออกบัตรเปิดใช้ใหม่"
      : "ระงับการเข้าใช้และเก็บงานเดิม";
  if (
    !confirm(
      text +
        " ให้ " +
        r.profile.name +
        " " +
        r.room +
        " #" +
        r.id.slice(0, 8) +
        " ใช่ไหม",
    )
  )
    return;
  if (admin && prompt("ยืนยันรหัส Admin") !== admin)
    throw Error("ยกเลิกหรือรหัสไม่ตรง");
  const data = await call("manage", { mode, id: r.id, version: r.key_version });
  await roster();
  if (data.code) tickets([{ ...r, name: r.profile.name, code: data.code }]);
}
async function audit() {
  const list = await call("audit");
  pop(
    "<h2>ประวัติ 100 รายการล่าสุด</h2>" +
      list
        .map(
          (r) =>
            "<p>" +
            E(
              time(r.at_time) +
                " • " +
                r.actor +
                " • " +
                r.action +
                " " +
                JSON.stringify(r.detail),
            ) +
            "</p>",
        )
        .join(""),
  );
}
const kinds = {
  bar: "BarBew",
  wat: "WAT • งานที่บันทึกอัตโนมัติ",
  paper: "WAT • ใบงานที่ส่ง",
  thai: "ยอดนักอ่าน",
  game: "เกมทั้งสองวิชา",
};
function state(d) {
  return d.kind === "wat" && d.review?.version != null && d.ver > d.review.version + 1
    ? "แก้ไขหลังตรวจ"
    : d.review
    ? d.review.revise
      ? "ส่งกลับให้แก้"
      : "ครูตรวจแล้ว"
    : d.kind === "game"
      ? d.sent
        ? d.passed === "true"
          ? "ผ่าน"
          : "ลองใหม่"
        : "กำลังทำ"
      : d.sent
        ? "ส่งแล้ว"
        : d.finished === "true"
          ? "ทำเสร็จ"
          : "กำลังทำ";
}
const points = (d) =>
  d.review
    ? d.review.marks.reduce((n, v) => n + v, 0) + "/10"
    : d.kind === "game"
      ? d.score + "/10"
      : d.kind === "paper" && d.score != null
        ? d.score + "/6"
        : "";
async function liveClass() {
  const arg = { seen: {} };
  const initial = await call("liveWat", arg);
  page();
  hub.innerHTML = hero("ตรวจวิธีทำ WAT · ป.6", "บาร์โมเดลและกระดาษทดจากการบันทึกล่าสุดของแต่ละคน") +
    row(btn("คลังงาน WAT ทุกชุด", () => library("wat"))) +
    '<small id="reportSync"></small><p id="liveCount"></p><div class="liveClass"></div>';
  const list = hub.querySelector(".liveClass");
  const cards = new Map();
  function render(rows) {
    for (const [login, card] of cards) {
      if (!rows.some(s => s.login === login)) {
        card.remove();
        cards.delete(login);
        delete arg.seen[login];
      }
    }
    $("liveCount").textContent = "นักเรียน " + rows.length + " คน · มีงานบันทึกแล้ว " +
      rows.filter(s => s.id).length + " คน";
    for (const s of rows) {
      let card = cards.get(s.login);
      if (!card) {
        card = document.createElement("article");
        card.dataset.login = s.login;
        card.innerHTML = '<h3></h3><small></small><div class="sheetPreview"></div>' +
          btn("เปิดตรวจงาน", () => openDoc(card.work), "primary");
        cards.set(s.login, card);
        list.append(card);
      }
      card.querySelector("h3").textContent = s.login + " · " + s.name;
      card.work = { ...s, profile: { name: s.name }, live: true };
      const version = s.id + ":" + s.ver;
      if (arg.seen[s.login] === version) continue;
      card.dataset.ready = String(!!s.id);
      card.querySelector("button").hidden = !s.id;
      const preview = card.querySelector(".sheetPreview");
      card.querySelector("small").textContent = s.id ? "บันทึก " + time(s.updated) +
        (s.item ? " · ข้อ " + s.item.id : "") : "ยังไม่มีงาน";
      preview.replaceChildren();
      if (s.item) {
        const part = s.item.parts?.[s.item.partIndex] || s.item;
        preview.innerHTML = '<div class="watSolution" data-item="0"></div>';
        showSolutions(preview, [{ ...part, parts: [] }]);
      } else preview.textContent = s.id ? "ยังไม่ได้เขียนวิธีทำ" : "รอการบันทึกจากนักเรียน";
      arg.seen[s.login] = version;
    }
  }
  render(initial);
  watchReport("liveWat", arg, initial, render, 1500);
}

async function library(filter) {
  const docs = await allBooks(admin);
  page();
  hub.innerHTML =
    hero(
      staff() ? "แฟ้มงานนักเรียน" : "คลังงานของฉัน",
      "เรียงจากงานล่าสุด • เลือกงานเพื่อกลับไปทำต่อหรือเปิดฉบับที่ส่ง",
    ) +
    wrap(
      '<div class="formgrid">' +
        select("kind", "วิชา", [["", "ทั้งหมด"], ...Object.entries(kinds)]) +
        select("state", "สถานะ", [
          ["", "ทั้งหมด"],
          ...[...new Set(docs.map(state))].map((x) => [x, x]),
        ]) +
        input("date", "วันที่", "", "date") +
        input("term", "ค้นเรื่อง ชื่อ หรือห้อง") +
        "</div>",
    ) +
    '<p id="total"></p><div id="docs" class="grid"></div>';
  if (filter === "wat") $("kind").value = "wat";
  const render = () => {
    const filtered = docs.filter(
      (d) =>
        (!val("kind") || d.kind === val("kind")) &&
        (!val("state") || state(d) === val("state")) &&
        (!val("date") ||
          new Date(d.updated).toLocaleDateString("sv-SE") === val("date")) &&
        [d.title, d.profile.name, d.room, d.login]
          .join(" ")
          .toLowerCase()
          .includes(val("term").toLowerCase()),
    );
    $("total").textContent = filtered.length + " รายการ";
    $("docs").innerHTML =
      filtered
        .map((d) =>
          wrap(
            '<span class="badge">' +
              (d.kind === "game" && Number(d.stage) > 10
                ? "เกาะยอดนักอ่าน"
                : d.kind === "game"
                  ? "เกาะนักคิด"
                  : d.kind === "bar" && d.title?.startsWith("PDF • ") ? "นำเสนอ PDF" : kinds[d.kind]) +
              " • " +
              state(d) +
              "</span><h3>" +
              E(d.title) +
              "</h3><small>" +
              E(d.profile.name + " " + d.room + " • " + time(d.updated)) +
              "</small><b>" +
              E(points(d) + (attemptStars(d) ? " • " + attemptStars(d) : "")) +
              "</b>" +
              (d.review ? "<p>" + E(d.review.note) + "</p>" : "") +
              row(btn("เปิดงาน", () => openDoc(d), "primary")),
            "card",
          ),
        )
        .join("") || "ยังไม่มีงานที่ตรงกับรายการ";
  };
  for (const id of ["term", "kind", "state", "date"]) $(id).oninput = render;
  render();
}
async function report() {
  const [people, docs] = await Promise.all([call("roster2"), allBooks(admin)]);
  page();
  hub.innerHTML =
    hero("ภาพรวมห้องเรียน", "แสดงทุกคนรวมผู้ที่ยังไม่ได้เริ่ม คะแนนเกมแยกจากงานที่ครูตรวจ") +
    wrap(
      '<div class="formgrid">' +
        select("room", "ชั้นและปี", [
          ["", "ทุกห้อง"],
          ...[
            ...new Set(
              people.filter((p) => p.room).map((p) => p.room + " • " + p.yr),
            ),
          ].map((r) => [r, r]),
        ]) +
        input("query", "ค้นชื่อหรือเลขที่") +
        '</div><div id="rep"></div>',
    );
  const render = () => {
    const summaries = [];
    const data = [
      ["ห้อง", "เลขที่", "ชื่อ", "งาน", "สถานะ", "คะแนน", "ดาวรอบนี้", "เวลา"],
    ];
    for (const p of people.filter(
      (p) =>
        !p.staff &&
        (!val("room") || p.room + " • " + p.yr === val("room")) &&
        [p.profile.name, p.seat].join(" ").includes(val("query")),
    )) {
      const jobs = docs.filter((d) => d.owner_id === p.id);
      const r = readingProgress(jobs);
      summaries.push([
        p.room,
        p.seat,
        p.profile.name,
        r.passed + "/10",
        r.score + "/100",
        r.stars + "/30",
        r.playing.join(", ") || "—",
      ]);
      for (const d of jobs.length ? jobs : [null])
        data.push([
          p.room,
          p.seat,
          p.profile.name,
          d?.kind === "game"
            ? (Number(d.stage) > 10 ? "ภาษาไทย" : "คณิตศาสตร์") +
              " • ด่าน " +
              (((+d.stage - 1) % 10) + 1) +
              " • " +
              d.title
            : d?.title || "—",
          d ? state(d) : "ยังไม่เริ่ม",
          d ? points(d) : "",
          attemptStars(d),
          d ? time(d.updated) : "",
        ]);
    }
    $("rep").innerHTML =
      '<h3>เกาะยอดนักอ่าน • สรุปรายคน</h3><p>ใช้คะแนนดีที่สุดของแต่ละด่านที่เล่นจบแล้ว</p><div class="scroll"><table id="thaiProgress"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ</th><th>ผ่านด่าน</th><th>คะแนน</th><th>ดาว</th><th>กำลังเล่นด่าน</th></tr></thead><tbody>' +
      summaries
        .map(
          (r) =>
            "<tr>" + r.map((c) => "<td>" + E(c) + "</td>").join("") + "</tr>",
        )
        .join("") +
      "</tbody></table></div><h3>ประวัติทุกรอบและงานอื่น ๆ</h3>" +
      row(btn("ดาวน์โหลดคะแนน CSV", () => csvFile(data, "BarBew-report"))) +
      '<div class="scroll"><table>' +
      data
        .map(
          (r) =>
            "<tr>" + r.map((c) => "<td>" + E(c) + "</td>").join("") + "</tr>",
        )
        .join("") +
      "</table></div>";
  };
  $("room").onchange = $("query").oninput = render;
  render();
}
const itemPDF = async (items, profile) =>
  download(
    new Blob(
      [
        await pdf(
          items.map((x) => [bank.find((p) => p.id === x.id), x]),
          profile,
        ),
      ],
      { type: "application/pdf" },
    ),
    "BarBew-" + items[0].id + ".pdf",
  );
async function openDoc(d) {
  const b = await call("read", { id: d.id }),
    v = b.body;
  if (b.kind==="bar" && v.tool==="pdf") {
    if (admin || b.sent || !me?.login || d.login!==me.login || v.owner!==me.login)
      return notify("เปิด PDF ได้เฉพาะบัญชีเจ้าของงาน");
    location.href="/?pdfBook="+encodeURIComponent(b.id);
    return;
  }
  const visual=b.kind==="bar" && ["board","decimal"].includes(v.tool);
  if (visual && !b.sent) {
    if (admin || (staff() && d.login!==me.login)) return notify("งานร่างส่วนตัวของสมาชิก")
    location.href="/"+v.tool+"/?book="+encodeURIComponent(b.id)
    return
  }
  if (!staff() && !b.sent) {
    if (b.kind === "thai") return thai(b);
    if (b.kind === "game") return play(b);
  }
  page();
  const live = staff() && b.kind === "wat";
  if (live) Object.assign(d, { review:b.review, ver:b.ver, updated:b.updated });
  let content = "", solutions;
  const copy = async () => {
    if (b.kind === "thai")
      return thai({
        id: crypto.randomUUID(),
        parent: b.id,
        ver: 0,
        body: { ...v, step: 4, checks: [], finished: false },
      });
    if (b.kind === "bar") location.href = "/?copy=" + b.id;
  };
  if (visual) {
    d.review=b.review
    const revision=async()=>{
      const docs=await allBooks()
      let draft=docs.find(x=>x.parent===b.id && !x.sent && x.kind==='bar')
      if(!draft){
        const id=crypto.randomUUID()
        await call("write",{id,ver:0,kind:"bar",parent:b.id,send:false,
          title:b.title.replace(/ · แก้ไขครั้งที่ [0-9]+$/,"").slice(0,94)+" · แก้ไขครั้งที่ "+(Number(b.title.match(/ · แก้ไขครั้งที่ ([0-9]+)$/)?.[1]||0)+1),
          body:{tool:v.tool,work:v.work,previousId:b.id}})
        draft={id}
      }
      location.href="/"+v.tool+"/?book="+encodeURIComponent(draft.id)
    }
    const previous=async()=>{
      const doc=(await allBooks(admin)).find(x=>x.id===v.previousId && x.sent && x.kind==='bar')
      if(!doc)throw Error("ไม่พบฉบับก่อนหน้า")
      await openDoc(doc)
    }
    const history=(b.review?.history||[]).map((r,i)=>'<p>ครั้งที่ '+(i+1)+' • '+E(points({review:r}))+' • '+(r.revise?'ส่งกลับให้แก้':'ครูตรวจแล้ว')+'<br>'+E(r.note)+'</p>').join('')
    content=wrap(row((!staff() && b.review?.revise ? btn("แก้ไขและส่งใหม่",revision,"primary"):"")+
      (v.previousId ? btn("เปิดฉบับก่อนหน้า",previous):""))+
      '<div id="workPreview"></div>')+(history?wrap('<h3>ประวัติผลตรวจเดิม</h3>'+history):"")
  } else if (b.kind === "wat" || b.kind === "paper") {
    const items = b.kind === "paper" ? [v.item] : v.items;
    solutions = items;
    const profile = v.profile || d.profile;
    if (b.kind === "paper") d.score = v.score;
    content = items
      .map((x, i) =>
        wrap(
          "<h3>" +
            (i + 1) +
            " • " +
            E(x.id) +
            "</h3><p>" +
            E(bank.find((p) => p.id === x.id)?.q) +
            "</p>" +
            '<span class="watStage">' + (x.done ? "ทำเสร็จแล้ว" : "ถึงขั้น " + (x.step + 1)) + '</span>' +
            '<div class="watSolution" data-item="' + i + '"></div>' +
            (live || x.done ? '<div class="watPdf"' + (x.done ? "" : " hidden") + '>' +
              row(btn("PDF ข้อนี้", () => itemPDF([x], profile))) + '</div>' : ""),
        ),
      )
      .join("");
    if (!staff() && b.kind === "wat")
      content =
        row(
          btn(
            "เปิดชุดนี้ในน้องนักอ่าน",
            async () => {
              if (!confirm("เปิดชุดนี้เป็นชุดปัจจุบัน? ชุดก่อนหน้ายังอยู่ในคลัง")) return;
              const acc = member();
              await call("resume", { id: b.id, rev: acc.rev });
              const data = await fetch("/api/wat-cloud", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ op: "load", token: acc.token }),
              }).then((r) => r.json());
              sessionStorage.setItem("bb.active", JSON.stringify(data.run));
              sessionStorage.setItem(
                "bb.account",
                JSON.stringify({ ...acc, rev: data.rev, dirty: false }),
              );
              location.href = "/wat/";
            },
            "primary",
          ),
        ) + content;
  } else if (b.kind === "game") content = reviewGame(v);
  else if (b.kind === "bar" && v.tool==="practice" && Array.isArray(v.attempts)) {
    content=wrap("<h3>ผลฝึกด้วยตนเอง • "+v.attempts.filter(a=>a.ok).length+"/"+v.attempts.length+"</h3>"+E(v.lesson))+
      v.attempts.map(a=>wrap("<b>ข้อ "+E(String(a.round))+" • "+E(a.label)+" • "+E(a.status)+"</b><p>"+E(a.problem)+"</p><p>เลือก "+E(a.picked)+"</p><p>เฉลย "+E(a.answer)+"</p>")).join("");
  }
  else if (b.kind === "bar")
    content = wrap(
      (staff() ? link("เปิดดูทุกข้อในชุด", "/?copy=" + b.id) : "") +
        "<p>" +
        E(v.prompt) +
        "</p>" +
        imageTag(v.image) +
        row(
          (!staff()
            ? (!b.sent ? link("แก้ไขต่อ", "/?book=" + b.id, "primary") : "") +
              btn("ทำสำเนา", copy)
            : "") + btn("ดาวน์โหลด PDF", () => sheet(b, d)),
        ),
    );
  else if (b.kind === "thai") {
    const s = v.story || stories[v.storyId];
    content =
      wrap(storyHTML(s)) +
      (staff() || d.review
        ? wrap("<h3>แนวคำตอบ</h3>" + keyHTML(s, v.mission))
        : "") +
      wrap(
        thaiLines(v)
          .map((x) => "<p>" + E(x) + "</p>")
          .join("") +
          row(
            btn("ดาวน์โหลด PDF", () => sheet(b, d)) +
              (!staff() ? btn("ทำฉบับแก้ไข", copy) : ""),
          ),
      );
  }
  hub.innerHTML =
    row(btn("← คลังงาน", library) + (live ? btn("ดูทั้งห้อง", liveClass) : "")) +
    (live ? '<small id="reportSync"></small><p id="liveNotice" role="status"></p>' : "") +
    hero(b.title, d.profile.name + " • " + state(d) + " " + points(d)) +
    content +
    (d.review
      ? wrap(
          "<h3>ผลตรวจ " +
            E(points(d)) +
            "</h3>" +
            E(d.review.note) +
            "<p>" +
            E(
              d.review.labels
                .map(
                  (x, i) => x + " " + d.review.marks[i] + "/" + d.review.max[i],
                )
                .join(" • "),
            ) +
            "</p>",
        )
      : "") +
    (staff() && (b.kind === "wat" || (b.sent && ["thai", "bar", "paper"].includes(b.kind)))
      ? grading(b)
      : "");
  if (visual) {
    const {previewWork}=await import('./work-preview.js')
    const host=$('workPreview')
    if(host)await previewWork(host,v)
  }
  if (solutions) showSolutions(hub, solutions);
  if (live) {
    const arg = { id: b.id, since: b.ver };
    const hosts = [...hub.querySelectorAll(".watSolution")];
    function expand(i) {
      const sections = hosts[i]?.querySelectorAll("details");
      if (sections?.length) (sections[solutions[i].partIndex] || sections[0]).open = true;
    }
    expand(v.focusItem ?? 0);
    watchReport("read", arg, { ver: b.ver }, next => {
      if (next.ver === arg.since || !next.body) return;
      if (JSON.stringify(next.review ?? null) !== JSON.stringify(b.review ?? null)) {
        $("liveNotice").textContent = "มีผลตรวจใหม่จากอีกหน้าต่าง กรุณาเปิดงานอีกครั้งก่อนให้คะแนน";
        return;
      }
      const changed = [];
      next.body.items.forEach((item,i) => {
        if (!hosts[i] || JSON.stringify(item) === JSON.stringify(solutions[i])) return;
        const opened = [...hosts[i].querySelectorAll("details")].map(el => el.open);
        for (const key of Object.keys(solutions[i])) delete solutions[i][key];
        Object.assign(solutions[i],item);
        const pdfButton = hosts[i].nextElementSibling;
        if (pdfButton?.classList.contains("watPdf")) pdfButton.hidden = !item.done;
        const holder = document.createElement("div");
        holder.innerHTML = '<div class="watSolution" data-item="0"></div>';
        showSolutions(holder, [item]);
        const fresh = holder.firstElementChild;
        fresh.querySelectorAll("details").forEach((el,j) => {
          el.open = opened[j] ?? true;
        });
        hosts[i].replaceChildren(...fresh.childNodes);
        hosts[i].previousElementSibling.textContent = item.done ? "ทำเสร็จแล้ว" : "ถึงขั้น " + (item.step + 1);
        changed.push(i+1);
      });
      b.ver = arg.since = next.ver;
      if (changed.length) {
        expand(next.body.focusItem ?? 0);
        $("liveNotice").textContent = "นักเรียนแก้ไขข้อ " + changed.join(", ") +
          " · " + time(next.updated) + " · กรุณาตรวจส่วนที่เปลี่ยนก่อนบันทึกคะแนน";
      }
    }, 1500);
  }
}
function grading(b) {
  const isThai = b.kind === "thai",
    m = b.body.mission || 0,
    labels = isThai ? rubric[m] : ["ตรงโจทย์", "ความสัมพันธ์", "วิธีทำ", "ความชัดเจน"],
    max = isThai ? weights[m] : [2, 3, 3, 2];
  return wrap(
    "<h2>ตรวจและคืนงาน</h2>" +
      (isThai
        ? rubricHTML(m)
        : "<p>เต็มเมื่อครบ ให้บางส่วนเมื่อถูกบางจุด และ 0 เมื่อไม่ปรากฏ</p>") +
      '<div class="formgrid">' +
      labels
        .map((l, i) =>
          input(
            "mark" + i,
            l + " / " + max[i],
            b.review?.marks[i] ?? "",
            "number",
            'min="0" max="' + max[i] + '"',
          ),
        )
        .join("") +
      "</div>" +
      area("feedback", "คำแนะนำ", b.review?.note) +
      row(
        ...[
          [false, true]
            .map((revise) =>
              btn(
                revise ? "ส่งกลับให้แก้" : "บันทึกคะแนน",
                async () => {
                  const marks = labels.map((_, i) =>
                    val("mark" + i) === "" ? NaN : Number(val("mark" + i)),
                  );
                  if (
                    marks.some(
                      (x, i) => !Number.isInteger(x) || x < 0 || x > max[i],
                    )
                  )
                    throw Error("กรอกคะแนนทุกช่องตามช่วงที่กำหนด");
                  if (revise && !val("feedback")) throw Error("ระบุสิ่งที่ควรแก้");
                  await call("mark", {
                    id: b.id,
                    ver: b.ver,
                    review: {
                      marks,
                      version: b.ver,
                      labels,
                      max,
                      note: val("feedback"),
                      revise,
                    },
                  });
                  await library();
                  notify("บันทึกผลแล้ว");
                },
                revise ? "" : "primary",
              ),
            )
            .join(""),
        ],
      ),
  );
}
const imageTag = (src) =>
  /^data:image\/(png|jpeg);base64,/.test(src)
    ? '<img class="art" alt="ภาพใบงาน" src="' + E(src) + '">'
    : "";
async function sheet(b, d) {
  const doc = await PDFDocument.create();
  if (b.kind === "bar") {
    const src = b.body.image;
    if (!imageTag(src)) throw Error("ไม่มีภาพ");
    const img = src.includes("image/png")
      ? await doc.embedPng(src)
      : await doc.embedJpg(src);
    const p = doc.addPage([595, 842]),
      r = Math.min(565 / img.width, 812 / img.height);
    p.drawImage(img, {
      x: (595 - img.width * r) / 2,
      y: (842 - img.height * r) / 2,
      width: img.width * r,
      height: img.height * r,
    });
  } else {
    const c = document.createElement("canvas");
    c.width = 1240;
    c.height = 1754;
    const g = c.getContext("2d"),
      v = b.body,
      s = v.story;
    const lines = [
      b.title,
      d.profile.name + " • " + d.profile.grade,
      ...s.text,
      ...(s.chart
        ? [
            s.chart[0],
            ...s.chart
              .slice(1)
              .map((a) => a[0] + " สัปดาห์แรก " + a[1] + " สัปดาห์ที่สอง " + a[2]),
          ]
        : []),
      ...thaiLines(v),
      ...(d.review ? ["ผลตรวจ " + points(d) + " " + d.review.note] : []),
    ];
    const words = new Intl.Segmenter("th", { granularity: "word" });
    const glyphs = new Intl.Segmenter("th", { granularity: "grapheme" });
    // Keep Thai words together. Only split a token wider than the whole page.
    const parts = lines.map((line) =>
      Array.from(
        words.segment(String(line).replace(/\s+/gu, " ").trim()),
        (x) => x.segment,
      ),
    );
    for (let size = 32; size >= 5; size--) {
      g.fillStyle = "white";
      g.fillRect(0, 0, c.width, c.height);
      let y = 75;
      for (const [i, tokens] of parts.entries()) {
        g.font = (i === 0 ? "bold " + (size + 9) : size) + "px Tahoma";
        g.fillStyle = i === 0 ? "#097861" : "#183657";
        let buf = "";
        const add = (chunk) => {
          if (buf && g.measureText(buf + chunk).width > 1110) {
            g.fillText(buf.trimEnd(), 60, y);
            y += size * 1.5;
            buf = "";
          }
          buf += buf ? chunk : chunk.trimStart();
        };
        for (const word of tokens) {
          if (g.measureText(word).width <= 1110) add(word);
          else for (const glyph of glyphs.segment(word)) add(glyph.segment);
        }
        g.fillText(buf, 60, y);
        y += size * 1.8;
      }
      if (y < 1740) break;
      if (size === 5)
        throw Error("ข้อความยาวเกินหนึ่งหน้า กรุณาลดความยาวก่อนดาวน์โหลด");
    }
    const image = await doc.embedJpg(c.toDataURL("image/jpeg", 0.95));
    doc
      .addPage([595, 842])
      .drawImage(image, { x: 0, y: 0, width: 595, height: 842 });
  }
  download(
    new Blob([await doc.save()], { type: "application/pdf" }),
    b.kind === "bar"
      ? "BarBew-bar.pdf"
      : [
          "ยอดนักอ่าน",
          b.title,
          d.profile.name,
          b.guest ? "ฝึกอ่าน" : d.review ? "ตรวจแล้ว" : b.sent ? "ส่งแล้ว" : "ร่าง",
          b.id.slice(0, 8),
        ]
          .join("-")
          .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, "-") + ".pdf",
  );
}
const shuffle = (a) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const model = (q) =>
  q.bars?.length
    ? '<div class="bar"><b style="flex:' +
      Number(q.bars[0]) +
      '">' +
      Number(q.bars[0]) +
      '</b><b style="flex:' +
      Number(q.bars[1]) +
      '">?</b></div>'
    : "";
function tiles(q, selected, change, checkLabel, check) {
  const n = q.size || q.correct.length;
  const render = () => {
    const put = (i, v) => {
      if (!q.options.includes(v) || selected.includes(v)) return;
      selected[i] = v;
      tone();
      render();
      change();
    };
    $("board").innerHTML =
      '<div class="question">' +
      E(q.prompt) +
      "</div>" +
      model(q) +
      "<p>" +
      (q.mode === "set" ? "เลือกได้ทุกลำดับ" : "เรียงตามลำดับ") +
      " • วาง " +
      n +
      ' ป้าย แตะป้ายที่วางไว้เพื่อเอาออก</p><div class="slots">' +
      Array.from({ length: n }, (_, i) =>
        btn(
          i + 1 + " · " + (selected[i] ? selected[i] + " ×" : "วางที่นี่"),
          () => {
            selected[i] = null;
            render();
            change();
          },
          selected[i] ? "filled" : "",
          'data-place="' + i + '"',
        ),
      ).join("") +
      '</div><div class="options">' +
      q.options
        .map((v, i) =>
          btn(
            v,
            () => {
              const pos = Array.from({ length: n }, (_, j) => j).find(
                (j) => !selected[j],
              );
              if (pos != null) put(pos, v);
            },
            "",
            'draggable="true" data-piece="' +
              i +
              '" ' +
              (selected.includes(v) ? "disabled" : ""),
          ),
        )
        .join("") +
      "</div>" +
      row(
        btn(
          checkLabel,
          async () => {
            if (selected.filter(Boolean).length !== n)
              throw Error("วางป้ายให้ครบก่อนนะ");
            await check([...selected]);
          },
          "primary",
          'id="confirmChoice"',
        ) +
          btn("เริ่มวางใหม่", () => {
            selected.length = 0;
            render();
            change();
          }),
      );
    for (const el of document.querySelectorAll("[data-piece]"))
      el.ondragstart = (e) =>
        e.dataTransfer.setData("text/plain", q.options[el.dataset.piece]);
    for (const el of document.querySelectorAll("[data-place]")) {
      el.ondragover = (e) => e.preventDefault();
      el.ondrop = (e) => {
        e.preventDefault();
        put(+el.dataset.place, e.dataTransfer.getData("text/plain"));
      };
    }
  };
  render();
}
async function gameMap(base = 0) {
  const [map, all] = await Promise.all([call("map"), allBooks(admin)]);
  const games = all.filter((x) => x.kind === "game" && x.login === me.login);
  page();
  hub.innerHTML =
    hero(
      base ? "เกาะยอดนักอ่าน • ภาษาไทย ป.6" : "เกาะนักคิด",
      "10 ด่าน • ด่านละ 10 ข้อ • ผ่านตามเกณฑ์เพื่อเปิดเกาะต่อไป",
    ) +
    row(
      btn(base ? "ไปเกาะนักคิด • คณิตศาสตร์" : "ไปเกาะยอดนักอ่าน • ภาษาไทย", () =>
        gameMap(base ? 0 : 10),
      ),
    ) +
    '<div class="map">' +
    map
      .filter((x) => x.stage > base && x.stage <= base + 10)
      .sort((a, b) => a.stage - b.stage)
      .map((s) => {
        const list = games.filter((x) => +x.stage === s.stage),
          done = list.filter((x) => x.sent),
          best = Math.max(0, ...done.map((x) => +x.score)),
          pass = list.some((x) => x.passed === "true"),
          locked =
            s.stage > base + 1 &&
            !games.some((x) => +x.stage === s.stage - 1 && x.passed === "true"),
          stars = starCount(best, pass);
        return (
          '<article class="islet ' +
          (locked ? "lock" : "") +
          '"><strong>' +
          (s.stage - base) +
          "</strong><b>" +
          E(s.title) +
          '</b><div class="stars">' +
          "★".repeat(stars) +
          "☆".repeat(3 - stars) +
          "</div><small>ผ่าน " +
          s.need +
          "/10<br>" +
          (done.length
            ? "ครั้งแรก " +
              done.at(-1).score +
              " • ดีสุด " +
              best +
              "<br>เล่นจบ " +
              done.length +
              " ครั้ง"
            : "ยังไม่จบด่าน") +
          "</small><div>" +
          (locked
            ? "🔒 ผ่านด่านก่อน"
            : btn(
                list.some((x) => !x.sent) ? "ทำต่อ" : pass ? "เล่นซ้ำ" : "เริ่มเล่น",
                async () => {
                  const { id } = await call("begin", { stage: s.stage });
                  await play(await call("read", { id }));
                },
                "primary",
                'data-stage="' + s.stage + '"',
              )) +
          "</div></article>"
        );
      })
      .join("") +
    "</div>" +
    wrap(
      "<p>ผ่านด่านได้ 1 ดาว • ผ่านและได้ 8–9 คะแนนรับ 2 ดาว • 10 เต็มรับ 3 ดาว ระบบเก็บผลทุกครั้ง ลองใหม่ได้โดยไม่เสียสถิติ</p>" +
        btn("ทบทวนงานที่ทำแล้ว", library),
    );
}
function reviewGame(v) {
  return wrap(
    "<h2>ทบทวนผล " +
      v.score +
      "/10</h2><p>ทำแล้ว " +
      v.answers.length +
      "/10 ข้อ • " +
      (v.answers.length === 10
        ? "ดาวรอบนี้ " + starCount(v.score, v.passed) + "/3"
        : "กำลังทำ") +
      "</p>" +
      v.answers
        .map(
          (a, i) =>
            "<details><summary>" +
            (a.ok ? "✓" : "✗") +
            " ข้อ " +
            (i + 1) +
            " • " +
            E(v.qs[i].prompt) +
            "</summary><p>ตอบ " +
            E(a.choice.join(" → ")) +
            "</p><p>เฉลย " +
            E(v.qs[i].correct.join(v.qs[i].mode === "set" ? " • " : " → ")) +
            "</p>" +
            E(v.qs[i].why) +
            "</details>",
        )
        .join(""),
  );
}
async function play(b) {
  page();
  const v = b.body,
    n = v.answers.length,
    q = v.qs[n];
  hub.innerHTML =
    row(btn("← แผนที่", () => gameMap(v.stage > 10 ? 10 : 0))) +
    "<h2>ด่าน " +
    (((v.stage - 1) % 10) + 1) +
    " • " +
    E(b.title) +
    " • ข้อ " +
    (n + 1) +
    '/10</h2><progress value="' +
    n +
    '" max="10"></progress>' +
    wrap('<div id="board"></div>');
  tiles(
    q,
    [],
    () => {},
    "ส่งคำตอบ",
    async (choice) => {
      const a = await call("pick", { id: b.id, n, choice });
      v.score = a.score;
      v.answers.push(a);
      q.correct = a.correct;
      q.why = a.why;
      const end = n === 9;
      $("board").innerHTML =
        "<h2>" +
        (a.ok ? "✓ เยี่ยมมาก" : "ลองดูเหตุผลกัน") +
        " • " +
        a.score +
        "/10</h2><p>" +
        E(q.prompt) +
        "</p>" +
        wrap(E(a.correct.join(q.mode === "set" ? " • " : " → ")), "strip") +
        "<p>" +
        E(a.why) +
        "</p>" +
        (end
          ? "<h2>" +
            (a.score >= v.need ? "ผ่านด่านแล้ว!" : "ฝึกอีกครั้งได้เลย") +
            "</h2>" +
            row(
              btn("กลับแผนที่", () => gameMap(v.stage > 10 ? 10 : 0), "primary"),
            ) +
            reviewGame(v)
          : row(btn("ข้อต่อไป", () => play(b), "primary", 'id="nextGame"')));
    },
  );
}
async function editStage(stage) {
  const base = stage > 10 ? 10 : 0;
  const all = await call("edit"),
    current = all.find((r) => r.stage === stage),
    data = current?.draft || { title: "", need: 7, qs: [] };
  page();
  hub.innerHTML =
    hero(
      base ? "คลังข้อสอบเกาะยอดนักอ่าน • ภาษาไทย ป.6" : "คลังข้อสอบเกาะนักคิด",
      "แก้ฉบับร่างแล้วกดเผยแพร่เมื่อพร้อม รอบที่เริ่มไปแล้วจะยังใช้ข้อสอบเดิม",
    ) +
    wrap(
      '<div class="tabs">' +
        Array.from({ length: 10 }, (_, i) =>
          btn(
            "ด่าน " + (i + 1),
            () => {
              if (!dirty || confirm("ละทิ้งการแก้ไขที่ยังไม่บันทึก?")) {
                dirty = false;
                return editStage(base + i + 1);
              }
            },
            stage === base + i + 1 ? "active" : "",
          ),
        ).join("") +
        '</div><div class="formgrid">' +
        input("stageTitle", "ชื่อด่าน", data.title) +
        input("need", "คะแนนผ่าน", data.need, "number", 'min="1" max="10"') +
        input("find", "ค้นรหัสหรือโจทย์") +
        "</div>" +
        row(
          btn("เพิ่มข้อ", () => questionForm()) +
            btn("นำเข้า CSV", importQs) +
            btn("ส่งออก CSV", exportQs) +
            btn("บันทึกร่าง", () => persist(false)) +
            btn("เผยแพร่ด่านนี้", () => persist(true), "primary"),
        ) +
        '<p id="version"></p><div id="qs"></div>',
    );
  const qs = data.qs;
  function render() {
    $("version").textContent =
      "รุ่น " +
      (current?.v || 0) +
      " • ในร่าง " +
      qs.length +
      " ข้อ • เผยแพร่อยู่ " +
      (current?.content?.qs.length || 0) +
      " ข้อ" +
      (dirty ? " • รอบันทึก" : "");
    $("qs").innerHTML = qs
      .map((q, i) => [q, i])
      .filter(([q]) => (q.id + " " + q.prompt).includes(val("find")))
      .map(([q, i]) =>
        wrap(
          "<b>" +
            E(q.id) +
            " • " +
            E(q.prompt) +
            "</b>" +
            model(q) +
            "<p>ป้ายทั้งหมด • " +
            E(q.options.join(" / ")) +
            '</p><p class="strip">เฉลย • ' +
            E(q.correct.join(" → ")) +
            "</p><small>" +
            E(q.why) +
            "</small>" +
            row(
              btn("แก้ไข", () => questionForm(i)) +
                btn("ตัวอย่าง", () => previewQ(q)) +
                btn("ทำสำเนา", () => questionForm(i, true)) +
                btn(
                  "นำออกจากร่าง",
                  () => {
                    if (confirm("นำออกจากร่าง? ประวัติเดิมจะยังอยู่")) {
                      qs.splice(i, 1);
                      changed();
                    }
                  },
                  "warn",
                ),
            ),
        ),
      )
      .join("");
  }
  function changed() {
    dirty = true;
    render();
  }
  $("stageTitle").oninput = $("need").oninput = changed;
  $("find").oninput = render;
  render();
  function validateQ(q) {
    if (
      !q.prompt ||
      !q.why ||
      !q.correct.length ||
      q.options.length <= q.correct.length ||
      q.options.length > 12 ||
      new Set(q.options).size !== q.options.length ||
      q.correct.some((c) => !q.options.includes(c)) ||
      new Set(q.correct).size !== q.correct.length ||
      (q.bars.length && !(q.bars.length === 2 && q.bars.every((n) => n > 0)))
    )
      throw Error("ตรวจป้ายซ้ำ เฉลย คำอธิบาย และจำนวนป้าย 2–12 ใบ");
  }
  function questionForm(i, copy = false) {
    const q = qs[i];
    pop(
      "<h2>โจทย์และป้าย</h2>" +
        area("promptQ", "คำถาม", q?.prompt) +
        area("optionsQ", "ป้ายทั้งหมด ใบละบรรทัด", q?.options.join("\n")) +
        area("correctQ", "เฉลย ใบละบรรทัด เรียงตามช่อง", q?.correct.join("\n")) +
        select(
          "mode",
          "การวาง",
          [
            ["order", "เรียงลำดับ"],
            ["set", "สลับลำดับได้"],
          ],
          q?.mode,
        ) +
        input("bars", "บาร์ 2 ส่วน เช่น 8,3 หรือเว้นว่าง", q?.bars?.join(",")) +
        area("why", "เหตุผลเฉลย", q?.why) +
        row(
          btn(
            "เก็บในร่าง",
            () => {
              const lines = (id) =>
                val(id)
                  .split("\n")
                  .map((x) => x.trim())
                  .filter(Boolean);
              const next = {
                id:
                  q && !copy
                    ? q.id
                    : (base ? "TH" : "G") +
                      (stage - base) +
                      "-" +
                      crypto.randomUUID().slice(0, 8),
                prompt: val("promptQ"),
                options: lines("optionsQ"),
                correct: lines("correctQ"),
                mode: val("mode"),
                bars: val("bars") ? val("bars").split(",").map(Number) : [],
                why: val("why"),
              };
              validateQ(next);
              if (q && !copy) qs[i] = next;
              else qs.push(next);
              modal.close();
              changed();
              notify("กดบันทึกร่างหรือเผยแพร่เพื่อเก็บบนเซิร์ฟเวอร์");
            },
            "primary",
          ),
        ),
    );
  }
  function previewQ(q) {
    pop('<h2>มุมมองนักเรียน</h2><div id="board"></div><p id="result"></p>');
    tiles(
      { ...q, options: shuffle(q.options) },
      [],
      () => {},
      "ลองตอบ",
      (a) => {
        $("result").textContent =
          (q.correct.every((x, i) =>
            q.mode === "set" ? a.includes(x) : a[i] === x,
          )
            ? "ถูกต้อง • "
            : "ลองอีกครั้ง • ") + q.why;
      },
    );
  }
  const heads = ["รหัส", "คำถาม", "ป้าย", "เฉลย", "รูปแบบ", "บาร์", "อธิบาย"];
  function exportQs() {
    csvFile(
      [
        heads,
        ...qs.map((q) => [
          q.id,
          q.prompt,
          q.options.join("|"),
          q.correct.join("|"),
          q.mode,
          q.bars.join(","),
          q.why,
        ]),
      ],
      "stage-" + stage,
    );
  }
  function importQs() {
    pop(
      '<p>ใช้รูปแบบที่ส่งออกจากด่านนี้ คั่นป้ายด้วย | รหัสเดิมจะแทนที่เฉพาะในร่าง</p><input type="file" id="file" accept=".csv">' +
        row(
          btn("เพิ่มในร่าง", async () => {
            const [head, ...rows] = parseCSV(await $("file").files[0].text());
            if (head.join() !== heads.join()) throw Error("หัวตารางไม่ตรง");
            const batch = rows.map(
              ([id, prompt, opts, key, mode, bars, why]) => ({
                id: id || crypto.randomUUID(),
                prompt,
                options: opts.split("|"),
                correct: key.split("|"),
                mode,
                bars: bars ? bars.split(",").map(Number) : [],
                why,
              }),
            );
            batch.forEach(validateQ);
            for (const q of batch) {
              const i = qs.findIndex((x) => x.id === q.id);
              if (i < 0) qs.push(q);
              else qs[i] = q;
            }
            modal.close();
            changed();
          }),
        ),
    );
  }
  async function persist(live) {
    data.title = val("stageTitle");
    data.need = Number(val("need"));
    if (live && !confirm("เผยแพร่ " + qs.length + " ข้อ สำหรับรอบใหม่?")) return;
    await call("publish", { stage, data, live, v: current?.v || 0 });
    dirty = false;
    await editStage(stage);
    notify(live ? "เผยแพร่แล้ว" : "บันทึกร่างแล้ว");
  }
}
import { validateReading, weights, descriptors } from "./reading-rules.js";
function rubricHTML(m) {
  return (
    "<details><summary>เกณฑ์ตรวจงานเขียน • 10 คะแนน</summary>" +
    rubric[m]
      .map(
        (name, i) =>
          "<p><b>" +
          name +
          " (" +
          weights[m][i] +
          ")</b> " +
          descriptors[m][i] +
          "</p>",
      )
      .join("") +
    "<p>เกณฑ์ฝึกในชั้นเรียนตามแนว O-NET ให้คะแนนเฉพาะงานเขียนขั้น 5 ป้ายขั้น 1–4 และการตรวจทานขั้น 6 ใช้ฝึกโดยไม่บวกคะแนน ให้ 0 ในด้านที่ไม่ปรากฏผลงานตามเกณฑ์ หากเว้นว่างหรือเขียนไม่เกี่ยวกับเรื่องให้ 0 ทั้งงาน ยอมรับการใช้ถ้อยคำต่างจากตัวอย่างเมื่อความหมายถูกต้อง</p></details>"
  );
}
function keyHTML(s, m) {
  return (
    "<h3>" +
    missions[m] +
    "</h3>" +
    [0, 1, 2, 3]
      .map((i) => {
        const q = task(s, m, i);
        return (
          "<p><b>" +
          (i + 1) +
          ". " +
          E(q.prompt) +
          "</b><br>" +
          E(q.correct.join(i === 1 ? " • " : " → ")) +
          "</p>"
        );
      })
      .join("") +
    "<p><b>5. " +
    E(m ? s.summaryAsk || "สรุปใจความสำคัญ" : s.ask) +
    "</b></p>" +
    wrap(E(m ? s.summary : s.reason), "strip") +
    "<p><b>6. ตรวจทาน</b> " +
    reviewItems(m).join(" • ") +
    "</p>" +
    rubricHTML(m)
  );
}
function keyPreview(s) {
  pop(
    "<h2>เฉลย • " +
      E(s.title) +
      "</h2>" +
      storyHTML(s) +
      [0, 1].map((m) => wrap(keyHTML(s, m))).join(""),
  );
}
function readingForm(entry, entries) {
  const s = entry?.draft || {
    level: 0,
    skill: "ท 1.1 ป.6/4 และ ป.6/5",
    sequence: true,
    summaryAsk: "สรุปใจความสำคัญด้วยคำของตนเอง 2–3 ประโยค",
  };
  const key = entry?.key || crypto.randomUUID();
  let v = entry?.v || 0;
  page();
  const lines = (k, label) => area(k, label, s[k]?.join("\n") || "");
  const fields = (k, label) => area(k, label, s[k] || "", 1000);
  const sample = { ...stories[0], sequence: s.sequence };
  hub.innerHTML =
    row(
      btn("← กลับคลัง", () => {
        if (!dirty || confirm("ออกโดยไม่บันทึกการแก้ไข?")) {
          dirty = false;
          return thaiList();
        }
      }),
    ) +
    hero(
      entry ? "แก้ไขบทอ่าน" : "เพิ่มบทอ่าน",
      "ทั้งสองรูปแบบใช้เรื่องเดียวกัน แก้ไขได้โดยไม่เปลี่ยนใบงานที่เริ่มไปแล้ว",
    ) +
    '<div id="readingForm">' +
    wrap(
      "<h2>1 • เรื่องและระดับ</h2>" +
        input("title", "ชื่อเรื่อง", s.title, "text", 'maxlength="120"') +
        '<div class="formgrid">' +
        select(
          "level",
          "ระดับ",
          levels.map((l, i) => [i, l]),
          s.level,
        ) +
        input("skill", "ตัวชี้วัด", s.skill) +
        "</div>" +
        lines("text", "เนื้อเรื่อง • ย่อหน้าละบรรทัด") +
        area(
          "chart",
          "ตารางเสริม (ไม่บังคับ) บรรทัดแรกใส่ชื่อตาราง บรรทัดต่อไปใช้ ชื่อรายการ,สัปดาห์ที่ 1,สัปดาห์ที่ 2",
          s.chart
            ?.map((x) => (Array.isArray(x) ? x.join(",") : x))
            .join("\n") || "",
        ),
    ) +
    wrap(
      '<h2>2 • คำถามและเฉลยงานเขียน</h2><div class="pair">' +
        [0, 1]
          .map(
            (m) =>
              "<div><h3>" +
              missions[m] +
              "</h3>" +
              fields(m ? "summaryAsk" : "ask", "คำถามขั้นที่ 5") +
              fields(m ? "summary" : "reason", "แนวคำตอบ") +
              rubricHTML(m) +
              "</div>",
          )
          .join("") +
        "</div>",
    ) +
    wrap(
      "<h2>3 • ป้ายที่ถูกต้องและตัวลวง</h2><p>เมื่อแก้เรื่อง ให้ตรวจว่าป้ายยังตรงกับเนื้อหา ขั้นแรกของแบบเหตุผลใช้คำถามขั้นที่ 5 เป็นคำตอบ</p>" +
        fields("topic", "หัวเรื่องสำหรับแบบสรุป") +
        lines("facts", "หลักฐานสำคัญ 2 ข้อ • บรรทัดละข้อ") +
        fields("opinion", "ข้อคิดเห็นที่ต้องพิสูจน์") +
        fields("extra", "รายละเอียดที่ตัดได้") +
        fields("meaning", "ข้อความสำคัญที่ควรเก็บไว้") +
        lines("chain", "ลำดับที่ถูกต้อง 3 ข้อ • บรรทัดละข้อ") +
        lines("wrong", "ป้ายตัวลวง 3 ข้อ • บรรทัดละข้อ"),
    ) +
    wrap(
      '<h2>4 • คำสั่งขั้นที่ 1–4</h2><div class="pair">' +
        [0, 1]
          .map(
            (m) =>
              "<div><h3>" +
              missions[m] +
              "</h3>" +
              steps
                .slice(0, 4)
                .map((label, i) =>
                  input(
                    "q" + m + i,
                    label,
                    s.prompts?.[m]?.[i] ?? task(sample, m, i).prompt,
                  ),
                )
                .join("") +
              "</div>",
          )
          .join("") +
        "</div>",
    ) +
    "</div>" +
    '<div class="readSave">' +
    row(
      btn("ดูตัวอย่างและเฉลย", () => {
        const story = collect();
        validateReading(story, true);
        keyPreview(story);
      }) +
        btn("บันทึกฉบับร่าง", () => save(false)) +
        btn("เผยแพร่บทอ่าน", () => save(true), "primary"),
    ) +
    '<small id="readStatus">รุ่น ' +
    v +
    "</small></div>";
  $("readingForm").oninput = () => {
    dirty = true;
    $("readStatus").textContent = "ยังไม่ได้บันทึก";
  };
  function collect() {
    const story = { key, level: Number(val("level")), sequence: !!s.sequence };
    for (const k of [
      "title",
      "skill",
      "ask",
      "summaryAsk",
      "topic",
      "reason",
      "summary",
      "opinion",
      "extra",
      "meaning",
    ])
      story[k] = val(k);
    for (const k of ["text", "facts", "chain", "wrong"])
      story[k] = val(k)
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
    story.prompts = [0, 1].map((m) =>
      [0, 1, 2, 3].map((i) => val("q" + m + i)),
    );
    if (val("chart"))
      story.chart = val("chart")
        .split("\n")
        .map((x, i) => {
          if (!i) return x.trim();
          const a = x.split(",").map((t) => t.trim());
          if (
            a.length !== 3 ||
            a.some((t) => !t) ||
            a.slice(1).some((t) => !Number.isFinite(Number(t)))
          )
            throw Error("ตรวจตารางบรรทัดที่ " + (i + 1));
          return [a[0], Number(a[1]), Number(a[2])];
        });
    return story;
  }
  async function save(live) {
    const story = collect();
    validateReading(story, live);
    if (
      entries.some(
        (e) =>
          e.key !== key &&
          [e.draft?.title, e.published?.title].includes(story.title),
      )
    )
      throw Error("ชื่อเรื่องนี้มีแล้ว กรุณาใช้ชื่ออื่น");
    if (
      live &&
      !confirm("เผยแพร่ “" + story.title + "” ทั้งสองรูปแบบให้สมาชิกเริ่มทำได้เลย?")
    )
      return;
    $("readingForm").inert = true;
    try {
      const data = await call("readingSave", { key, v, story, live });
      v = data.v;
      dirty = false;
      if (live) await thaiList();
      else
        $("readStatus").textContent =
          "บันทึกร่างรุ่น " + v + " แล้ว • นักเรียนยังไม่เห็นการแก้ไขนี้";
      notify(live ? "เผยแพร่แล้ว" : "บันทึกฉบับร่างแล้ว");
    } finally {
      if ($("readingForm")) $("readingForm").inert = false;
    }
  }
}
async function thaiList({ guest = false, mission = 0 } = {}) {
  const overrides = guest
    ? []
    : await call(admin ? "readingAdmin" : "readingList");
  const map = new Map(
    stories.map((s) => [s.key, { key: s.key, draft: s, published: s, v: 0 }]),
  );
  for (const r of overrides) {
    const published = r.published || map.get(r.key)?.published;
    map.set(r.key, { ...r, published, draft: r.draft || published });
  }
  const entries = [...map.values()];
  page();
  hub.innerHTML =
    hero(
      admin ? "จัดการบทอ่าน ป.6" : "ยอดนักอ่าน • ภาษาไทย ป.6",
      entries.length + " เรื่อง • อ่านให้เหตุผลและสรุปใจความสำคัญ",
    ) +
    wrap(
      (guest
        ? row(
            '<span class="badge">ฝึกแบบไม่สมัครสมาชิก</span>' +
              btn("เข้าสู่ระบบสมาชิก", () => auth()),
          )
        : "") +
        '<div class="tabs" id="missions"></div><div class="formgrid">' +
        select("difficulty", "เลือกระดับ", [
          ["", "ทุกระดับ"],
          ...levels.map((l, i) => [
            i,
            l +
              " • " +
              entries.filter((e) => e.draft.level === i).length +
              " เรื่อง",
          ]),
        ]) +
        input("searchReading", "ค้นชื่อเรื่องหรือคำถาม") +
        "</div>" +
        row(
          (admin
            ? btn("เพิ่มบทอ่าน", () => readingForm(null, entries), "primary")
            : "") + '<b id="countReading"></b>',
        ) +
        (staff()
          ? '<div id="printReading"></div><p id="printStatus" role="status"></p>'
          : "") +
        '<div id="criteria"></div><small>แบบฝึกแต่งใหม่ตามแนว <a href="https://www.niets.or.th/uploads/editor/files/O-NET/TB_61ThP6%20O_NET69.pdf" target="_blank" rel="noopener">ผังข้อสอบ สทศ. 2569</a> • คะแนนงานเขียนเป็นเกณฑ์ของห้องเรียน</small>',
    ) +
    '<div class="grid" id="texts"></div>';
  let m = mission;
  const base = actions.length;
  const published = entries
    .filter((e) => e.published)
    .map((e) => e.published)
    .sort((a, b) => a.level - b.level);
  function printable(s, mode) {
    const rank = published.filter((x) => x.level === s.level).indexOf(s) + 1;
    return {
      s,
      m: mode,
      id:
        (mode ? "S" : "R") +
        (s.level + 1) +
        "-" +
        String(rank).padStart(2, "0"),
    };
  }
  const full = [0, 1].flatMap((mode) =>
    published.map((s) => printable(s, mode)),
  );
  function printButtons(items, scope) {
    if (!staff() || !items.length) return "";
    const status = $("printStatus");
    const button = (teacher) => {
      const label = teacher ? "เฉลยครู" : "ใบงานนักเรียน";
      return btn(
        "PDF " + label,
        async () => {
          if (!staff()) return;
          const panel = $("hub");
          panel.inert = true;
          status.classList.add("printing");
          try {
            const bytes = await readingPDF(items, teacher, reviewItems, (n) => {
              if (!status.isConnected) throw Error("ออกจากหน้าบทอ่านแล้ว");
              status.textContent =
                "กำลังจัดหน้า" + label + " " + n + " / " + items.length;
            });
            if (!status.isConnected) return;
            const range =
              items.length === 1
                ? items[0].id
                : items[0].id + "_" + items.at(-1).id;
            download(
              new Blob([bytes], { type: "application/pdf" }),
              "Thai-P6-" +
                (teacher ? "Teacher" : "Student") +
                "-" +
                range +
                ".pdf",
            );
            status.textContent =
              "ดาวน์โหลด" + label + " " + items.length + " หน้าแล้ว";
            notify(status.textContent);
          } catch (error) {
            status.textContent = "ดาวน์โหลดไม่สำเร็จ • " + error.message;
            throw error;
          } finally {
            status.classList.remove("printing");
            panel.inert = false;
          }
        },
        teacher ? "primary" : "studentPrint",
        'data-print="' + scope + "-" + (teacher ? "teacher" : "student") + '"',
      );
    };
    return button(false) + button(true);
  }
  function show() {
    actions.length = base;
    $("missions").innerHTML = missions
      .map((name, i) =>
        btn(
          name,
          () => {
            m = i;
            show();
          },
          m === i ? "active" : "",
          'data-mission="' + i + '"',
        ),
      )
      .join("");
    $("criteria").innerHTML = rubricHTML(m);
    const matches = (s) =>
      (!val("difficulty") || s.level === +val("difficulty")) &&
      [s.title, s.ask, s.topic, s.summaryAsk, s.skill]
        .join(" ")
        .includes(val("searchReading"));
    const list = entries
      .map((entry, i) => ({ entry, i, s: entry.draft }))
      .filter(({ s }) => matches(s))
      .sort((a, b) => a.s.level - b.s.level);
    $("countReading").textContent = "พบ " + list.length + " เรื่อง";
    if (staff()) {
      const filtered = published.filter(matches).map((s) => printable(s, m));
      $("printStatus").textContent = "";
      $("printReading").innerHTML =
        "<h3>ดาวน์โหลด PDF • A4 ชุดละ 1 หน้า</h3><small>พิมพ์เฉพาะฉบับเผยแพร่แล้ว • ใบงานนักเรียนไม่มีเฉลย</small>" +
        row(
          "<b>" +
            missions[m] +
            " • " +
            (val("difficulty") ? levels[+val("difficulty")] : "ทุกระดับ") +
            " • " +
            filtered.length +
            " เรื่อง</b>" +
            printButtons(filtered, "filtered"),
        ) +
        row(
          "<b>รวมทั้งสองรูปแบบ • ทุกระดับ • " +
            full.length +
            " ชุด</b>" +
            printButtons(full, "all"),
        );
    }
    $("texts").innerHTML =
      list
        .map(({ entry, i, s }) => {
          const draft =
            admin &&
            entry.published !== s &&
            (!entry.published ||
              Object.keys(s).some(
                (k) =>
                  JSON.stringify(s[k]) !== JSON.stringify(entry.published[k]),
              ));
          const controls = admin
            ? btn("แก้ไขบทอ่าน", () => readingForm(entry, entries), "primary")
            : btn(
                "เริ่มอ่าน",
                () =>
                  thai({
                    guest,
                    id: crypto.randomUUID(),
                    ver: 0,
                    body: {
                      storyId: i,
                      story: s,
                      mission: m,
                      step: 0,
                      answers: [[], [], [], []],
                      choices: [0, 1, 2, 3].map((j) =>
                        shuffle(task(s, m, j).options),
                      ),
                      writing: "",
                      checks: [],
                    },
                  }),
                "primary",
                'data-story="' + i + '"',
              );
          return wrap(
            '<span class="badge">' +
              levels[s.level] +
              " • " +
              E(s.skill) +
              "</span><h2>" +
              E(s.title) +
              "</h2>" +
              (admin
                ? "<small>" +
                  (draft ? "มีฉบับร่าง" : "เผยแพร่แล้ว") +
                  " • รุ่น " +
                  entry.v +
                  "</small>"
                : "") +
              "<p>" +
              E(
                (s.text?.[0] || "").slice(0, 90) +
                  ((s.text?.[0]?.length || 0) > 90 ? "…" : ""),
              ) +
              "</p>" +
              row(
                controls +
                  (staff()
                    ? btn("เฉลยและเกณฑ์", () => {
                        validateReading(s, true);
                        keyPreview(s);
                      })
                    : ""),
              ) +
              (staff() && entry.published
                ? row(printButtons([printable(entry.published, m)], "single"))
                : ""),
            "card",
          );
        })
        .join("") || "<p>ไม่พบเรื่องที่ตรงกับคำค้น</p>";
  }
  $("difficulty").onchange = $("searchReading").oninput = show;
  show();
}
function storyHTML(s) {
  return (
    "<h2>" +
    E(s.title) +
    '</h2><div class="storytext">' +
    s.text
      .map((p, i) => "<p><b>[" + (i + 1) + "]</b> " + E(p) + "</p>")
      .join("") +
    "</div>" +
    (s.chart
      ? "<h3>" +
        E(s.chart[0]) +
        "</h3><table><tr><th>รายการ</th><th>สัปดาห์ 1</th><th>สัปดาห์ 2</th></tr>" +
        s.chart
          .slice(1)
          .map(
            ([label, a, b]) =>
              "<tr><td>" +
              E(label) +
              "</td><td>" +
              Number(a) +
              "</td><td>" +
              Number(b) +
              "</td></tr>",
          )
          .join("") +
        "</table>"
      : "")
  );
}
const reviewItems = (m) =>
  m
    ? [
        "บอกใจความหลักพร้อมผลหรือข้อจำกัดของเรื่อง",
        "สรุปด้วยคำของตนเอง 2–3 ประโยค ไม่มีรายละเอียดเกินเรื่อง",
        "ตรวจคำเชื่อมและคำสะกดแล้ว",
      ]
    : [
        "ตอบครบทุกส่วนและอธิบายเหตุผล",
        "ใช้หลักฐานสองส่วน ตรวจตัวเลขและหน่วยเมื่อมี ไม่สรุปเกินข้อมูล",
        "เรียบเรียงด้วยภาษาของตนและตรวจคำสะกดแล้ว",
      ];
import { estimate } from "./estimate.js";
function feedback(story,m,writing){
  const {scores,total,tips}=estimate(story,m,writing)
  return wrap('<section id="writingScore"><h3>คะแนนประมาณการจากงานเขียน '+total+'/10</h3>'+
    scores.map((x,i)=>'<div>'+rubric[m][i]+' • '+x+'/'+weights[m][i]+'</div>').join('')+
    '<p>'+ (tips.join(' • ') || 'ลองอ่านทวนอีกครั้งว่าทุกข้อความมีหลักฐานรองรับ')+'</p>'+
    '<small>ระบบเทียบคำสำคัญและรูปแบบประโยค อาจคลาดเคลื่อนเมื่อใช้คำต่างกัน และยังตรวจความหมายหรือการสะกดได้ไม่ครบ คะแนนจริงขึ้นอยู่กับครูผู้ตรวจ</small></section>','strip')
}
function thaiLines(v) {
  return [
    missions[v.mission] +
      " • " +
      (v.mission ? v.story.summaryAsk || "สรุปเรื่อง" : v.story.ask),
    ...v.answers.map(
      (a, i) =>
        i +
        1 +
        ". " +
        steps[i] +
        " • " +
        a.filter(Boolean).join(i === 1 ? " • " : " → "),
    ),
    "5. " + steps[4] + " • " + v.writing,
    "6. " +
      steps[5] +
      " • " +
      reviewItems(v.mission)
        .filter((_, i) => v.checks[i])
        .join(" • "),
  ];
}
function thai(b) {
  const v = b.body,
    s = v.story,
    m = v.mission,
    title = s.title + " • " + missions[m];
  const guest = b.guest === true;
  const profile = { name: "", grade: "" };
  function returnToList() {
    if (dirty && !confirm("กลับไปเลือกเรื่องใหม่? คำตอบจะหายเมื่อออกจากหน้านี้")) return;
    dirty = false;
    return thaiList({ guest: true, mission: m });
  }
  let timer,
    serial = Promise.resolve(),
    scale = 1.1;
  function save(send = false) {
    if (guest) return;
    clearTimeout(timer);
    const snapshot = JSON.stringify(v);
    serial = serial
      .catch(() => {})
      .then(async () => {
        if (!dirty && !send && b.ver) return;
        const result = await call("write", {
          kind: "thai",
          title,
          id: b.id,
          ver: b.ver,
          body: JSON.parse(snapshot),
          send,
          parent: b.parent,
        });
        b.ver = result.ver;
        if (JSON.stringify(v) === snapshot) dirty = false;
        if ($("sync")) $("sync").textContent = dirty ? "กำลังบันทึก" : "บันทึกแล้ว";
      });
    return serial;
  }
  function changed() {
    dirty = true;
    if (guest) return;
    clearTimeout(timer);
    if ($("sync")) $("sync").textContent = "รอบันทึก";
    timer = setTimeout(
      () =>
        save().catch((e) => {
          notify(e.message);
          if ($("sync")) $("sync").textContent = "ยังไม่ซิงก์";
        }),
      850,
    );
  }
  function jump(n) {
    v.step = n;
    render();
    changed();
  }
  function render() {
    page();
    leaving = guest ? null : save;
    const i = v.step;
    const checklist = reviewItems(m);
    hub.innerHTML =
      row(
        guest ? btn("← เลือกเรื่องใหม่", returnToList) +
          '<small>โหมดฝึก • งานนี้ไม่บันทึกเข้าคลัง ดาวน์โหลด PDF ได้ในขั้นที่ 6 ก่อนออก</small>' :
        btn("← เก็บไว้ทำต่อ", async () => {
          await save();
          await library();
        }) +
          '<span class="badge" id="sync">' +
          (dirty ? "รอบันทึก" : "บันทึกแล้ว") +
          "</span>" +
          btn("บันทึก", () => save()),
      ) +
      '<div class="pair">' +
      wrap(
        row(btn("ก−", () => zoom(-0.1)) + btn("ก+", () => zoom(0.1))) +
          storyHTML(s),
        "panel sticky",
      ) +
      wrap(
        "<small>" +
          missions[m] +
          " • " +
          levels[s.level ?? Math.floor(v.storyId / 2)] +
          '</small><progress value="' +
          (i + 1) +
          '" max="6"></progress><h2>ขั้น ' +
          (i + 1) +
          " • " +
          steps[i] +
          "</h2>" +
          row(
            btn("กลับไปดูเรื่อง", () =>
              document.querySelector(".sticky").scrollIntoView(),
            ),
          ) +
          (i > 0 && i < 4 ? wrap(E(m ? s.topic : s.ask), "strip") : "") +
          '<div id="board"></div>' +
          row(
            (i ? btn("← ย้อนขั้น", () => jump(i - 1)) : "") +
              btn("คำใบ้", () =>
                notify(
                  [
                    "ดูว่าเรื่องเน้นประเด็นใด",
                    "เลือกสองข้อความที่ตรวจสอบได้จากเรื่อง",
                    m
                      ? "หาข้อมูลย่อยที่ตัดออกแล้วใจความไม่เปลี่ยน"
                      : "ลองแยกถ้อยคำแสดงความเห็นออกจากข้อมูล",
                    s.sequence
                      ? "มองหาข้อความในบทอ่านจากต้นเรื่องไปท้ายเรื่อง"
                      : "เริ่มจากปัญหาหรือเกณฑ์ ตามด้วยหลักฐาน และผล",
                    "ใช้ข้อความที่เลือกไว้ เขียนใหม่ด้วยคำของตัวเอง",
                    guest ? "อ่านทวนก่อนดาวน์โหลด PDF" : "อ่านทวนและแก้ไขได้ก่อนส่ง",
                  ][i],
                ),
              ),
          ),
      ) +
      "</div>";
    function zoom(delta) {
      scale = Math.min(1.7, Math.max(0.95, scale + delta));
      document.querySelector(".storytext").style.fontSize = scale + "rem";
    }
    zoom(0);
    if (i < 4) {
      const q = task(s, m, i);
      q.options = v.choices[i];
      tiles(
        q,
        v.answers[i],
        () => {
          v.checks = [];
          v.finished = false;
          changed();
        },
        "ตรวจและไปต่อ",
        (a) => {
          if (
            !q.correct.every((x, j) =>
              q.mode === "set" ? a.includes(x) : a[j] === x,
            )
          )
            throw Error("ลองเทียบป้ายกับเนื้อเรื่องอีกครั้ง");
          jump(i + 1);
        },
      );
    } else if (i === 4) {
      $("board").innerHTML =
        "<h3>" +
        E(m ? s.summaryAsk || "สรุปใจความสำคัญ 2–3 ประโยค" : s.ask) +
        "</h3>" +
        wrap(E(v.answers[3].join(" → ")), "strip") +
        (!m && (s.level ?? Math.floor(v.storyId / 2)) === 0
          ? "<small>ลองใช้กรอบ “เพราะ… จึง…”</small>"
          : "") +
        area("writing", "เขียนด้วยภาษาของตนเอง", v.writing, 900) +
        "<small>" +
        rubric[m].join(" • ") +
        rubricHTML(m) +
        "</small>" +
        row(
          btn(
            "ตรวจทาน",
            () => {
              if (val("writing").length < 10)
                throw Error("เขียนเป็นประโยคก่อนตรวจทาน");
              jump(5);
            },
            "primary",
          ),
        );
      $("writing").oninput = () => {
        v.writing = $("writing").value;
        v.checks = [];
        v.finished = false;
        changed();
      };
    } else {
      $("board").innerHTML =
        thaiLines(v)
          .slice(0, -1)
          .map((x) => "<p>" + E(x) + "</p>")
          .join("") +
        feedback(s,m,v.writing) +
        checklist
          .map(
            (c, j) =>
              '<label><input style="display:inline;width:auto" type="checkbox" data-tick="' +
              j +
              '" ' +
              (v.checks[j] ? "checked" : "") +
              "> " +
              c +
              "</label>",
          )
          .join("") +
        (guest ? '<p>กรอกข้อมูลสำหรับพิมพ์บนใบงานได้ตามต้องการ ข้อมูลนี้ไม่ส่งไปยังระบบสมาชิก</p>' +
          input("guestName", "ชื่อ–สกุล (ไม่บังคับ)", profile.name, "text", 'maxlength="60" autocomplete="off"') +
          input("guestGrade", "ชั้น (ไม่บังคับ)", profile.grade, "text", 'maxlength="20" autocomplete="off"') +
          row(btn("ดาวน์โหลด PDF", async () => {
            if (!checklist.every((_, i) => v.checks[i])) throw Error("ตรวจให้ครบทุกช่องก่อนดาวน์โหลด");
            await sheet({ ...b, kind: "thai", title }, { profile: {
              name: profile.name.trim() || "ผู้ฝึกอ่าน",
              grade: profile.grade.trim() || "ไม่ระบุชั้น",
            } });
            notify("ดาวน์โหลดแล้ว • เก็บไฟล์ไว้ส่งครูได้เลย");
          }, "primary", 'id="guestPdf"')) : row(
          btn("ดู PDF", () =>
            sheet({ ...b, kind: "thai", title }, { profile: me.profile }),
          ) +
            btn(
              "ส่งครู",
              async () => {
                if (!checklist.every((_, i) => v.checks[i]))
                  throw Error("ตรวจให้ครบทุกช่อง");
                if (!confirm("ส่งฉบับนี้ให้ครูตรวจ?")) return;
                hub.inert = true;
                try {
                  await save(true);
                  leaving = null;
                  notify("ส่งแล้ว • รอครูตรวจ");
                  await library();
                } finally {
                  hub.inert = false;
                }
              },
              "primary",
            ),
        ));
      if (guest) {
        $("guestName").oninput = e => { profile.name = e.target.value; };
        $("guestGrade").oninput = e => { profile.grade = e.target.value; };
      }
      for (const e of document.querySelectorAll("[data-tick]"))
        e.onchange = () => {
          v.checks[e.dataset.tick] = e.checked;
          v.finished = checklist.every((_, i) => v.checks[i]);
          changed();
        };
    }
    if (innerWidth < 820 && i > 0)
      document.querySelector(".pair section:last-child").scrollIntoView();
  }
  render();
  if (!guest && !b.ver) changed();
}
document.addEventListener(
  "click",
  async (e) => {
    const a = e.target.closest("a,nav button");
    if (!a || (!dirty && !leaving) || !a.closest("header")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    try {
      if (leaving) await leaving();
      else if (dirty && !confirm("ออกโดยไม่บันทึกฉบับร่างหรือไม่")) return;
      dirty = false;
      leaving = null;
      a.click();
    } catch (err) {
      fail(err);
    }
  },
  true,
);
let stopReport;
function watchReport(op, arg, initial, update, interval = 2000) {
  const status = $("reportSync");
  let previous = JSON.stringify(initial), timer, running = false, stopped = false;
  function synced() {
    status.textContent = "อัปเดตอัตโนมัติ · ตรวจล่าสุด " +
      new Date().toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok" }) + " น.";
  }
  async function refresh() {
    if (stopped || running || document.hidden) return;
    clearTimeout(timer);
    running = true;
    let delay = interval;
    try {
      const next = await call(op, arg);
      if (stopped) return;
      const snapshot = JSON.stringify(next);
      if (snapshot !== previous) update(next);
      previous = snapshot;
      synced();
    } catch {
      status.textContent = "ข้อมูลอาจไม่ล่าสุด · กำลังลองเชื่อมต่อใหม่";
      delay = 6000;
    } finally {
      running = false;
      if (!stopped && !document.hidden) timer = setTimeout(refresh, delay);
    }
  }
  synced();
  timer = setTimeout(refresh, interval);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  stopReport = () => {
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}
async function attendance(day) {
  const data = await call("attendance", { day });
  page();
  hub.innerHTML = '<h1>เวลาเข้าเรียน ป.6 ปีการศึกษา 2569</h1>' +
    btn("รายงานรายเดือน", () => monthlyAttendance(data.day.slice(0, 7)), "primary") +
    '<label>วันที่ <input id="schoolDay" type="date" value="' + E(data.day) + '"></label>' +
    '<p id="reportSync"></p><p role="status" id="dayCount"></p>' +
    '<table><thead><tr><th>เลขที่</th><th>รหัส</th><th>ชื่อ</th><th>เข้าเรียนครั้งแรก (ไทย)</th></tr></thead><tbody id="dayRows"></tbody></table>';
  function renderDay(next) {
    $("schoolDay").value = next.day;
    data.day = next.day;
    const count = next.students.filter(student => student.arrived).length;
    $("dayCount").textContent = "เข้าเรียนแล้ว " + count + " จาก " + next.students.length + " คน";
    $("dayRows").innerHTML = next.students.map(s => '<tr><td>' + E(s.seat) + '</td><td>' + E(s.login) +
      '</td><td>' + E(s.name) + '</td><td>' + (s.arrived ? new Date(s.arrived).toLocaleTimeString("th-TH", {timeZone:"Asia/Bangkok"}) : "ยังไม่เข้าเรียน") +
      '</td></tr>').join("");
  }
  renderDay(data);
  watchReport("attendance", { day }, data, renderDay);
  $("schoolDay").onchange = event => {
    if (event.target.value) attendance(event.target.value).catch(fail);
  };
}
async function monthlyAttendance(month) {
  let data = await call("monthly", { month });
  const [year, number] = data.month.split("-").map(Number);
  const monthName = new Date(year, number - 1, 1).toLocaleDateString("th-TH", {
    month: "long", year: "numeric",
  });
  const days = new Date(year, number, 0).getDate();
  const today = data.day.slice(0, 7);
  const last = data.month === today ? Number(data.day.slice(-2)) : data.month < today ? days : 0;
  const recorded = new Set(Object.values(data.visits).flat());
  page();
  hub.innerHTML = `<section id="monthly">
    <div class="monthControls">
      <small id="reportSync"></small><label>เลือกเดือน <input type="month" id="monthPicker" value="${E(data.month)}" max="${E(today)}"></label>
      ${btn("แสดงรายงาน", () => {
        const picker = $("monthPicker");
        if (picker.value && picker.reportValidity()) return monthlyAttendance(picker.value);
      })}
      ${btn("พิมพ์ / บันทึก PDF", () => window.print(), "primary")}
      ${btn("รายวัน", () => attendance())}
    </div>
    <h1>รายงานเวลาเข้าเรียน ป.6 · ${E(monthName)}</h1>
    <p>โรงเรียนวัดทุ่งจาน · ปีการศึกษา 2569 · ครูโสภิตรา จิตชู</p>
    <div class="monthControls">
      <p>เลือกวันเรียนก่อนพิมพ์ ระบบเลือกวันที่มีผู้เช็กเวลาไว้ให้ หากทั้งห้องขาด ให้เลือกวันนั้นเพิ่ม</p>
      <div id="schoolDates"></div>
    </div>
    <div id="monthSummary" aria-live="polite"></div>
  </section>`;
  const calendar = $("schoolDates");
  for (let day = 1; day <= days; day++) {
    const weekday = new Date(year, number - 1, day).toLocaleDateString("th-TH", { weekday: "short" });
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = day;
    input.disabled = day > last;
    input.checked = recorded.has(day) && day <= last;
    label.append(input, weekday + " " + day);
    calendar.append(label);
  }
  function summarizeMonth() {
    const dates = [...calendar.querySelectorAll("input:checked")].map(input => Number(input.value));
    let total = 0;
    const rows = data.students.map(student => {
      const visits = new Set(data.visits[student.login] || []);
      const absent = dates.filter(day => !visits.has(day));
      const present = dates.length - absent.length;
      total += present;
      return `<tr><td>${E(student.seat)}</td><td>${E(student.login)}</td><td>${E(student.name)}</td>
        <td>${present}</td><td>${absent.length}</td><td>${absent.join(", ") || "—"}</td></tr>`;
    });
    const missing = dates.length * rows.length - total;
    $("monthSummary").innerHTML = `<p>วันเรียน ${dates.length} วัน · นักเรียน ${rows.length} คน · มาเรียนรวม ${total} คน-วัน · ขาดเรียนรวม ${missing} คน-วัน</p>
      <p>วันที่นับเป็นวันเรียนในเดือนนี้ — ${dates.join(", ") || "ยังไม่ได้เลือกวันเรียน"}</p>
      <div class="monthTable"><table><thead><tr><th>เลขที่</th><th>รหัส</th><th>ชื่อ–สกุล</th>
      <th>มา (วัน)</th><th>ขาด (วัน)</th><th>วันที่ขาด</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>
      <p>นับมาเรียนเมื่อมีการเข้าใช้งาน WAT อย่างน้อยหนึ่งครั้งในวันที่เลือก ตามเวลาไทย</p>`;
  }
  const manual = new Set();
  calendar.onchange = event => {
    manual.add(Number(event.target.value));
    summarizeMonth();
  };
  summarizeMonth();
  watchReport("monthly", { month: data.month }, data, next => {
    data = next;
    const now = next.day.slice(0, 7);
    $("monthPicker").max = now;
    const visited = new Set(Object.values(next.visits).flat());
    for (const input of calendar.querySelectorAll("input")) {
      const n = Number(input.value);
      input.disabled = next.month === now && n > Number(next.day.slice(-2));
      if (!manual.has(n)) input.checked = visited.has(n) && !input.disabled;
    }
    summarizeMonth();
  });
}
async function init() {
  if (location.hash === "#admin") return auth("admin");
  if (!me?.login) return auth();
  const current = await call("me");
  Object.assign(me, current);
  if (location.hash === "#wat") return location.replace("/wat/");
  if (location.hash === "#books") await library();
  else if (location.hash === "#thai-game") await gameMap(10);
  else if (location.hash === "#game") await gameMap();
  else if (location.hash === "#thai") await thaiList();
  else dashboard();
}
init().catch((err) => {
  auth();
  notify(err.message);
});
window.addEventListener("hashchange", () => {
  if (!dirty) location.reload();
});
