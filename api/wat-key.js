import { requestCloud, teacherProof } from "../server/cloud.js";
import { score } from "../src/score.js";
import { scryptSync, timingSafeEqual } from "node:crypto";
const attempts = new Map();
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const ip = req.headers["x-real-ip"] || req.socket.remoteAddress;
  let a = attempts.get(ip);
  if (!a || a.until < Date.now()) a = { until: Date.now() + 60000, count: 0 };
  attempts.set(ip, a);
  if (++a.count > 8) return res.status(429).end();
  const pin = req.body?.pin;
  if (typeof pin !== "string" || !/^\d{9}$/.test(pin))
    return res.status(403).end();
  const valid = timingSafeEqual(
    scryptSync(pin, "wat-class-2026", 32),
    Buffer.from(
      process.env.WAT_PIN_HASH ||
        "9271828dc0531d99d5e63fb67f0cc4a6c29ba4cba1072fd1d73b5ce135febd59",
      "hex",
    ),
  );
  if (valid) attempts.delete(ip);
  if (valid && ["list", "paper", "roster", "rotate"].includes(req.body.op)) {
    try {
      const { op, id, offset, version } = req.body;
      if (
        op === "rotate" &&
        (!req.headers["content-type"]?.startsWith("application/json") ||
          typeof id !== "string" ||
          !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id) ||
          !Number.isSafeInteger(version) ||
          version < 0)
      )
        return res.status(400).end();
      const data = await requestCloud(op, teacherProof(pin), {
        id,
        offset,
        version,
      });
      if (!data) return res.status(404).end();
      return res.json(
        op !== "list"
          ? data
          : data.map(({ item, ...row }) => ({
              ...row,
              score: score(item, row.profile),
            })),
      );
    } catch {
      return res.status(503).end();
    }
  }
  return res.status(valid ? 200 : 403).json({ valid });
}
