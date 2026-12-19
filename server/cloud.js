import { scryptSync } from "node:crypto";
export async function requestCloud(op, token, arg = {}, club = false) {
  const response = await fetch(
    "https://ynllscjnxjnizdakjyee.supabase.co/rest/v1/rpc/" +
      (club === "studentJoin" ? "barb_student_join" : club === "liveWat" ? "barb_live_wat" : club === "monthly" ? "barb_monthly_time" : club === "attendance" ? "barb_member_time" : club === "reading"
        ? "barb_reading"
        : club
          ? (op === "teamDelete" ? "barb_delete_match" : "barbew_club")
          : ["roster", "rotate"].includes(op)
            ? "barbew_accounts"
            : "barbew_v1"),
    {
      method: "POST",
      headers: {
        apikey: "sb_publishable_XklgSTil3DMhIhLDn5zMiA_cYwofptH",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ op, token, arg }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!response.ok) throw Error("Supabase " + response.status);
  return response.json();
}
export function teacherProof(pin) {
  return scryptSync(pin, "barbew-cloud-read-v1", 32).toString("hex");
}
