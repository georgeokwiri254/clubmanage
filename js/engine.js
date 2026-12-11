// Floodlight match engine: ratings, formations, Team Strength and the 2D match
// simulation. Pure logic, no DOM: runs in the browser and in node tests.
import { STYLES } from "./data.js";

// --- seeded random -------------------------------------------------------------
export class Rng {
  constructor(seed) { this.s = (seed >>> 0) || 1; }
  randf() { // mulberry32
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + this.randf() * (b - a); }
  int(a, b) { return a + Math.floor(this.randf() * (b - a + 1)); }
  pick(arr) { return arr[Math.floor(this.randf() * arr.length)]; }
  chance(p) { return this.randf() < p; }
  randfn(mean, dev) { // Box-Muller
    const u = 1 - this.randf(), v = this.randf();
    return mean + dev * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  weighted(obj) { // {key: weight} -> key
    const total = Object.values(obj).reduce((a, b) => a + b, 0);
    let r = this.randf() * total;
    for (const [k, w] of Object.entries(obj)) { if ((r -= w) < 0) return k; }
    return Object.keys(obj).pop();
  }
}

export function hash(str) { // FNV-1a
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// --- ratings -------------------------------------------------------------------
export const ABILITIES = ["atk", "def", "phy", "spd", "tec", "twk", "set", "gk"];
export const ABILITY_NAMES = { atk: "Attack", def: "Defence", phy: "Physical", spd: "Speed",
  tec: "Technique", twk: "Teamwork", set: "Set pieces", gk: "Goalkeeping" };
export const WEIGHTS = {
  GK: { gk: 0.75, phy: 0.15, twk: 0.10 },
  CB: { def: 0.45, phy: 0.25, spd: 0.10, tec: 0.05, twk: 0.15 },
  LB: { def: 0.35, spd: 0.25, phy: 0.15, tec: 0.10, twk: 0.15 },
  RB: { def: 0.35, spd: 0.25, phy: 0.15, tec: 0.10, twk: 0.15 },
  DMF: { def: 0.35, tec: 0.20, phy: 0.20, twk: 0.15, spd: 0.10 },
  CMF: { tec: 0.30, twk: 0.20, atk: 0.15, def: 0.15, phy: 0.10, spd: 0.10 },
  AMF: { tec: 0.35, atk: 0.30, spd: 0.15, twk: 0.10, phy: 0.10 },
  LMF: { spd: 0.30, tec: 0.25, atk: 0.20, twk: 0.10, phy: 0.10, def: 0.05 },
  RMF: { spd: 0.30, tec: 0.25, atk: 0.20, twk: 0.10, phy: 0.10, def: 0.05 },
  LWF: { spd: 0.35, atk: 0.30, tec: 0.25, phy: 0.10 },
  RWF: { spd: 0.35, atk: 0.30, tec: 0.25, phy: 0.10 },
  SS: { atk: 0.35, tec: 0.30, spd: 0.20, phy: 0.15 },
  CF: { atk: 0.45, phy: 0.25, spd: 0.15, tec: 0.15 },
};
export const POSITIONS = Object.keys(WEIGHTS);
const GROUPS = [["CB"], ["LB", "RB"], ["DMF", "CMF", "AMF"], ["LMF", "RMF", "LWF", "RWF"], ["SS", "CF"]];

export function posGroup(pos) {
  if (pos === "GK") return "gk";
  if (["CB", "LB", "RB"].includes(pos)) return "df";
  if (["DMF", "CMF", "AMF", "LMF", "RMF"].includes(pos)) return "mf";
  return "fw";
}

// 1.0 at own position, 0.92 related, 0.8 elsewhere, 0.5 for GK swaps.
export function fit(p, pos) {
  if (pos === p.position) return 1;
  if ((pos === "GK") !== (p.position === "GK")) return 0.5;
  if (GROUPS.some(g => g.includes(pos) && g.includes(p.position))) return 0.92;
  return 0.8;
}

export function ratingAt(p, pos) {
  let r = 0;
  for (const [k, w] of Object.entries(WEIGHTS[pos])) r += p.abilities[k] * w;
  return Math.round(r * fit(p, pos));
}
export const overall = p => ratingAt(p, p.position);

// Match-day multiplier from fitness (0..100) and condition (0..4).
export const formFactor = p => (0.8 + 0.2 * (p.fitness ?? 100) / 100) * (0.95 + 0.025 * (p.condition ?? 2));

// --- formations ----------------------------------------------------------------
// [pos, x 0 = own goal .. 1 = opponent goal, y 0 = left .. 1 = right]
const BACK4 = [["GK", .05, .5], ["LB", .25, .12], ["CB", .22, .37], ["CB", .22, .63], ["RB", .25, .88]];
const BACK3 = [["GK", .05, .5], ["CB", .22, .25], ["CB", .20, .5], ["CB", .22, .75]];
const BACK5 = [["GK", .05, .5], ["LB", .30, .08], ["CB", .21, .3], ["CB", .19, .5], ["CB", .21, .7], ["RB", .30, .92]];
export const FORMATIONS = {
  "4-4-2": [...BACK4, ["LMF", .52, .12], ["CMF", .48, .37], ["CMF", .48, .63], ["RMF", .52, .88], ["CF", .78, .38], ["CF", .78, .62]],
  "4-3-3": [...BACK4, ["CMF", .48, .25], ["DMF", .40, .5], ["CMF", .48, .75], ["LWF", .75, .15], ["CF", .80, .5], ["RWF", .75, .85]],
  "4-2-3-1": [...BACK4, ["DMF", .40, .36], ["DMF", .40, .64], ["LMF", .62, .15], ["AMF", .62, .5], ["RMF", .62, .85], ["CF", .82, .5]],
  "4-1-2-3": [...BACK4, ["DMF", .38, .5], ["CMF", .52, .32], ["CMF", .52, .68], ["LWF", .76, .15], ["CF", .80, .5], ["RWF", .76, .85]],
  "4-1-4-1": [...BACK4, ["DMF", .38, .5], ["LMF", .56, .12], ["CMF", .54, .38], ["CMF", .54, .62], ["RMF", .56, .88], ["CF", .80, .5]],
  "4-3-1-2": [...BACK4, ["CMF", .46, .25], ["DMF", .40, .5], ["CMF", .46, .75], ["AMF", .62, .5], ["CF", .80, .38], ["CF", .80, .62]],
  "4-2-2-2": [...BACK4, ["DMF", .40, .36], ["DMF", .40, .64], ["AMF", .62, .2], ["AMF", .62, .8], ["CF", .80, .38], ["CF", .80, .62]],
  "4-2-4": [...BACK4, ["CMF", .46, .36], ["CMF", .46, .64], ["LWF", .74, .12], ["CF", .80, .38], ["CF", .80, .62], ["RWF", .74, .88]],
  "3-5-2": [...BACK3, ["LMF", .50, .08], ["DMF", .40, .5], ["CMF", .52, .30], ["CMF", .52, .70], ["RMF", .50, .92], ["CF", .78, .38], ["CF", .78, .62]],
  "3-4-3": [...BACK3, ["LMF", .50, .1], ["CMF", .48, .38], ["CMF", .48, .62], ["RMF", .50, .9], ["LWF", .76, .18], ["CF", .80, .5], ["RWF", .76, .82]],
  "5-3-2": [...BACK5, ["CMF", .48, .28], ["DMF", .42, .5], ["CMF", .48, .72], ["CF", .78, .38], ["CF", .78, .62]],
  "5-4-1": [...BACK5, ["LMF", .52, .14], ["CMF", .48, .38], ["CMF", .48, .62], ["RMF", .52, .86], ["CF", .78, .5]],
};

// --- team strength ---------------------------------------------------------------
// For each ability, the 11 fit-adjusted values sorted; weakest and strongest count half.
// TS = 0.2 * (phy + spd + tec + atk + def) -> ~800 for an all-80 XI.
const TS_PARTS = ["phy", "spd", "tec", "atk", "def"];
export function teamStrength(entries) { // entries: [[player|null, pos], ...]
  const score = k => {
    const vals = entries.map(([p, pos]) => p ? softCap(p.abilities[k]) * fit(p, pos) : 0);
    while (vals.length < 11) vals.push(0);
    vals.sort((a, b) => a - b);
    return vals.reduce((s, v, i) => s + v * (i === 0 || i === vals.length - 1 ? 0.5 : 1), 0);
  };
  const parts = {};
  let ts = 0;
  for (const k of [...TS_PARTS, "twk"]) {
    const s = score(k);
    parts[k] = Math.round(s);
    if (TS_PARTS.includes(k)) ts += 0.2 * s;
  }
  return { ts: Math.round(ts), atk: parts.atk, def: parts.def, twk: parts.twk, parts };
}
const softCap = v => v <= 99 ? v : 99 + (v - 99) * 0.75;

// --- match simulation ----------------------------------------------------------------
// Top-down engine. Fixed DT steps and a seeded RNG: same inputs + seed + commands = same match.
// 90 minutes play in MATCH_SECONDS of pitch time. Abilities (scaled by position fit, fitness
// and condition) decide play; tactics, playing styles and traits change movement and decisions.
export const LENGTH = 105, WIDTH = 68, MATCH_SECONDS = 240, DT = 1 / 30, MAX_SUBS = 5;
const CONTROL_RANGE = 1.4, TACKLE_RANGE = 1.8, BALL_DECEL = 2.5;

const V = {
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  d2: (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2,
  len: a => Math.hypot(a.x, a.y),
  norm: a => { const l = Math.hypot(a.x, a.y); return l ? { x: a.x / l, y: a.y / l } : { x: 0, y: 0 }; },
  lerp: (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }),
  toward: (a, b, step) => { const d = V.dist(a, b); return d <= step || d === 0 ? { x: b.x, y: b.y } : V.lerp(a, b, step / d); },
  rot: (a, r) => ({ x: a.x * Math.cos(r) - a.y * Math.sin(r), y: a.x * Math.sin(r) + a.y * Math.cos(r) }),
  segPoint: (p, a, b) => {
    const ab = { x: b.x - a.x, y: b.y - a.y }, l2 = ab.x ** 2 + ab.y ** 2;
    const t = l2 ? clamp(((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / l2, 0, 1) : 0;
    return { x: a.x + ab.x * t, y: a.y + ab.y * t };
  },
};

export class MatchSim {
  // h, a: { name, color, xi (player per formation slot, null = empty), formation,
  //         bench: [players], tactics: {mentality -2..2, press: "low"|"normal"|"high"}, ai: bool, ts }
  constructor(h, a, seed, { knockout = false } = {}) {
    this.rng = new Rng(seed);
    this.knockout = knockout;
    this.t = 0; this.half = 1; this.finished = false;
    this.ball = { x: LENGTH / 2, y: WIDTH / 2 }; this.ballVel = { x: 0, y: 0 };
    this.owner = null; this.lastTouch = null; this.timeline = []; this.events = [];
    this.passFrom = null; this.passTo = null; this.tried = new Set(); this.assist = null;
    this.ownedFor = 0; this.shot = null; this.restart = 0; this.restartSide = null;
    this.shootout = null;
    this.home = this.makeSide(h, 1);
    this.away = this.makeSide(a, -1);
    this.home.oppTs = this.away.ts; this.away.oppTs = this.home.ts;
    this.kickoff(this.home);
  }

  minute() { return Math.min(90, Math.floor(this.t / MATCH_SECONDS * 90) + 1); }
  emit(kind, data = {}) { this.events.push({ kind, ...data }); }
  allUnits() { return [...this.home.units, ...this.away.units]; }

  result() {
    const r = { home_goals: this.home.goals, away_goals: this.away.goals, timeline: this.timeline,
      players: [...this.home.played, ...this.away.played].map(u => ({ id: u.id, home: u.side === this.home, rating: this.rating(u),
        goals: u.st.goals, assists: u.st.assists, yellow: u.st.yellow, red: u.st.red, minutes: Math.round(u.minutes()) })) };
    if (this.shootout) { r.pens = [this.shootout.home.filter(Boolean).length, this.shootout.away.filter(Boolean).length]; r.shootout = this.shootout; }
    r.winner = this.home.goals > this.away.goals || (r.pens && r.pens[0] > r.pens[1]) ? "home"
      : this.away.goals > this.home.goals || (r.pens && r.pens[1] > r.pens[0]) ? "away" : "draw";
    return r;
  }

  // Player match rating 3.0..10.0
  rating(u) {
    const s = u.st, side = u.side, other = this.other(side);
    let r = 6 + s.goals + s.assists * 0.6 + s.tackles * 0.12 + s.inter * 0.1 + s.passesOk * 0.012 + s.onTarget * 0.15
      - s.yellow * 0.3 - s.red * 1.5;
    if (u.slot === "GK") r += s.saves * 0.35 - other.goals * 0.35 + (other.goals === 0 ? 0.6 : 0);
    else if (posGroup(u.slot) === "df") r += -other.goals * 0.15 + (other.goals === 0 ? 0.4 : 0);
    r += side.goals > other.goals ? 0.3 : side.goals < other.goals ? -0.2 : 0;
    return Math.round(clamp(r, 3, 10) * 10) / 10;
  }

  step(dt = DT) {
    if (this.finished) return;
    this.t += dt;
    if (this.lastTouch) this.lastTouch.side.stats.possession += dt;
    if (this.half === 1 && this.t >= MATCH_SECONDS / 2) { this.half = 2; this.emit("half_time"); this.kickoff(this.away); return; }
    if (this.t >= MATCH_SECONDS) { this.fullTime(); return; }
    this.aiManager();
    for (const s of [this.home, this.away]) {
      s.counter = Math.max(0, s.counter - dt);
      for (const u of s.units) u.energy = Math.max(0, u.energy - dt / MATCH_SECONDS * (0.45 - u.a.phy / 99 * 0.25) * (s.tactics.press === "high" ? 1.2 : 1));
    }
    if (this.restart > 0) { this.restart -= dt; if (this.restart <= 0) this.kickoff(this.restartSide); return; }
    this.move(dt);
    this.moveBall(dt);
    if (this.owner) this.decide(dt);
    this.tackles(dt);
  }

  fullTime() {
    this.finished = true;
    if (this.knockout && this.home.goals === this.away.goals) this.penaltyShootout();
    for (const u of this.allUnits()) u.off = this.t;
    this.emit("full_time");
  }

  penaltyShootout() {
    const takers = s => [...s.units].sort((a, b) => (b.a.atk + b.a.set) - (a.a.atk + a.a.set));
    const order = { home: takers(this.home), away: takers(this.away) };
    const so = { home: [], away: [] };
    const kick = (side, key, i) => {
      const t = order[key][i % order[key].length], gk = this.other(side).keeper;
      const p = clamp(0.75 + (t.a.atk + t.a.set) / 2 / 250 - (gk ? gk.a.gk : 40) / 250, 0.55, 0.92);
      so[key].push(this.rng.chance(p));
    };
    for (let i = 0; i < 5; i++) {
      kick(this.home, "home", i); kick(this.away, "away", i);
      const h = so.home.filter(Boolean).length, a = so.away.filter(Boolean).length, left = 4 - i;
      if (h > a + left || a > h + left) break;
    }
    for (let i = 5; so.home.filter(Boolean).length === so.away.filter(Boolean).length && i < 30; i++) { kick(this.home, "home", i); kick(this.away, "away", i); }
    this.shootout = so;
    this.emit("shootout", { home: so.home.filter(Boolean).length, away: so.away.filter(Boolean).length });
  }

  // --- setup ---------------------------------------------------------------------
  makeSide(cfg, dir) {
    const s = { name: cfg.name, color: cfg.color, dir, goals: 0, units: [], keeper: null, played: [],
      bench: [...(cfg.bench || [])], subsUsed: 0, ai: !!cfg.ai, ts: cfg.ts || 0, counter: 0,
      tactics: { mentality: 0, press: "normal", ...(cfg.tactics || {}) },
      traits: new Set((cfg.xi || []).filter(Boolean).flatMap(p => p.traits || [])),
      stats: { possession: 0, shots: 0, on_target: 0, xg: 0, passes: 0, passes_ok: 0, tackles: 0, interceptions: 0,
        saves: 0, corners: 0, fouls: 0, yellow: 0, red: 0 } };
    FORMATIONS[cfg.formation].forEach(([pos, fx, fy], i) => {
      const p = cfg.xi[i];
      if (p) this.addUnit(s, p, pos, { x: 3 + fx * 60, y: fy * WIDTH });
    });
    if (!s.keeper && s.units.length) s.keeper = s.units[0];
    return s;
  }

  addUnit(s, p, slot, base) {
    const a = {}, f = fit(p, slot) * formFactor(p);
    for (const k of ABILITIES) a[k] = p.abilities[k] * f;
    if (s.traits.has("Defensive Organiser") && posGroup(slot) === "df") a.def += 3;
    if (s.traits.has("Captain's Influence")) a.twk += 2;
    const style = STYLES[p.style] || { push: 0, press: 0 };
    const u = { id: p.id, name: p.name, number: p.number, slot, side: s, a, base, style, traits: new Set(p.traits || []),
      pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, energy: 1, think: 0, tackleCd: 0, on: this.t, off: null,
      st: { passes: 0, passesOk: 0, shots: 0, onTarget: 0, goals: 0, assists: 0, tackles: 0, inter: 0, saves: 0, fouls: 0, yellow: 0, red: 0 } };
    u.minutes = () => ((u.off ?? this.t) - u.on) / MATCH_SECONDS * 90;
    s.units.push(u);
    s.played.push(u);
    if (slot === "GK") s.keeper = u;
    return u;
  }

  top(u) {
    return (5.6 + u.a.spd / 99 * 2.8) * (0.82 + 0.18 * u.energy) * (u.side.counter > 0 ? 1.08 : 1);
  }

  // --- manager commands (validated) ------------------------------------------------
  setTactics(s, t) {
    if (t.mentality !== undefined) s.tactics.mentality = clamp(Math.round(t.mentality), -2, 2);
    if (t.press && ["low", "normal", "high"].includes(t.press)) s.tactics.press = t.press;
  }

  // Returns an error string, or "" when the substitution was made.
  substitute(s, outUnit, player) {
    if (this.finished) return "Match is over";
    if (s.subsUsed >= MAX_SUBS) return `All ${MAX_SUBS} substitutions used`;
    if (!s.units.includes(outUnit)) return "That player is not on the pitch";
    const bi = s.bench.findIndex(p => p.id === player.id);
    if (bi < 0) return "That player is not on the bench";
    s.bench.splice(bi, 1);
    s.subsUsed++;
    s.units.splice(s.units.indexOf(outUnit), 1);
    outUnit.off = this.t;
    const u = this.addUnit(s, player, outUnit.slot, outUnit.base);
    u.pos = { ...outUnit.pos };
    if (outUnit === s.keeper && u.slot !== "GK") s.keeper = u;
    for (const k of ["owner", "lastTouch", "passFrom", "passTo", "assist"]) if (this[k] === outUnit) this[k] = u;
    if (this.shot) for (const k of ["shooter", "assist", "keeper"]) if (this.shot[k] === outUnit) this.shot[k] = u;
    this.timeline.push({ kind: "sub", minute: this.minute(), home: s === this.home, out: outUnit.name, in: u.name });
    this.emit("sub", { home: s === this.home, out: outUnit.name, in: u.name });
    return "";
  }

  // AI managers: chase the game when losing, sit back when well ahead, refresh tired legs.
  aiManager() {
    const m = this.minute();
    for (const s of [this.home, this.away]) {
      if (!s.ai) continue;
      const diff = s.goals - this.other(s).goals;
      s.tactics.mentality = m < 60 ? 0 : diff < 0 ? 2 : diff >= 2 ? -1 : 0;
      if ((m === 60 || m === 70 || m === 80) && s.lastSubMin !== m && s.bench.length && s.subsUsed < 3) {
        s.lastSubMin = m;
        const tired = s.units.filter(u => u !== s.keeper).sort((a, b) => a.energy - b.energy)[0];
        const repl = s.bench.find(p => posGroup(p.position) === posGroup(tired.slot)) || s.bench.find(p => p.position !== "GK");
        if (tired && repl && tired.energy < 0.8) this.substitute(s, tired, repl);
      }
    }
  }

  kickoff(s) {
    for (const side of [this.home, this.away]) for (const u of side.units) {
      u.pos = this.world(side, { x: Math.min(u.base.x * 0.85, 48), y: u.base.y });
      u.vel = { x: 0, y: 0 };
    }
    this.ball = { x: LENGTH / 2, y: WIDTH / 2 }; this.ballVel = { x: 0, y: 0 };
    this.shot = null; this.passFrom = null; this.passTo = null; this.assist = null;
    let taker = s.units[0];
    for (const u of s.units) if (u.base.x > taker.base.x) taker = u;
    taker.pos = { x: this.ball.x - s.dir * 0.6, y: this.ball.y };
    this.gain(taker);
    taker.think = 0.6;
  }

  world(s, p) { return s.dir > 0 ? { x: p.x, y: p.y } : { x: LENGTH - p.x, y: WIDTH - p.y }; }
  other(s) { return s === this.home ? this.away : this.home; }
  targetGoal(s) { return { x: s.dir > 0 ? LENGTH : 0, y: WIDTH / 2 }; }
  nearest(units, p) { let b = null; for (const u of units) if (!b || V.d2(u.pos, p) < V.d2(b.pos, p)) b = u; return b; }

  // --- movement --------------------------------------------------------------------
  move(dt) {
    const press = new Map(), chase = new Map();
    for (const s of [this.home, this.away]) {
      const out = s.units.filter(u => u !== s.keeper && u !== this.passFrom);
      if (!out.length) continue;
      if (this.owner && this.owner.side !== s) {
        const n = 2 + (s.tactics.press === "high" ? 1 : s.tactics.press === "low" ? -1 : 0);
        out.sort((a, b) => V.dist(a.pos, this.owner.pos) - a.style.press * 3 - (V.dist(b.pos, this.owner.pos) - b.style.press * 3));
        press.set(s, out.slice(0, n));
      } else if (!this.owner) chase.set(s, this.nearest(out, this.ball));
    }
    for (const s of [this.home, this.away]) for (const u of s.units) {
      let target = u.pos, frac = 0.6;
      const pr = press.get(s), pi = pr ? pr.indexOf(u) : -1;
      if (this.shot) frac = 0;
      else if (u === this.owner) { target = u === s.keeper ? u.pos : this.dribbleTarget(u); frac = 0.95; }
      else if (u === s.keeper) { target = this.keeperSpot(s); frac = 0.8; }
      else if (!this.owner && (u === this.passTo || chase.get(s) === u)) {
        target = { x: this.ball.x + this.ballVel.x * 0.3, y: this.ball.y + this.ballVel.y * 0.3 }; frac = 1;
      } else if (pi === 0) { target = this.owner.pos; frac = 1; }
      else if (pi > 0) { target = V.lerp(this.owner.pos, this.world(s, { x: 0, y: WIDTH / 2 }), 0.2 + 0.15 * pi); frac = 0.9; }
      else target = this.shape(u);
      this.steer(u, target, this.top(u) * frac, dt);
    }
  }

  steer(u, target, max, dt) {
    const to = { x: target.x - u.pos.x, y: target.y - u.pos.y }, d = V.len(to);
    const want = d < 0.2 ? { x: 0, y: 0 } : { x: to.x / d * Math.min(max, d * 2), y: to.y / d * Math.min(max, d * 2) };
    u.vel = V.toward(u.vel, want, 9 * dt);
    u.pos = { x: clamp(u.pos.x + u.vel.x * dt, -1, LENGTH + 1), y: clamp(u.pos.y + u.vel.y * dt, -1, WIDTH + 1) };
  }

  shape(u) { // formation spot, slid with the ball, pushed by mentality and playing style
    const s = u.side, b = this.world(s, this.ball), m = s.tactics.mentality;
    const attacking = this.lastTouch && this.lastTouch.side === s;
    let x = u.base.x + clamp(b.x - 40, -22, 30) * 0.6 + (attacking ? 12 + 3 * m + u.style.push : -4 + 3 * m + Math.min(0, u.style.push));
    if (attacking && u.base.x > 45) x = Math.max(x, Math.min(b.x + 14 + 2 * m + u.style.push * 0.5, 92)); // forwards run beyond the ball
    const y = u.base.y + (b.y - u.base.y) * (u.style === STYLES["Target Man"] ? 0.4 : 0.25);
    return this.world(s, { x: clamp(x, 4, LENGTH - 4), y });
  }

  dribbleTarget(u) {
    let dir = V.norm({ x: this.targetGoal(u.side).x - u.pos.x, y: this.targetGoal(u.side).y - u.pos.y });
    const opp = this.nearest(this.other(u.side).units, u.pos);
    if (opp && V.dist(opp.pos, u.pos) < 6) {
      const away = V.norm({ x: u.pos.x - opp.pos.x, y: u.pos.y - opp.pos.y });
      dir = V.norm({ x: dir.x + away.x * 0.7, y: dir.y + away.y * 0.7 });
    }
    return { x: u.pos.x + dir.x * 5, y: u.pos.y + dir.y * 5 };
  }

  keeperSpot(s) {
    const goal = this.world(s, { x: 0, y: WIDTH / 2 });
    const to = { x: this.ball.x - goal.x, y: this.ball.y - goal.y }, l = V.len(to);
    const lim = Math.min(4, l * 0.2), k = l > lim && l ? lim / l : 1;
    return { x: goal.x + to.x * k, y: goal.y + to.y * k };
  }

  // --- ball ---------------------------------------------------------------------
  moveBall(dt) {
    if (this.shot) {
      this.ball = V.toward(this.ball, this.shot.target, 26 * dt);
      if (V.dist(this.ball, this.shot.target) < 1e-4) this.resolveShot();
      return;
    }
    if (this.owner) {
      const o = this.owner;
      const face = V.len(o.vel) > 0.5 ? V.norm(o.vel) : { x: o.side.dir, y: 0 };
      this.ball = { x: o.pos.x + face.x * 0.5, y: o.pos.y + face.y * 0.5 };
      this.ballVel = { ...o.vel };
      this.ownedFor += dt;
      return;
    }
    this.ball = { x: this.ball.x + this.ballVel.x * dt, y: this.ball.y + this.ballVel.y * dt };
    this.ballVel = V.toward(this.ballVel, { x: 0, y: 0 }, BALL_DECEL * dt);
    if (this.ball.x < 0 || this.ball.x > LENGTH || this.ball.y < 0 || this.ball.y > WIDTH) this.outOfPlay();
    else this.tryControl();
  }

  tryControl() {
    let best = null, bestD = CONTROL_RANGE;
    for (const u of this.allUnits()) {
      const d = V.dist(u.pos, this.ball);
      if (d > CONTROL_RANGE || (u === this.passFrom && V.len(this.ballVel) > 4)) continue;
      if (this.passFrom && u.side !== this.passFrom.side) {
        if (this.tried.has(u)) continue;
        this.tried.add(u);
        if (this.rng.randf() > clamp(0.3 + (u.a.def - this.passFrom.a.tec) / 120, 0.1, 0.6)) continue;
      }
      if (d < bestD) { best = u; bestD = d; }
    }
    if (best) this.gain(best);
  }

  gain(u) {
    if (this.passFrom) {
      if (u.side === this.passFrom.side) {
        if (u !== this.passFrom) { u.side.stats.passes_ok++; this.passFrom.st.passesOk++; this.assist = this.passFrom; }
      } else { u.side.stats.interceptions++; u.st.inter++; this.assist = null; this.startCounter(u.side); }
    } else this.assist = null;
    this.passFrom = null; this.passTo = null; this.tried.clear();
    this.owner = u; this.lastTouch = u; this.ownedFor = 0;
    u.think = this.rng.range(0.15, 0.45);
    u.vel = { x: u.vel.x * 0.5, y: u.vel.y * 0.5 };
  }

  startCounter(s) { if (s.traits.has("Counter-Attack Style")) s.counter = 4; }

  give(u, at) {
    this.passFrom = null;
    u.pos = { ...at }; u.vel = { x: 0, y: 0 };
    this.ball = { ...at }; this.ballVel = { x: 0, y: 0 };
    this.gain(u);
    u.think = 0.8;
  }

  outOfPlay() {
    const s = this.lastTouch ? this.other(this.lastTouch.side) : this.home;
    const at = { x: clamp(this.ball.x, 0.5, LENGTH - 0.5), y: clamp(this.ball.y, 0.5, WIDTH - 0.5) };
    if (this.ball.x < 0 || this.ball.x > LENGTH) {
      if (Math.abs(at.x - this.world(s, { x: 0, y: 0 }).x) < 1) { // over s's own line: goal kick
        this.give(s.keeper, this.world(s, { x: 5.5, y: WIDTH / 2 }));
        return;
      }
      s.stats.corners++;
      at.y = at.y < WIDTH / 2 ? 0.5 : WIDTH - 0.5;
    }
    this.give(this.nearest(s.units.filter(u => u !== s.keeper), at) || s.keeper, at);
  }

  // --- decisions -----------------------------------------------------------------
  decide(dt) {
    const u = this.owner;
    u.think -= dt;
    if (u.think > 0) return;
    const s = u.side, goal = this.targetGoal(s), d = V.dist(u.pos, goal);
    const opp = this.nearest(this.other(s).units, u.pos);
    const pressure = opp ? V.dist(opp.pos, u.pos) : 99;
    if (u !== s.keeper && d < 35) {
      const close = (35 - d) / 35;
      if (this.rng.randf() < 0.04 + close * close * 0.9 + (pressure < 2.5 ? 0.1 : 0) + 0.02 * s.tactics.mentality) return this.shoot(u, goal, d, pressure);
    }
    const mate = this.bestPass(u);
    if (mate && (u === s.keeper || pressure < 3.5 || this.rng.randf() < 0.3)) return this.pass(u, mate);
    u.think = this.rng.range(0.2, 0.45);
  }

  bestPass(u) {
    let best = null, bestScore = -Infinity;
    const opps = this.other(u.side).units, myX = this.world(u.side, u.pos).x, fwd = 0.6 + 0.1 * u.side.tactics.mentality;
    for (const m of u.side.units) {
      if (m === u) continue;
      const dist = V.dist(u.pos, m.pos);
      if (dist < 5 || dist > 40) continue;
      let space = 10, lane = 6;
      for (const o of opps) {
        space = Math.min(space, V.dist(o.pos, m.pos));
        lane = Math.min(lane, V.dist(V.segPoint(o.pos, u.pos, m.pos), o.pos));
      }
      let score = (this.world(u.side, m.pos).x - myX) * fwd + space * 0.8 + lane - dist * 0.1 + this.rng.randf() * 2;
      if (m === u.side.keeper) score -= 8;
      if (score > bestScore) { best = m; bestScore = score; }
    }
    return best;
  }

  pass(u, m) {
    const target = { x: m.pos.x + m.vel.x * 0.5, y: m.pos.y + m.vel.y * 0.5 };
    const twk = (u.a.twk + m.a.twk) / 2;
    const err = this.rng.randfn(0, (0.03 + (1 - u.a.tec / 99) * 0.15) * (1.2 - twk / 99 * 0.4));
    const speed = clamp(10 + V.dist(u.pos, target) * 0.6, 12, 26);
    const dir = V.rot(V.norm({ x: target.x - this.ball.x, y: target.y - this.ball.y }), err);
    this.ballVel = { x: dir.x * speed, y: dir.y * speed };
    u.side.stats.passes++; u.st.passes++;
    this.passFrom = u; this.passTo = m; this.tried.clear();
    this.owner = null;
  }

  shoot(u, goal, d, pressure, kind = "open") {
    const s = u.side, keeper = this.other(s).keeper;
    s.stats.shots++; u.st.shots++;
    const late = u.traits.has("Late-Game Specialist") && this.minute() > 75 ? 1.1 : 1;
    const atk = u.a.atk * late;
    let gk = keeper ? keeper.a.gk : 0;
    if (keeper && keeper.traits.has("Big-Match Keeper") && keeper.side.oppTs > keeper.side.ts) gk += 6;
    let pOn, pGoal;
    if (kind === "penalty") { pOn = 0.92; pGoal = clamp(0.78 + (atk - gk) / 200, 0.6, 0.92); }
    else if (kind === "freekick") { pOn = clamp(0.3 + u.a.set / 99 * 0.3, 0.2, 0.6); pGoal = clamp(0.35 + (u.a.set - gk) / 100, 0.1, 0.5); }
    else {
      pOn = clamp(0.45 + atk / 99 * 0.35 - d / 100 - (pressure < 2 ? 0.1 : 0), 0.15, 0.85);
      pGoal = clamp(0.8 + (atk - gk) / 100 - d / 55, 0.06, 0.85);
    }
    if (u.traits.has("Elite Finisher")) pGoal = Math.min(0.92, pGoal + 0.08);
    s.stats.xg += pOn * pGoal;
    let outcome = "miss";
    let y = goal.y + this.rng.range(4.2, 9) * (this.rng.randf() < 0.5 ? 1 : -1);
    if (this.rng.randf() < pOn) {
      s.stats.on_target++; u.st.onTarget++;
      outcome = this.rng.randf() < pGoal ? "goal" : "save";
      y = goal.y + this.rng.range(-3.2, 3.2);
    }
    this.shot = { target: { x: goal.x, y }, outcome, shooter: u, assist: kind === "open" ? this.assist : null, keeper, kind };
    this.owner = null;
  }

  resolveShot() {
    const { shooter: u, keeper, assist: a, outcome, kind } = this.shot;
    const o = this.other(u.side);
    this.shot = null;
    if (outcome === "goal") {
      u.side.goals++; u.st.goals++;
      if (a) a.st.assists++;
      const e = { kind: "goal", minute: this.minute(), home: u.side === this.home, id: u.id, name: u.name, number: u.number,
        assist_id: a ? a.id : -1, assist_name: a ? a.name : "", how: kind };
      this.timeline.push(e);
      this.emit("goal", e);
      this.restart = 2; this.restartSide = o;
    } else if (outcome === "save") {
      o.stats.saves++;
      if (keeper) keeper.st.saves++;
      this.emit("save", { name: u.name, keeper: keeper ? keeper.name : "" });
      this.give(keeper || this.nearest(o.units, this.ball), { x: clamp(this.ball.x, 0.5, LENGTH - 0.5), y: clamp(this.ball.y, 0, WIDTH) });
    } else {
      this.emit("miss", { name: u.name });
      this.give(keeper || this.nearest(o.units, this.ball), this.world(o, { x: 5.5, y: WIDTH / 2 }));
    }
  }

  tackles(dt) {
    for (const u of this.allUnits()) u.tackleCd -= dt;
    if (!this.owner || this.ownedFor < 0.15) return;
    const o = this.owner;
    for (const d of this.other(o.side).units) {
      if (d.tackleCd > 0 || V.dist(d.pos, o.pos) > TACKLE_RANGE) continue;
      d.tackleCd = 0.9;
      if (this.rng.randf() < clamp(0.3 + (d.a.def - (o.a.tec + o.a.phy) / 2) / 120, 0.1, 0.6)) {
        d.side.stats.tackles++; d.st.tackles++;
        this.owner = null; this.assist = null; this.lastTouch = d;
        this.startCounter(d.side);
        const v = V.norm({ x: d.side.dir, y: this.rng.range(-0.6, 0.6) });
        this.ballVel = { x: v.x * 4, y: v.y * 4 };
        return;
      }
      const pFoul = clamp(0.07 + (d.a.phy - d.a.def) / 300 + (d.side.tactics.press === "high" ? 0.03 : 0) + d.style.press * 0.02, 0.03, 0.2);
      if (this.rng.chance(pFoul)) return this.foul(d, o);
    }
  }

  foul(d, victim) {
    const ds = d.side, vs = victim.side;
    ds.stats.fouls++; d.st.fouls++;
    if (this.rng.chance(0.18)) this.card(d, d.st.yellow >= 1 ? "red" : "yellow");
    else if (this.rng.chance(0.01)) this.card(d, "red");
    const spot = { ...victim.pos }, own = this.world(ds, spot);
    const inBox = own.x < 16.5 && Math.abs(own.y - WIDTH / 2) < 20.16;
    const goal = this.targetGoal(vs), dist = V.dist(spot, goal);
    const best = (k) => [...vs.units].filter(u => u !== vs.keeper).sort((a, b) => b.a[k] - a.a[k])[0] || victim;
    if (inBox) {
      const taker = best("atk");
      this.emit("penalty", { name: taker.name, home: vs === this.home });
      this.passFrom = null; this.owner = null;
      taker.pos = this.world(vs, { x: LENGTH - 12, y: WIDTH / 2 });
      this.ball = { ...taker.pos }; this.lastTouch = taker;
      this.shoot(taker, goal, 11, 99, "penalty");
    } else if (dist < 28 && this.rng.chance(0.5)) {
      const taker = best("set");
      this.emit("freekick", { name: taker.name, home: vs === this.home });
      this.passFrom = null; this.owner = null;
      taker.pos = spot; this.ball = { ...spot }; this.lastTouch = taker;
      this.shoot(taker, goal, dist, 99, "freekick");
    } else this.give(victim, spot);
  }

  card(u, color) {
    const s = u.side;
    if (color === "yellow") { u.st.yellow++; s.stats.yellow++; }
    else {
      u.st.red++; s.stats.red++;
      if (s.units.length > 7) {
        s.units.splice(s.units.indexOf(u), 1);
        u.off = this.t;
        if (s.keeper === u) s.keeper = this.nearest(s.units, this.world(s, { x: 0, y: WIDTH / 2 }));
        for (const k of ["owner", "lastTouch", "passFrom", "passTo", "assist"]) if (this[k] === u) this[k] = null;
      }
    }
    const e = { kind: color, minute: this.minute(), home: s === this.home, id: u.id, name: u.name };
    this.timeline.push(e);
    this.emit("card", e);
  }
}
