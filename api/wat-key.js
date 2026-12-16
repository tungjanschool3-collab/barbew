import { scryptSync, timingSafeEqual } from "node:crypto";
const attempts = new Map();
export default function handler(req, res) {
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
  return res.status(valid ? 200 : 403).json({ valid });
}
