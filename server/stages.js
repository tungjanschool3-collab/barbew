const places = [
  "ท่าเรือคำถาม",
  "ป่าข้อมูล",
  "ตลาดหน่วย",
  "สะพานเหตุผล",
  "ทุ่งกลุ่มเท่า",
  "ถ้ำบาร์โมเดล",
  "แม่น้ำทศนิยม",
  "บันไดสองชั้น",
  "เขาวงกต",
  "ปราสาทนักคิด",
];
const names = [
  "ข้าวสาร",
  "น้ำตาล",
  "ส้ม",
  "ถั่วเขียว",
  "มันฝรั่ง",
  "มะม่วง",
  "แป้งข้าวเจ้า",
  "เกลือ",
  "งาดำ",
  "ข้าวโพด",
];
export function question(s, i) {
  const x = names[i],
    n = i + 3,
    a = i + 7,
    b = i + 2,
    total = n * a,
    each = x + "หนักถุงละ " + a + " กิโลกรัม",
    bags = "มี" + x + " " + n + " ถุง",
    k = " กิโลกรัม",
    story = bags + " " + each,
    left = total - b,
    more = left + n,
    kg = (v) => v + k;
  function q(prompt, correct, wrong, why, mode = "order", bars = []) {
    return {
      id: "G" + s + "-" + (i + 1),
      prompt,
      options: [...correct, ...wrong],
      correct,
      why,
      mode,
      bars,
    };
  }
  switch (s) {
    case 1:
      return q(
        story + " ทั้งหมดหนักกี่กิโลกรัม เลือกสิ่งที่โจทย์ถาม",
        ["น้ำหนักรวมของ" + x + "ทุกถุง"],
        ["จำนวนถุง" + x, "น้ำหนัก" + x + "ต่อถุง", "ราคาขาย" + x + "ทั้งหมด"],
        "คำว่า “ทั้งหมดหนัก” ชี้ไปที่น้ำหนักรวม",
      );
    case 2:
      return q(
        story + " ถุงละ " + (30 + i) + " บาท ต้องใช้ข้อมูลใดเพื่อหาน้ำหนักรวม",
        [bags, each],
        [
          x + "ราคาถุงละ " + (30 + i) + " บาท",
          "มี" + x + " " + a + " ถุง",
          "น้ำหนักต่อถุงคือ " + kg(n),
        ],
        "ใช้จำนวนถุงและน้ำหนักต่อถุง ราคาขายไม่เกี่ยวกับน้ำหนัก",
        "set",
      );
    case 3:
      return q(
        story + " เรียงป้ายตามช่อง ① จำนวนถุง ② น้ำหนักต่อถุง",
        [n + " ถุง", kg(a)],
        [a + " ถุง", kg(n), kg(total)],
        "หน่วยถุงบอกจำนวนภาชนะ กิโลกรัมบอกน้ำหนัก",
      );
    case 4: {
      const add = i % 2 === 0,
        val = add ? a + b : a - b;
      return q(
        "ร้านมี" +
          x +
          " " +
          kg(a) +
          (add ? " รับเพิ่ม " : " ขายไป ") +
          kg(b) +
          " ตอนนี้มีเท่าไร",
        [a + (add ? " + " : " − ") + b + " = " + val],
        [
          a + (add ? " − " : " + ") + b + " = " + (add ? a - b : a + b),
          a + " × " + b + " = " + a * b,
          a + " + " + a + " = " + 2 * a,
        ],
        add ? "รับเพิ่มจึงนำมาบวกกัน" : "ขายออกจึงหักจากของเดิม",
      );
    }
    case 5:
      return i % 2
        ? q(
            "แบ่ง" +
              x +
              " " +
              kg(total) +
              " ใส่ " +
              n +
              " ถุงเท่า ๆ กัน แต่ละถุงหนักเท่าไร",
            [total + " ÷ " + n + " = " + a],
            [
              total + " − " + n + " = " + (total - n),
              total + " × " + n + " = " + total * n,
              total + " ÷ " + a + " = " + n,
            ],
            "แบ่งน้ำหนักรวมด้วยจำนวนถุง",
          )
        : q(
            story + " รวมหนักเท่าไร",
            [kg(total)],
            [kg(n + a), kg(a - n), kg(total + a)],
            n + " กลุ่ม กลุ่มละ " + a + " จึงคูณกัน",
          );
    case 6:
      return q(
        "บาร์แทนน้ำหนัก" +
          x +
          "รวม " +
          kg(a + b) +
          " ส่วนแรกหนัก " +
          kg(a) +
          " ป้ายใดแทนส่วนที่มีเครื่องหมาย ?",
        [kg(b)],
        [kg(a), kg(a + b), kg(a + b + a)],
        "หักส่วนที่ทราบออกจากทั้งหมด " + (a + b) + " − " + a + " = " + b,
        "order",
        [a, b],
      );
    case 7: {
      const v = a + 0.25,
        w = b + 0.5;
      return q(
        "ชั่ง" + x + "สองถุง หนัก " + kg(v) + " และ " + kg(w) + " รวมน้ำหนักเท่าไร",
        [kg(v + w)],
        [kg(v - w), kg(v + w - 0.5), kg(v + w + 1)],
        "ตั้งจุดทศนิยมตรงกันแล้วบวก " + v + " + " + w + " = " + (v + w),
      );
    }
    case 8:
    case 9: {
      const steps = [
        n + " × " + a + " = " + total,
        total + " − " + b + " = " + left,
      ];
      if (s === 9) steps.push(left + " + " + n + " = " + more);
      return q(
        story +
          " ขายไป " +
          kg(b) +
          (s === 9 ? " แล้วรับเพิ่ม " + kg(n) : "") +
          " เรียงวิธีหาน้ำหนักที่เหลือตามลำดับเหตุการณ์",
        steps,
        [
          a + " − " + b + " = " + (a - b),
          total + " + " + b + " = " + (total + b),
          n + " + " + a + " = " + (n + a),
        ],
        "หาน้ำหนักรวมก่อน หักที่ขาย" +
          (s === 9 ? " แล้วบวกของที่รับเพิ่ม" : "") +
          " เหลือ " +
          kg(s === 9 ? more : left),
      );
    }
    case 10:
      return q(
        story +
          " ขายไป " +
          kg(b) +
          " เพื่อนตอบว่าเหลือ " +
          kg(left) +
          " เรียงป้ายตรวจย้อนกลับจนได้น้ำหนักต่อถุง",
        [left + " + " + b + " = " + total, total + " ÷ " + n + " = " + a],
        [
          left + " − " + b + " = " + (left - b),
          total + " ÷ " + a + " = " + n,
          left + " + " + n + " = " + (left + n),
        ],
        "คืนของที่ขายไป แล้วหารด้วยจำนวนถุง จะได้ " + each,
      );
  }
}
export const stages = places.map((title, i) => ({
  title,
  need: 7,
  qs: names.map((_, j) => question(i + 1, j)),
}));
export function validate(data, live = true) {
  if (
    !data?.title?.trim() ||
    !Number.isInteger(data.need) ||
    data.need < 1 ||
    data.need > 10 ||
    !Array.isArray(data.qs) ||
    data.qs.length > 100 ||
    (live && data.qs.length < 10)
  )
    throw Error("ต้องมีชื่อด่าน เกณฑ์ 1–10 และอย่างน้อย 10 ข้อเมื่อเผยแพร่");
  const ids = new Set(),
    prompts = new Set();
  for (const q of data.qs) {
    if (
      !q.id ||
      ids.has(q.id) ||
      !q.prompt?.trim() ||
      prompts.has(q.prompt.trim()) ||
      !q.why?.trim() ||
      !["order", "set"].includes(q.mode) ||
      !q.correct.length ||
      q.options.length <= q.correct.length ||
      q.options.length > 12 ||
      q.options.some((o) => !o?.trim()) ||
      new Set(q.options.map((o) => o.trim())).size !== q.options.length ||
      new Set(q.correct).size !== q.correct.length ||
      q.correct.some((c) => !q.options.includes(c)) ||
      (q.bars?.length &&
        (q.bars.length !== 2 ||
          !q.bars.every((n) => Number.isFinite(n) && n > 0)))
    )
      throw Error("ตรวจโจทย์ ตัวเลือก เฉลยซ้ำ หรือคำอธิบายของข้อ " + q.id);
    ids.add(q.id);
    prompts.add(q.prompt.trim());
  }
  return true;
}
