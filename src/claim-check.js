// Compare claims, keeping polarity, entity order and decimal points intact.
const compact = (value) =>
  value
    .normalize()
    .replace(/[๐-๙]/g, (x) => String(x.charCodeAt(0) - 3664))
    .replace(/(\d),(?=\d{3}(?:\D|$))/g, "$1")
    .replace(/\s|[!?“”]|\.(?!\d)/g, "")
    .replaceAll("รวมทั้ง", "และ")
    .replaceAll("เลย", "จึง")
    .replace(
      /(หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ)(?=คน|เล่ม|คัน|วัน|ครั้ง|ดวง|นาที|บาท|ส่วน)/g,
      (x) =>
        String(" หนึ่ง สอง สาม สี่ ห้า หก เจ็ด แปด เก้า สิบ".split(" ").indexOf(x)),
    )
    .replace(/(\d+)เปอร์เซ็นต์/g, "ร้อยละ$1")
    .replace(/อย่างช้าที่สุดเวลา|อย่างช้าตอน/g, "ไม่เกิน")
    .replace(/เท่าเดิม|ไม่เปลี่ยนแปลง/g, "คงเดิม")
    .replace(/น้อยกว่าเดิม|น้อยลง/g, "ลดลง")
    .replace(/มากกว่าเดิม|สูงขึ้น/g, "เพิ่มขึ้น")
    .replace(/ไม่สามารถ(.{1,20}?)ได้/g, "$1ไม่ได้");

function changedSpan(a, b) {
  let l = 0,
    r = 0;
  const n = Math.min(a.length, b.length);
  while (l < n && a[l] === b[l]) l++;
  while (r < n - l && a[a.length - r - 1] === b[b.length - r - 1]) r++;
  return [a.slice(l, a.length - r), b.slice(l, b.length - r), l + r];
}
const numbers = (s) => s.match(/\d+(?:\.\d+)?/g) || [];
const count = (s, re) => (s.match(re) || []).length;
const opposites = [
  [/มาก|สูง|ไกล|เพิ่ม|เกิน|ดัง/, /น้อย|ต่ำ|ใกล้|ลด|เบา/],
  [/เร็ว|ทัน/, /ช้า/],
  [/ก่อน|แรก|เก่า|ปีก่อน/, /หลัง|ล่าสุด|ใหม่|ปีนี้/],
  [/ประหยัด/, /เปลือง/],
  [/แน่นอน|ยืนยันได้/, /อาจ|น่าจะ|คาดว่า/],
  [/อยู่ในงบ/, /เกินงบ/],
  [/ผ่านเกณฑ์/, /ตกเกณฑ์/],
];
// Catch negated actions even if the rest of the response has been rewritten.
function contradictsAction(reference, answer) {
  const actions =
    /(?:ไม่(?:ได้|ยอม|ต้องการ)?)(หยิบ|พก|เตรียม|นำ|รอ|เข้าไป|ย้าย|เปลี่ยน|เลือก|คืน|ใช้|ซ้อม|ปิด|เปิด|ถาม|รด|พรม|ลด|เพิ่ม|ผ่าน|จด|ซื้อ|ขาย|ตรวจ|ส่ง|พบ|ติด|ออก|ข้าม|เก็บ|รับ|แบ่ง|เห็น|ได้ยิน)(.{1,4})/gu;
  for (const [, verb, object] of answer.matchAll(actions)) {
    const claim = verb + object.slice(0, 2);
    if (
      reference.includes(claim) &&
      !reference.includes("ไม่" + verb) &&
      !reference.includes("ไม่ได้" + verb)
    )
      return true;
  }
  return false;
}
export function compareClaims(model, text, context = []) {
  const a = compact(model),
    b = compact(text);
  const reference = [a, ...context.map(compact)].join("|");
  if (a !== b && contradictsAction(reference, b))
    return { warning: "ตรวจคำว่า “ไม่” หน้าการกระทำ แล้วเทียบกับสิ่งที่เกิดขึ้นจริง" };
  const [from, to, common] = changedSpan(a, b);
  const shared = common / Math.max(a.length, b.length, 1);
  const near = shared >= 0.55;
  // A negated whole statement or a reversed comparison can retain every keyword.
  if (
    b.includes(a) &&
    b !== a &&
    (/^(ไม่จริงที่ว่า|ไม่ใช่ว่า|ไม่เป็นความจริงที่ว่า)/.test(b) ||
      /ไม่(จริง|ถูกต้อง|เป็นความจริง)$/.test(b))
  )
    return { warning: "ตรวจว่าข้อสรุปของเรายืนยันหรือปฏิเสธสิ่งที่เรื่องบอก" };
  for (const op of ["มากกว่า", "น้อยกว่า", "สูงกว่า", "ต่ำกว่า", "ชนะ", "ไกลกว่า"]) {
    const i = a.indexOf(op);
    if (i < 2) continue;
    for (let len = 2; len <= Math.min(i, 24); len++) {
      const left = a.slice(i - len, i);
      const j = b.indexOf(op + left);
      if (j < 2) continue;
      const right = a.slice(i + op.length);
      for (let n = 2; n <= Math.min(j, 24, right.length); n++) {
        const name = b.slice(j - n, j);
        if (
          name !== left &&
          right.startsWith(name) &&
          !a.includes(name + op + left)
        )
          return { warning: "ตรวจว่าผลการเปรียบเทียบเป็นของใคร ลองเรียงข้อมูลอีกครั้ง" };
      }
    }
  }
  const oldNums = numbers(a),
    newNums = numbers(b);
  const differentNumber =
    oldNums.length && newNums.length && oldNums.join("|") !== newNums.join("|");
  if (
    (near ||
      (oldNums.length >= 2 &&
        oldNums.filter((n) => newNums.includes(n)).length >=
          oldNums.length * 0.6)) &&
    differentNumber &&
    (oldNums.length === newNums.length ||
      newNums.some((n) => !oldNums.includes(n)))
  )
    return { warning: "ตรวจตัวเลข หน่วย และลำดับของข้อมูลอีกครั้ง" };
  const neg = /ไม่|มิได้|ไม่มี|ไม่ได้|หาใช่/g;
  if (near && (from || to)) {
    const negated = count(a, neg) !== count(b, neg);
    const reversed = opposites.some(
      ([p, q]) =>
        (p.test(from) && !p.test(to) && q.test(to) && !q.test(from)) ||
        (p.test(to) && !p.test(from) && q.test(from) && !q.test(to)),
    );
    const other =
      from.length >= 2 &&
      to.length >= 2 &&
      a.includes(to) &&
      !from.includes(to) &&
      !to.includes(from) &&
      !["มาก", "สูง", "น้อย", "ต่ำ"].includes(to);
    const narrow = /เพียง|เท่านั้น|เฉพาะ/.test(from) && /และ|รวมถึง/.test(to);
    const changedTime =
      a.includes("ปีก่อน") && b.includes("ปีนี้") && !b.includes("ปีก่อน");
    const negationEdit =
      negated &&
      (Math.min(from.length, to.length) <= 4 ||
        /ไม่ให้$|ไม่$/.test(from) ||
        /ไม่มี|ยังไม่มี/.test(from) ||
        /ไม่ได้$/.test(to) ||
        /^ไม่/.test(to) ||
        /แน่นอน|ไม่ยอม|ไม่สามารถ|ไม่มี|ไม่ทัน/.test(to));
    if (reversed || other || negationEdit || narrow || changedTime)
      return { warning: "ตรวจคำปฏิเสธ ผู้กระทำ และทิศทางของข้อสรุปให้ตรงกับเรื่อง" };
  }
  return { shared };
}
