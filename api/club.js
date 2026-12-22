import { barKeys } from '../server/bar-keys.js'
import {teamStore} from "../server/team-store.js";
import { validateReading, weights } from "../src/reading-rules.js";
import { score } from "../src/score.js";
import { scryptSync, timingSafeEqual } from "node:crypto";
import { requestCloud, teacherProof } from "../server/cloud.js";
import { validate } from "../server/stages.js";
const attempts = new Map();
function validAdminPin(pin) {
  return typeof pin === "string" && /^\d{9}$/.test(pin) && timingSafeEqual(
    scryptSync(pin, "wat-class-2026", 32),
    Buffer.from(process.env.WAT_PIN_HASH ||
      "9271828dc0531d99d5e63fb67f0cc4a6c29ba4cba1072fd1d73b5ce135febd59", "hex"),
  );
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(405).end();
  let { op, pin, token, arg = {} } = req.body || {};
  const fail = (status, error) => res.status(status).json({ error });
  const denied = () => fail(403, "ไม่มีสิทธิ์เข้าถึง หรือรหัสไม่ถูกต้อง");
  const call = (op, arg) =>
    requestCloud(op, token, arg, op.startsWith("reading") ? "reading" : true);
  try {
    if (op === "signupStatus") {
      const status = await requestCloud("status", "", {}, "studentJoin").catch(() => null);
      return res.json({ready:status?.ready === true});
    }
    if (op === "signup" && pin !== undefined) return denied();
    if (pin !== undefined || ["signin", "activate", "signup"].includes(op)) {
      const ip = req.headers["x-real-ip"] || req.socket.remoteAddress;
      const a = attempts.get(ip) || { until: Date.now() + 60000, count: 0 };
      if (a.until < Date.now()) {
        a.until = Date.now() + 60000;
        a.count = 0;
      }
      attempts.set(ip, a);
      if (++a.count > 12) return fail(429, "ลองใหม่อีก 1 นาที");
      if (pin !== undefined) {
        if (!validAdminPin(pin)) return denied();
        token = teacherProof(pin);
        attempts.delete(ip);
      } else {
        const { login: entered, password, code } = arg;
        const teacherAlias = op === "signin" && entered === "admin" && validAdminPin(password);
        const login = teacherAlias ? password : entered;
        if (
          !/^[a-z0-9._-]{3,32}$/.test(login) ||
          typeof password !== "string" ||
          password.length < 8 ||
          password.length > 120
        )
          return fail(400, "รหัสสมาชิก 3–32 ตัว และรหัสผ่าน 8–120 ตัว");
        const next = scryptSync(password, "bb2:" + login, 16).toString("hex");
        if (op === "signup") {
          const field = key => typeof arg[key] === "string" ? arg[key].trim() : "";
          const name=field("name"),room=field("room"),school=field("school"),seat=field("seat").replace(/^0+/, "");
          if(typeof login !== "string" || ["admin","administrator"].includes(login) ||
            !name || name.length>50 || !room || room.length>15 || !school || school.length>100 ||
            !/^[1-9]\d{0,2}$/.test(seat) || password.trim().length<8)
            return fail(400,"ตรวจชื่อ ชั้น เลขที่ โรงเรียน และรหัสผ่านอย่างน้อย 8 ตัว");
          const joined = await requestCloud("signup",next,{name,room,school,seat,login},"studentJoin");
          if(joined?.duplicate) return fail(409,"รหัสนักเรียนหรือเลขที่ในห้องนี้มีบัญชีแล้ว ลองเข้าสู่ระบบหรือติดต่อครู");
          if(!joined?.ok) return fail(400,"ตรวจข้อมูลการสมัครอีกครั้ง");
        }
        if (op === "activate") {
          token = String(code).toLowerCase().replace(/[\s-]/g, "");
          if (
            !/^[a-f0-9]{32}$/.test(token) ||
            !(await call("activate", { login, next }))
          )
            return denied();
        }
        token = next;
        const result = await call("me", {});
        if (!result || result.login !== login || (teacherAlias && !result.staff)) return denied();
        attempts.delete(ip);
        const adminVerified = Boolean(result.staff && validAdminPin(password));
        return res.json({ ...result, token, adminVerified });
      }
    } else if (typeof token !== "string" || !/^[a-f0-9]{32}$/.test(token))
      return denied();
    if (op === "barKeys" || op === "teamLessonAccess") {
      if (pin !== undefined) return denied();
      const account = await call("me", {});
      // Only the authenticated account from the cloud can grant this game-only exception.
      if (op === "teamLessonAccess" && account?.login === "sophitra") {
        return res.json({ allowed: true });
      }
      // The teacher's unique member ID is the verified Admin login used by signin.
      if (account?.staff !== true || !validAdminPin(account.login)) return denied();
      const expected = scryptSync(account.login, "bb2:" + account.login, 16);
      if (!timingSafeEqual(expected, Buffer.from(token, "hex"))) return denied();
      return res.json(op === "teamLessonAccess" ? {allowed:true} : barKeys);
    }
    if(op==="teamStore")return await teamStore(call,arg,fail,res);
    if (op === "liveWat") {
      const seen = {};
      for (const [login, version] of Object.entries(arg?.seen || {})) {
        if (/^p060[1-9]$/.test(login) && typeof version === "string" && version.length < 64)
          seen[login] = version;
      }
      const rows = await requestCloud(op, token, { seen }, "liveWat");
      return rows ? res.json(rows) : denied();
    }
    if (op === "monthly") {
      if (arg.month != null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(arg.month))
        return fail(400, "กรุณาเลือกเดือน");
      const report = await requestCloud(op, token, { month: arg.month }, "monthly");
      return report ? res.json(report) : denied();
    }
    if (op === "visit" || op === "attendance") {
      const result = await requestCloud(op, token, { day: arg.day }, "attendance");
      return result ? res.json(result) : denied();
    }
    if (
      ![
        "me",
        "register",
        "manage",
        "roster2",
        "books",
        "read",
        "write",
        "mark",
        "resume",
        "edit",
        "publish",
        "map",
        "begin",
        "pick",
        "audit",
        "readingList",
        "readingAdmin",
        "readingSave",
      ].includes(op)
    )
      return denied();
    if (op === "readingSave") {
      try {
        validateReading(arg.story, arg.live);
      } catch (e) {
        return fail(400, e.message);
      }
    }
    if (op === "publish") {
      try {
        validate(arg.data, arg.live);
      } catch (e) {
        return fail(400, e.message);
      }
    }
    if (op === "register") {
      if (!Array.isArray(arg.rows) || !arg.rows.length || arg.rows.length > 100)
        return fail(400, "เพิ่มได้ครั้งละ 1–100 คน");
      for (const r of arg.rows)
        if (
          !/^[a-z0-9._-]{3,32}$/.test(r.login) ||
          !/^\d{4}$/.test(r.yr) ||
          !r.name ||
          !r.room ||
          !r.seat
        )
          return fail(400, "กรอกข้อมูลให้ครบ ตรวจชื่อผู้ใช้และปี");
    }
    if (op === "mark") {
      const work = await call("read", { id: arg.id });
      if (!work) return denied();
      const max =
        work.kind === "thai"
          ? weights[work.body.mission === 1 ? 1 : 0]
          : [2, 3, 3, 2];
      const marks = arg.review?.marks;
      if (
        !Array.isArray(marks) ||
        marks.length !== 4 ||
        marks.some((v, i) => !Number.isInteger(v) || v < 0 || v > max[i])
      )
        return fail(400, "ตรวจคะแนนแต่ละหัวข้อ");
      arg.review.max = max;
      if (work.kind === "bar" && ["board","decimal"].includes(work.body?.tool)) {
        // Take the previous review from storage, never from the client's history.
        const previous = work.review;
        const history = previous ? [...(previous.history || []), {
          marks: previous.marks, labels: previous.labels, max: previous.max,
          note: previous.note, revise: previous.revise, version: previous.version,
          reviewedAt: previous.reviewedAt
        }] : [];
        arg.review = {marks, max, labels:["ตรงโจทย์","ความสัมพันธ์","วิธีทำ","ความชัดเจน"],
          note:String(arg.review.note ?? ""), revise:!!arg.review.revise,
          version:work.ver, reviewedAt:new Date().toISOString(), history};
      }
    }
    const data = await call(op, arg);
    if (!data) return denied();
    if (data.conflict)
      return fail(409, "ข้อมูลเปลี่ยนแล้ว กรุณาโหลดใหม่ หรือบันทึกเป็นสำเนา");
    if (op === "books")
      for (const d of data) {
        if (d.kind === "paper") {
          const item = d.grading;
          delete d.grading;
          d.score = item ? score(item, d.profile) : null;
        }
      }
    if (op === "read" && data.kind === "wat" && arg.since === data.ver)
      return res.json({ ver: data.ver });
    if (op === "read" && data.kind === "paper") {
      const item = data.body.item;
      data.body.score = score(
        {
          ...item,
          hasBar: !!item?.model?.blocks?.some?.((b) =>
            b.value?.some?.((v) => v.type === "bar"),
          ),
        },
        data.body.profile,
      );
    }
    if (op === "audit")
      for (const e of data)
        if (e.detail?.data)
          e.detail = {
            stage: e.detail.stage,
            title: e.detail.data.title,
            live: e.detail.live,
          };
    return res.json(data);
  } catch (e) {
    return fail(
      503,
      op === "register" || op === "manage"
        ? "ตรวจชื่อผู้ใช้ เลขที่ซ้ำ และข้อมูลห้องเรียน"
        : "ติดต่อฐานข้อมูลไม่ได้ กรุณาลองอีกครั้ง",
    );
  }
}
