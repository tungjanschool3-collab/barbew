export const bank = [];
const rows = `ข้าวสาร ถุง กิโลกรัม
น้ำผลไม้ ขวด ลิตร
ริบบิ้น ม้วน เมตร
ดินปลูก ถุง กิโลกรัม
นม เหยือก ลิตร
เชือก ขด เมตร
ส้ม ลัง กิโลกรัม
น้ำดื่ม ถัง ลิตร
ผ้าฝ้าย พับ เมตร
อาหารปลา ถุง กิโลกรัม
น้ำมันพืช ขวด ลิตร
สายไฟ ม้วน เมตร
แป้งสาลี ถุง กิโลกรัม
น้ำผึ้ง ถัง ลิตร
ผ้าลูกไม้ ม้วน เมตร
มะม่วง ตะกร้า กิโลกรัม
น้ำมะพร้าว ขวด ลิตร
ด้าย ม้วน เมตร
น้ำตาล ถุง กิโลกรัม
น้ำสมุนไพร เหยือก ลิตร`.split("\n");
for (let d = 0; d < 2; d++)
  for (let l = 1; l <= 3; l++)
    rows.forEach((row, i) => {
      let [x, y, u] = row.trim().split(" "),
        n = 3 + (i % 6),
        a = 2 + (i % 5) + l + (d ? ((i % 3) + 1) * 0.25 : 0),
        b = 1 + (i % 4) + (d ? 0.5 : 0),
        c = 2 + (i % 5 === 3 ? 2 * (i % 3) : i % 3) + (d ? 0.25 : 0),
        t = n * a,
        s = [],
        q,
        ans,
        unit = u;
      function calc(A, op, B, label) {
        let v = { "+": A + B, "−": A - B, "×": A * B, "÷": A / B }[op];
        s.push({ label, e: [A, op, B, "=", v] });
        return v;
      }
      let qty = (v) => v + " " + u,
        pack = n + " " + y,
        each = y + "ละ " + qty(a),
        start = "ร้านค้ามี" + x + " ",
        end = " เหลือ" + x + "กี่" + u;
      if (i % 5 === 4) ((y = "ถุง"), (each = y + "ละ " + qty(a)));
      switch (i % 5) {
        case 0:
          q = start + pack + " " + each;
          ans = calc(n, "×", a, "ปริมาณทั้งหมด");
          if (l > 1) {
            q += " ขายไป " + qty(b);
            ans = calc(ans, "−", b, "หลังขาย");
          }
          if (l > 2) {
            q += " รับเพิ่ม " + qty(c);
            ans = calc(ans, "+", c, "หลังรับเพิ่ม");
          }
          q += l === 1 ? " มี" + x + "ทั้งหมดกี่" + u : end;
          break;
        case 1:
          q = start + qty(t + (l > 1 ? b : 0) + (l > 2 ? c : 0));
          ans = t + (l > 1 ? b : 0) + (l > 2 ? c : 0);
          if (l > 1) {
            q += " ขายไป " + qty(b);
            ans = calc(ans, "−", b, "หลังขาย");
          }
          if (l > 2) {
            q += " เก็บไว้ใช้เอง " + qty(c);
            ans = calc(ans, "−", c, "ส่วนที่นำมาแบ่ง");
          }
          q +=
            " แบ่งส่วนที่มีอยู่หลังหักรายการแล้วเป็น " +
            n +
            " ส่วนเท่า ๆ กัน แต่ละส่วนมี" +
            x +
            "กี่" +
            u;
          q = q.replace(
            "ส่วนที่มีอยู่หลังหักรายการแล้ว",
            l === 1 ? "ทั้งหมด" : "ส่วนที่เหลือ",
          );
          ans = calc(ans, "÷", n, "ปริมาณต่อส่วน");
          break;
        case 2:
          q =
            "วันแรกขาย" +
            x +
            "ได้ " +
            qty(a) +
            " วันที่สองขายได้มากกว่าวันแรก " +
            qty(b);
          ans = calc(a, "+", b, "ยอดวันที่สอง");
          if (l > 1) ans = calc(a, "+", ans, "ยอดรวมสองวัน");
          if (l > 2) {
            q += " วันที่สามขายได้ " + qty(c);
            ans = calc(ans, "+", c, "ยอดรวมสามวัน");
          }
          q +=
            " " +
            ["", "วันที่สอง", "รวมสองวัน", "รวมสามวัน"][l] +
            "ขาย" +
            x +
            "ได้กี่" +
            u;
          break;
        case 3:
          q = start + qty(t + c) + " ขายไป ";
          ans = a;
          if (l > 1) {
            q += pack + " " + each;
            ans = calc(n, "×", a, "ปริมาณที่ขาย");
          } else q += qty(a);
          ans = calc(t + c, "−", ans, "ปริมาณที่เหลือ");
          if (l === 3) {
            q += " นำส่วนที่เหลือมาแบ่งให้เด็ก 2 คนเท่า ๆ กัน แต่ละคนได้กี่" + u;
            ans = calc(ans, "÷", 2, "ปริมาณต่อคน");
          } else q += end;
          break;
        case 4:
          q = "ต้องการจัด" + x + " " + qty(t) + " เป็น" + y + " " + each;
          ans = calc(t, "÷", a, "จำนวน" + y + "ที่ต้องใช้");
          unit = y;
          if (l === 1) q += " ต้องใช้กี่" + y;
          else {
            q += " มี" + y + "เปล่าอยู่แล้ว 2 " + y;
            ans = calc(ans, "−", 2, "จำนวนที่ต้องซื้อเพิ่ม");
            q += " ต้องซื้อ" + y + "เพิ่มกี่" + y;
            if (l === 3) {
              q = q.replace(
                " ต้องซื้อ" + y + "เพิ่มกี่" + y,
                " ซื้อ" +
                  y +
                  "ที่ขาดในราคา" +
                  y +
                  "ละ " +
                  qty(b).split(" ")[0] +
                  " บาท ต้องจ่ายกี่บาท",
              );
              ans = calc(ans, "×", b, "เงินที่ต้องจ่าย");
              unit = "บาท";
            }
          }
      }
      if (s.length !== l || ans <= 0 || !Number.isFinite(ans)) throw Error(q);

      const oldFacts = [
        [pack, each, l > 1 && "ขาย " + qty(b), l > 2 && "รับเพิ่ม " + qty(c)],
        [
          "มี " + qty(s[0].e[0]),
          l > 1 && "ขาย " + qty(b),
          l > 2 && "เก็บไว้ " + qty(c),
          "แบ่ง " + n + " ส่วน",
        ],
        [
          "วันแรก " + qty(a),
          "วันที่สองมากกว่า " + qty(b),
          l > 2 && "วันที่สาม " + qty(c),
        ],
        [
          "มี " + qty(t + c),
          l === 1 ? "ขาย " + qty(a) : "ขาย " + pack,
          l > 1 && each,
          l > 2 && "แบ่งให้ 2 คน",
        ],
        [
          "ทั้งหมด " + qty(t),
          each,
          l > 1 && "มี 2 " + y,
          l > 2 && "ราคา " + b + " บาทต่อ" + y,
        ],
      ][i % 5].filter(Boolean);
      const oldGoal = [
        l === 1 ? "ปริมาณ" + x + "ทั้งหมด" : "ปริมาณ" + x + "ที่เหลือ",
        "ปริมาณ" + x + "ต่อส่วน",
        ["", "ยอดขายวันที่สอง", "ยอดขายรวมสองวัน", "ยอดขายรวมสามวัน"][l],
        l === 3 ? "ปริมาณ" + x + "ต่อคน" : "ปริมาณ" + x + "ที่เหลือ",
        ["", "จำนวนถุงที่ต้องใช้", "จำนวนถุงที่ต้องซื้อเพิ่ม", "เงินที่ต้องจ่าย"][l],
      ][i % 5];

      const per =
        u === "กิโลกรัม"
          ? x + "หนัก" + each
          : u === "เมตร"
            ? x + "ยาว" + each
            : "บรรจุ" + x + each;
      const sold = "ร้านค้าขาย" + x + "ไป ";
      const facts = [
        [
          start + pack,
          per,
          l > 1 && sold + qty(b),
          l > 2 && "ร้านค้ารับ" + x + "เพิ่ม " + qty(c),
        ],
        [
          start + qty(s[0].e[0]),
          l > 1 && sold + qty(b),
          l > 2 && "ร้านค้าเก็บ" + x + "ไว้ใช้เอง " + qty(c),
          "แบ่ง" +
            x +
            (l === 1 ? "ทั้งหมด" : "ที่เหลือ") +
            "เป็น " +
            n +
            " ส่วนเท่า ๆ กัน",
        ],
        [
          "วันแรกขาย" + x + "ได้ " + qty(a),
          "วันที่สองขาย" + x + "ได้มากกว่าวันแรก " + qty(b),
          l > 2 && "วันที่สามขาย" + x + "ได้ " + qty(c),
        ],
        [
          start + qty(t + c),
          sold + (l === 1 ? qty(a) : pack),
          l > 1 && per,
          l > 2 && "แบ่ง" + x + "ที่เหลือให้เด็ก 2 คนเท่า ๆ กัน",
        ],
        [
          "ต้องการบรรจุ" + x + "ทั้งหมด " + qty(t),
          per,
          l > 1 && "มีถุงเปล่าอยู่แล้ว 2 ถุง",
          l > 2 && "ถุงเปล่าราคาถุงละ " + b + " บาท",
        ],
      ][i % 5].filter(Boolean);
      const quantity =
        (u === "กิโลกรัม" ? "น้ำหนัก" : u === "เมตร" ? "ความยาว" : "ปริมาตร") +
        "ของ" +
        x;
      const labels = [
        [quantity + "ทั้งหมด", quantity + "ที่เหลือหลังขาย", quantity + "หลังรับเพิ่ม"],
        [
          ...(l > 1 ? [quantity + "ที่เหลือหลังขาย"] : []),
          ...(l > 2 ? [quantity + "ที่นำมาแบ่ง"] : []),
          quantity + "ในแต่ละส่วน",
        ],
        [
          quantity + "ที่ขายได้วันที่สอง",
          quantity + "ที่ขายได้รวมสองวัน",
          quantity + "ที่ขายได้รวมสามวัน",
        ],
        [
          ...(l > 1 ? [quantity + "ที่ขายไป"] : []),
          quantity + "ที่เหลือหลังขาย",
          quantity + "ที่เด็กแต่ละคนได้รับ",
        ],
        [
          "จำนวนถุงที่ใช้บรรจุ" + x,
          "จำนวนถุงที่ต้องซื้อเพิ่มเพื่อบรรจุ" + x,
          "เงินที่ต้องจ่ายเพื่อซื้อถุงบรรจุ" + x,
        ],
      ][i % 5];
      const goal = labels[l - 1];
      const previous = [[oldGoal], oldFacts, s.map((r) => r.label)];
      s.forEach((r, k) => {
        r.compare = r.label === "ยอดวันที่สอง";
        r.label = labels[k];
        r.groupName =
          i % 5 === 3 && r.e[1] === "÷" ? "คน" : r.e[1] === "×" ? y : "ส่วน";
      });
      // Keep units and group meaning with each step, including the intermediate values.
      s.forEach((r, k) => {
        r.unit = i % 5 === 4 ? (k === 2 ? "บาท" : "ถุง") : u;
        r.groups =
          r.e[1] === "×"
            ? r.e[0]
            : r.e[1] === "÷"
              ? i % 5 === 4
                ? r.e[4]
                : r.e[2]
              : null;
        r.reverseUnit = k ? s[k - 1].unit : r.e[1] === "×" ? y : u;
      });
      const inverse = s
        .slice()
        .reverse()
        .map(({ e: [A, o, B, eq, V] }, idx) => {
          // In these two stories the preceding result is the right operand.
          if (l - idx === 2 && i % 5 === 2) return [V, "−", A, eq, B];
          if (l - idx === 2 && i % 5 === 3) return [A, "−", V, eq, B];
          return [V, { "+": "−", "−": "+", "×": "÷", "÷": "×" }[o], B, eq, A];
        });
      bank.push({
        id: (d ? "D" : "N") + l + "-" + String(i + 1).padStart(2, "0"),
        d,
        l,
        q,
        s,
        goal,
        facts,
        previous,
        inverse,
        ans,
        unit,
        estimate: d || ans < 5 ? Math.round(ans) : Math.round(ans / 5) * 5,
      });
    });
export function draw(pool, k, seen) {
  const out = [];
  while (out.length < k) {
    let choices = pool.filter(
      (x) => !seen.includes(x.id) && !out.includes(x.id),
    );
    if (!choices.length) {
      seen.length = 0;
      continue;
    }
    const { id } = choices[Math.floor(Math.random() * choices.length)];
    seen.push(id);
    out.push(id);
  }
  return out;
}
export function match(a, b) {
  if (!a) return false;
  const same = (v, w) =>
    typeof w === "number"
      ? /^\d+(\.\d+)?$/.test(v) && Number(v) === w
      : ({ "*": "×", "/": "÷", "-": "−", x: "×" }[v] || v) === w;
  return (
    b.every((v, i) => same(a[i], v)) ||
    (["×", "+"].includes(b[1]) &&
      b.every((v, i) => same(a[i === 0 ? 2 : i === 2 ? 0 : i], v)))
  );
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function cardAnswers(p, step) {
  return [[p.goal], p.facts, p.s.map((r) => r.label)][step];
}
export function optionsFor(p, step) {
  const correct = cardAnswers(p, step);
  const count = step ? [6, 10, 12][p.l - 1] : 6;
  const wrong =
    step === 1
      ? correct.flatMap((t) =>
          [1, 2, 3, 4, 5].map((n) =>
            t.replace(/[0-9.]+/, (v) => Number(v) + n),
          ),
        )
      : [
          "จำนวนลูกค้าที่มาซื้อ",
          "จำนวนเที่ยวขนส่ง",
          "เงินทอนของลูกค้า",
          "เวลาที่ร้านเปิดขาย",
          "ระยะทางไปตลาด",
          "จำนวนพนักงาน",
          "กำไรจากการขาย",
          "ค่าใช้จ่ายในการขนส่ง",
          "น้ำหนักภาชนะเปล่า",
          "ค่าเช่าร้าน",
          "ปริมาณที่ผลิตในเดือนก่อน",
          "จำนวนวันเปิดร้าน",
        ];
  const pool = shuffle([...new Set(wrong)].filter((v) => !correct.includes(v)));
  return shuffle([...correct, ...pool.slice(0, count - correct.length)]);
}
export function segments({ e: [a, o, b, , v], groups }) {
  return o === "+"
    ? [a, b]
    : o === "−"
      ? [v, b]
      : Array(groups).fill(o === "×" ? b : a / groups);
}
