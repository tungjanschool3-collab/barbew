import { PDFDocument } from "pdf-lib";
import { segments } from "./quest-bank.js";
import { working } from "./quest-working.js";
const ink = "#182f52",
  blue = "#2458ae",
  green = "#086956",
  muted = "#455d7b",
  red = "#b73727";
export function teacherPage(p) {
  const c = document.createElement("canvas");
  c.width = 1488;
  c.height = 2105;
  c.setAttribute("aria-label", "เฉลย 6 ขั้น " + p.id);
  const g = c.getContext("2d");
  function box(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function text(
    s,
    x,
    y,
    width,
    size = 32,
    color = ink,
    bold = false,
    align = "left",
  ) {
    g.font = (bold ? "bold " : "") + size + "px Tahoma, sans-serif";
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(String(s), x, y, width);
  }
  function title(s, y) {
    box(54, y, 1380, 56, "#e8f1ff");
    box(54, y, 9, 56, blue);
    text(s, 81, y + 40, 1320, 32, blue, true);
  }
  function center(s, x, y, w, size, color, bold) {
    text(s, x, y, w, size, color, bold, "center");
  }
  function bar(row, y) {
    const [a, op, b, , v] = row.e,
      parts = segments(row),
      total = op === "+" || op === "×" ? v : a;
    const packing = op === "÷" && row.unit === "ถุง";
    const unit = packing ? row.reverseUnit : row.unit;
    if (row.compare) {
      const width = (485 * a) / v;
      text("วันแรก", 90, y + 72, 130, 28);
      text("วันที่สอง", 90, y + 137, 130, 28);
      box(243, y + 35, width, 49, "#bcdcff");
      box(243, y + 100, width, 49, "#bcdcff");
      box(243 + width, y + 100, 485 - width, 49, "#ffdf9b");
      center(a, 243 + width / 2, y + 70, width - 6, 28, ink, true);
      center(a, 243 + width / 2, y + 135, width - 6, 28, ink, true);
      center(
        "+" + b,
        243 + width + (485 - width) / 2,
        y + 135,
        485 - width - 6,
        27,
        ink,
        true,
      );
      center(
        "วันที่สองมากกว่า " + b + " " + unit + "  รวมเป็น " + v + " " + unit,
        416,
        y + 191,
        638,
        28,
        muted,
      );
      return;
    }
    const caption =
      op === "×"
        ? a + " " + row.groupName + " " + row.groupName + "ละ " + b + " " + unit
        : packing
          ? "ถุงละ " + b + " " + unit + "  →  " + v + " ถุง"
          : op === "÷"
            ? "แบ่งเท่ากัน " +
              b +
              " " +
              row.groupName +
              " " +
              row.groupName +
              "ละ " +
              v +
              " " +
              unit
            : op === "−"
              ? "ส่วนที่เหลือ " + v + "  •  หักออก " + b + " " + unit
              : "ส่วนแรก " + a + "  +  ส่วนที่เพิ่ม " + b + " " + unit;
    center("ทั้งหมด " + total + " " + unit, 416, y + 42, 660, 30, ink, true);
    box(90, y + 60, 652, 3, muted);
    for (const x of [90, 739]) box(x, y + 60, 3, 12, muted);
    let x = 90;
    parts.forEach((part, i) => {
      const w = (652 * part) / total;
      const cut = op === "−" && i === 1;
      box(x, y + 80, w, 59, cut ? "#b44d2e" : "#3467a4");
      box(
        x + 2,
        y + 82,
        w - 4,
        55,
        cut ? "#ffdebe" : i % 2 ? "#b5ebde" : "#bcdcff",
      );
      if (w >= 46) center(part, x + w / 2, y + 120, w - 6, 29, ink, true);
      else {
        const left = i === 0,
          edge = left ? 85 : 747;
        box(x + w / 2, y + 138, 2, 16, muted);
        text(part, edge, y + 179, 86, 24, red, true, left ? "left" : "right");
      }
      x += w;
    });
    center(caption, 416, y + 190, 475, 28, muted);
  }
  function scratch(row, y) {
    const [a, op, b, , answer] = row.e,
      data = working(row.e);
    if (op === "÷") {
      const { scale, divisor, dividend, quotient, steps } = data;
      center(
        scale > 1 ? "คูณทั้งตัวตั้งและตัวหารด้วย " + scale : "ตั้งหารทีละหลัก",
        1094,
        y + 35,
        595,
        28,
        blue,
        true,
      );
      text(quotient, 1024, y + 97, 160, 34, green, true, "right");
      box(884, y + 106, 149, 3, ink);
      box(884, y + 106, 3, 59, ink);
      text(divisor, 873, y + 151, 85, 33, ink, true, "right");
      text(dividend, 1024, y + 151, 130, 33, ink, true, "right");
      steps.forEach(({ partial, digit, product, rem }, i) => {
        text(
          partial + " − " + product + " = " + rem + "   (ได้ " + digit + ")",
          1060,
          y + 76 + i * 39,
          340,
          27,
          ink,
        );
      });
      center("เศษ 0", 924, y + 200, 195, 26, muted);
      return;
    }
    const { top, bottom, places, marks, result } = data;
    const right = 1100;
    function numeral(value, base, color = ink, emphasis = false) {
      let j = 0;
      for (const ch of [...value].reverse()) {
        if (ch === ".")
          center(".", right - 40 * j + 20, base, 14, 32, color, true);
        else center(ch, right - 40 * j++, base, 38, 38, color, emphasis);
      }
    }
    numeral(top, y + 78);
    numeral(bottom, y + 130);
    center(op, 835, y + 130, 45, 42, blue, true);
    marks.forEach((m, j) => {
      const x = right - 40 * j;
      center(m, x, y + 35, 39, 26, red, true);
      if (op === "−") {
        g.strokeStyle = red;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x - 13, y + 79);
        g.lineTo(x + 13, y + 49);
        g.stroke();
      }
    });
    box(813, y + 145, 317, 3, ink);
    numeral(result, y + 190, green, true);
    box(813, y + 202, 317, 3, green);
    const has = marks.some((v) => v !== undefined);
    const notes =
      op === "×"
        ? [
            "คูณทีละหลัก",
            places ? "ใส่จุดทศนิยม " + places + " ตำแหน่ง" : "เริ่มจากหลักหน่วย",
          ]
        : [
            places ? "ตั้งจุดทศนิยมให้ตรงกัน" : "ตั้งหลักหน่วยให้ตรงกัน",
            op === "−"
              ? has
                ? "กระจายจากหลักซ้าย"
                : "ลบจากขวาไปซ้าย"
              : has
                ? "ทดไปหลักถัดไป"
                : "บวกจากขวาไปซ้าย",
          ];
    if (has) notes.push(op === "−" ? "สีแดง = ค่าหลังยืม" : "สีแดง = ตัวทด");
    notes.forEach((line, i) =>
      text(line, 1150, y + 69 + i * 46, 252, 26, i === 2 ? red : muted),
    );
  }
  box(0, 0, c.width, c.height, "white");
  text("BarBew    /    เฉลยใบงานสำหรับครู", 56, 82, 865, 46, blue, true);
  text(
    p.id +
      "   •   " +
      (p.d ? "ทศนิยม" : "จำนวนนับ") +
      "   •   " +
      ["ง่าย", "ปานกลาง", "ยาก"][p.l - 1],
    1430,
    80,
    520,
    34,
    green,
    true,
    "right",
  );
  box(54, 111, 1380, 151, "#fff5d9");
  const lines = [""];
  g.font = "34px Tahoma, sans-serif";
  for (const { segment } of new Intl.Segmenter("th", {
    granularity: "word",
  }).segment(p.q)) {
    if (g.measureText(lines.at(-1) + segment).width > 1310) lines.push("");
    lines[lines.length - 1] += segment;
  }
  if (lines.length > 3) throw Error(p.id + " story too long");
  lines.forEach((s, i) => text(s, 79, 160 + i * 43, 1320, 34));
  title("1   สิ่งที่โจทย์ต้องการหา     " + p.goal, 282);
  text("2   ข้อมูลที่โจทย์กำหนด", 78, 375, 1300, 32, blue, true);
  p.facts.forEach((v, i) =>
    text("• " + v, 78 + 670 * (i % 2), 414 + 36 * Math.floor(i / 2), 650, 28),
  );
  title("3   ลำดับการคิดและประโยคสัญลักษณ์", 466);
  p.s.forEach(({ e, label, unit }, i) => {
    text(i + 1 + ".  " + label, 80, 575 + i * 52, 667, 32);
    text(e.join("  ") + "  " + unit, 783, 575 + i * 52, 620, 34, ink, true);
  });
  title("4   แสดงวิธีทำด้วยบาร์โมเดล", 705);
  text("วิธีทดและการตั้งคำนวณ", 802, 745, 580, 32, blue, true);
  const stride = 812 / p.l;
  p.s.forEach((row, i) => {
    const y = 770 + i * stride;
    box(55, y, 1378, stride - 8, i % 2 ? "#f6f9fd" : "#fbfcff");
    box(769, y, 3, stride - 8, "#d3dfed");
    const off = y + (p.l === 1 ? 60 : p.l === 2 ? 15 : 3);
    text(
      i +
        1 +
        ".  " +
        row.label +
        "    " +
        [...row.e.slice(0, 4), "?"].join(" ") +
        " " +
        row.unit,
      83,
      off + 37,
      661,
      28,
      blue,
      true,
    );
    bar(row, off + 48);
    scratch(row, off + 45);
    if (p.l < 3) {
      const data = working(row.e);
      const explanations =
        row.e[1] === "÷"
          ? data.steps.map(
              ({ partial, digit, product, rem }) =>
                partial +
                " ÷ " +
                data.divisor +
                " ได้ " +
                digit +
                "  ลบออก " +
                product +
                " เหลือ " +
                rem,
            )
          : data.steps;
      if (p.l === 1) {
        box(79, y + 374, 1328, 365, "#eaf4f9");
        text("อธิบายการคำนวณทีละหลัก", 110, y + 431, 1210, 34, blue, true);
        explanations.forEach((line, j) =>
          text(j + 1 + ".   " + line, 115, y + 495 + 55 * j, 1210, 33),
        );
        text(
          "จึงได้ " + row.label + " " + row.e[4] + " " + row.unit,
          115,
          y + 710,
          1210,
          34,
          green,
          true,
        );
      } else {
        explanations.forEach((line, j) =>
          text(
            j + 1 + ". " + line,
            84 + 661 * (j % 2),
            y + 315 + 50 * Math.floor(j / 2),
            640,
            26,
            muted,
          ),
        );
      }
    }
  });
  box(54, 1589, 1380, 63, "#def6ee");
  text(
    "ตอบ    " + p.goal + "   " + p.ans + " " + p.unit,
    81,
    1634,
    1319,
    36,
    green,
    true,
  );
  title("5   ตรวจสอบความถูกต้อง", 1670);
  const [a, op, b, , v] = p.s.at(-1).e;
  const proof =
    op === "+"
      ? [v, "−", a, "=", b]
      : op === "−"
        ? [v, "+", b, "=", a]
        : op === "×"
          ? [v, "÷", a, "=", b]
          : [v, "×", b, "=", a];
  text(
    "ตรวจจากบาร์   " +
      proof.join("  ") +
      "    •    ผลลัพธ์ตรงกับข้อมูล    •    หน่วยที่โจทย์ถามคือ " +
      p.unit,
    79,
    1770,
    1325,
    30,
  );
  title("6   คาดคะเน คิดย้อนกลับ และสรุปผล", 1794);
  text(
    "ปัดเป็น" +
      (p.d || p.ans < 5 ? "จำนวนเต็ม" : "พหุคูณของ 5") +
      "ที่ใกล้ที่สุด ได้ประมาณ " +
      p.estimate +
      " " +
      p.unit +
      "   •   สมเหตุสมผล",
    79,
    1892,
    1325,
    30,
  );
  p.inverse.forEach((e, i) => {
    const j = p.l - i - 1;
    text(
      "ย้อนขั้นที่ " + (j + 1) + "     " + e.join("  ") + "  " + p.s[j].reverseUnit,
      79,
      1936 + i * 41,
      860,
      30,
    );
    text(
      "ตรงกับ" + (j ? p.s[j - 1].label : "ข้อมูลตั้งต้น"),
      967,
      1936 + i * 41,
      430,
      28,
      green,
      true,
    );
  });
  text(
    "สรุป    " + p.goal + "   " + p.ans + " " + p.unit,
    78,
    2070,
    1330,
    32,
    green,
    true,
  );
  return c;
}
export async function teacherPDF(items, onPage) {
  const doc = await PDFDocument.create();
  for (const [i, p] of items.entries()) {
    const c = teacherPage(p);
    const blob = await new Promise((resolve) =>
      c.toBlob(resolve, "image/jpeg", 0.94),
    );
    c.width = c.height = 1;
    const img = await doc.embedJpg(await blob.arrayBuffer());
    const page = doc.addPage([595.28, 841.89]);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: page.getWidth(),
      height: page.getHeight(),
    });
    onPage(i + 1);
  }
  return doc.save();
}
