import { Globe } from "./globe.js";
import { MAX_SPEED, MIN_DISTANCE, compare, parse, review } from "./detector.js";

const $ = (id) => document.getElementById(id);
const number = (x) => Math.round(x).toLocaleString("en-US");
const span = (m) => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };
const speed = (trip) => (trip.speed === Infinity ? "Same moment" : `${number(trip.speed)} km/h`);
const when = (time) => new Date(time).toLocaleString("en-US", { weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
const make = (tag, text, name) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (name) e.className = name; return e; };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Replaying a log on the globe */
const globe = new Globe($("globe"));
let steps = [], at = 0, timer = null, flagged = 0;

function ticket(step) {
  const { login, trip } = step;
  $("who").textContent = login.user;
  $("state").textContent = trip?.flagged ? "Flagged" : step.trusted ? "Trusted VPN" : "Fine";
  $("ticket").classList.toggle("bad", Boolean(trip?.flagged));
  $("leg1").textContent = trip ? trip.first.city : "First login";
  $("leg1t").textContent = trip ? when(trip.first.time) : "";
  $("leg2").textContent = login.city;
  $("leg2t").textContent = when(login.time);
  $("km").textContent = trip ? `${number(trip.km)} km` : "None";
  $("kmh").textContent = !trip || trip.km < 1 ? "None" : speed(trip);
}

function show(step, stay = false) {
  const { login, trip } = step;
  ticket(step);
  globe.arcs = globe.arcs.filter((arc) => arc.hold < Infinity);
  if (!trip || step.trusted) return globe.ping(login, false);
  if (trip.flagged) globe.face(trip.first, trip.second);
  if (trip.km >= MIN_DISTANCE) {
    if (!trip.flagged) globe.face(trip.first, trip.second);
    globe.trip(trip.first, trip.second, { flagged: trip.flagged, time: trip.flagged ? 1100 : 900, hold: stay ? Infinity : 2600 });
  }
  globe.ping(login, trip.flagged);
}

function log(step) {
  const item = make("li"), bad = step.trip?.flagged, row = make(bad ? "button" : "div", null, "entry");
  if (bad) { row.type = "button"; row.onclick = () => { pause(); show(step, true); }; item.className = "bad"; }
  row.append(make("time", when(step.login.time)), make("b", step.login.user), make("span", step.login.city));
  if (bad) row.append(make("em", speed(step.trip)));
  item.append(row);
  $("feed").prepend(item);
}

function next() {
  const step = steps[at++];
  flagged += Boolean(step.trip?.flagged);
  $("checked").textContent = at; $("alerts").textContent = flagged;
  show(step); log(step);
  if (at >= steps.length) { timer = null; $("play").textContent = "Replay"; return; }
  const far = step.trip && step.trip.km >= MIN_DISTANCE;
  timer = setTimeout(next, step.trip?.flagged ? 2600 : far ? 1500 : 240);
}
function pause() { clearTimeout(timer); timer = null; $("play").textContent = at >= steps.length ? "Replay" : "Play"; }
function play() {
  if (at >= steps.length) begin();
  $("play").textContent = "Pause"; globe.idle = true;
  clearTimeout(timer); next();
}
function begin() { at = 0; flagged = 0; $("feed").replaceChildren(); globe.clear(); }
function finish() {
  pause();
  while (at < steps.length) { flagged += Boolean(steps[at].trip?.flagged); log(steps[at++]); }
  $("checked").textContent = at; $("alerts").textContent = flagged; $("play").textContent = "Replay";
  const last = steps.findLast((s) => s.trip?.flagged) || steps.at(-1);
  if (last) show(last, true);
}
function load(logins, trusted) { pause(); steps = review(logins, trusted); begin(); still ? finish() : play(); }
$("play").onclick = () => (timer ? pause() : play());
$("skip").onclick = finish;
const sample = () => fetch("logins.csv").then((r) => { if (!r.ok) throw new Error("missing"); return r.text(); });
sample().then((text) => load(parse(text), ["198.51.100.10"])).catch(() => { $("state").textContent = "The sample log didn't load"; });
document.addEventListener("visibilitychange", () => { if (document.hidden && timer) pause(); });

/* Two logins against a plane */
const CITIES = { "New York": [40.7128, -74.006], Newark: [40.7357, -74.1724], Baltimore: [39.2904, -76.6122], Chicago: [41.8781, -87.6298], "Los Angeles": [34.0522, -118.2437], London: [51.5074, -0.1278], Paris: [48.8566, 2.3522], Lagos: [6.5244, 3.3792], "Cape Town": [-33.9249, 18.4241], Dubai: [25.2048, 55.2708], Delhi: [28.6139, 77.209], Tokyo: [35.6762, 139.6503], Sydney: [-33.8688, 151.2093], "Sao Paulo": [-23.5505, -46.6333] };
const race = new Globe($("race"));
race.idle = false;
for (const id of ["from", "to"]) for (const city in CITIES) $(id).add(new Option(city));
$("from").value = "New York"; $("to").value = "Tokyo";
const place = (city, time) => ({ city, lat: CITIES[city][0], lon: CITIES[city][1], time });

function check() {
  const box = $("verdict"), title = box.querySelector("h3"), text = box.querySelector("p"), raw = $("gap").value, gap = Number(raw);
  race.clear(); box.classList.remove("bad");
  if (raw === "" || !(gap >= 0)) { title.textContent = "Add a time"; text.textContent = "Enter the minutes between the two logins, 0 or more."; return; }
  const trip = compare(place($("from").value, 0), place($("to").value, gap * 60000));
  race.face(trip.first, trip.second);
  race.ping(trip.first, false); race.ping(trip.second, trip.flagged);
  if (trip.km < 1) { title.textContent = "Fine"; text.textContent = "Both logins are in the same city."; return; }
  const reach = ((gap / 60) * MAX_SPEED) / trip.km;
  race.trip(trip.first, trip.second, { flagged: trip.flagged, reach, keep: true });
  if (trip.km < MIN_DISTANCE) { title.textContent = "Fine"; text.textContent = `They're only ${number(trip.km)} km apart, which is within normal IP location error.`; return; }
  box.classList.toggle("bad", trip.flagged);
  title.textContent = trip.flagged ? "Impossible" : "Possible";
  text.textContent = !gap ? `${number(trip.km)} km apart at the same moment.`
    : trip.flagged ? `A fast plane would only be ${number(reach * trip.km)} km into the ${number(trip.km)} km trip. The login would need ${speed(trip)}.`
    : `${number(trip.km)} km in ${span(gap)} means ${speed(trip)}, which a plane can do.`;
}
$("form").addEventListener("input", check);
$("form").addEventListener("submit", (e) => e.preventDefault());
check();

/* Checking someone's own log. The file is read here and never sent anywhere. */
async function open(file) {
  const note = $("note");
  note.classList.remove("bad");
  try {
    const trusted = $("trusted").value.split(/[\s,]+/).filter(Boolean);
    const logins = parse(await file.text()), found = review(logins, trusted).filter((s) => s.trip?.flagged).length;
    note.textContent = `Checked ${number(logins.length)} logins and found ${number(found)} ${found === 1 ? "alert" : "alerts"}. It's playing on the globe now.`;
    load(logins, trusted);
    if (logins.length > 400) finish();
    scrollTo({ top: 0 });
  } catch (error) { note.classList.add("bad"); note.textContent = error.message; }
}
$("file").onchange = (e) => { if (e.target.files[0]) open(e.target.files[0]); e.target.value = ""; };
const drop = $("drop");
drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); if (e.dataTransfer.files[0]) open(e.dataTransfer.files[0]); });

/* Contour lines that pinch in towards the globe */
function waves() {
  const c = $("waves"), w = c.clientWidth, h = c.clientHeight, s = Math.min(devicePixelRatio || 1, 2), x = c.getContext("2d");
  c.width = w * s; c.height = h * s; x.scale(s, s); x.strokeStyle = "#8fbfa9"; x.lineWidth = 0.8;
  const box = $("globe").getBoundingClientRect(), top = c.getBoundingClientRect().top;
  const middle = box.top - top + box.height / 2, edge = Math.max(0, w / 2 - box.width * 0.4), lines = w < 600 ? 14 : 34;
  for (const side of [0, 1]) for (let i = 0; i < lines; i++) {
    const t = (i / (lines - 1)) * 2 - 1, y0 = middle + t * h * 0.8, y1 = middle + t * 60;
    x.globalAlpha = 0.3 + 0.5 * (1 - Math.abs(t)); x.beginPath();
    for (let k = 0; k <= 60; k++) {
      const u = k / 60, e = u * u * u * (u * (6 * u - 15) + 10), px = u * edge;
      x.lineTo(side ? w - px : px, y0 + (y1 - y0) * e + Math.sin(u * 5 + t * 2.4) * 13 * (1 - e));
    }
    x.stroke();
  }
}
addEventListener("resize", waves);
document.fonts.ready.then(waves);
