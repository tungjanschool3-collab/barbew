const sessionKey = "bb.account";
export const member = () =>
  JSON.parse(sessionStorage.getItem(sessionKey) || "null");
export const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export async function api(op, arg = {}, pin) {
  const r = await fetch("/api/club", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, arg, token: member()?.token, pin }),
    signal: AbortSignal.timeout(30000),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data)
    throw Error(data?.error || "บันทึกไม่สำเร็จ กรุณาตรวจการเชื่อมต่อหรือขนาดงาน");
  return data;
}
export function clearSession() {
  // Purge synchronized classroom data on shared machines, keep unsent work for retry.
  try {
    const prefix='team-show-v2:'+member()?.login+':'
    for(const k of Object.keys(localStorage))if(k.startsWith(prefix)&&!JSON.parse(localStorage.getItem(k))?.dirty)localStorage.removeItem(k)
  } catch {}

  for (const key of Object.keys(sessionStorage))
    if (key.startsWith("bb.")) sessionStorage.removeItem(key);
}
export async function signIn(arg) {
  const a = await api(arg.signup ? "signup" : arg.code ? "activate" : "signin", arg);
  const r = await fetch("/api/wat-cloud", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: a.token, op: "load" }),
  });
  if (!r.ok) throw Error("กรุณาเข้าสู่ระบบอีกครั้ง");
  const { run, rev } = await r.json();
  clearSession();
  if (run) sessionStorage.setItem("bb.active", JSON.stringify(run));
  sessionStorage.setItem(sessionKey, JSON.stringify({ ...a, rev }));
}
export async function allBooks(pin) {
  const result = [];
  for (;;) {
    const part = await api("books", { offset: result.length }, pin);
    result.push(...part);
    if (part.length < 200)
      return [...new Map(result.filter(b=>!b.title?.startsWith('[TeamShow] ') && !b.title?.startsWith('[PDFPart] ')).map((b) => [b.id, b])).values()];
  }
}
export function csvFile(rows, name) {
  const csv = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  download(
    new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
    name + ".csv",
  );
}
export function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function parseCSV(raw) {
  const rows = [];
  let row = [],
    q = false,
    s = "";
  raw = raw.replace(/^\ufeff/, "").replaceAll("\r", "") + "\n";
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '"') {
      if (q && raw[i + 1] === '"') {
        s += '"';
        i++;
      } else q = !q;
    } else if (!q && (c === "," || c === "\n")) {
      row.push(s.trim());
      s = "";
      if (c === "\n") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else s += c;
  }
  if (q) throw Error("ปิดเครื่องหมายคำพูดใน CSV ให้ครบ");
  return rows;
}

globalThis.window?.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
