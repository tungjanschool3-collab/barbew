import { bank } from "./quest-bank.js";
import { pdf } from "./quest-paper.js";
import "./classroom.css";
const $ = (id) => document.getElementById(id);
async function post(body, teacher = false) {
  const r = await fetch(teacher ? "/api/wat-key" : "/api/wat-cloud", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok)
    throw Error(
      {
        409: "มีงานใหม่จากอีกเครื่อง กรุณาดาวน์โหลดสำเนาก่อนเปิดงานล่าสุด",
        403: "ตรวจรหัสหรือเปิดงานล่าสุดอีกครั้ง",
        413: "งานใหญ่เกินพื้นที่ส่ง กรุณาดาวน์โหลด PDF",
        429: "ลองใหม่ในอีกหนึ่งนาที",
      }[r.status] || "เชื่อมต่อไม่ได้ กรุณาลองใหม่",
    );
  return r.json();
}
let account = JSON.parse(sessionStorage.getItem("bb.account") || "null"),
  timer,
  pending = Promise.resolve();
export const connected = () => !!account;
export const session = () => account?.profile;
export const store = () => (connected() ? sessionStorage : localStorage);
export const slot = () => (account ? "bb.active" : null);
function persist() {
  sessionStorage.setItem("bb.account", JSON.stringify(account));
}
export function logout() {
  clearTimeout(timer);
  account = null;
  sessionStorage.removeItem("bb.active");
  sessionStorage.removeItem("bb.account");
}
export function status() {
  return account
    ? '<button id="cloudStatus" type="button" title="แตะเพื่อบันทึกซ้ำหรือดูรหัสส่วนตัว"></button>'
    : "";
}
function display() {
  if ($("cloudStatus"))
    $("cloudStatus").textContent = account?.dirty ? "☁ รอซิงก์" : "☁ บันทึกแล้ว";
}
export function queue(run) {
  if (!account) return;
  run.batch ??= crypto.randomUUID();
  account.generation = (account.generation || 0) + 1;
  account.dirty = true;
  persist();
  clearTimeout(timer);
  timer = setTimeout(
    () =>
      flush(run).catch((e) => {
        if ($("cloudStatus")) $("cloudStatus").textContent = "⚠ ลองบันทึกอีกครั้ง";
      }),
    950,
  );
  display();
}
export function flush(run) {
  clearTimeout(timer);
  const a = account;
  const action = pending
    .catch(() => {})
    .then(async () => {
      if (!a || a !== account || !a.dirty) return;
      const generation = a.generation;
      const result = await post({
        op: "save",
        token: a.token,
        arg: { rev: a.rev, run },
      });
      if (a !== account) return;
      a.rev = result.rev;
      a.dirty = generation !== a.generation;
      persist();
      display();
    });
  pending = action;
  return action;
}
const code = (t) => t.match(/.{4}/g).join("-");
export async function login(token, profile, local) {
  const creating = !token;
  token = creating
    ? crypto.randomUUID().replaceAll("-", "")
    : token.replace(/[\s-]/g, "").toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(token)) throw Error("กรอกรหัสส่วนตัวให้ครบ 32 ตัว");
  const data = await post({
    op: creating ? "create" : "load",
    token,
    arg: profile,
  });
  logout();
  account = { profile: data.profile, token, rev: data.rev };
  persist();
  const current = data.run || local;
  if (current) {
    current.batch ??= crypto.randomUUID();
    sessionStorage.setItem("bb.active", JSON.stringify(current));
    if (!data.run) {
      queue(current);
      await flush(current).catch(() =>
        alert("คัดลอกชุดเดิมไว้ในแท็บนี้แล้ว กรุณาลองซิงก์อีกครั้ง"),
      );
    }
  }
  return data.profile;
}
export async function latest() {
  const a = account;
  if (!a) return false;
  if (!confirm("เปิดงานล่าสุดจากคลาวด์แทนฉบับในแท็บนี้? งานที่ยังไม่ซิงก์จะหายไป"))
    return false;
  clearTimeout(timer);
  await pending.catch(() => {});
  const data = await post({ op: "load", token: a.token });
  if (a !== account) return false;
  if (data.run) sessionStorage.setItem("bb.active", JSON.stringify(data.run));
  else sessionStorage.removeItem("bb.active");
  account = { profile: data.profile, token: a.token, rev: data.rev };
  persist();
  return true;
}
export function showCode() {
  prompt(
    "เก็บรหัสส่วนตัวไว้เข้าเครื่องอื่น ห้ามให้เพื่อนเห็น กด Ctrl+C เพื่อคัดลอก",
    code(account.token),
  );
}
export function bind(getRun) {
  display();
  const b = $("cloudStatus");
  if (!b) return;
  b.onclick = async () => {
    try {
      await flush(getRun());
      showCode();
    } catch (e) {
      alert(e.message);
    }
  };
  if (account?.dirty && getRun()) queue(getRun());
}
export async function submit(run, items) {
  if (!account) throw Error("ไปหน้าหลักแล้วเลือกเปิดใช้คลาวด์ก่อนส่งงาน");
  const a = account;
  await flush(run);
  if (a !== account || a.dirty) throw Error("กำลังบันทึก กรุณาลองอีกครั้ง");
  for (const item of items) {
    if (a !== account) return;
    const result = await post({
      op: "submit",
      token: a.token,
      arg: { id: item.id, rev: a.rev },
    });
    if (a !== account) return;
    item.sent = result.sent;
  }
}
window.addEventListener("beforeunload", (e) => {
  if (account?.dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
export async function classroom(host, pin) {
  host.innerHTML =
    '<section class="reports"><h1>ผลงานและบัญชีนักเรียน</h1><p>เลือกชื่อเพื่อเปิด PDF หรือรีเซ็ตรหัสส่วนตัว รวมถึงบัญชีที่ยังไม่ได้ส่งงาน</p><p>ข้อละ 6 คะแนน • ขั้นละ 1 คะแนน ตรวจคำตอบที่ผ่านแต่ละขั้น ส่วนภาพวาดและวิธีทดให้ครูตรวจจาก PDF</p><div class="row"><select id="gradeFilter" aria-label="ระดับชั้น"><option value="">ทุกระดับชั้น</option></select><input id="who" placeholder="ค้นหาชื่อนักเรียน"><button id="again">โหลดใหม่</button></div><p role="status" id="count"></p><div id="records"></div><dialog id="resetCode" aria-labelledby="resetTitle"><h2 id="resetTitle">รีเซ็ตรหัสส่วนตัว</h2><p id="identity"></p><form id="verifyReset"><p>ตรวจสอบนักเรียนให้ถูกคน รหัสเดิมจะใช้เปิดหรือบันทึกงานบนคลาวด์ไม่ได้ งานที่ซิงก์แล้วและคะแนนจะยังอยู่ครบ</p><label>ยืนยันด้วยรหัสครู<input id="verifyPin" type="password" inputmode="numeric" maxlength="9" autocomplete="off" required></label><button class="on" id="rotateKey">ยืนยันการรีเซ็ต</button></form><section hidden id="issued"><p>รหัสใหม่จะแสดงครั้งนี้เท่านั้น ส่งให้เจ้าของบัญชีเป็นการส่วนตัว แล้วให้ออกจากระบบเดิมและเข้าใหม่</p><input aria-label="รหัสส่วนตัวใหม่" id="freshCode" readonly><button id="copyKey">คัดลอกรหัส</button></section><p role="status" id="keyMessage"></p><button id="dismissKey">ปิด</button></dialog><dialog id="paper"><form method="dialog"><button>ปิด</button> <a download="BarBew.pdf">ดาวน์โหลด PDF</a></form><iframe title="ใบงานนักเรียน"></iframe></dialog></section>';
  const grade = $("gradeFilter"),
    who = $("who"),
    records = $("records"),
    count = $("count"),
    dialog = $("paper");
  const cleanup = new MutationObserver(() => {
    if (!host.isConnected) {
      if (url) URL.revokeObjectURL(url);
      cleanup.disconnect();
    }
  });
  cleanup.observe(document.getElementById("app"), { childList: true });
  let students = [],
    rows = [],
    url;
  dialog.onclose = () => {
    URL.revokeObjectURL(url);
    dialog.querySelector("iframe").removeAttribute("src");
  };
  const text = (el, s) => {
    el.textContent = s;
    return el;
  };
  async function view(id, b) {
    b.disabled = true;
    try {
      const { profile, item } = await post({ pin, op: "paper", id }, true);
      if (
        typeof item.image !== "string" ||
        !item.image.startsWith("data:image/png;base64,")
      )
        throw Error("ไม่พบภาพบาร์");
      const bytes = await pdf(
        [[bank.find((p) => p.id === item.id), item]],
        profile,
      );
      if (!host.isConnected) return;
      url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      dialog.querySelector("iframe").src = url;
      const link = dialog.querySelector("a");
      link.href = url;
      link.download = "BarBew_" + profile.name + "_" + item.id + ".pdf";
      dialog.showModal();
    } catch (e) {
      alert("เปิด PDF ไม่สำเร็จ • " + e.message);
    } finally {
      b.disabled = false;
    }
  }

  const modal = $("resetCode"),
    form = $("verifyReset"),
    credential = $("verifyPin"),
    issued = $("issued"),
    fresh = $("freshCode"),
    message = $("keyMessage"),
    submitKey = $("rotateKey"),
    dismiss = $("dismissKey");
  let selected = null;
  function openReset(student) {
    selected = student;
    $("identity").textContent =
      student.profile.name +
      " • " +
      student.profile.grade +
      " • บัญชี " +
      student.player.slice(0, 8);
    form.hidden = false;
    issued.hidden = true;
    message.textContent = "";
    modal.showModal();
    credential.focus();
  }
  modal.oncancel = (e) => {
    if (submitKey.disabled) e.preventDefault();
  };
  dismiss.onclick = () => modal.close();
  modal.onclose = () => {
    selected = null;
    fresh.value = "";
    credential.value = "";
    message.textContent = "";
  };
  $("copyKey").onclick = async () => {
    fresh.select();
    try {
      await navigator.clipboard.writeText(fresh.value);
      message.textContent = "คัดลอกแล้ว";
    } catch {
      message.textContent = "เลือกข้อความแล้ว กดคัดลอกจากเครื่องได้เลย";
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!selected || submitKey.disabled || form.hidden) return;
    const entered = credential.value;
    credential.value = "";
    if (entered !== pin) {
      message.textContent = "รหัสครูไม่ถูกต้อง";
      credential.focus();
      return;
    }
    submitKey.disabled = dismiss.disabled = true;
    message.textContent = "กำลังเปลี่ยนรหัส…";
    try {
      const data = await post(
        {
          op: "rotate",
          pin: entered,
          id: selected.player,
          version: selected.key_version,
        },
        true,
      );
      if (!host.isConnected) return;
      if (data.conflict) {
        form.hidden = true;
        message.textContent = "ข้อมูลบัญชีเปลี่ยนไปแล้ว กรุณาปิดและกดโหลดใหม่";
        return;
      }
      selected.key_version++;
      form.hidden = true;
      fresh.value = code(data.code);
      issued.hidden = false;
      message.textContent = "รีเซ็ตสำเร็จ";
      fresh.focus();
      fresh.select();
    } catch {
      message.textContent = "ยืนยันผลไม่ได้ กรุณาปิดและโหลดรายชื่อใหม่ก่อนลองอีกครั้ง";
    } finally {
      submitKey.disabled = dismiss.disabled = false;
    }
  };
  function render() {
    records.replaceChildren();
    const groups = new Map();
    for (const r of students) {
      if (
        (grade.value && r.profile.grade !== grade.value) ||
        !r.profile.name.toLowerCase().includes(who.value.trim().toLowerCase())
      )
        continue;
      groups.set(r.player, { student: r, list: [] });
    }
    for (const r of rows) groups.get(r.player)?.list.push(r);
    count.textContent = groups.size
      ? "นักเรียน " + groups.size + " คน"
      : "ยังไม่มีงานที่ตรงกับรายการ";
    for (const { student, list } of groups.values()) {
      const { name, grade } = student.profile;
      const block = document.createElement("details");
      block.append(
        text(
          document.createElement("summary"),
          grade +
            " • " +
            name +
            " · #" +
            student.player.slice(0, 8) +
            (list.length
              ? " · " +
                list.length +
                " ข้อ · " +
                list.reduce((n, r) => n + r.score, 0) +
                " / " +
                list.length * 6 +
                " คะแนน"
              : " · ยังไม่ส่งงาน"),
        ),
      );
      for (const r of list) {
        const row = document.createElement("div"),
          b = text(document.createElement("button"), "เปิด PDF");
        b.onclick = () => view(r.id, b);
        row.append(
          text(
            document.createElement("span"),
            r.question +
              " · " +
              new Date(r.sent).toLocaleString("th-TH") +
              " · " +
              r.score +
              "/6",
          ),
          b,
        );
        block.append(row);
      }
      const manage = document.createElement("div"),
        reset = text(document.createElement("button"), "รีเซ็ตรหัสส่วนตัว");
      reset.onclick = () => openReset(student);
      manage.append(
        text(
          document.createElement("span"),
          "บันทึกล่าสุด " + new Date(student.saved).toLocaleString("th-TH"),
        ),
        reset,
      );
      block.append(manage);
      records.append(block);
    }
  }
  async function load() {
    count.textContent = "กำลังอ่านงาน…";
    $("again").disabled = true;
    try {
      const roster = [];
      while (host.isConnected) {
        const part = await post(
          { op: "roster", pin, offset: roster.length },
          true,
        );
        roster.push(...part);
        if (part.length < 200) break;
      }
      const result = [];
      while (host.isConnected) {
        const part = await post(
          { op: "list", pin, offset: result.length },
          true,
        );
        result.push(...part);
        if (part.length < 100) break;
      }
      if (!host.isConnected) return;
      students = roster;
      rows = [...new Map(result.map((r) => [r.id, r])).values()];
      const prev = grade.value;
      grade.length = 1;
      for (const g of [...new Set(students.map((r) => r.profile.grade))].sort(
        (a, b) => a.localeCompare(b, "th", { numeric: true }),
      ))
        grade.add(new Option(g, g));
      grade.value = prev;
      render();
    } catch (e) {
      count.textContent = e.message;
    } finally {
      if (host.isConnected) $("again").disabled = false;
    }
  }
  grade.onchange = who.oninput = render;
  $("again").onclick = load;
  await load();
}
