// All current multiplication stories have a one-digit whole-number multiplier.
const decimals = (n) => String(n).split(".")[1]?.length || 0;
export function working([a, op, b, , answer]) {
  if (op === "÷") {
    const scale = 10 ** decimals(b),
      divisor = b * scale;
    const dividend = (a * scale).toFixed(
      Math.max(decimals(a * scale), decimals(answer)),
    );
    let rem = 0,
      quotient = "",
      started = false;
    const steps = [];
    for (const ch of dividend) {
      if (ch === ".") {
        quotient += ".";
        continue;
      }
      const partial = 10 * rem + Number(ch);
      const digit = Math.floor(partial / divisor);
      const product = digit * divisor;
      rem = partial - product;
      if (!started && !digit) continue;
      started = true;
      quotient += digit;
      steps.push({ partial, digit, product, rem });
    }
    if (rem || Number(quotient) !== answer) throw Error("Invalid division");
    return { scale, divisor, dividend, quotient, steps };
  }
  const times = op === "×",
    places = Math.max(decimals(a), decimals(b));
  const top = (times ? b : a).toFixed(places);
  const bottom = times ? String(a) : b.toFixed(places);
  const result = answer.toFixed(places);
  const digits = (v) => Array.from(v.replace(".", ""), Number).reverse();
  const steps = [];
  const x = digits(top),
    y = digits(bottom),
    marks = [];
  let carry = 0,
    computed = 0;
  for (let j = 0; j < Math.max(x.length, y.length); j++) {
    const u = x[j] || 0,
      v = y[j] || 0;
    const incoming = carry;
    let value;
    if (op === "−") {
      value = u - carry;
      carry = Number(value < v);
      value += 10 * carry;
      if (value !== u) marks[j] = value;
      value -= v;
    } else {
      value = (times ? u * a : u + v) + carry;
      carry = Math.floor(value / 10);
      if (carry) marks[j + 1] = carry;
      value %= 10;
    }
    const name =
      ["หน่วย", "สิบ", "ร้อย", "พัน"][j - places] ||
      ["", "ส่วนสิบ", "ส่วนร้อย", "ส่วนพัน"][places - j];
    const left = op === "−" ? u - incoming + 10 * carry : u;
    const rhs = times ? a : v;
    const extra = op !== "−" && incoming ? " + " + incoming : "";
    const result = op === "−" ? value : 10 * carry + value;
    steps.push(
      "หลัก" +
        name +
        "   " +
        left +
        " " +
        op +
        " " +
        rhs +
        extra +
        " = " +
        result +
        (op === "−" && carry
          ? "   (ยืม 1 จากหลักซ้าย)"
          : op !== "−" && carry && j + 1 < x.length
            ? "   (เขียน " + value + " ทด " + carry + ")"
            : ""),
    );
    computed += value * 10 ** j;
  }
  computed += carry * 10 ** Math.max(x.length, y.length);
  if (computed !== Math.round(answer * 10 ** places))
    throw Error("Invalid column arithmetic");
  return { top, bottom, result, places, marks, steps };
}
