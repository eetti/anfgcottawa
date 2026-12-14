// Calendar feeds built from the Supabase roles and meetings tables.
//   /calendar.ics?roles=a,b  – the meetings for those roles (what the sign-up page links to)
//   /event.ics               – every meeting (the old single-file link, kept for early subscribers)
//
// A meeting's audience holds role ids and/or:
//   everyone  – every subscriber gets it
//   leaders   – any role marked as a leader gets it

import { SUPABASE_URL, SUPABASE_ANON_KEY, rest } from "../../lib/config.js";
import { buildCalendar, meetingsFor } from "../../lib/ics.js";

// Old role names, kept so existing subscription links still work.
const ALIASES = { "emerging-pastors": "emerging-leaders" };
const canon = (r) => ALIASES[r] || r;

export default async (req) => {
  const url = new URL(req.url);
  const base = process.env.SUPABASE_URL || SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || SUPABASE_ANON_KEY;

  let roles, meetings;
  try {
    [roles, meetings] = await Promise.all([
      rest("roles", "order=sort", base, key),
      rest("meetings", "order=sort", base, key),
    ]);
  } catch (e) {
    console.error(e);
    return new Response("Calendar unavailable", { status: 502 });
  }

  let name = "ANFGC Ottawa Leadership";
  if (url.pathname !== "/event.ics") {
    const byId = Object.fromEntries(roles.map((r) => [r.id, r]));
    const chosen = (url.searchParams.get("roles") || "")
      .split(",")
      .map((r) => canon(r.trim()))
      .filter((r, i, all) => r in byId && all.indexOf(r) === i);
    meetings = meetingsFor(meetings, roles, chosen);
    // calendar name uses the role labels without their bracketed notes
    name = "ANFGC Ottawa – " + (chosen.length
      ? chosen.map((r) => byId[r].label.replace(/\s*\([^)]*\)/g, "").trim()).join(" / ")
      : "Church Members");
  }

  return new Response(buildCalendar(meetings, { name }), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
};

export const config = { path: ["/calendar.ics", "/event.ics"] };
