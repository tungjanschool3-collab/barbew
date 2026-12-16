import test from "node:test";
import assert from "node:assert/strict";
import { bank, draw, match } from "../src/quest-bank.js";
import handler from "../api/wat-key.js";
test("120 distinct problems, correct arithmetic and inverse equations", () => {
  assert.equal(bank.length, 120);
  for (const key of ["id", "q"])
    assert.equal(new Set(bank.map((x) => x[key])).size, 120);
  for (const p of bank) {
    assert.equal(p.s.length, p.l);
    assert.equal(p.s.at(-1).e[4], p.ans);
    assert.equal(p.inverse.length, p.l);
    assert.equal(new Set(p.facts).size, p.facts.length);
    for (const row of [...p.inverse, ...p.s.map((x) => x.e)]) {
      const [a, op, b, eq, v] = row;
      assert.equal(eq, "=");
      assert.equal({ "+": a + b, "−": a - b, "×": a * b, "÷": a / b }[op], v);
      assert.ok(match(row.map(String), row));
      if (!p.d) assert.ok([a, b, v].every(Number.isInteger));
    }
  }
});
test("six pools of 20, no repeats through rollover", () => {
  for (let d = 0; d < 2; d++)
    for (let l = 1; l <= 3; l++) {
      const pool = bank.filter((x) => x.d === d && x.l === l);
      assert.equal(pool.length, 20);
      const seen = [],
        all = [];
      for (let k of [3, 5, 7, 10, 10, 7, 3, 5]) {
        const out = draw(pool, k, seen);
        assert.equal(new Set(out).size, k);
        all.push(...out);
      }
      assert.equal(new Set(all.slice(0, 20)).size, 20);
    }
});
test("numeric equivalence and strict signs", () => {
  assert.ok(match(["2.50", "*", "3", "=", "7.5"], [3, "×", 2.5, "=", 7.5]));
  assert.ok(!match(["2", "-", "5", "=", "3"], [5, "−", 2, "=", 3]));
});
test("teacher endpoint rejects invalid code", () => {
  const res = {
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    json() {},
    end() {},
  };
  handler(
    {
      method: "POST",
      headers: { "x-real-ip": "test" },
      body: { pin: "000000000" },
    },
    res,
  );
  assert.equal(res.code, 403);
});

import { optionsFor, cardAnswers, segments } from "../src/quest-bank.js";

// Decode the printed stories independently of the generator's operands.
function solveStory({ q, l }) {
  const values = q.match(/\d+(?:\.\d+)?/g).map(Number);
  const [a, b, c, d] = values;
  if (q.startsWith("วันแรก")) {
    const second = a + b;
    return [second, a + second, a + second + c].slice(0, l);
  }
  if (q.startsWith("ต้องการจัด")) {
    const packs = a / b;
    return [packs, packs - c, (packs - c) * d].slice(0, l);
  }
  if (q.includes("แต่ละส่วน")) {
    const rest = values
      .slice(1, -1)
      .reduce((xs, num) => [...xs, xs.at(-1) - num], [a]);
    return [...rest.slice(1), rest.at(-1) / values.at(-1)];
  }
  if (
    !q.split("ขายไป")[0].includes("ละ ") &&
    /(?:กิโลกรัม|ลิตร|เมตร) ขายไป/.test(q)
  ) {
    if (l === 1) return [a - b];
    const sold = b * c;
    return [sold, a - sold, (a - sold) / d].slice(0, l);
  }
  return [a * b, a * b - c, a * b - c + d].slice(0, l);
}
test("All printed quantities, goals, units, cards, bar parts, estimates and reverse chains", () => {
  const nums = (t) => (t.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  for (const p of bank) {
    const answers = solveStory(p);
    assert.deepEqual(
      p.s.map((r) => r.e[4]),
      answers,
      p.id,
    );
    assert.equal(p.ans, answers.at(-1), p.id);
    assert.equal(p.unit, p.q.split("กี่").at(-1), p.id);
    assert.equal(p.s.at(-1).unit, p.unit, p.id);
    assert.deepEqual(p.facts.flatMap(nums), nums(p.q), p.id);
    const units = (t) =>
      t.match(/กิโลกรัม|ลิตร|เมตร|ถุง|ขวด|ขด|ตะกร้า|ถัง|พับ|บาท|คน|ส่วน/g) || [];
    for (const fact of p.facts)
      for (const unit of units(fact)) assert.ok(p.q.includes(unit), p.id);
    const goal = p.q.startsWith("วันแรก")
      ? ["ที่ขายได้วันที่สอง", "ที่ขายได้รวมสองวัน", "ที่ขายได้รวมสามวัน"][p.l - 1]
      : p.q.startsWith("ต้องการจัด")
        ? ["จำนวนถุงที่ใช้บรรจุ", "จำนวนถุงที่ต้องซื้อเพิ่ม", "เงินที่ต้องจ่าย"][p.l - 1]
        : p.q.includes("แต่ละคน")
          ? "ที่เด็กแต่ละคนได้รับ"
          : p.q.includes("แต่ละส่วน")
            ? "ในแต่ละส่วน"
            : p.q.includes("ทั้งหมดกี่")
              ? "ทั้งหมด"
              : p.q.includes("รับเพิ่ม")
                ? "หลังรับเพิ่ม"
                : "ที่เหลือหลังขาย";
    assert.ok(p.goal.includes(goal), p.id);
    assert.equal(p.goal, p.s.at(-1).label);
    for (let k = 0; k < 3; k++) {
      const targets = cardAnswers(p, k);
      assert.deepEqual(
        targets,
        [[p.goal], p.facts, p.s.map((x) => x.label)][k],
      );
      for (let round = 0; round < 10; round++) {
        const cards = optionsFor(p, k);
        assert.equal(cards.length, k ? [6, 10, 12][p.l - 1] : 6, p.id);
        assert.equal(new Set(cards).size, cards.length, p.id);
        for (const t of targets) assert.ok(cards.includes(t), p.id);
      }
    }
    let value = p.ans;
    for (let i = 0; i < p.l; i++) {
      const j = p.l - 1 - i,
        row = p.s[j],
        parts = segments(row);
      assert.equal(
        parts.reduce((a, b) => a + b),
        Math.max(row.e[0], row.e[4]),
        p.id,
      );
      if (row.e[1] === "÷")
        assert.equal(
          parts.length,
          row.unit === "ถุง" ? row.e[4] : row.e[2],
          p.id,
        );
      const [a, op, b, , v] = p.inverse[i];
      assert.ok(a === value || b === value, p.id);
      assert.equal(
        v,
        j
          ? answers[j - 1]
          : nums(p.q)[
              p.q.includes("ขายไป") && p.s[0].label.endsWith("ที่ขายไป") ? 1 : 0
            ],
        p.id,
      );
      if (j) assert.equal(row.reverseUnit, p.s[j - 1].unit, p.id);
      value = v;
    }
    const quantum = p.d || p.ans < 5 ? 1 : 5;
    assert.equal(
      p.estimate,
      Math.floor((p.ans + quantum / 2) / quantum) * quantum,
    );
  }
});

import { working } from "../src/quest-working.js";
test("Teacher scratch work reconstructs all 240 calculations by place value", () => {
  let count = 0;
  for (const p of bank)
    for (const { e } of p.s) {
      count++;
      const [a, op, b, , answer] = e;
      const work = working(e);
      assert.ok(work.steps.length > 0 && work.steps.length <= 4, p.id);
      if (op === "÷") {
        assert.equal(Number(work.dividend) / work.scale, a);
        assert.equal(work.divisor / work.scale, b);
        assert.equal(Number(work.quotient), answer);
        assert.equal(work.steps.at(-1).rem, 0);
        for (const { partial, digit, product, rem } of work.steps) {
          assert.equal(product, digit * work.divisor);
          assert.equal(partial - product, rem);
          assert.ok(rem >= 0 && rem < work.divisor);
        }
      } else {
        assert.equal(Number(work.result), answer);
        assert.equal(Number(work.top), op === "×" ? b : a);
        assert.equal(Number(work.bottom), op === "×" ? a : b);
        for (const s of work.steps) {
          assert.ok(!s.includes("undefined"));
          const [lhs, result] = s.split("   ")[1].split(" = ");
          const nums = lhs.match(/[0-9]+/g).map(Number);
          const total =
            op === "×"
              ? nums[0] * nums[1]
              : op === "−"
                ? nums[0] - nums[1]
                : nums[0] + nums[1];
          assert.equal(total + (nums[2] || 0), Number(result), p.id);
        }
      }
    }
  assert.equal(count, 240);
});
test("Teacher borrow, carry and decimal shift examples", () => {
  assert.deepEqual(working([40, "−", 1.5, "=", 38.5]).marks, [10, 9, 3]);
  assert.equal(working([6, "×", 8.25, "=", 49.5]).result, "49.50");
  assert.equal(working([66.5, "÷", 9.5, "=", 7]).scale, 10);
  assert.equal(working([2.25, "÷", 2, "=", 1.125]).dividend, "2.250");
});

import { score } from "../src/score.js";
test("teacher report grades six stages independently across all 120 problems", () => {
  for (const p of bank) {
    const item = {
      id: p.id,
      picks: [[p.goal], p.facts, p.s.map((s) => s.label)],
      eq: p.s.map((s) => s.e),
      units: p.s.map((s) => s.unit),
      values: {
        answer: p.ans,
        unit: p.unit,
        estimate: p.estimate,
        reason: "สมเหตุสมผล",
      },
      hasBar: true,
      ticks: Array(14).fill(true),
      names: ["A", "B"],
      back: p.inverse,
      choices: p.s.map(() => "ตรงกัน"),
      reverseUnits: p.s.map((s) => s.reverseUnit).reverse(),
    };
    const grade = (w) => score(w, { name: "A" });
    assert.equal(grade(item), 6, p.id);
    assert.equal(
      grade({ ...item, eq: item.eq.map((r) => [...r.slice(0, 4), "?"]) }),
      6,
      p.id,
    );
    for (const patch of [
      { hasBar: false },
      { names: ["A", "A"] },
      { reverseUnits: [] },
      { units: [] },
      { back: [] },
      { eq: [] },
      { ticks: [] },
    ]) {
      assert.equal(grade({ ...item, ...patch }), 5, p.id);
    }
    assert.equal(grade({ id: p.id }), 0);
  }
});

test("only authenticated teacher requests with a valid account and version may rotate a code", async () => {
  const id = "aaaf5555-1111-4444-8888-aaaaaaaaffff";
  const before = process.env.WAT_PIN_HASH;
  const { scryptSync } = await import("node:crypto");
  process.env.WAT_PIN_HASH = scryptSync(
    "001234567",
    "wat-class-2026",
    32,
  ).toString("hex");
  try {
    for (const [pin, player, version, expected] of [
      ["001234568", id, 0, 403],
      ["001234567", "wrong", 0, 400],
      ["001234567", id, -1, 400],
      ["001234567", id, undefined, 400],
    ]) {
      let status;
      await handler(
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-real-ip": "test-reset",
          },
          body: { op: "rotate", pin, id: player, version },
        },
        {
          setHeader() {},
          status(n) {
            status = n;
            return this;
          },
          json() {},
          end() {},
        },
      );
      assert.equal(status, expected);
    }
  } finally {
    if (before === undefined) delete process.env.WAT_PIN_HASH;
    else process.env.WAT_PIN_HASH = before;
  }
});
