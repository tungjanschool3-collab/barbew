export const weights = [
  [2, 3, 3, 2],
  [3, 3, 2, 2],
];
export const descriptors = [
  [
    "2 ตอบตรงครบทุกส่วน • 1 ตอบถูกเพียงบางส่วนหรือยังขาดข้อสรุป",
    "3 หลักฐานครบสองส่วน ตัวเลขและหน่วยถูกเมื่อมี • 2 มีทั้งสองส่วนแต่ขาดรายละเอียดเล็กน้อย • 1 ถูกเพียงส่วนเดียว",
    "3 เชื่อมหลักฐานกับข้อสรุปครบ ไม่กล่าวเกินข้อมูล • 2 อธิบายถูกแต่ข้ามเหตุผลบางช่วง • 1 บอกความสัมพันธ์ได้เพียงบางจุด",
    "2 ประโยคชัด ใช้คำและสะกดถูก • 1 มีข้อผิดพลาดแต่ยังเข้าใจได้",
  ],
  [
    "3 บอกใจความหลักตรงและครอบคลุม • 2 ถูกแต่แคบเกินไป • 1 ระบุได้เพียงหัวข้อ",
    "3 ครบสถานการณ์ สาระสำคัญ และผลหรือข้อจำกัดตามเรื่อง • 2 ถูกสองส่วน • 1 ถูกส่วนเดียว ให้ยึดเฉพาะข้อมูลที่เรื่องรองรับ",
    "2 ย่อกระชับด้วยคำตนเอง 2–3 ประโยค • 1 เรียบเรียงเองบางส่วนหรือความยาวไม่ตรงกำหนด",
    "2 ใช้คำ คำเชื่อมและตัวสะกดถูก อ่านต่อเนื่อง • 1 มีจุดผิดแต่ยังสื่อความได้",
  ],
];
export function validateReading(s, live) {
  const ok = (x, n = 1000) =>
    typeof x === "string" && x.trim() && x.length <= n;
  const list = (a, n) =>
    Array.isArray(a) &&
    a.length === n &&
    a.every((x) => ok(x, 500)) &&
    new Set(a.map((x) => x.trim())).size === n;
  if (!s || !ok(s.title, 120) || ![0, 1, 2].includes(s.level))
    throw Error("ระบุชื่อเรื่องและระดับให้ถูกต้อง");
  if (!live) return;
  if (
    !Array.isArray(s.text) ||
    !s.text.length ||
    s.text.some((x) => !ok(x, 3000)) ||
    s.text.join("").length > 3000
  )
    throw Error("กรอกบทอ่านไม่เกิน 3,000 ตัวอักษร");
  if (
    ![
      "ask",
      "summaryAsk",
      "skill",
      "topic",
      "extra",
      "opinion",
      "meaning",
      "summary",
      "reason",
    ].every((k) => ok(s[k]))
  )
    throw Error("กรอกคำถาม ตัวชี้วัด ป้าย และแนวคำตอบทั้งสองแบบให้ครบ");
  if (!list(s.facts, 2) || !list(s.chain, 3) || !list(s.wrong, 3))
    throw Error(
      "ต้องมีหลักฐาน 2 ข้อ ข้อความเรียงลำดับ 3 ข้อ และตัวลวง 3 ข้อ ไม่ซ้ำกันในแต่ละกลุ่ม",
    );
  if (
    !list([...s.facts, s.extra, s.opinion, s.meaning], 5) ||
    s.wrong.some((x) =>
      [s.ask, s.topic, ...s.chain, ...s.facts, s.opinion, s.extra].includes(x),
    )
  )
    throw Error("ป้ายตัวลวงหรือข้อมูลคัดกรองซ้ำกับคำตอบ");
  if (
    s.chart &&
    (!Array.isArray(s.chart) ||
      !ok(s.chart[0]) ||
      s.chart.length < 2 ||
      s.chart.length > 9 ||
      s.chart
        .slice(1)
        .some(
          (r) =>
            !Array.isArray(r) ||
            r.length !== 3 ||
            !ok(r[0]) ||
            !r.slice(1).every(Number.isFinite),
        ))
  )
    throw Error("ตรวจหัวตารางและตัวเลขสองสัปดาห์ รองรับ 1–8 แถว");
  if (
    s.prompts &&
    (!Array.isArray(s.prompts) ||
      s.prompts.length !== 2 ||
      !s.prompts.every((a) => list(a, 4)))
  )
    throw Error("ระบุคำสั่งแต่ละขั้นให้ครบ 4 ขั้นต่อรูปแบบ");
}
