import test from "node:test";
import assert from "node:assert/strict";
import { stories } from "../src/thai.js";
import { estimate } from "../src/estimate.js";
test("Thai feedback on both missions across the story bank", () => {
  for (const s of stories)
    for (const m of [0, 1]) {
      assert.equal(estimate(s, m, m ? s.summary : s.reason).total, 10);
      for (const bad of [
        "",
        "12345",
        "วันนี้ฉันเล่นเกมคอมพิวเตอร์สนุกมากเลยนะ",
        "เมฆดำ".repeat(10),
      ])
        assert.equal(estimate(s, m, bad).total, 0);
    }
});
test("one fact earns partial credit and leaves actionable feedback", () => {
  for (const s of stories)
    for (const m of [0, 1])
      for (const fact of s.facts) {
        const result = estimate(s, m, fact);
        assert.ok(result.total > 0 && result.total < 10);
        assert.ok(result.tips.length);
      }
  assert.ok(estimate(stories[0], 0, "ต้นกล้าเห็นเมฆดำและได้ยินเสียงฟ้าร้อง").total > 0);
});
import { cases } from "./thai-cases.js";
import { compareClaims } from "../src/claim-check.js";
test("120 tasks distinguish paraphrases, incomplete evidence and contradictions", () => {
  for (const [i, s] of stories.entries())
    for (const m of [0, 1]) {
      const answers = cases(s, i, m);
      assert.notEqual(answers[0], m ? s.summary : s.reason);
      const [good, partial, wrong] = answers.map((a) => estimate(s, m, a));
      assert.ok(good.total >= 8, s.title);
      assert.ok(partial.total > 0 && partial.total < good.total, s.title);
      assert.ok(wrong.total < partial.total && wrong.tips.length > 0, s.title);
    }
});
test("rewritten sentences and reversed claims", () => {
  for (const m of [0, 1]) {
    assert.ok(
      estimate(
        stories[0],
        m,
        "ต้นกล้าเห็นท้องฟ้ามืดครึ้มและได้ยินเสียงฟ้าร้องจึงคิดว่าฝนกำลังจะมา เลยหยิบร่มแล้วย้ายไปคอยพ่อในตึกแทนใต้ต้นไม้",
      ).total >= 8,
    );
    assert.ok(
      estimate(
        stories[0],
        m,
        "ต้นกล้าเห็นเมฆดำและได้ยินเสียงฟ้าร้องจึงคิดว่าฝนจะไม่ตก เลยไม่หยิบร่มและไม่เข้าไปรอพ่อในอาคาร",
      ).total <= 3,
    );
  }
  assert.ok(
    compareClaims("จำนวนที่ได้คือ 1.5 เล่มต่อคน", "จำนวนที่ได้คือ 15 เล่มต่อคน").warning,
  );
  assert.ok(
    !compareClaims("จำนวนที่ได้คือ 1.5 เล่มต่อคน", "จำนวนที่ได้คือ ๑.๕ เล่มต่อคน").warning,
  );
  assert.ok(compareClaims("แดงชนะฟ้า", "ฟ้าชนะแดง").warning);
});
