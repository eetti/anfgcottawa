// Turns meeting rows (the public.meetings table) into iCalendar text.
// Used by the calendar feed (netlify/functions/calendar.mjs) and the admin page.

export const HOME = "America/Toronto";

const pad = (n) => String(n).padStart(2, "0");
const hm = (t) => String(t || "").slice(0, 5); // "17:00:00" from the database → "17:00"
const fDate = (s) => s.replace(/-/g, "");
const fFloat = (d, t) => fDate(d) + "T" + hm(t).replace(":", "") + "00";
export const fUTC = (d) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

export function addDays(s, n) {
  const [y, m, d] = s.split("-").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
}

// offset of a time zone at a moment, in ms
export function tzOff(ts, tz) {
  const p = {};
  new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(ts)).forEach((x) => (p[x.type] = x.value));
  return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - ts;
}
export function toUTC(d, t, tz) {
  const [y, m, dd] = d.split("-").map(Number), [h, mi] = hm(t).split(":").map(Number);
  const g = Date.UTC(y, m - 1, dd, h, mi);
  let u = g - tzOff(g, tz);
  u = g - tzOff(u, tz);
  return new Date(u);
}

// RFC 5545 text
export const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const enc = new TextEncoder();
export function fold(line) {
  let out = "", cur = "", n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > 75) { out += cur + "\r\n "; cur = ""; n = 1; }
    cur += ch; n += b;
  }
  return out + cur;
}

const TIMEZONE = [
  "BEGIN:VTIMEZONE", "TZID:America/Toronto",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0400", "TZNAME:EDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:-0400", "TZOFFSETTO:-0500", "TZNAME:EST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
  "END:VTIMEZONE",
];

export function vevent(m, stamp) {
  const L = ["BEGIN:VEVENT", "UID:" + m.uid, "DTSTAMP:" + stamp];
  const tz = m.tz || HOME;
  if (m.all_day) L.push("DTSTART;VALUE=DATE:" + fDate(m.start_date), "DTEND;VALUE=DATE:" + fDate(addDays(m.end_date, 1)));
  else if (tz === HOME) L.push(`DTSTART;TZID=${HOME}:` + fFloat(m.start_date, m.start_time), `DTEND;TZID=${HOME}:` + fFloat(m.end_date, m.end_time));
  else if (tz === "FLOAT") L.push("DTSTART:" + fFloat(m.start_date, m.start_time), "DTEND:" + fFloat(m.end_date, m.end_time));
  else L.push("DTSTART:" + fUTC(toUTC(m.start_date, m.start_time, tz)), "DTEND:" + fUTC(toUTC(m.end_date, m.end_time, tz)));
  if (m.rrule) L.push("RRULE:" + m.rrule);
  L.push("SUMMARY:" + esc(m.title.trim()));
  if (m.location?.trim()) L.push("LOCATION:" + esc(m.location.trim()));
  if (m.description?.trim()) L.push("DESCRIPTION:" + esc(m.description.trim()));
  if (m.url?.trim()) L.push("URL:" + m.url.trim());
  if (m.organizer_email?.trim())
    L.push("ORGANIZER" + (m.organizer_name?.trim() ? ';CN="' + m.organizer_name.trim().replace(/"/g, "'") + '"' : "") + ":mailto:" + m.organizer_email.trim());
  if (m.status && m.status !== "CONFIRMED") L.push("STATUS:" + m.status);
  if (m.transp && m.transp !== "OPAQUE") L.push("TRANSP:" + m.transp);
  if (m.alarm_minutes != null) {
    const n = +m.alarm_minutes;
    const tr = n === 0 ? "PT0M" : n % 1440 === 0 ? "-P" + n / 1440 + "D" : n % 60 === 0 ? "-PT" + n / 60 + "H" : "-PT" + n + "M";
    L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(m.title.trim() || "Reminder"), "TRIGGER:" + tr, "END:VALARM");
  }
  L.push("END:VEVENT");
  return L;
}

// A whole calendar. name: what calendar apps call it.
export function buildCalendar(meetings, { name = "ANFGC Ottawa Leadership", stamp = fUTC(new Date()) } = {}) {
  const L = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ANFGC Ottawa//Leadership Calendar//EN", "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:" + esc(name), "X-WR-TIMEZONE:America/Toronto", "X-WR-CALDESC:ANFGC Ottawa Leadership Meetings",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
    ...TIMEZONE,
  ];
  for (const m of meetings) L.push(...vevent(m, stamp));
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}

// Which meetings a set of roles gets. roles: the public.roles rows; chosen: role ids.
export function meetingsFor(meetings, roles, chosen) {
  const leader = new Set(roles.filter((r) => r.leader).map((r) => r.id));
  const aud = new Set(["everyone", ...chosen]);
  if (chosen.some((r) => leader.has(r))) aud.add("leaders");
  return meetings.filter((m) => (m.audience || []).some((a) => aud.has(a)));
}
