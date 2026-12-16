import test from "node:test";
import assert from "node:assert/strict";
import { stages, validate } from "../server/stages.js";
import { task, stories, missions } from "../src/thai.js";
import { parseCSV } from "../src/member.js";
test("Ten stages with unique, solvable cards", () => {
  assert.equal(stages.length, 10);
  const qs = stages.flatMap((stage) => {
    assert(validate(stage));
    assert.equal(stage.qs.length, 10);
    return stage.qs;
  });
  assert.equal(new Set(qs.map((q) => q.id)).size, 100);
  assert.equal(new Set(qs.map((q) => q.prompt)).size, 100);
  assert.throws(() => validate({ ...stages[0], qs: [] }));
});
test("Thai text exercises have all required cards in both missions", () => {
  assert.equal(stories.length, 6);
  for (const s of stories)
    for (const m of missions.keys())
      for (let j = 0; j < 4; j++) {
        const q = task(s, m, j);
        assert(q.correct.every((v) => q.options.includes(v)));
        assert(q.options.length > q.correct.length);
        assert(s.summary && s.reason);
      }
});
test("Thai registration CSV", () =>
  assert.deepEqual(parseCSV('﻿"ทดสอบ, ชื่อ",6,1\r\n'), [
    ["ทดสอบ, ชื่อ", "6", "1"],
  ]));
