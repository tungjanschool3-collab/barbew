import { mountKeyPrint } from './bar-key-print.js'
import {setupSolution} from './bar-solution.js'
import "./lesson-clock.js";
import "./presentation.js";
import { createPageBuilder } from "./page-builder.js";
import { ScratchPad } from "./scratchpad.js";
import { PDFDocument } from "pdf-lib";

// Convert typed arithmetic operators in editable fields, including canvas labels.
document.addEventListener("beforeinput", (event) => {
  if (event.inputType !== "insertText" || !["/", "*"].includes(event.data) || event.isComposing) return;
  const target = event.target;
  const replacement = event.data === "/" ? "÷" : "×";
  if (target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && ["text", "search"].includes(target.type))) {
    event.preventDefault();
    target.setRangeText(replacement, target.selectionStart, target.selectionEnd, "end");
    target.dispatchEvent(new Event("input", { bubbles: true }));
  } else if (target.isContentEditable) {
    event.preventDefault();
    document.execCommand("insertText", false, replacement);
  }
}, true);

const worksheetLogo = new Image();
worksheetLogo.src = `${import.meta.env.BASE_URL}worksheet-logo.png`;
const worksheetLogoReady = worksheetLogo.decode().catch(() => {});

// ---- editor ----
const editor = createPageBuilder(document.getElementById("pageBlocks"), updateZoomLabel);
document.getElementById("addEquationBlock").addEventListener("click", editor.addEquation);
document.getElementById("btnTextBorder").addEventListener("click", () => {
  if (!editor.toggleTextBorder()) flashSaveStatus("เลือกข้อความที่ต้องการเปิดหรือปิดกรอบก่อน");
});
document.getElementById("btnRotateBrace").addEventListener("click", () => {
  if (!editor.rotateBrace()) flashSaveStatus("เลือกปีกกาที่ต้องการหมุนก่อน");
});
document.querySelectorAll("[data-prefix]").forEach(button => {
  button.addEventListener("click", () => editor.addPrefix(button.dataset.prefix));
});
document.getElementById("addTextBlock").addEventListener("click", editor.addText);
document.getElementById("addDrawingBlock").addEventListener("click", editor.addDrawing);

// Collapse the header + problem panel to free up room for drawing.
document.getElementById("btnToggleHeader").addEventListener("click", (e) => {
  const collapsed = document.body.classList.toggle("compact-header");
  e.currentTarget.textContent = collapsed ? "▼" : "▲";
  e.currentTarget.title = collapsed ? "แสดงหัวข้อและโจทย์" : "ซ่อนหัวข้อและโจทย์";
});

// ---- Logo ----
const logoImage = document.querySelector("#logo3d img");
const logoUpload = document.getElementById("logoUpload");
try {
  const savedLogo = localStorage.getItem("barbew.logo");
  if (savedLogo) logoImage.src = savedLogo;
} catch {
  // Keep the bundled logo when browser storage is unavailable.
}
logoUpload.addEventListener("change", async () => {
  const file = logoUpload.files[0];
  if (!file) return;
  try {
    const bitmap = await createImageBitmap(file);
    const preview = document.createElement("canvas");
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    preview.width = Math.max(1, Math.round(bitmap.width * scale));
    preview.height = Math.max(1, Math.round(bitmap.height * scale));
    preview.getContext("2d").drawImage(bitmap, 0, 0, preview.width, preview.height);
    bitmap.close();
    const image = preview.toDataURL("image/png");
    logoImage.src = image;
    localStorage.setItem("barbew.logo", image);
  } catch {
    alert("บันทึกโลโก้ไม่ได้ กรุณาตรวจสอบไฟล์รูปภาพและพื้นที่จัดเก็บของเบราว์เซอร์");
  } finally {
    logoUpload.value = "";
  }
});

// Insert toolbar symbols into the active text field, if any.
function insertAtCursor(el, text) {
  el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function activeSymbolInput() {
  const field = document.activeElement;
  return field?.matches('textarea, input[type="text"], input:not([type]), input[type="search"]')
    && !field.readOnly && !field.matches(":disabled") ? field : null;
}

const toolButtons = document.querySelectorAll(".tool-btn[data-tool]");
toolButtons.forEach((btn) => {
  if (btn.dataset.symbol) {
    // Keep whatever inline editor is currently focused from losing focus
    // when this button is pressed, so we can insert into it instead.
    btn.addEventListener("pointerdown", (e) => {
      if (activeSymbolInput()) {
        e.preventDefault();
      }
    });
  }
  btn.addEventListener("click", () => {
    const field = btn.dataset.symbol ? activeSymbolInput() : null;
    if (field) {
      insertAtCursor(field, btn.dataset.symbol);
      return;
    }
    toolButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    editor.setTool(btn.dataset.tool);
    if (btn.dataset.symbol) editor.setPendingSymbol(btn.dataset.symbol);
  });
});
document.querySelector('.tool-btn[data-tool="select"]').classList.add("active");

const TOOLBAR_COLORS = [
  "#ff6b6b", "#ffa94d", "#ffd93d", "#6bcb77", "#4d96ff",
  "#a06cd5", "#ff6b9d", "#2ec4b6", "#845ec2", "#2d3142",
];
const colorPalette = document.getElementById("colorPalette");
const colorSwatches = TOOLBAR_COLORS.map((c) => {
  const sw = document.createElement("button");
  sw.type = "button";
  sw.className = "color-swatch";
  sw.style.background = c;
  if (c === TOOLBAR_COLORS[0]) sw.classList.add("active");
  sw.addEventListener("click", () => {
    editor.setColor(c,true);
    colorSwatches.forEach((s) => s.classList.remove("active"));
    sw.classList.add("active");
  });
  colorPalette.appendChild(sw);
  return sw;
});
editor.setColor(TOOLBAR_COLORS[0]);

document.getElementById("btnCopy").addEventListener("click", () => editor.copySelected());
document.getElementById("btnPaste").addEventListener("click", () => editor.pasteClipboard());
document.getElementById("btnDelete").addEventListener("click", () => editor.deleteSelected());
document.getElementById("btnUndo").addEventListener("click", () => editor.undo());
document.getElementById("btnClear").addEventListener("click", () => {
  if (confirm("ล้างภาพทั้งหมดหรือไม่?")) editor.clearAll();
});
document.getElementById("btnZoomIn").addEventListener("click", () => editor.zoomBy(0.1));
document.getElementById("btnZoomOut").addEventListener("click", () => editor.zoomBy(-0.1));
function updateZoomLabel() {
  document.getElementById("zoomLabel").textContent = Math.round(editor.scale * 100) + "%";
}
updateZoomLabel();

// keyboard shortcuts
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT" || document.activeElement?.isContentEditable) return;
  const shortcutKey = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && shortcutKey === "z") { e.preventDefault(); editor.undo(); }
  if ((e.ctrlKey || e.metaKey) && (shortcutKey === "c" || e.code === "KeyC") && editor.copySelected()) e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && (shortcutKey === "v" || e.code === "KeyV") && editor.pasteClipboard()) e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && (e.key === "+" || e.key === "=")) {
    e.preventDefault();
    editor.zoomBy(0.1);
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "-") {
    e.preventDefault();
    editor.zoomBy(-0.1);
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "0") {
    e.preventDefault();
    editor.zoomBy(1 - editor.scale);
  }
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); editor.deleteSelected(); }
});

// ---- problem panel ----
const problemText = document.getElementById("problemText");
const fontSizeRange = document.getElementById("fontSizeRange");
const problemIndexLabel = document.getElementById("problemIndex");
const fileUpload = document.getElementById("fileUpload");
const saveStatus = document.getElementById("saveStatus");
const featured = [
 {model:"sugar",question:"ร้านค้ามีน้ำตาลทรายถุงใหญ่หนักถุงละ 2.4 กิโลกรัม จำนวน 3 ถุง นำมารวมกับน้ำตาลทรายที่เหลืออยู่เดิมอีก 1.8 กิโลกรัม นำน้ำตาลทรายทั้งหมดมาบรรจุใส่ถุงเล็ก ถุงละ 0.5 กิโลกรัม จะได้ทั้งหมดกี่ถุง"},
 {model:"ribbon",question:"ใบบัวมีริบบิ้นยาว 3.75 เมตร ซื้อเพิ่มมาอีก 2.45 เมตร จากนั้นนำไปผูกกล่องของขวัญ 2.6 เมตร ริบบิ้นที่เหลือนำมาตัดแบ่งเป็นเส้นยาวเส้นละ 0.45 เมตร จะได้ทั้งหมดกี่เส้น"}
]
const DEFAULT_PROBLEMS = [
  ...featured.map(item=>item.question),
  "กระสอบข้าวสารใบหนึ่งมีน้ำหนักเป็น 3 เท่าของน้ำหนักตัวแทนคนที่ 2 กระสอบข้าวสารหนักกี่กิโลกรัม",
  "สมมติมีข้าวสารหนักเท่ากับน้ำหนักของตัวแทนคนที่ 3 ถ้านำข้าวสารมาแบ่งใส่ถุง ถุงละ 0.5 กิโลกรัม จะได้ข้าวสารเต็มถุงกี่ถุง และเหลือข้าวสารกี่กิโลกรัม",
  "ต้นกล้าซื้อนม 3 กล่อง กล่องละ 7.50 บาท และขนมปัง 1 ชิ้น ราคา 12.75 บาท ถ้าต้นกล้าจ่ายเงินด้วยธนบัตร 50 บาท จะได้รับเงินทอนกี่บาท",
  "หลังเล่นกีฬา นักเรียนเทน้ำจากขวดสองใบลงในเหยือก ขวดแรกมีน้ำ 1.8 ลิตร ขวดที่สองมีน้ำ 0.9 ลิตร จากนั้นครูเทน้ำให้เพื่อน ๆ ไป 0.7 ลิตร ถ้านำน้ำที่เหลือมาแบ่งใส่แก้ว แก้วละ 0.2 ลิตร จะได้น้ำประมาณกี่แก้ว",
  "โรงอาหารซื้อข้าวสาร 4 ถุง ถุงละ 2.75 กิโลกรัม ใช้ไป 3.5 กิโลกรัม แล้วแบ่งข้าวสารที่เหลือใส่กล่อง กล่องละ 0.75 กิโลกรัม จะได้กี่กล่อง",
  "นักเรียนมีแป้ง 2.35 กิโลกรัม ซื้อเพิ่ม 1.65 กิโลกรัม ใช้ทำขนม 0.8 กิโลกรัม แล้วแบ่งแป้งที่เหลือใส่ถุง ถุงละ 0.4 กิโลกรัม จะได้กี่ถุง",
  "แม่ค้าขายแตงโม 3 ลูก ลูกละ 24.50 บาท และขายมะละกอ 2 ลูก ลูกละ 18.75 บาท แม่ค้าขายผลไม้ทั้งหมดได้เงินกี่บาท",
  "กลุ่มนักเรียนซื้อสมุด 6 เล่ม เล่มละ 12.50 บาท และจ่ายค่ากระดาษห่อรวม 15 บาท ถ้านักเรียน 5 คนออกเงินเท่า ๆ กัน แต่ละคนต้องจ่ายกี่บาท",
  "ผ้าม้วนแรกยาว 7.25 เมตร ม้วนที่สองยาวกว่าม้วนแรก 1.5 เมตร ช่างใช้ผ้าจากสองม้วนรวมกันไป 6.4 เมตร จะเหลือผ้ารวมกี่เมตร",
  "น้ำส้ม 3 เหยือกมีน้ำส้มเหยือกละ 1.25 ลิตร ครูเติมน้ำส้มอีก 0.75 ลิตร แล้วเทน้ำส้มทั้งหมดใส่แก้ว แก้วละ 0.25 ลิตร จะได้กี่แก้ว",
  "ร้านค้ามีน้ำตาล 12.6 กิโลกรัม กันไว้ใช้เอง 1.8 กิโลกรัม นำน้ำตาลที่เหลือบรรจุถุงละ 0.6 กิโลกรัม ถ้าขายหมดในราคาถุงละ 16.50 บาท จะได้เงินกี่บาท",
  "วันแรกนิดเดิน 2.35 กิโลเมตร วันที่สองเดินเป็น 2 เท่าของวันแรก ถ้าตั้งเป้าว่าจะเดินรวม 10 กิโลเมตรในสามวัน วันที่สามต้องเดินอีกกี่กิโลเมตร",
  "ชมรมมีเงิน 250 บาท ซื้อพู่กัน 4 ด้าม ด้ามละ 18.75 บาท แล้วนำเงินที่เหลือแบ่งเป็นงบซื้อสีเท่า ๆ กันสำหรับ 5 กลุ่ม แต่ละกลุ่มจะได้งบกี่บาท",
  "นักเรียนมีด้ายยาว 9.8 เมตร ใช้ทำงานชิ้นแรก 2.4 เมตร และใช้ทำงานชิ้นที่สอง 1.8 เมตร จากนั้นตัดด้ายที่เหลือเป็นเส้นยาวเส้นละ 0.7 เมตร จะได้กี่เส้น",
  "ร้านขนมขายขนม 8 กล่อง กล่องละ 22.50 บาท วันนั้นจ่ายค่าวัตถุดิบ 92.75 บาท และค่ากล่องทั้งหมด 24.50 บาท หลังหักค่าใช้จ่ายแล้วร้านเหลือเงินกี่บาท",
  "โรงเรียนซื้อน้ำดื่ม 4 แพ็ก แพ็กละ 6.75 ลิตร นำไปใช้ที่สนามกีฬา 9 ลิตร แล้วแบ่งน้ำที่เหลือลงในถัง 3 ใบเท่า ๆ กัน ถังแต่ละใบมีน้ำกี่ลิตร",
  "ถังแรกมีน้ำ 15.4 ลิตร ถังที่สองมีน้ำครึ่งหนึ่งของถังแรก เมื่อนำน้ำจากทั้งสองถังมารวมกันแล้วตักออกไป 4.6 ลิตร จะเหลือน้ำกี่ลิตร",
  "ป้าซื้อฝรั่ง 2.5 กิโลกรัม ราคากิโลกรัมละ 32.80 บาท และซื้อมะม่วง 1.5 กิโลกรัม ราคากิโลกรัมละ 46.40 บาท ป้าจ่ายเงินทั้งหมดกี่บาท",
  "ช่างมีลวดยาว 18.6 เมตร ตัดไปใช้ 4 ชิ้น ชิ้นละ 2.35 เมตร แล้วนำลวดที่เหลือมาตัดเป็นชิ้นยาวชิ้นละ 1.15 เมตร จะได้ลวดชิ้นใหม่กี่ชิ้น",
  "นักเรียนเก็บเห็ดได้ 5.4 กิโลกรัมในตอนเช้า และเก็บได้อีก 3.6 กิโลกรัมในตอนบ่าย นำเห็ดทั้งหมดแบ่งใส่ถุง ถุงละ 0.45 กิโลกรัม ถ้าขายหมดในราคาถุงละ 28.50 บาท จะได้เงินกี่บาท",
];

import { practiceSets } from './practice.js'
const practiceIndex=['natural','decimal'].indexOf(new URLSearchParams(location.search).get('practice'))
const practice=practiceSets[practiceIndex]
const worksheetItems = DEFAULT_PROBLEMS.map((question,i)=>({question,model:featured[i]?.model || 'home'+(i+1)})).concat(practiceSets.flat())
const keyPanel=document.getElementById('practiceKey')
let verifiedKeys = null
let keyRequest = 0
function clearKeys() {
  keyRequest++
  verifiedKeys = null
  keyPanel.querySelector('.key-print')?.dispose()
  keyPanel.hidden = true
  keyPanel.open = false
  keyPanel.ontoggle = null
  keyPanel.querySelector('.bar-demo')?.remove()
  keyPanel.querySelector('ol').replaceChildren()
}
async function loadKeys() {
  clearKeys()
  const request = keyRequest
  const account = member()
  if (!account?.adminVerified || !account.staff || !account.token) return
  try {
    const keys = await api('barKeys')
    if (request !== keyRequest || member()?.token !== account.token) return
    verifiedKeys = keys
    refreshKey()
  } catch {
    if (request === keyRequest) clearKeys()
  }
}
window.addEventListener('pagehide',clearKeys)
window.addEventListener('pageshow',loadKeys)
if(practice) document.getElementById('bookTitle').value=['จำนวนนับ','ทศนิยม'][practiceIndex]+' 3 ขั้นตอน'
let problems=practice?.map(item=>item.question) ?? DEFAULT_PROBLEMS.slice(),drawings=[],currentIndex=0;

// Snapshot whatever is currently on the canvas into the drawing slot for
// the problem we're about to navigate away from.
function saveCurrentDrawing() {
  drawings[currentIndex] = editor.snapshot();
}

fontSizeRange.addEventListener("input", () => {
  problemText.style.fontSize = fontSizeRange.value + "px";
});
problemText.style.fontSize = fontSizeRange.value + "px";

problemText.addEventListener("input", () => {
  problems[currentIndex] = problemText.value;
  refreshKey();
});

function refreshKey(){
  if (!verifiedKeys) return
  const item=worksheetItems.find(row=>row.question===problemText.value.trim())
  keyPanel.open=false
  const solution = item && verifiedKeys[item.model]
  keyPanel.hidden = !solution
  setupSolution(keyPanel,solution)
  keyPanel.querySelector('.key-print')?.dispose()
  if (solution) mountKeyPrint(keyPanel,worksheetItems,item,verifiedKeys)

}
function renderProblem() {
  problemText.value = problems[currentIndex] || "";
  refreshKey();
  problemIndexLabel.textContent = `ข้อที่ ${currentIndex + 1}/${problems.length}`;
  editor.restore(drawings[currentIndex]);
}

function flashSaveStatus(msg) {
  saveStatus.textContent = msg;
  saveStatus.classList.remove("hidden");
  clearTimeout(flashSaveStatus._t);
  flashSaveStatus._t = setTimeout(() => saveStatus.classList.add("hidden"), 1800);
}

document.getElementById("btnPrevProblem").addEventListener("click", () => {
  saveCurrentDrawing();
  currentIndex = (currentIndex - 1 + problems.length) % problems.length;
  renderProblem();
});
document.getElementById("btnNextProblem").addEventListener("click", () => {
  saveCurrentDrawing();
  currentIndex = (currentIndex + 1) % problems.length;
  renderProblem();
});

document.getElementById("btnNewProblem").addEventListener("click", () => {
  saveCurrentDrawing();
  problems.push("");
  drawings.push([]);
  currentIndex = problems.length - 1;
  renderProblem();
  problemText.focus();
});

fileUpload.addEventListener("change", async (e) => {
  const files = [...e.target.files];
  if (!files.length) return;
  const allProblems = [];
  for (const file of files) {
    const text = await file.text();
    const parts = text
      .split(/\r?\n\s*\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    allProblems.push(...(parts.length ? parts : [text.trim()]));
  }
  if (allProblems.length) {
    problems = allProblems;
    drawings = allProblems.map(() => []);
    currentIndex = 0;
    renderProblem();scheduleBook();
  }
  fileUpload.value = "";
});



renderProblem();

// ---- calculator ----
const calc = document.getElementById("calculator");
const calcDisplay = document.getElementById("calcDisplay");
const calcGrid = document.getElementById("calcGrid");
const calcWork = document.getElementById("calcWork");
const calcHeader = document.getElementById("calcHeader");

const keys = [
  ["C", "clear"], ["±", "op"], ["%", "op"], ["÷", "op"],
  ["7", ""], ["8", ""], ["9", ""], ["×", "op"],
  ["4", ""], ["5", ""], ["6", ""], ["−", "op"],
  ["1", ""], ["2", ""], ["3", ""], ["+", "op"],
  ["0", ""], [".", ""], ["=", "eq"],
];

// Shows the whole running expression as it's typed (e.g. "1.2+3.4−5.2")
// rather than collapsing to an intermediate result after each operator,
// and evaluates it with normal order of operations (×÷ before +−).
let calcExpr = "";
let calcJustEvaluated = false;
let calcWorkExpr = "";
let calcWorkResult = null;

function renderCalcWork() {
  calcWork.replaceChildren();
  if (!calcWorkExpr || calcWorkResult === null) {
    const hint = document.createElement("div");
    hint.className = "calc-work-hint";
    hint.textContent = "พิมพ์โจทย์แล้วกด = เพื่อดูการตั้งเลข";
    calcWork.appendChild(hint);
    return;
  }

  const tokens = calcWorkExpr.match(/\d+\.?\d*|\.\d+|[+−×÷-]/g) || [];
  let firstNumber = true;
  let pendingOp = "";
  for (const token of tokens) {
    if (["+", "−", "×", "÷", "-"].includes(token)) {
      pendingOp = token === "-" ? "−" : token;
      continue;
    }
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(token)) continue;
    const row = document.createElement("div");
    row.className = "calc-work-row";
    const op = document.createElement("span");
    op.className = "calc-work-op";
    op.textContent = pendingOp;
    const value = document.createElement("span");
    value.className = "calc-work-value";
    value.textContent = token.startsWith(".") ? `0${token}` : token;
    row.append(op, value);
    calcWork.appendChild(row);
    firstNumber = false;
    pendingOp = "";
  }

  const line = document.createElement("div");
  line.className = "calc-work-line";
  const answer = document.createElement("div");
  answer.className = "calc-work-answer";
  answer.textContent = String(calcWorkResult);
  calcWork.append(line, answer);
}

function renderCalc() {
  calcDisplay.value = calcExpr || "0";
  calcDisplay.scrollLeft = calcDisplay.scrollWidth;
  renderCalcWork();
}

function evalExpression(expr) {
  const tokens = expr.match(/\d+\.?\d*|\.\d+|[+\-−×÷]/g) || [];
  if (!tokens.length) return 0;

  let i = 0;
  const terms = [];
  if (tokens[0] === "-" || tokens[0] === "−") {
    terms.push(-parseFloat(tokens[1] ?? "0"));
    i = 2;
  } else {
    terms.push(parseFloat(tokens[0]));
    i = 1;
  }
  while (i < tokens.length - 1) {
    const op = tokens[i];
    const num = parseFloat(tokens[i + 1]);
    if (op === "×") terms.push(terms.pop() * num);
    else if (op === "÷") terms.push(num === 0 ? NaN : terms.pop() / num);
    else terms.push(op, num);
    i += 2;
  }
  let result = terms[0];
  for (let j = 1; j < terms.length; j += 2) {
    result = terms[j] === "+" ? result + terms[j + 1] : result - terms[j + 1];
  }
  return result;
}

function calcInput(key) {
  if (calcJustEvaluated) {
    if (/[0-9.]/.test(key)) {
      calcExpr = "";
      calcWorkExpr = "";
      calcWorkResult = null;
    }
    calcJustEvaluated = false;
  }

  if (key === "C") {
    calcExpr = "";
    calcWorkExpr = "";
    calcWorkResult = null;
  } else if (key === "±") {
    if (/^-?\d+\.?\d*$/.test(calcExpr)) {
      calcExpr = calcExpr.startsWith("-") ? calcExpr.slice(1) : calcExpr ? "-" + calcExpr : "";
    }
  } else if (key === "%") {
    if (/^-?\d+\.?\d*$/.test(calcExpr) && calcExpr) {
      calcExpr = String(parseFloat(calcExpr) / 100);
    }
  } else if (["÷", "×", "−", "+"].includes(key)) {
    if (!calcExpr) {
      if (key === "−") calcExpr = "-";
    } else if (/[+\-−×÷]$/.test(calcExpr)) {
      calcExpr = calcExpr.slice(0, -1) + key;
    } else {
      calcExpr += key;
    }
  } else if (key === "=") {
    if (calcExpr) {
      const clean = calcExpr.replace(/[+\-−×÷]$/, "");
      const result = Math.round(evalExpression(clean) * 1e8) / 1e8;
      calcWorkExpr = clean;
      calcWorkResult = result;
      calcExpr = String(result);
      calcJustEvaluated = true;
    }
  } else if (key === ".") {
    const m = calcExpr.match(/(\d*\.?\d*)$/);
    if (m && !m[0].includes(".")) calcExpr += m[0] === "" ? "0." : ".";
  } else {
    calcExpr += key;
  }
  renderCalc();
}

keys.forEach(([label, cls]) => {
  const b = document.createElement("button");
  b.textContent = label;
  if (cls) b.classList.add(cls);
  b.addEventListener("click", () => calcInput(label));
  calcGrid.appendChild(b);
});
renderCalc();

document.getElementById("btnCalc").addEventListener("click", () => {
  calc.classList.toggle("hidden");
});
document.getElementById("calcClose").addEventListener("click", () => {
  calc.classList.add("hidden");
});

// Drag the calculator by its purple title bar. Converting right/bottom to
// left/top at drag start keeps the movement smooth and clamps it on-screen.
let calcDrag = null;
calcHeader.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button")) return;
  e.preventDefault();
  const rect = calc.getBoundingClientRect();
  calc.style.left = `${rect.left}px`;
  calc.style.top = `${rect.top}px`;
  calc.style.right = "auto";
  calc.style.bottom = "auto";
  calcDrag = { pointerId: e.pointerId, dx: e.clientX - rect.left, dy: e.clientY - rect.top };
  calcHeader.setPointerCapture(e.pointerId);
  calc.classList.add("dragging");
});
calcHeader.addEventListener("pointermove", (e) => {
  if (!calcDrag || calcDrag.pointerId !== e.pointerId) return;
  const maxX = Math.max(0, window.innerWidth - calc.offsetWidth);
  const maxY = Math.max(0, window.innerHeight - calc.offsetHeight);
  calc.style.left = `${Math.min(maxX, Math.max(0, e.clientX - calcDrag.dx))}px`;
  calc.style.top = `${Math.min(maxY, Math.max(0, e.clientY - calcDrag.dy))}px`;
});
function stopCalcDrag(e) {
  if (!calcDrag || calcDrag.pointerId !== e.pointerId) return;
  calcDrag = null;
  calc.classList.remove("dragging");
}
calcHeader.addEventListener("pointerup", stopCalcDrag);
calcHeader.addEventListener("pointercancel", stopCalcDrag);

// Calculator keyboard input: digits, ., + - * / (mapped to our −/×/÷),
// Enter/= to compute, Escape/C to clear, Backspace to delete a digit.
const CALC_KEY_MAP = { "*": "×", "/": "÷", "-": "−" };
window.addEventListener("keydown", (e) => {
  if (calc.classList.contains("hidden")) return;
  // Leave Ctrl/Cmd shortcuts (copy, paste, undo, zoom) to the editor.
  if (e.ctrlKey || e.metaKey) return;
  const tag = document.activeElement.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT" || document.activeElement.isContentEditable) return;

  const key = CALC_KEY_MAP[e.key] || e.key;
  if (/^[0-9]$/.test(key) || key === "." || ["+", "−", "×", "÷"].includes(key)) {
    e.preventDefault();
    calcInput(key);
  } else if (key === "Enter" || key === "=") {
    e.preventDefault();
    calcInput("=");
  } else if (key === "Escape" || key === "c" || key === "C") {
    e.preventDefault();
    calcInput("C");
  } else if (key === "Backspace") {
    e.preventDefault();
    calcExpr = calcExpr.slice(0, -1);
    calcWorkExpr = "";
    calcWorkResult = null;
    renderCalc();
  }
});

// ---- scratch paper (freehand pen/finger drawing area) ----
const scratchPad = new ScratchPad(document.getElementById("scratchpad"));
document.getElementById("btnScratch").addEventListener("click", () => scratchPad.toggle());

// ---- print to PDF (A4) ----
// Fills in the print-only worksheet header (name/class/number blanks +
// a plain-text copy of the current problem, prefixed "-ข้อ N") right
// before printing, whether triggered by our button or Ctrl+P/Cmd+P.
const printProblemText = document.getElementById("printProblemText");
function preparePrintSheet() {
  if (document.querySelector("#pdfShow[open]")) return;
  printProblemText.textContent = `-ข้อ ${currentIndex + 1} ${problemText.value.trim()}`;
  editor.setPrintMode(true);
}
window.addEventListener("beforeprint", preparePrintSheet);
window.addEventListener("afterprint", () => editor.setPrintMode(false));
const worksheetFonts = Promise.all([
  document.fonts.load('400 30px Sarabun', 'แบบฝึกหัด ๒.๕ × ๔'),
  document.fonts.load('700 38px Sarabun', 'แบบฝึกหัด ๒.๕ × ๔'),
]).catch(() => []);
document.getElementById("btnPrintPdf").addEventListener("click", async () => {
  const image = document.getElementById("printWorksheetImage");
  try {
    await Promise.all([worksheetFonts,worksheetLogoReady]);
    image.src = createWorksheetCanvas().toDataURL("image/png");
    await image.decode();
    document.body.classList.add("print-export-sheet");
    window.print();
  } catch {
    document.body.classList.remove("print-export-sheet");
    alert("เตรียมพิมพ์ไม่สำเร็จ กรุณาลองส่งออก PDF");
  }
});
window.addEventListener("afterprint", () => document.body.classList.remove("print-export-sheet"));

// ---- save image / create PDF / append to an existing PDF ----
const existingPdfInput = document.getElementById("existingPdfInput");

function safeFilename(name) {
  return name.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "-").slice(0, 60) || "barbew";
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function canvasToBlob(source, type = "image/png") {
  return new Promise((resolve, reject) => {
    source.toBlob((blob) => blob ? resolve(blob) : reject(new Error("สร้างไฟล์ภาพไม่สำเร็จ")), type);
  });
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = Array.from(text || "");
  const lines = [];
  let line = "";
  for (const char of words) {
    const next = line + char;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line.trim());
      line = char;
    } else {
      line = next;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function createWorksheetCanvas() {
  const drawing = editor.createExportCanvas(true);
  const page = document.createElement("canvas");
  page.width = 1240;
  page.height = 1754;
  const ctx = page.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, page.width, page.height);

  ctx.strokeStyle = "#daac80";
  ctx.lineWidth = 5;
  ctx.strokeRect(34, 34, page.width - 68, page.height - 68);
  ctx.strokeStyle = "#f3dfc9";
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, page.width - 88, page.height - 88);
  if (worksheetLogo.naturalWidth) ctx.drawImage(worksheetLogo, 1060, 48, 125, 125);

  ctx.fillStyle = "#2d3142";
  ctx.textAlign = "center";
  ctx.font = "bold 38px Sarabun, Tahoma, sans-serif";
  ctx.fillText("แบบฝึกหัดโจทย์ปัญหา Bar Model", page.width / 2, 200);
  let fontSize = 30;
  let lines;
  let lineHeight;
  do {
    ctx.font = `${fontSize}px Sarabun, Tahoma, sans-serif`;
    lineHeight = Math.ceil(fontSize * 1.47);
    lines = wrapCanvasText(ctx, `ข้อ ${currentIndex + 1}  ${problemText.value.trim()}`, 1000);
    if (255 + lines.length * lineHeight < 1100 || fontSize <= 12) break;
    fontSize -= 2;
  } while (true);
  lines.forEach((line, i) => ctx.fillText(line, page.width / 2, 255 + i * lineHeight));

  const top = Math.min(285 + lines.length * lineHeight, page.height - 100);
  const maxW = 1100;
  const maxH = page.height - top - 70;
  const ratio = Math.min(maxW / drawing.width, maxH / drawing.height, 1);
  const width = drawing.width * ratio;
  const height = drawing.height * ratio;
  ctx.drawImage(drawing, (page.width - width) / 2, top, width, height);
  return page;
}

async function worksheetPdfBytes(existingBytes = null) {
  const pdf = existingBytes ? await PDFDocument.load(existingBytes) : await PDFDocument.create();
  await worksheetFonts;
  await worksheetLogoReady;
  const worksheet = createWorksheetCanvas();
  const png = await pdf.embedPng(await canvasToBlob(worksheet).then((b) => b.arrayBuffer()));
  const page = pdf.addPage([595.28, 841.89]);
  const margin = 24;
  const scale = Math.min((page.getWidth() - margin * 2) / png.width, (page.getHeight() - margin * 2) / png.height);
  const width = png.width * scale;
  const height = png.height * scale;
  page.drawImage(png, {
    x: (page.getWidth() - width) / 2,
    y: (page.getHeight() - height) / 2,
    width,
    height,
  });
  return pdf.save();
}

document.getElementById("btnSaveImage").addEventListener("click", async () => {
  try {
    await worksheetFonts;
    await worksheetLogoReady;
    const blob = await canvasToBlob(createWorksheetCanvas());
    downloadBlob(blob, `${safeFilename(`barbew-ข้อ-${currentIndex + 1}`)}.png`);
  } catch {
    alert("บันทึกภาพไม่สำเร็จ กรุณาลองใหม่");
  }
});

document.getElementById("btnExportPdf").addEventListener("click", async () => {
  try {
    const bytes = await worksheetPdfBytes();
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), `${safeFilename(`barbew-ข้อ-${currentIndex + 1}`)}.pdf`);
  } catch {
    alert("ส่งออก PDF ไม่สำเร็จ กรุณาลองใหม่");
  }
});

existingPdfInput.addEventListener("change", async () => {
  const file = existingPdfInput.files?.[0];
  if (!file) return;
  try {
    const bytes = await worksheetPdfBytes(await file.arrayBuffer());
    const base = file.name.replace(/\.pdf$/i, "");
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), `${safeFilename(base)}-เพิ่มผลงาน.pdf`);
  } catch (error) {
    alert("ไม่สามารถเพิ่มผลงานลง PDF นี้ได้ กรุณาตรวจสอบว่าไฟล์ไม่เสียหายหรือมีรหัสผ่าน");
    console.error(error);
  } finally {
    existingPdfInput.value = "";
  }
});
import {api,member} from './member.js'
const who=member(),titleBox=document.getElementById('bookTitle'),saveBtn=document.getElementById('btnSaveProblem'),sendBtn=document.getElementById('sendBook')
let bookID=crypto.randomUUID(),version=0,parentID=null,changed=false,delayBook,chainBook=Promise.resolve(),sentBook=false
function scheduleBook(){
 if(!who||sentBook)return
 saveBtn.textContent='รอบันทึก'
 changed=true
 clearTimeout(delayBook)
 delayBook=setTimeout(()=>saveBook(false),1500)
}
function saveBook(send){
 if(!who){flashSaveStatus('เข้าสู่ระบบเพื่อบันทึกงาน หรือดาวน์โหลด PDF');return}
 clearTimeout(delayBook)
 chainBook=chainBook.then(async()=>{
 if(sentBook)return
 if(send&&!confirm('ส่งชุดงานให้ครู โดยใช้ข้อที่กำลังเปิดเป็นหน้าตัวอย่าง?'))return
 saveCurrentDrawing()
 changed=false
 saveBtn.textContent='กำลังบันทึก…'
 if(send)document.body.inert=true
 const body={problems,drawings,currentIndex,strokes:scratchPad.strokes,prompt:problemText.value,image:createWorksheetCanvas().toDataURL('image/jpeg',.76)}
 const result=await api('write',{id:bookID,kind:'bar',parent:parentID,ver:version,title:titleBox.value.trim()||problemText.value.slice(0,60)||'งาน BarBew',body,send})
 version=result.ver
 sentBook=send
 saveBtn.textContent='✓ บันทึกแล้ว'
 if(send)location.href='/club/#books'
 else history.replaceState(null,'','/?book='+bookID)
 }).catch(e=>{changed=true;saveBtn.textContent='ลองบันทึกอีกครั้ง';document.body.inert=false;alert(e.message)})
 return chainBook
}
saveBtn.onclick=()=>saveBook(false)
sendBtn.onclick=()=>saveBook(true)
if(who){
 document.getElementById('clubLink').textContent='👤 '+who.profile.name
 const params=new URLSearchParams(location.search),id=params.get('book')||params.get('copy')
 async function openBook(){
 if(id){
 document.body.inert=true
 const b=await api('read',{id})
 if(b.kind!=='bar'||b.body.tool)throw Error('ชุดงานไม่ถูกต้อง')
 if(params.has('book')&&!b.sent){bookID=id;version=b.ver}else parentID=id
 titleBox.value=b.title
 ;({problems,drawings,currentIndex}=b.body)
 renderProblem()
 scratchPad.strokes=b.body.strokes||[]
 scratchPad._redraw()
 document.body.inert=false
 if(who.staff&&params.has('copy')){saveBtn.hidden=sendBtn.hidden=true;titleBox.readOnly=true;return}
 }
 for(const evt of ['input','change','pointerup','keyup'])document.addEventListener(evt,e=>{
 if(!e.target.closest('a,#practiceKey,#sendBook,#btnSaveProblem,#pdfShow,#presentPdf,#pdfPicker')&&(evt!=='pointerup'||e.target.closest('canvas,button,svg,.block')))scheduleBook()
 })
 window.addEventListener('beforeunload',e=>{if(changed||saveBtn.textContent==='กำลังบันทึก…'){e.preventDefault();e.returnValue=''}})
 document.addEventListener('click',async e=>{
 const a=e.target.closest('a[href^="/"]')
 if(!a)return
 e.preventDefault()
 if(changed)await saveBook(false)
 await chainBook
 if(!changed)location.href=a.href
 })
 }
 openBook().catch(e=>{alert(e.message);location.href='/club/'})
}else{
 for(const a of document.querySelectorAll('a[href="/decimal/"],a[href="/board/"]')) {a.target='_blank';a.rel='noopener'}
 saveBtn.hidden=true; saveBtn.style.display='none'
 titleBox.hidden=sendBtn.hidden=true
}
