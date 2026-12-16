import { PDFDocument } from "pdf-lib";
import { task, levels, missions, rubric } from "./thai.js";
import { descriptors, weights } from "./reading-rules.js";
import { paperImage } from "./paper-image.js";

const letters = "กขคงจฉ";
const words = new Intl.Segmenter("th", { granularity: "word" });
const ink = "#193452",
  green = "#076459",
  blue = "#174a91";

// Keep the same letter assignments across separately printed papers and keys.
export function printTask(story, m, i) {
  const q = task(story, m, i);
  let seed = 2166136261;
  for (const ch of JSON.stringify([story.key, m, i, q.options]))
    seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  for (let j = q.options.length - 1; j > 0; j--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const k = Math.floor((seed / 4294967296) * (j + 1));
    [q.options[j], q.options[k]] = [q.options[k], q.options[j]];
  }
  const codes = q.correct.map((x) => letters[q.options.indexOf(x)]);
  return { ...q, codes };
}

function pageImage({ s, m, id }, teacher, checks) {
  const c = document.createElement("canvas");
  c.width = 1488;
  c.height = 2105;
  const g = c.getContext("2d", { willReadFrequently: true });
  const color = teacher ? green : blue,
    pale = teacher ? "#e2f6ef" : "#e9f2ff";
  const tasks = [0, 1, 2, 3].map((i) => printTask(s, m, i));
  const question = m ? s.summaryAsk : s.ask;
  const cache = new Map();
  function layout(size, paint) {
    let y = 154;
    function box(x, top, w, h, fill) {
      if (!paint) return;
      g.fillStyle = fill;
      g.fillRect(x, top, w, h);
    }
    function text(value, x, base, width, px = size, bold = false, fill = ink) {
      if (!paint) return;
      g.font = (bold ? "bold " : "") + px + "px Tahoma";
      g.fillStyle = fill;
      g.fillText(value, x, base, width);
    }
    function block(value, x, top, width, bold = false, fill = ink) {
      const font = (bold ? "bold " : "") + size + "px Tahoma";
      const key = [value, width, font].join("|");
      let lines = cache.get(key);
      if (!lines) {
        g.font = font;
        lines = [""];
        for (const { segment } of words.segment(value)) {
          if (
            lines.at(-1) &&
            g.measureText(lines.at(-1) + segment).width > width
          )
            lines.push("");
          lines[lines.length - 1] += lines.at(-1)
            ? segment
            : segment.trimStart();
        }
        cache.set(key, lines);
      }
      const h = Math.ceil(size * 1.34);
      lines.forEach((line, i) =>
        text(line, x, top + size + i * h, width, size, bold, fill),
      );
      return top + h * lines.length;
    }
    function heading(n, label, reserve = 0) {
      y += 9;
      box(66, y, 1356, size + 19, pale);
      box(66, y, 55, size + 19, color);
      text(n, 83, y + size + 4, 35, size, true, "#ffffff");
      text(label, 138, y + size + 4, 1250 - reserve, size, true, color);
      y += size + 27;
    }
    box(0, 0, c.width, c.height, "white");
    text("ยอดนักอ่าน  /  ภาษาไทย ป.6", 66, 87, 650, 41, true, color);
    box(1032, 45, 390, 60, color);
    text(
      teacher ? "เฉลยครู  •  10 คะแนน" : "ใบงานนักเรียน",
      1060,
      87,
      335,
      32,
      true,
      "white",
    );
    text(
      id + "    /    " + missions[m] + "    •    " + levels[s.level],
      68,
      136,
      1350,
      29,
      true,
    );
    if (!teacher) {
      text(
        "ชื่อ–สกุล ................................................................................ ชั้น ................ เลขที่ ............ วันที่ ...........................",
        66,
        y + 32,
        1350,
        30,
      );
      y += 51;
    }
    box(66, y, 7, 40, color);
    text(s.title, 90, y + 33, 1300, 36, true, color);
    y += 51;
    for (const t of s.text) y = block(t, 76, y, 1336) + 3;
    if (s.chart) {
      const h = size + 9;
      const rows = [[s.chart[0], "สัปดาห์แรก", "สัปดาห์ที่สอง"], ...s.chart.slice(1)];
      for (const [i, row] of rows.entries()) {
        box(76, y, 1336, h, i ? "#f5f7fa" : pale);
        row.forEach((v, j) =>
          text(v, [90, 835, 1135][j], y + size, [730, 260, 260][j], size, !i),
        );
        y += h;
      }
    }
    for (const [i, q] of tasks.entries()) {
      const count = q.correct.length;
      heading(i + 1, q.prompt, teacher ? 0 : 75 * count + 70);
      if (teacher) {
        for (const [j, v] of q.correct.entries())
          y = block(q.codes[j] + ".  " + v, 88, y, 1312);
      } else {
        const x = 1415 - count * 75;
        text("ตอบ", x - 69, y - 24, 57, size - 2, true, color);
        for (let j = 0; j < count; j++) {
          box(x + j * 75, y - size - 22, 58, size + 8, color);
          box(x + 2 + j * 75, y - size - 20, 54, size + 4, "white");
        }
        for (let j = 0; j < q.options.length; j += 2) {
          const col = (k) =>
            block(letters[k] + ". " + q.options[k], k % 2 ? 762 : 78, y, 644);
          y = Math.max(col(j), j + 1 < q.options.length ? col(j + 1) : y);
        }
      }
    }
    heading(
      5,
      teacher
        ? "แนวคำตอบ • ยอมรับถ้อยคำอื่นที่สื่อความหมายถูกต้อง"
        : "เขียนคำตอบด้วยภาษาของตนเอง",
    );
    y = block(
      !teacher && !m
        ? "ตอบคำถามที่เลือกในขั้นที่ 1 พร้อมใช้หลักฐาน 2 ส่วนจากเรื่อง"
        : question,
      78,
      y,
      1330,
      true,
    );
    if (teacher) y = block(m ? s.summary : s.reason, 78, y + 6, 1330);
    else {
      const room = Math.max(
        225,
        2010 - y - (size + 38) - 3 * Math.ceil(size * 1.34),
      );
      const lines = Math.max(4, Math.floor(room / 59));
      for (let i = 1; i <= lines; i++)
        box(78, y + (room * i) / lines - 3, 1330, 2, "#93a7bb");
      y += room;
    }
    heading(
      6,
      teacher ? "ประเด็นตรวจทาน" : "ตรวจทานก่อนส่ง • ทำเครื่องหมายเมื่อครบแต่ละข้อ",
    );
    for (const t of checks) {
      if (!teacher) {
        box(78, y + 5, 23, 23, ink);
        box(80, y + 7, 19, 19, "white");
      }
      y = block(teacher ? "• " + t : t, teacher ? 78 : 116, y, 1290);
    }
    if (teacher) {
      y += 10;
      box(66, y, 1356, 3, color);
      y = block(
        "เกณฑ์งานเขียนขั้นที่ 5  •  รวม 10 คะแนน  |  ขั้นอื่นใช้ฝึก ไม่บวกคะแนน",
        76,
        y + 10,
        1336,
        true,
        color,
      );
      rubric[m].forEach((label, i) => {
        y = block(
          label + " (" + weights[m][i] + ")   " + descriptors[m][i],
          76,
          y + 5,
          1336,
        );
      });
      y = block(
        "ให้ 0 ในด้านที่ไม่พบหลักฐานตามเกณฑ์ • เว้นว่างหรือเขียนไม่เกี่ยวกับเรื่อง ให้ 0 ทั้งงาน",
        76,
        y + 8,
        1336,
        true,
        color,
      );
    }
    return y;
  }
  for (let size = 32; size >= 23; size--) {
    if (layout(size, false) <= 2042) {
      layout(size, true);
      return c;
    }
  }
  throw Error("เนื้อหายาวเกินหนึ่งหน้า A4 • " + s.title);
}

export async function readingPDF(items, teacher, reviewItems, progress) {
  const doc = await PDFDocument.create();
  doc.setTitle("ยอดนักอ่าน ป.6 • " + (teacher ? "เฉลยครู" : "ใบงานนักเรียน"));
  for (const [i, item] of items.entries()) {
    progress(i + 1);
    const canvas = pageImage(item, teacher, reviewItems(item.m));
    const img = await doc.embedJpg(await paperImage(canvas));
    const page = doc.addPage([595.28, 841.89]);
    page.drawImage(img, { x: 0, y: 0, ...page.getSize() });
  }
  return doc.save();
}
