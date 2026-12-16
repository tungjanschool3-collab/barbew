import { requestCloud } from "../server/cloud.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(405).end();
  const { op, token, arg } = req.body || {};
  if (
    !["load", "save", "submit"].includes(op) ||
    typeof token !== "string" ||
    !/^[a-f0-9]{32}$/.test(token)
  )
    return res.status(400).end();
  try {
    if (!(await requestCloud("me", token, {}, true)))
      return res.status(403).end();
    const result = await requestCloud(op, token, arg);
    if (!result) return res.status(403).end();
    return res.status(result.conflict ? 409 : 200).json(result);
  } catch {
    return res.status(503).end();
  }
}
