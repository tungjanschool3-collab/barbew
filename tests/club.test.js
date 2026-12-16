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
  assert.equal(stories.length, 60);
  for (let l = 0; l < 3; l++)
    assert.equal(stories.filter((s) => s.level === l).length, 20);
  for (const field of ["title", "ask", "topic", "summary", "reason", "key"])
    assert.equal(new Set(stories.map((s) => s[field])).size, 60);
  for (const s of stories) validateReading(s, true);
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

import { validateReading } from "../src/reading-rules.js";

import { weights } from "../src/reading-rules.js";
test("All 120 reading exercises have distinct cards, ordered quotations and ten-point rubrics", () => {
  for (const s of stories) {
    if (s.sequence) {
      const text = s.text.join(" ");
      let offset = 0;
      for (const part of s.chain) {
        const pos = text.indexOf(part, offset);
        assert(pos >= offset, s.key);
        offset = pos + part.length;
      }
      assert(text.includes(s.extra));
    }
    for (const m of [0, 1]) {
      assert.equal(
        weights[m].reduce((a, b) => a + b),
        10,
      );
      for (let j = 0; j < 4; j++) {
        const q = task(s, m, j);
        assert.equal(
          new Set(q.options.map((x) => x.trim())).size,
          [4, 5, 4, 6][j],
          s.key,
        );
        assert.equal(q.correct.length, [1, 2, 1, 3][j]);
        assert.equal(q.mode, j === 1 ? "set" : "order");
        if (j === 2) assert.deepEqual(q.correct, [m ? s.extra : s.opinion]);
        if (j === 1 || j === 3)
          assert.deepEqual(
            q.options.filter((x) => !q.correct.includes(x)),
            s.wrong,
          );
      }
    }
  }
});
import { thaiStages } from "../server/thai-stages.js";
test("Thai island is independent, 100 unique questions with explanations", () => {
  assert.equal(thaiStages.length, 10);
  const all = thaiStages.flatMap((a) => {
    assert(validate(a));
    assert.equal(a.need, 7);
    assert.equal(a.qs.length, 10);
    return a.qs;
  });
  for (const key of ["id", "prompt"])
    assert.equal(new Set(all.map((q) => q[key])).size, 100);
  for (const q of all) {
    assert(q.why.length > 10);
    assert(q.options.length >= 4);
    assert(q.options.filter((x) => !q.correct.includes(x)).length >= 2);
  }
});

test("Thai island keys match the task and ordered evidence occurs in the passage", () => {
  thaiStages.forEach(({ qs }, i) =>
    qs.forEach((q, j) => {
      assert.equal(q.id, "TH" + (i + 1) + "-" + (j + 1));
      assert.equal(q.mode, i === 7 || i === 8 ? "set" : "order");
      assert.equal(q.correct.length, i === 6 ? 3 : q.mode === "set" ? 2 : 1);
      assert.equal(q.options.length, q.correct.length === 1 ? 4 : 5);
      assert.equal(
        new Set(q.options.map((v) => v.trim())).size,
        q.options.length,
      );
      assert(q.correct.every((v) => q.options.includes(v)));
      if (i === 6) {
        let last = -1;
        for (const v of q.correct) {
          const pos = q.prompt.indexOf(v);
          assert(pos > last, q.id);
          last = pos;
        }
      }
    }),
  );
  const receipt = thaiStages[5].qs[8].prompt;
  assert(receipt.indexOf("ร้านค้าออกใบเสร็จ") < receipt.indexOf("ออมพับใบเสร็จ"));
  const craft = thaiStages[7].qs[7].prompt;
  assert(craft.indexOf("ร้อยเป็นพวง") < craft.indexOf("แขวนพวงแรก"));
});

import { attemptStars, readingProgress } from "../src/island-report.js";
test("reading report separates attempts, incomplete rounds and maths", () => {
  const jobs = [6, 7, 8, 9, 10].map((score) => ({
    stage: "11",
    kind: "game",
    sent: true,
    score: String(score),
    passed: String(score >= 7),
  }));
  assert.deepEqual(jobs.map(attemptStars), ["☆☆☆", "★☆☆", "★★☆", "★★☆", "★★★"]);
  jobs.push({ ...jobs[4], stage: 1 }, { ...jobs[0], stage: 12, sent: false });
  assert.deepEqual(readingProgress(jobs), {
    score: 10,
    passed: 1,
    stars: 3,
    playing: [2],
  });
  assert.equal(attemptStars(jobs.at(-1)), "");
});

test("Thai worksheet letters match the key for every story and mission", async () => {
  const { printTask } = await import("../src/reading-pdf.js");
  for (const story of stories) {
    for (const m of missions.keys()) {
      for (let i = 0; i < 4; i++) {
        const printed = printTask(story, m, i);
        assert.deepEqual(printed, printTask(story, m, i));
        assert.deepEqual(
          printed.codes.map(code => printed.options["กขคงจฉ".indexOf(code)]),
          task(story, m, i).correct,
        );
        assert.deepEqual(new Set(printed.options), new Set(task(story, m, i).options));
      }
    }
  }
});
