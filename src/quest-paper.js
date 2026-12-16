import { PDFDocument } from "pdf-lib";
export const checks = [
  "สิ่งที่ต้องการหา",
  "ข้อมูลครบถ้วน",
  "ลำดับการคิด",
  "ประโยคสัญลักษณ์",
  "รูปบาร์โมเดล",
  "วิธีคำนวณ",
  "คำตอบและหน่วย",
];
export async function pdf(items, user, draft = false) {
  const doc = await PDFDocument.create();
  for (const [p, w] of items) {
    const page = doc.addPage([595.28, 841.89]);
    const c = document.createElement("canvas");
    c.width = 1488;
    c.height = 2105;
    const g = c.getContext("2d");
    function box(x, y, width, height, color = "#edf3ff") {
      g.fillStyle = color;
      g.fillRect(x, y, width, height);
    }
    function text(s, x, y, max = 1340, size = 32, bold = false) {
      g.font = (bold ? "bold " : "") + size + "px Tahoma,sans-serif";
      g.fillStyle = "#203456";
      g.fillText(s, x, y, max);
    }
    function section(s, y) {
      box(55, y, 1378, 63);
      text(s, 75, y + 44, 1320, 34, true);
    }
    box(0, 0, c.width, c.height, "white");
    text("BarBew   /   ใบงานนักอ่านพิชิตโจทย์", 65, 85, 940, 48, true);
    text(
      p.id + "   •   " + (p.d ? "ทศนิยม" : "จำนวนนับ") + "   " + p.l + " ขั้นตอน",
      1020,
      85,
      400,
    );
    text("ชื่อ " + user.name, 65, 146, 990);
    text("ชั้น " + user.grade, 1080, 146, 330);
    box(55, 175, 1378, 150, "#fff5d6");
    let lines = [""];
    g.font = "34px Tahoma,sans-serif";
    for (const { segment } of new Intl.Segmenter("th", {
      granularity: "word",
    }).segment(p.q)) {
      if (g.measureText(lines.at(-1) + segment).width > 1310) lines.push("");
      lines[lines.length - 1] += segment;
    }
    lines.forEach((line, i) => text(line, 80, 223 + i * 44, 1320, 34));
    section("1   สิ่งที่ต้องการหา     " + w.picks[0][0], 345);
    text("2   ข้อมูลที่โจทย์กำหนด", 75, 466, 1320, 34, true);
    w.picks[1].forEach((v, i) =>
      text("• " + v, 75 + 670 * (i % 2), 505 + 37 * Math.floor(i / 2), 650, 28),
    );
    section("3   วิเคราะห์ลำดับการคิด", 560);
    box(755, 560, 678, 63);
    text("4   ประโยคสัญลักษณ์และคำตอบ", 785, 604, 616, 33, true);
    w.eq.forEach((a, i) => {
      text(i + 1 + ". " + w.picks[2][i], 75, 682 + i * 56, 695);
      text(
        a.join("   ") +
          (i === p.l - 1
            ? "   →   " + w.values.answer
            : w.parts?.[i]?.values.answer
              ? "   →   " + w.parts[i].values.answer
              : "") +
          " " +
          p.s[i].unit,
        805,
        682 + i * 56,
        590,
        36,
      );
    });
    section(
      "     วิธีทำ • บาร์โมเดล                                                กระดาษทด",
      830,
    );
    g.strokeStyle = "#c3cfe0";
    g.lineWidth = 3;
    for (let x of [55, 752]) g.strokeRect(x, 900, 677, 325);
    const sheets = [...(w.parts || []), w];
    const height = 313 / sheets.length;
    for (const [idx, sheet] of sheets.entries()) {
      if (!sheet?.image) continue;
      const cy = 1062 + (idx - (sheets.length - 1) / 2) * height;
      if (sheets.length > 1) {
        text(String(idx + 1), 65, cy + 8, 30, 24, true);
        text(String(idx + 1), 762, cy + 8, 30, 24, true);
      }
      const img = new Image();
      img.src = sheet.image;
      await img.decode();
      const scale = Math.min(620 / img.width, (height - 6) / img.height);
      g.drawImage(
        img,
        394 - (img.width * scale) / 2,
        cy - (img.height * scale) / 2,
        img.width * scale,
        img.height * scale,
      );
      const pad = document.createElement("canvas");
      pad.width = 1200;
      pad.height = 480;
      let ctx = pad.getContext("2d");
      for (let [color, ...pts] of sheet.ink) {
        ctx.globalCompositeOperation = color
          ? "source-over"
          : "destination-out";
        ctx.lineWidth = color ? 4 : 30;
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.strokeStyle = color || "black";
        ctx.beginPath();
        pts.forEach((pt) => ctx.lineTo(...pt));
        ctx.stroke();
      }
      const width = Math.min(620, (height - 6) * 2.5);
      g.drawImage(pad, 1100 - width / 2, cy - width / 5, width, width / 2.5);
    }
    text(
      "ตอบ   " + p.goal + "   " + w.values.answer + " " + w.values.unit,
      75,
      1290,
      1320,
      38,
      true,
    );
    section("5   ตรวจร่วมกัน     •     ผู้ทำ / เพื่อน", 1320);
    checks.forEach((v, i) =>
      text(
        v +
          "   " +
          [0, 1].map((j) => (w.ticks[2 * i + j] ? "ผ่าน" : "___")).join(" / "),
        75 + (i % 2) * 690,
        1440 + Math.floor(i / 2) * 49,
        650,
        30,
      ),
    );
    text("ลงชื่อผู้ทำ  " + w.names[0], 75, 1650, 650);
    text("เพื่อน  " + w.names[1], 765, 1650, 630);
    section("6   คาดคะเน คิดย้อนกลับ และสรุปผล", 1690);
    if (draft) text("ฉบับตรวจทาน • ทำขั้นที่ 6 หลังตรวจร่วมกับเพื่อน", 75, 1830);
    else {
      text(
        "ประมาณ " +
          w.values.estimate +
          " " +
          p.unit +
          "    •    " +
          w.values.reason,
        75,
        1810,
      );
      w.back.forEach((a, i) =>
        text(
          a.join("   ") +
            " " +
            p.s[p.l - 1 - i].reverseUnit +
            "     " +
            w.choices[i],
          75,
          1865 + i * 52,
        ),
      );
      text(
        "สรุป   " + p.goal + "   " + w.values.answer + " " + p.unit,
        75,
        2040,
        1310,
        36,
        true,
      );
    }
    const bytes = await new Promise((resolve) =>
      c.toBlob(
        async (blob) => resolve(await blob.arrayBuffer()),
        "image/jpeg",
        0.94,
      ),
    );
    page.drawImage(await doc.embedJpg(bytes), {
      x: 0,
      y: 0,
      width: page.getWidth(),
      height: page.getHeight(),
    });
  }
  return doc.save();
}
