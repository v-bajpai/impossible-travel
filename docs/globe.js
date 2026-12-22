// Land outlines from Natural Earth (public domain), as rows of dots: latitude, dots per row, runs.
const LAND = [[-53.6,97,[29,1]],[-51.4,102,[30,1,34,1]],[-49.2,107,[31,2]],[-47.0,112,[33,2]],[-44.8,116,[34,3,112,1]],[-42.6,120,[36,3,108,1,117,1]],[-40.4,125,[37,4,123,1]],[-38.2,129,[38,6,115,2,127,1]],[-36.0,132,[39,6,117,4]],[-33.8,136,[41,7,75,3,111,4,119,6]],[-31.6,139,[42,8,77,4,114,15]],[-29.4,143,[43,9,78,6,117,15]],[-27.2,146,[44,9,79,7,119,16]],[-25.0,148,[45,9,80,8,92,1,121,16]],[-22.8,151,[46,12,82,8,94,2,123,16]],[-20.6,153,[47,12,82,9,95,2,127,13,146,1]],[-18.4,155,[47,13,83,10,96,3,130,10]],[-16.2,157,[46,16,84,12,98,2,132,6,140,2,151,1]],[-14.0,159,[46,16,85,12,101,1,135,1,137,3,142,1]],[-11.8,160,[46,17,86,12,143,1]],[-9.6,161,[45,20,86,12,146,1]],[-7.4,162,[45,20,87,12,129,3,143,4]],[-5.2,163,[45,20,87,12,144,4,151,1]],[-3.0,163,[45,19,86,14,127,3,132,2,135,2,139,1,141,5]],[-0.8,164,[45,16,86,15,128,1,132,5,142,1]],[1.4,164,[46,13,86,16,127,2,132,4,140,1]],[3.6,163,[46,12,86,17,125,1,127,1,133,2]],[5.8,163,[46,11,77,5,84,20,127,1,134,1]],[8.0,162,[44,1,46,8,75,29,117,1,136,2]],[10.2,161,[42,1,47,1,49,2,52,1,74,29,115,1,127,1,135,1]],[12.4,160,[41,2,73,26,113,3,125,4,135,1]],[14.6,158,[38,4,71,26,98,3,112,2,122,5]],[16.8,157,[35,5,71,25,97,5,110,4,120,5,131,1]],[19.0,155,[33,3,38,2,46,2,71,23,95,7,109,5,118,5,124,1]],[21.2,153,[32,3,38,2,43,1,69,23,93,9,106,7,116,6,123,1]],[23.4,150,[31,3,68,22,91,9,104,20,125,1]],[25.6,148,[29,5,68,20,89,6,98,25]],[27.8,145,[26,1,28,5,39,1,67,19,87,5,93,28]],[30.0,142,[25,1,27,9,37,2,67,23,91,28]],[32.2,138,[24,14,65,10,77,1,82,34]],[34.4,135,[23,15,65,6,81,32,117,2]],[36.6,131,[21,17,63,1,66,3,76,34,111,2,115,2]],[38.8,128,[20,17,61,3,71,1,73,8,83,23,109,1]],[41.0,123,[19,18,58,4,66,1,68,10,80,26,109,1]],[43.2,119,[18,18,57,5,63,1,65,4,73,2,76,28,106,1]],[45.4,115,[18,20,57,4,62,5,68,5,74,27]],[47.6,110,[18,17,37,1,54,45]],[49.8,106,[16,17,36,1,53,41]],[52.0,101,[15,20,49,2,52,39,94,1]],[54.2,96,[13,13,27,6,47,1,50,35,90,1]],[56.4,91,[5,1,12,11,26,4,44,1,49,1,51,29,85,2]],[58.6,85,[5,1,10,11,24,2,27,1,44,2,48,28,80,1]],[60.8,80,[3,16,23,2,41,3,45,30,76,2]],[63.0,74,[3,15,22,2,27,1,38,36]],[65.2,69,[2,16,20,2,24,3,30,2,37,4,42,27]],[67.4,63,[0,1,3,14,19,1,22,4,34,5,40,4,45,18]],[69.6,57,[3,3,8,1,10,2,13,1,16,2,20,5,31,3,39,18]],[71.8,51,[9,3,13,2,18,4,35,9,45,2]],[74.0,45,[7,1,15,5,29,1,33,3]],[76.2,39,[6,1,8,2,12,5,26,1,30,2]],[78.4,33,[7,8]],[80.6,27,[6,6,20,1]],[82.8,21,[6,1,8,1]]];

const RAD = Math.PI / 180;
const vector = (lat, lon) => {
  const c = Math.cos(lat * RAD);
  return [c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)];
};
const DOTS = LAND.flatMap(([lat, count, runs]) => {
  const row = [];
  for (let r = 0; r < runs.length; r += 2)
    for (let i = runs[r]; i < runs[r] + runs[r + 1]; i++) row.push(vector(lat, -180 + ((i + 0.5) * 360) / count));
  return row;
});
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Points along the shortest path between two places, lifted off the ground. */
function route(from, to) {
  const a = vector(from.lat, from.lon), b = vector(to.lat, to.lon);
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
  const points = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const [p, q] = angle < 1e-4 ? [1 - t, t] : [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
    const lift = 1 + Math.sin(Math.PI * t) * Math.min(0.32, angle * 0.16);
    points.push([0, 1, 2].map((k) => (a[k] * p + b[k] * q) * lift));
  }
  return points;
}

export class Globe {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.lat = 25; this.lon = -40;
    this.goal = null;
    this.arcs = []; this.places = new Map(); this.rings = [];
    this.visible = false; this.idle = true;
    new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; if (this.visible) this.wake(); }).observe(canvas);
    new ResizeObserver(() => { this.resize(); this.draw(performance.now()); }).observe(canvas);
    this.resize();
    canvas.addEventListener("pointerdown", (e) => {
      this.drag = { x: e.clientX, y: e.clientY, lat: this.lat, lon: this.lon };
      canvas.setPointerCapture(e.pointerId);
      this.goal = null; this.idle = false;
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.drag) return;
      this.lon = this.drag.lon - (e.clientX - this.drag.x) * 0.35;
      this.lat = Math.max(-75, Math.min(75, this.drag.lat + (e.clientY - this.drag.y) * 0.35));
      this.wake();
    });
    for (const stop of ["pointerup", "pointercancel"]) canvas.addEventListener(stop, () => { this.drag = null; });
  }

  resize() {
    const box = this.canvas.getBoundingClientRect(), scale = Math.min(devicePixelRatio || 1, 2);
    this.size = Math.max(1, box.width);
    this.canvas.width = this.canvas.height = Math.round(this.size * scale);
    this.context.setTransform(scale, 0, 0, scale, 0, 0);
  }

  wake() {
    if (this.running) return;
    this.running = true;
    const step = (now) => {
      this.move();
      this.draw(now);
      this.running = this.visible && !document.hidden;
      if (this.running) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /** Turn so that both ends of a trip are in view. */
  face(from, to = from) {
    const middle = route(from, to)[32], length = Math.hypot(...middle);
    this.goal = {
      lat: Math.max(-55, Math.min(60, Math.asin(middle[1] / length) / RAD)),
      lon: Math.atan2(middle[0], middle[2]) / RAD,
    };
    if (still) { this.lat = this.goal.lat; this.lon = this.goal.lon; this.goal = null; }
    this.wake();
  }

  move() {
    if (this.goal) {
      const turn = ((((this.goal.lon - this.lon) % 360) + 540) % 360) - 180;
      this.lon += turn * 0.07;
      this.lat += (this.goal.lat - this.lat) * 0.07;
      if (Math.abs(turn) < 0.05) this.goal = null;
    } else if (this.idle && !this.drag && !still) this.lon += 0.08;
  }

  ping(place, flagged) {
    this.places.set(place.city, { v: vector(place.lat, place.lon), flagged });
    this.rings.push({ v: vector(place.lat, place.lon), flagged, start: performance.now() });
    this.wake();
  }

  /** reach is how much of the trip a plane could finish, from 0 to 1. */
  trip(from, to, { flagged = false, reach = 1, time = 1400, keep = false, hold = 2600 } = {}) {
    this.arcs.push({ points: route(from, to), flagged, reach: Math.min(1, reach), time: still ? 1 : time, keep, hold, start: performance.now() });
    this.arcs = this.arcs.slice(-6);
    this.wake();
  }

  clear() { this.arcs = []; this.rings = []; this.places.clear(); }

  project(v) {
    const { sinA, cosA, sinB, cosB } = this.view;
    const x = v[0] * cosA - v[2] * sinA, z = v[0] * sinA + v[2] * cosA;
    return [this.size / 2 + x * this.r, this.size / 2 - (v[1] * cosB - z * sinB) * this.r, v[1] * sinB + z * cosB];
  }

  draw(now) {
    const c = this.context, n = this.size;
    this.r = n * 0.42;
    this.view = { sinA: Math.sin(this.lon * RAD), cosA: Math.cos(this.lon * RAD), sinB: Math.sin(this.lat * RAD), cosB: Math.cos(this.lat * RAD) };
    c.clearRect(0, 0, n, n);
    const shade = c.createRadialGradient(n * 0.4, n * 0.34, this.r * 0.1, n / 2, n / 2, this.r);
    shade.addColorStop(0, "#f4f8f3"); shade.addColorStop(1, "#c8dccf");
    c.fillStyle = shade; c.strokeStyle = "#8fbfa9"; c.lineWidth = 1;
    c.beginPath(); c.arc(n / 2, n / 2, this.r, 0, 7); c.fill(); c.stroke();

    c.fillStyle = "#2f7a5d";
    const size = Math.max(0.8, n / 330);
    for (const v of DOTS) {
      const [x, y, z] = this.project(v);
      if (z <= 0) continue;
      c.globalAlpha = 0.25 + 0.65 * z;
      c.beginPath(); c.arc(x, y, size * (0.55 + 0.45 * z), 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    for (const p of this.places.values()) this.spot(p.v, p.flagged ? "#a83a2b" : "#16382c", 3);

    this.rings = this.rings.filter((ring) => now - ring.start < 1300);
    for (const ring of this.rings) {
      const [x, y, z] = this.project(ring.v), t = Math.max(0, now - ring.start) / 1300;
      if (z <= 0) continue;
      c.globalAlpha = 1 - t; c.strokeStyle = ring.flagged ? "#a83a2b" : "#16382c"; c.lineWidth = 1.5;
      c.beginPath(); c.arc(x, y, 3 + t * (ring.flagged ? 30 : 13), 0, 7); c.stroke();
    }
    c.globalAlpha = 1;
    this.arcs = this.arcs.filter((arc) => arc.keep || now - arc.start < arc.time + arc.hold);
    for (const arc of this.arcs) this.arc(arc, now);
  }

  spot(v, colour, radius) {
    const [x, y, z] = this.project(v);
    if (z <= 0 && Math.hypot(x - this.size / 2, y - this.size / 2) < this.r) return;
    this.context.fillStyle = colour;
    this.context.beginPath(); this.context.arc(x, y, radius, 0, 7); this.context.fill();
  }

  arc(arc, now) {
    const c = this.context, last = arc.points.length - 1;
    const age = Math.max(0, now - arc.start), head = still ? last : Math.min(1, age / arc.time) * last;
    const fade = arc.keep ? 1 : Math.max(0, Math.min(1, (arc.time + arc.hold - age) / 700));
    const line = (from, to, colour, dash, width) => {
      c.globalAlpha = fade; c.strokeStyle = colour; c.lineWidth = width; c.setLineDash(dash); c.beginPath();
      let pen = false;
      for (let i = Math.floor(from); i <= Math.ceil(to); i++) {
        const [x, y, z] = this.project(arc.points[Math.min(last, i)]);
        const hidden = z <= 0 && Math.hypot(x - this.size / 2, y - this.size / 2) < this.r;
        if (hidden) pen = false;
        else if (pen) c.lineTo(x, y);
        else { c.moveTo(x, y); pen = true; }
      }
      c.stroke(); c.setLineDash([]);
    };
    const limit = arc.reach * last;
    if (arc.flagged) line(0, head, "#a83a2b", arc.reach > 0.001 && arc.keep ? [3, 5] : [], 2.2);
    if (!arc.flagged || arc.keep) line(0, Math.min(head, limit), "#16382c", [], 2.6);
    this.spot(arc.points[Math.floor(head)], arc.flagged ? "#a83a2b" : "#16382c", 4.5);
    if (arc.keep && arc.flagged) this.spot(arc.points[Math.floor(Math.min(head, limit))], "#16382c", 4.5);
    c.globalAlpha = 1;
  }
}
