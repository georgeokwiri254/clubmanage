// Floodlight engine: club data, Team Strength, squad generator, league and the
// 2D match simulation. Pure logic, no DOM, so it runs in the browser and in node tests.

// --- seeded random -------------------------------------------------------------
export class Rng {
  constructor(seed) { this.s = (seed >>> 0) || 1; }
  randf() { // mulberry32
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  randi() { return Math.floor(this.randf() * 4294967296); }
  range(a, b) { return a + this.randf() * (b - a); }
  int(a, b) { return a + Math.floor(this.randf() * (b - a + 1)); }
  pick(arr) { return arr[Math.floor(this.randf() * arr.length)]; }
  randfn(mean, dev) { // Box-Muller
    const u = 1 - this.randf(), v = this.randf();
    return mean + dev * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
}

export function hash(str) { // FNV-1a
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// --- players -------------------------------------------------------------------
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

// --- formations ----------------------------------------------------------------
// [pos, x 0 = own goal .. 1 = opponent goal, y 0 = left .. 1 = right]
export const FORMATIONS = {
  "4-4-2": [["GK", .05, .5], ["LB", .25, .12], ["CB", .22, .37], ["CB", .22, .63], ["RB", .25, .88],
    ["LMF", .52, .12], ["CMF", .48, .37], ["CMF", .48, .63], ["RMF", .52, .88], ["CF", .78, .38], ["CF", .78, .62]],
  "4-3-3": [["GK", .05, .5], ["LB", .25, .12], ["CB", .22, .37], ["CB", .22, .63], ["RB", .25, .88],
    ["CMF", .48, .25], ["DMF", .40, .5], ["CMF", .48, .75], ["LWF", .75, .15], ["CF", .80, .5], ["RWF", .75, .85]],
  "4-2-3-1": [["GK", .05, .5], ["LB", .25, .12], ["CB", .22, .37], ["CB", .22, .63], ["RB", .25, .88],
    ["DMF", .40, .36], ["DMF", .40, .64], ["LMF", .62, .15], ["AMF", .62, .5], ["RMF", .62, .85], ["CF", .82, .5]],
  "3-5-2": [["GK", .05, .5], ["CB", .22, .25], ["CB", .20, .5], ["CB", .22, .75],
    ["LMF", .50, .08], ["DMF", .40, .5], ["CMF", .52, .30], ["CMF", .52, .70], ["RMF", .50, .92], ["CF", .78, .38], ["CF", .78, .62]],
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

// --- squad generator ---------------------------------------------------------------
const FIRST = ["Adrian", "Bruno", "Carlo", "Dario", "Elias", "Felix", "Goran", "Hugo", "Ivan", "Jonas",
  "Kofi", "Luca", "Mateo", "Nils", "Omar", "Pavel", "Rafa", "Samuel", "Tomas", "Victor", "Yusuf",
  "Emre", "Kwame", "Diego", "Anton", "Malik", "Teo", "Ruben", "Sergio", "Idris"];
const LAST = ["Varga", "Lindqvist", "Moreau", "Okafor", "Petrov", "Quintero", "Rossi", "Sato", "Tanner",
  "Ulloa", "Vidal", "Weller", "Yilmaz", "Zoric", "Brandt", "Kovac", "Mensah", "Novak", "Ortega",
  "Haddad", "Ferro", "Galan", "Holm", "Achebe", "Duarte", "Laine", "Castell", "Mbeki", "Sorensen", "Albu"];
const NATIONS = ["ENG", "ESP", "FRA", "GER", "ITA", "NED", "POR", "BRA", "ARG", "NGA", "GHA", "KEN", "JPN", "SWE", "CRO", "TUR"];
const TOWNS = ["Harbor", "Millbrook", "Stonebridge", "Ashford", "Redcliff", "Northgate", "Elmwood",
  "Kingsport", "Riverside", "Oakhaven", "Westmere", "Larkfield", "Brackwater", "Fenwick"];
const SUFFIX = ["United", "City", "Athletic", "Rovers", "FC", "Town", "Wanderers", "Albion"];
const SHAPE = ["GK", "GK", "CB", "CB", "CB", "CB", "LB", "RB", "LB", "DMF", "CMF", "CMF", "CMF",
  "AMF", "LMF", "RMF", "LWF", "RWF", "SS", "CF", "CF", "CF"];
const GROWTH = ["early", "steady", "steady", "late", "prodigy"];
export const DIVISIONS = ["Sunday League", "Regional", "National", "Elite", "Legends"];
export const SAVE_VERSION = 1;

export function makePlayer(rng, pos, badges) {
  const p = {
    id: 0, number: 0, name: `${rng.pick(FIRST)[0]}. ${rng.pick(LAST)}`, position: pos, badges,
    age: rng.int(18, 32), nationality: rng.pick(NATIONS), growth: rng.pick(GROWTH),
    height: ["GK", "CB", "CF"].includes(pos) ? rng.int(186, 198) : rng.int(168, 188),
    condition: rng.int(1, 3), abilities: {}, apps: 0, goals: 0, assists: 0,
  };
  const base = 52 + badges * 6;
  for (const k of ABILITIES) {
    let v = base + 14 * (WEIGHTS[pos][k] || 0) / 0.45 + rng.range(-6, 6);
    if (k === "gk" && pos !== "GK") v = rng.range(35, 45);
    p.abilities[k] = clamp(Math.floor(v), 40, 99);
  }
  return p;
}

export function newRecord() { return { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; }

export function newRivals(rng, ladder, exclude) {
  const towns = [...TOWNS], out = [];
  while (out.length < TEAMS - 1) {
    const town = towns.splice(Math.floor(rng.randf() * towns.length), 1)[0];
    const name = `${town} ${rng.pick(SUFFIX)}`;
    if (name === exclude) continue;
    out.push({ name, ts: rng.int(560, 700) + ladder * 15, ...newRecord() });
  }
  return out;
}

export function newClub(seed, name = "Floodlight FC") {
  const rng = new Rng(seed);
  const numbers = [];
  for (let n = 2; n < 40; n++) if (n !== 12) numbers.push(n);
  const players = SHAPE.map((pos, i) => {
    const r = rng.randf();
    const p = makePlayer(rng, pos, r < 0.15 ? 3 : r < 0.55 ? 2 : 1);
    p.id = i + 1;
    p.number = i === 0 ? 1 : i === 1 ? 12 : numbers.splice(Math.floor(rng.randf() * numbers.length), 1)[0];
    return p;
  });
  const club = {
    version: SAVE_VERSION, name, color: "#00f0ff", credits: 5_000_000, stars: 50,
    division: 0, division_level: 5, season: 1, matchday: 1, formation: "4-4-2",
    players, lineup: [], rivals: newRivals(rng, 0, name), record: newRecord(), results: [], notice: "",
  };
  autoPick(club);
  return club;
}

// A rival's 4-4-2, shifted so its Team Strength is close to ts. Same name, same players.
export function rivalXI(name, ts) {
  const rng = new Rng(hash(name));
  const xi = FORMATIONS["4-4-2"].map(([pos], i) => {
    const p = makePlayer(rng, pos, 2);
    p.id = -1 - i; p.number = i + 1;
    return p;
  });
  const shift = (ts - teamStrength(xi.map(p => [p, p.position])).ts) / 10;
  for (const p of xi) for (const k of ABILITIES) p.abilities[k] = clamp(Math.round(p.abilities[k] + shift), 40, 99);
  return xi;
}

// --- club helpers ------------------------------------------------------------------
export const player = (club, id) => club.players.find(p => p.id === id) || null;
export const lineupPlayers = club => club.lineup.map(id => player(club, id));
export const lineupEntries = club => FORMATIONS[club.formation].map((s, i) => [player(club, club.lineup[i]), s[0]]);
export const strength = club => teamStrength(lineupEntries(club));
export const bench = club => club.players.filter(p => !club.lineup.includes(p.id));
export const divisionName = club => `${DIVISIONS[club.division]} ${club.division_level}`;

export function autoPick(club) {
  const used = new Set();
  club.lineup = FORMATIONS[club.formation].map(([pos]) => {
    let best = null;
    for (const p of club.players) if (!used.has(p.id) && (!best || ratingAt(p, pos) > ratingAt(best, pos))) best = p;
    if (!best) return -1;
    used.add(best.id);
    return best.id;
  });
}

export function swap(club, a, b) {
  const ia = club.lineup.indexOf(a), ib = club.lineup.indexOf(b);
  if (ia >= 0) club.lineup[ia] = b;
  if (ib >= 0) club.lineup[ib] = a;
}

export function table(club) {
  const row = (name, r, me) => ({ ...r, name, me, gd: r.gf - r.ga });
  return [row(club.name, club.record, true), ...club.rivals.map(r => row(r.name, r, false))]
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || (a.name < b.name ? -1 : 1));
}
export const leaguePosition = club => table(club).findIndex(r => r.me) + 1;

// --- league ------------------------------------------------------------------------
export const TEAMS = 10, ROUNDS = 18, LADDER_TOP = 24;
export const REWARD = { win: 300_000, draw: 150_000, loss: 75_000 };

// [home, away] team indices for matchday 1..18 (circle method; second half reversed). 0 = user.
export function roundPairs(md) {
  const r = (md - 1) % (TEAMS - 1);
  const ring = [0];
  for (let i = 0; i < TEAMS - 1; i++) ring.push(1 + (i + r) % (TEAMS - 1));
  const pairs = [];
  for (let i = 0; i < TEAMS / 2; i++) {
    let p = [ring[i], ring[TEAMS - 1 - i]];
    if ((r + i) % 2 === 1) p.reverse();
    if (md > TEAMS - 1) p.reverse();
    pairs.push(p);
  }
  return pairs;
}

export function fixture(md) {
  for (const [h, a] of roundPairs(md)) {
    if (h === 0) return { opponent: a - 1, home: true };
    if (a === 0) return { opponent: h - 1, home: false };
  }
}

const ladder = club => club.division * 5 + (5 - club.division_level);

export function rivalColor(name) {
  const hues = ["#ff2bd6", "#b6ff00", "#ff7a00", "#ffe600", "#9d5cff", "#ff3b5c"];
  return hues[hash(name) % hues.length];
}

export function buildMatch(club, seed) {
  const f = fixture(club.matchday);
  const rival = club.rivals[f.opponent];
  const mine = [club.name, lineupPlayers(club), club.formation, club.color];
  const theirs = [rival.name, rivalXI(rival.name, rival.ts), "4-4-2", rivalColor(rival.name)];
  const [h, a] = f.home ? [mine, theirs] : [theirs, mine];
  return new MatchSim(h, a, seed);
}

function apply(rec, gf, ga) {
  rec.p++; rec.gf += gf; rec.ga += ga;
  if (gf > ga) { rec.w++; rec.pts += 3; } else if (gf === ga) { rec.d++; rec.pts++; } else rec.l++;
}

function poisson(lam, rng) {
  const limit = Math.exp(-lam);
  let p = 1, k = 0;
  while (k < 15) { p *= rng.randf(); if (p <= limit) break; k++; }
  return k;
}

export function quickScore(tsH, tsA, rng) {
  const r = tsH / Math.max(tsA, 1);
  return [poisson(1.45 * r ** 4, rng), poisson(1.15 * (1 / r) ** 4, rng)];
}

export const money = n => n >= 1e9 ? (n / 1e9).toFixed(1) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n);
export const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

// Apply the user's result, play the other fixtures, pay out, advance. Returns credits earned.
export function playMatchday(club, result, rng) {
  const f = fixture(club.matchday);
  const gf = f.home ? result.home_goals : result.away_goals;
  const ga = f.home ? result.away_goals : result.home_goals;
  apply(club.record, gf, ga);
  apply(club.rivals[f.opponent], ga, gf);
  club.results[club.matchday - 1] = [gf, ga];
  for (const id of club.lineup) { const p = player(club, id); if (p) p.apps++; }
  for (const e of result.timeline) {
    if (e.home !== f.home) continue;
    const s = player(club, e.id); if (s) s.goals++;
    const a = player(club, e.assist_id); if (a) a.assists++;
  }
  for (const [h, a] of roundPairs(club.matchday)) {
    if (h === 0 || a === 0) continue;
    const H = club.rivals[h - 1], A = club.rivals[a - 1];
    const [gh, ga2] = quickScore(H.ts, A.ts, rng);
    apply(H, gh, ga2); apply(A, ga2, gh);
  }
  let earned = gf > ga ? REWARD.win : gf === ga ? REWARD.draw : REWARD.loss;
  club.credits += earned;
  club.notice = "";
  club.matchday++;
  if (club.matchday > ROUNDS) earned += endSeason(club, rng);
  return earned;
}

export function endSeason(club, rng) {
  const pos = leaguePosition(club), was = divisionName(club);
  let lad = ladder(club), step = 0;
  if (pos <= 3 && lad < LADDER_TOP) step = 1;
  else if (pos > TEAMS - 3 && lad > 0) step = -1;
  lad += step;
  club.division = Math.floor(lad / 5);
  club.division_level = 5 - lad % 5;
  const prize = (TEAMS + 1 - pos) * 250_000;
  let msg = `Season ${club.season} over: ${ordinal(pos)} in ${was}.`;
  if (step > 0) msg += ` Promoted to ${divisionName(club)}!`;
  if (step < 0) msg += ` Relegated to ${divisionName(club)}.`;
  club.notice = `${msg} Prize ${money(prize)} credits.`;
  club.credits += prize;
  club.season++;
  club.matchday = 1;
  club.record = newRecord();
  club.results = [];
  club.rivals = newRivals(rng, lad, club.name);
  for (const p of club.players) p.age++;
  return prize;
}

// --- match simulation ----------------------------------------------------------------
// Top-down engine. Fixed DT steps and a seeded RNG: same teams + seed = same match.
// 90 minutes play in MATCH_SECONDS of pitch time. Abilities (scaled by position fit) decide play.
export const LENGTH = 105, WIDTH = 68, MATCH_SECONDS = 240, DT = 1 / 30;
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
  // h, a: [name, xi (player per slot, null = empty), formation, color]
  constructor(h, a, seed) {
    this.rng = new Rng(seed);
    this.t = 0; this.half = 1; this.finished = false;
    this.ball = { x: LENGTH / 2, y: WIDTH / 2 }; this.ballVel = { x: 0, y: 0 };
    this.owner = null; this.lastTouch = null; this.timeline = []; this.events = [];
    this.passFrom = null; this.passTo = null; this.tried = new Set(); this.assist = null;
    this.ownedFor = 0; this.shot = null; this.restart = 0; this.restartSide = null;
    this.home = this.makeSide(...h, 1);
    this.away = this.makeSide(...a, -1);
    this.kickoff(this.home);
  }

  minute() { return Math.min(90, Math.floor(this.t / MATCH_SECONDS * 90) + 1); }
  result() { return { home_goals: this.home.goals, away_goals: this.away.goals, timeline: this.timeline }; }
  emit(kind, data = {}) { this.events.push({ kind, ...data }); }

  step(dt = DT) {
    if (this.finished) return;
    this.t += dt;
    if (this.lastTouch) this.lastTouch.side.stats.possession += dt;
    if (this.half === 1 && this.t >= MATCH_SECONDS / 2) { this.half = 2; this.emit("half_time"); this.kickoff(this.away); return; }
    if (this.t >= MATCH_SECONDS) { this.finished = true; this.emit("full_time"); return; }
    if (this.restart > 0) { this.restart -= dt; if (this.restart <= 0) this.kickoff(this.restartSide); return; }
    this.move(dt);
    this.moveBall(dt);
    if (this.owner) this.decide(dt);
    this.tackles(dt);
  }

  makeSide(name, xi, formation, color, dir) {
    const s = { name, color, dir, goals: 0, units: [], keeper: null,
      stats: { possession: 0, shots: 0, on_target: 0, passes: 0, passes_ok: 0, tackles: 0, interceptions: 0, saves: 0, corners: 0 } };
    FORMATIONS[formation].forEach(([pos, fx, fy], i) => {
      const p = xi[i];
      if (!p) return;
      const a = {};
      for (const k of ABILITIES) a[k] = p.abilities[k] * fit(p, pos);
      const u = { id: p.id, name: p.name, number: p.number, slot: pos, side: s, a,
        base: { x: 3 + fx * 60, y: fy * WIDTH }, pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 },
        top: 5.6 + a.spd / 99 * 2.8, think: 0, tackleCd: 0 };
      s.units.push(u);
      if (pos === "GK") s.keeper = u;
    });
    if (!s.keeper && s.units.length) s.keeper = s.units[0];
    return s;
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

  move(dt) {
    const press = new Map(), chase = new Map();
    for (const s of [this.home, this.away]) {
      const out = s.units.filter(u => u !== s.keeper && u !== this.passFrom);
      if (!out.length) continue;
      if (this.owner && this.owner.side !== s) {
        out.sort((a, b) => V.d2(a.pos, this.owner.pos) - V.d2(b.pos, this.owner.pos));
        press.set(s, out.slice(0, 2));
      } else if (!this.owner) chase.set(s, this.nearest(out, this.ball));
    }
    for (const s of [this.home, this.away]) for (const u of s.units) {
      let target = u.pos, frac = 0.6;
      const pr = press.get(s);
      if (this.shot) frac = 0;
      else if (u === this.owner) { target = u === s.keeper ? u.pos : this.dribbleTarget(u); frac = 0.95; }
      else if (u === s.keeper) { target = this.keeperSpot(s); frac = 0.8; }
      else if (!this.owner && (u === this.passTo || chase.get(s) === u)) {
        target = { x: this.ball.x + this.ballVel.x * 0.3, y: this.ball.y + this.ballVel.y * 0.3 }; frac = 1;
      } else if (pr && u === pr[0]) { target = this.owner.pos; frac = 1; }
      else if (pr && u === pr[1]) { target = V.lerp(this.owner.pos, this.world(s, { x: 0, y: WIDTH / 2 }), 0.35); frac = 0.9; }
      else target = this.shape(u);
      this.steer(u, target, u.top * frac, dt);
    }
  }

  steer(u, target, max, dt) {
    const to = { x: target.x - u.pos.x, y: target.y - u.pos.y }, d = V.len(to);
    const want = d < 0.2 ? { x: 0, y: 0 } : { x: to.x / d * Math.min(max, d * 2), y: to.y / d * Math.min(max, d * 2) };
    u.vel = V.toward(u.vel, want, 9 * dt);
    u.pos = { x: clamp(u.pos.x + u.vel.x * dt, -1, LENGTH + 1), y: clamp(u.pos.y + u.vel.y * dt, -1, WIDTH + 1) };
  }

  shape(u) { // formation spot, slid with the ball
    const s = u.side, b = this.world(s, this.ball);
    const attacking = this.lastTouch && this.lastTouch.side === s;
    let x = u.base.x + clamp(b.x - 40, -22, 30) * 0.6 + (attacking ? 12 : -4);
    if (attacking && u.base.x > 45) x = Math.max(x, Math.min(b.x + 14, 92)); // forwards run beyond the ball
    const y = u.base.y + (b.y - u.base.y) * 0.25;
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
    for (const s of [this.home, this.away]) for (const u of s.units) {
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
        if (u !== this.passFrom) { u.side.stats.passes_ok++; this.assist = this.passFrom; }
      } else { u.side.stats.interceptions++; this.assist = null; }
    } else this.assist = null;
    this.passFrom = null; this.passTo = null; this.tried.clear();
    this.owner = u; this.lastTouch = u; this.ownedFor = 0;
    u.think = this.rng.range(0.15, 0.45);
    u.vel = { x: u.vel.x * 0.5, y: u.vel.y * 0.5 };
  }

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
    this.give(this.nearest(s.units.filter(u => u !== s.keeper), at), at);
  }

  decide(dt) {
    const u = this.owner;
    u.think -= dt;
    if (u.think > 0) return;
    const s = u.side, goal = this.targetGoal(s), d = V.dist(u.pos, goal);
    const opp = this.nearest(this.other(s).units, u.pos);
    const pressure = opp ? V.dist(opp.pos, u.pos) : 99;
    if (u !== s.keeper && d < 35) {
      const close = (35 - d) / 35;
      if (this.rng.randf() < 0.04 + close * close * 0.9 + (pressure < 2.5 ? 0.1 : 0)) return this.shoot(u, goal, d, pressure);
    }
    const mate = this.bestPass(u);
    if (mate && (u === s.keeper || pressure < 3.5 || this.rng.randf() < 0.3)) return this.pass(u, mate);
    u.think = this.rng.range(0.2, 0.45);
  }

  bestPass(u) {
    let best = null, bestScore = -Infinity;
    const opps = this.other(u.side).units, myX = this.world(u.side, u.pos).x;
    for (const m of u.side.units) {
      if (m === u) continue;
      const dist = V.dist(u.pos, m.pos);
      if (dist < 5 || dist > 40) continue;
      let space = 10, lane = 6;
      for (const o of opps) {
        space = Math.min(space, V.dist(o.pos, m.pos));
        lane = Math.min(lane, V.dist(V.segPoint(o.pos, u.pos, m.pos), o.pos));
      }
      let score = (this.world(u.side, m.pos).x - myX) * 0.6 + space * 0.8 + lane - dist * 0.1 + this.rng.randf() * 2;
      if (m === u.side.keeper) score -= 8;
      if (score > bestScore) { best = m; bestScore = score; }
    }
    return best;
  }

  pass(u, m) {
    const target = { x: m.pos.x + m.vel.x * 0.5, y: m.pos.y + m.vel.y * 0.5 };
    const err = this.rng.randfn(0, 0.03 + (1 - u.a.tec / 99) * 0.15);
    const speed = clamp(10 + V.dist(u.pos, target) * 0.6, 12, 26);
    const dir = V.rot(V.norm({ x: target.x - this.ball.x, y: target.y - this.ball.y }), err);
    this.ballVel = { x: dir.x * speed, y: dir.y * speed };
    u.side.stats.passes++;
    this.passFrom = u; this.passTo = m; this.tried.clear();
    this.owner = null;
  }

  shoot(u, goal, d, pressure) {
    const s = u.side, keeper = this.other(s).keeper;
    s.stats.shots++;
    const pOn = clamp(0.45 + u.a.atk / 99 * 0.35 - d / 100 - (pressure < 2 ? 0.1 : 0), 0.15, 0.85);
    let outcome = "miss";
    let y = goal.y + this.rng.range(4.2, 9) * (this.rng.randf() < 0.5 ? 1 : -1);
    if (this.rng.randf() < pOn) {
      s.stats.on_target++;
      const gk = keeper ? keeper.a.gk : 0;
      outcome = this.rng.randf() < clamp(0.8 + (u.a.atk - gk) / 100 - d / 55, 0.06, 0.85) ? "goal" : "save";
      y = goal.y + this.rng.range(-3.2, 3.2);
    }
    this.shot = { target: { x: goal.x, y }, outcome, shooter: u, assist: this.assist, keeper };
    this.owner = null;
  }

  resolveShot() {
    const { shooter: u, keeper, assist: a, outcome } = this.shot;
    const o = this.other(u.side);
    this.shot = null;
    if (outcome === "goal") {
      u.side.goals++;
      const e = { minute: this.minute(), home: u.side === this.home, id: u.id, name: u.name, number: u.number,
        assist_id: a ? a.id : -1, assist_name: a ? a.name : "" };
      this.timeline.push(e);
      this.emit("goal", e);
      this.restart = 2; this.restartSide = o;
    } else if (outcome === "save") {
      o.stats.saves++;
      this.emit("save", { name: u.name, keeper: keeper ? keeper.name : "" });
      this.give(keeper || this.nearest(o.units, this.ball), { x: clamp(this.ball.x, 0.5, LENGTH - 0.5), y: clamp(this.ball.y, 0, WIDTH) });
    } else {
      this.emit("miss", { name: u.name });
      this.give(keeper || this.nearest(o.units, this.ball), this.world(o, { x: 5.5, y: WIDTH / 2 }));
    }
  }

  tackles(dt) {
    for (const s of [this.home, this.away]) for (const u of s.units) u.tackleCd -= dt;
    if (!this.owner || this.ownedFor < 0.15) return;
    const o = this.owner;
    for (const d of this.other(o.side).units) {
      if (d.tackleCd > 0 || V.dist(d.pos, o.pos) > TACKLE_RANGE) continue;
      d.tackleCd = 0.9;
      if (this.rng.randf() < clamp(0.3 + (d.a.def - (o.a.tec + o.a.phy) / 2) / 120, 0.1, 0.6)) {
        d.side.stats.tackles++;
        this.owner = null; this.assist = null; this.lastTouch = d;
        const v = V.norm({ x: d.side.dir, y: this.rng.range(-0.6, 0.6) });
        this.ballVel = { x: v.x * 4, y: v.y * 4 };
        return;
      }
    }
  }
}
