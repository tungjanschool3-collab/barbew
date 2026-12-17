import { compareClaims } from "./claim-check.js";
import { weights } from "./reading-rules.js";

const segmenter = new Intl.Segmenter("th", { granularity: "word" });
const skip = new Set(
  "ที่ และ หรือ จึง ใน ได้ มี ให้ กับ จาก ก็ เป็น การ ของ เมื่อ ว่า แล้ว ไป มา จะ ไม่ เพื่อ เพราะ".split(
    " ",
  ),
);
function terms(text) {
  return new Set(
    [...segmenter.segment(text.normalize())]
      .filter((x) => x.isWordLike && !skip.has(x.segment))
      .map((x) => x.segment),
  );
}

// This preview never writes to the teacher's grade or the student's submission.
export function estimate(s, m, text) {
  const words = terms(text);
  function coverage(source) {
    const keys = [...terms(source)];
    return keys.filter((x) => words.has(x)).length / Math.max(keys.length, 1);
  }
  const model = m ? s.summary : s.reason;
  const match = coverage(model);
  const evidence = (m ? s.chain : s.facts).map(coverage);
  const hits = evidence.filter((x) => x >= 0.32).length;
  const linked =
    /เพราะ|จึง|ทำให้|เนื่อง|ส่งผล|ดังนั้น|ด้วยเหตุ|เพื่อ|แสดงว่า|เลย|หาก|เมื่อ|จากนั้น|แต่|แล้ว/.test(
      text,
    );
  const copied = s.text.some((p) => p.length > 35 && text.includes(p));
  const relevant = words.size >= 3 && (match >= 0.22 || hits >= 2);
  const numbers = model.match(/\d+(?:[.,]\d+)*/g) || [];
  const given = text.match(/\d+(?:[.,]\d+)*/g) || [];
  const checkNumber =
    numbers.length > 0 && given.some((x) => !numbers.includes(x));
  const language = words.size >= 7 && !/(.{3,})\1\1/u.test(text) ? 2 : 1;
  let scores = m
    ? [
        match >= 0.65 ? 3 : match >= 0.35 ? 2 : match > 0 ? 1 : 0,
        hits,
        copied
          ? 0
          : text.length <= model.length * 1.6 && words.size >= 6
            ? 2
            : 1,
        language,
      ]
    : [
        match >= 0.55 ? 2 : match > 0 ? 1 : 0,
        hits === 2 && Math.min(...evidence) >= 0.5 ? 3 : hits,
        Math.min(3, hits + Number(linked)),
        language,
      ];
  // A close paraphrase can cover the same points without repeating the tiles.
  const normalize = (x) => x.replace(/\s|[!?]|\.(?!\d)/gu, "");
  const same = normalize(text) === normalize(model);
  if (match >= 0.8 && linked && !copied) {
    scores[1] = Math.max(scores[1], 2);
    if (!m) scores[2] = Math.max(scores[2], 2);
  }
  if (same) scores = [...weights[m]];
  if (checkNumber) scores[1] = Math.min(1, scores[1]);
  // A single supporting fact deserves evidence credit, but not a complete explanation.
  const oneFact = s.facts.some((f) => normalize(f) === normalize(text));
  const partial =
    oneFact ||
    (!relevant && words.size >= 3 && s.facts.some((f) => coverage(f) >= 0.6));
  if (!same && partial) scores = [Number(match >= 0.25), 1, 0, language];
  else if (!same && !relevant) scores = [0, 0, 0, 0];
  const { warning, shared } = compareClaims(model, text, [
    ...s.facts,
    ...s.chain,
    s.reason,
    s.summary,
  ]);
  const conflict = Boolean(warning && relevant && !same && !oneFact);
  if (conflict) {
    // The preview can recognize readable prose, but cannot certify evidence
    // for a contradictory conclusion. Leave final credit to the teacher.
    scores = [0, 0, 0, 1];
  } else if (!same && !partial && relevant) {
    if (!copied && shared >= 0.62 && match >= 0.45 && !checkNumber) {
      scores = scores.map((value, i) =>
        Math.max(value, weights[m][i] - (i === 1 || i === 2 ? 1 : 0)),
      );
    }
  }
  const tips = m
    ? [
        "ระบุใจความที่ครอบคลุมทั้งเรื่อง",
        "ทบทวนสถานการณ์ เหตุการณ์สำคัญ และผลที่เกิดขึ้น",
        "ย่อให้เหลือ 2–3 ประโยคด้วยคำของตนเอง",
        "อ่านทวนคำเชื่อมและการสะกด",
      ]
    : [
        "ตอบคำถามให้ครบทุกส่วน",
        "ยกหลักฐานจากเรื่องให้ครบสองส่วน",
        "อธิบายว่าหลักฐานแต่ละส่วนสนับสนุนข้อสรุปอย่างไร",
        "ทบทวนคำสะกดและเขียนเป็นประโยคสมบูรณ์",
      ];
  if (conflict) {
    return {
      scores,
      total: 1,
      tips: [
        warning,
        "ระบบพบข้อความที่อาจขัดกับเรื่อง จึงให้เบื้องต้น 1 คะแนนด้านภาษา ลองย้อนกลับไปแก้ขั้นที่ 5 หรือขอให้ครูตรวจอีกครั้ง",
      ],
    };
  }
  if (checkNumber) tips[1] = "ตรวจตัวเลขและหน่วยกับบทอ่านอีกครั้ง";
  return {
    scores,
    total: scores.reduce((a, b) => a + b, 0),
    tips: tips.filter((_, i) => scores[i] < weights[m][i]),
  };
}
