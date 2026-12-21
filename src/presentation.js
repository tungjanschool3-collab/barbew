import { PDFDocument } from "pdf-lib";

const label = document.querySelector(".problem-label");
const launch = document.createElement("button");
launch.id = "presentPdf";
launch.type = "button";
launch.textContent = "▶ นำเสนอ PDF";
const picker = document.createElement("input");
picker.type = "file";
picker.accept = ".pdf,application/pdf";
picker.hidden = true;
label.after(launch, picker);

const dialog = document.createElement("dialog");
dialog.id = "pdfShow";
dialog.setAttribute("aria-label", "นำเสนอ PDF");
dialog.innerHTML = `
  <section>
    <nav>
      <strong></strong>
      <button type="button">เปลี่ยนไฟล์</button>
      <button type="button">เต็มจอ</button>
      <a target="_blank" rel="noopener noreferrer">เปิดแท็บใหม่ ↗</a>
      <button type="button">ปิด</button>
    </nav>
    <iframe title="เอกสาร PDF"></iframe>
  </section>`;
document.body.append(dialog);
const [change, full, close] = dialog.querySelectorAll("button");
const stage = dialog.querySelector("section");
const frame = stage.querySelector("iframe");
const link = stage.querySelector("a");
const title = stage.querySelector("strong");
let url;
let revision = 0;
launch.onclick = change.onclick = () => picker.click();
dialog.onkeydown = event => event.stopPropagation();
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement === stage) await document.exitFullscreen();
    else await stage.requestFullscreen();
  } catch {
    alert("เปิดเต็มจอไม่ได้ กรุณาเลือกเปิดแท็บใหม่");
  }
};
document.addEventListener("fullscreenchange", () => {
  full.textContent = document.fullscreenElement === stage ? "ออกจากเต็มจอ" : "เต็มจอ";
});
close.onclick = () => dialog.close();
dialog.onclose = () => {
  revision++;
  if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
  frame.removeAttribute("src");
  link.removeAttribute("href");
  URL.revokeObjectURL(url);
  url = null;
};

picker.onchange = async () => {
  const file = picker.files[0];
  picker.value = "";
  if (!file) return;
  const current = ++revision;
  try {
    const pdf = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
    if (!pdf.getPageCount()) throw Error("Empty PDF");
    if (revision !== current) return;
    const previous = url;
    url = URL.createObjectURL(file.slice(0, file.size, "application/pdf"));
    title.textContent = title.title = file.name;
    link.href = url;
    frame.src = url + "#view=Fit&navpanes=0";
    if (!dialog.open) dialog.showModal();
    if (previous) URL.revokeObjectURL(previous);
  } catch {
    if (current === revision) alert("เปิดไฟล์ไม่ได้ กรุณาเลือก PDF ที่สมบูรณ์และไม่มีรหัสผ่าน");
  }
};
