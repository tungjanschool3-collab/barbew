export function starCount(score, passed) {
  return !passed ? 0 : +score === 10 ? 3 : +score >= 8 ? 2 : 1;
}
export function attemptStars(d) {
  if (d?.kind !== "game" || !d.sent) return "";
  const n = starCount(d.score, d.passed === "true");
  return "★".repeat(n) + "☆".repeat(3 - n);
}
export function readingProgress(jobs) {
  const rounds = jobs.filter(
    (d) => d.kind === "game" && +d.stage >= 11 && +d.stage <= 20,
  );
  const stages = Array.from({ length: 10 }, (_, i) => {
    const list = rounds.filter((d) => +d.stage === 11 + i);
    const done = list.filter((d) => d.sent);
    const passed = done.some((d) => d.passed === "true");
    const best = Math.max(0, ...done.map((d) => +d.score));
    return {
      best,
      passed,
      stars: starCount(best, passed),
      playing: list.some((d) => !d.sent),
    };
  });
  return {
    score: stages.reduce((n, d) => n + d.best, 0),
    stars: stages.reduce((n, d) => n + d.stars, 0),
    passed: stages.filter((d) => d.passed).length,
    playing: stages.flatMap((d, i) => (d.playing ? [i + 1] : [])),
  };
}
