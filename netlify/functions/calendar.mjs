// Serves /calendar.ics?roles=a,b — the master event.ics filtered to the
// meetings whose X-AUDIENCE matches the chosen roles.
//
// The roles themselves are defined in event.ics (edited from /admin), one line each:
//   X-ANFGC-ROLE;ID=<role>;LEADER=TRUE;HIDDEN=TRUE:<label>
// LEADER: the role also gets "leaders" meetings. HIDDEN: not offered on the sign-up form.
//
// Audiences used in X-AUDIENCE:
//   everyone  – every church member gets it
//   leaders   – any leadership role gets it
//   <role>    – only that role gets it

// Old role names, kept so existing subscription URLs and events still work.
const ALIASES = { "emerging-pastors": "emerging-leaders" };
const canon = (r) => ALIASES[r] || r;

const ROLE_LINE = /^X-ANFGC-ROLE((?:;[^:]*)?):(.*)$/;
const unesc = (s) => s.replace(/\\([\\;,nN])/g, (m, c) => (c === "n" || c === "N" ? "\n" : c));

export function parseRoles(text) {
  const roles = {};
  for (const line of text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/)) {
    const m = line.match(ROLE_LINE);
    if (!m) continue;
    const p = Object.fromEntries(
      m[1].split(";").filter(Boolean).map((kv) => {
        const i = kv.indexOf("=");
        return [kv.slice(0, i).toUpperCase(), kv.slice(i + 1)];
      }),
    );
    if (p.ID) roles[p.ID] = { name: unesc(m[2]), leader: p.LEADER === "TRUE" };
  }
  return roles;
}

export default async (req) => {
  const url = new URL(req.url);

  const res = await fetch(new URL("/event.ics", url));
  if (!res.ok) return new Response("Calendar unavailable", { status: 502 });
  const text = await res.text();
  const ROLES = parseRoles(text);

  const roles = (url.searchParams.get("roles") || "")
    .split(",")
    .map((r) => canon(r.trim()))
    .filter((r, i, all) => r in ROLES && all.indexOf(r) === i);

  const audiences = new Set(["everyone", ...roles]);
  if (roles.some((r) => ROLES[r].leader)) audiences.add("leaders");

  const out = [];
  let event = null;
  let skipping = false;
  for (const line of text.split(/\r?\n/)) {
    // role definitions are for this site only; leave them out of the feed
    if (skipping && /^[ \t]/.test(line)) continue;
    skipping = line.startsWith("X-ANFGC-ROLE");
    if (skipping) continue;

    if (line === "BEGIN:VEVENT") {
      event = [line];
    } else if (event) {
      event.push(line);
      if (line === "END:VEVENT") {
        const tag = event.find((l) => l.startsWith("X-AUDIENCE:"));
        const audience = tag ? tag.slice("X-AUDIENCE:".length).split(",").map((a) => canon(a.trim())) : [];
        if (audience.some((a) => audiences.has(a))) out.push(...event);
        event = null;
      }
    } else if (line.startsWith("X-WR-CALNAME:")) {
      // calendar name uses the role labels without their bracketed notes
      const label = roles.length
        ? roles.map((r) => ROLES[r].name.replace(/\s*\([^)]*\)/g, "").trim()).join(" / ")
        : "Church Members";
      out.push(`X-WR-CALNAME:ANFGC Ottawa – ${label.replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&")}`);
    } else if (line !== "" || out.length === 0) {
      out.push(line);
    }
  }

  return new Response(out.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
};

export const config = { path: "/calendar.ics" };
