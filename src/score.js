import { bank, match, cardAnswers } from "./quest-bank.js";
export function score(item, profile) {
  try {
    const p = bank.find((x) => x.id === item.id);
    if (!p) return 0;
    const cards = (k) =>
      cardAnswers(p, k).every((v, i) =>
        k === 1 ? item.picks[k].includes(v) : item.picks[k][i] === v,
      );
    const v = item.values;
    return [
      cards(0),
      cards(1),
      cards(2) &&
        p.s.every(
          (s, i) =>
            (match(item.eq[i], s.e) ||
              match(item.eq[i], [...s.e.slice(0, 4), "?"])) &&
            item.units[i] === s.unit,
        ),
      match([v.answer], [p.ans]) && v.unit === p.unit && item.hasBar === true,
      item.ticks.length === 14 &&
        item.ticks.every((x) => x === true) &&
        item.names[0] === profile.name &&
        !!item.names[1] &&
        item.names[1] !== profile.name,
      match([v.estimate], [p.estimate]) &&
        v.reason === "สมเหตุสมผล" &&
        p.inverse.every(
          (e, i) =>
            match(item.back[i], e) &&
            item.choices[i] === "ตรงกัน" &&
            item.reverseUnits[i] === p.s[p.l - 1 - i].reverseUnit,
        ),
    ].filter(Boolean).length;
  } catch {
    return 0;
  }
}
