export const weights = [
  [2, 3, 3, 2],
  [3, 3, 2, 2],
];
export const descriptors = [
  [
    "ตอบประเด็นที่ถามครบและตรงกับเรื่อง",
    "เลือกหลักฐานสองส่วนได้ถูกต้อง รวมตัวเลขและหน่วยเมื่อมี",
    "อธิบายว่าหลักฐานสนับสนุนข้อสรุปอย่างไร ไม่สรุปเกินข้อมูล",
    "เรียบเรียงเป็นประโยคที่เข้าใจง่าย สะกดและใช้คำเหมาะสม",
  ],
  [
    "ระบุประเด็นหลักตรงเรื่อง ไม่หลงไปที่รายละเอียดปลีกย่อย",
    "เชื่อมสถานการณ์กับข้อมูลสำคัญและผลที่เกิดขึ้นครบ ไม่เพิ่มข้อมูลเอง",
    "ย่อด้วยภาษาของตนเอง 2–3 ประโยค ไม่คัดลอกยาว",
    "ใช้คำและคำเชื่อมถูกต้อง อ่านต่อเนื่อง",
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
