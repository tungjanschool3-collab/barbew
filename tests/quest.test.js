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
