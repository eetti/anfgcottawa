// Serves /calendar.ics?roles=a,b — the master event.ics filtered to the
// meetings whose X-AUDIENCE matches the chosen roles.
//
// Audiences used in event.ics:
//   everyone  – every church member gets it
//   leaders   – any leadership role gets it
//   <role>    – only that role gets it

export const ROLES = {
  pastors: { name: "Pastors", leader: true },
  "ministry-heads": { name: "Ministry Heads, Directors & Shadows", leader: true },
  "emerging-leaders": { name: "Emerging Leaders & Pastors", leader: true },
  "cell-leaders": { name: "Cell Leaders", leader: true },
  workers: { name: "Ministry Workers", leader: false },
  members: { name: "Church Members", leader: false },
};

// Old role names, kept so existing subscription URLs and events still work.
// Emerging pastors are now part of the emerging leaders group.
const ALIASES = { "emerging-pastors": "emerging-leaders" };
const canon = (r) => ALIASES[r] || r;

export default async (req) => {
  const url = new URL(req.url);
  const roles = (url.searchParams.get("roles") || "")
    .split(",")
    .map((r) => canon(r.trim()))
    .filter((r, i, all) => r in ROLES && all.indexOf(r) === i);

  const audiences = new Set(["everyone", ...roles]);
  if (roles.some((r) => ROLES[r].leader)) audiences.add("leaders");

  const res = await fetch(new URL("/event.ics", url));
  if (!res.ok) return new Response("Calendar unavailable", { status: 502 });
  const lines = (await res.text()).split(/\r?\n/);

  const out = [];
  let event = null;
  for (const line of lines) {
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
      const label = roles.length ? roles.map((r) => ROLES[r].name).join(" / ") : "Church Members";
      out.push(`X-WR-CALNAME:ANFGC Ottawa – ${label.replace(/,/g, "\\,")}`);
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
