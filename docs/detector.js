// The same rules as detector.py, so the page can check logs in the browser.
export const MAX_SPEED = 1000; // km/h
export const MIN_DISTANCE = 100; // km
const RAD = Math.PI / 180;

export function distance(a, b) {
  const [p, q] = [a.lat * RAD, b.lat * RAD];
  const h =
    Math.sin((q - p) / 2) ** 2 +
    Math.cos(p) * Math.cos(q) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function compare(first, second) {
  const km = distance(first, second);
  const minutes = (second.time - first.time) / 60000;
  const speed = minutes > 0 ? km / (minutes / 60) : Infinity;
  return { first, second, km, minutes, speed, flagged: km >= MIN_DISTANCE && speed > MAX_SPEED };
}

function cells(line) {
  const out = [];
  let cell = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { out.push(cell); cell = ""; }
    else cell += c;
  }
  return [...out, cell].map((x) => x.trim());
}

export function parse(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = cells(lines[0]).map((h) => h.toLowerCase());
  const missing = ["time", "user", "ip", "city", "lat", "lon"].filter((h) => !header.includes(h));
  if (missing.length) throw new Error(`The first line is missing: ${missing.join(", ")}.`);
  const logins = [];
  lines.slice(1).forEach((line, i) => {
    if (!line.trim()) return;
    const row = Object.fromEntries(cells(line).map((v, k) => [header[k], v]));
    const zoned = /(Z|[+-]\d\d:?\d\d)$/i.test(row.time || "") ? row.time : `${row.time}Z`;
    const login = {
      time: Date.parse(zoned), user: (row.user || "").toLowerCase(), ip: row.ip, city: row.city,
      lat: row.lat ? Number(row.lat) : NaN, lon: row.lon ? Number(row.lon) : NaN,
    };
    if (!Number.isFinite(login.time) || !(Math.abs(login.lat) <= 90) || !(Math.abs(login.lon) <= 180))
      throw new Error(`Line ${i + 2} has a time or location that can't be read.`);
    logins.push(login);
  });
  if (!logins.length) throw new Error("There are no logins in this file.");
  return logins;
}

/** Every login in time order, each with its comparison to that user's last one. */
export function review(logins, trusted = []) {
  const last = new Map();
  return [...logins].sort((a, b) => a.time - b.time).map((login) => {
    if (trusted.includes(login.ip)) return { login, trusted: true };
    const before = last.get(login.user);
    last.set(login.user, login);
    return { login, trip: before && compare(before, login) };
  });
}
