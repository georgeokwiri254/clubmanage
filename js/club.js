// Club systems: squad, league, cup, training, scouting, market, hometown, youth,
// aging, sponsors, records. Pure data + rules (no DOM). Re-exports the engine so the
// UI imports one module.
import * as E from "./engine.js";
import * as D from "./data.js";
export * from "./engine.js";
export { D };

const { Rng, clamp, hash, ABILITIES, WEIGHTS, FORMATIONS, ratingAt, overall, posGroup } = E;

export const SAVE_VERSION = 2;
export const DIVISIONS = ["Amateur", "Regular", "Professional", "Top Player", "Superstar"];
export const TEAMS = 10, ROUNDS = 18, LADDER_TOP = 24, SQUAD_MAX = 30, SQUAD_MIN = 16;
export const CUP_AFTER = [6, 12, 17];          // a cup round is due once this league matchday is played
export const CUP_ROUNDS = ["Quarter-final", "Semi-final", "Final"];
export const CUP_PRIZE = [1_000_000, 2_000_000, 5_000_000];
const REWARD = { win: 1_000_000, draw: 500_000, loss: 250_000 };
const TICKET = 40;

export const money = n => { const a = Math.abs(n), s = n < 0 ? "-" : "";
  return s + (a >= 1e9 ? (a / 1e9).toFixed(1) + "B" : a >= 1e6 ? (a / 1e6).toFixed(1) + "M" : a >= 1e3 ? Math.round(a / 1e3) + "K" : String(a)); };
export const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
export const divisionName = c => `${DIVISIONS[c.division]} ${c.division_level}`;
const ladder = c => c.division * 5 + (5 - c.division_level);
export const managerLevel = xp => Math.floor(Math.sqrt(xp / 40)) + 1;

// --- players ---------------------------------------------------------------------
const PEAK = { early: [20, 25], steady: [23, 29], late: [26, 31], prodigy: [21, 28] };
const GROWTH_TYPES = ["early", "steady", "steady", "late", "prodigy"];

export function makePlayer(rng, pos, stars, o = {}) {
  const age = o.age ?? rng.int(18, 32);
  const p = {
    id: 0, number: 0, name: o.name || `${rng.pick(D.FIRST)[0]}. ${rng.pick(D.LAST)}`, position: pos, stars,
    edition: o.edition || "Standard", age, nationality: o.nation || rng.pick(D.NATIONS),
    growth: o.growth || rng.pick(GROWTH_TYPES), foot: rng.chance(0.75) ? "Right" : "Left",
    height: ["GK", "CB", "CF"].includes(pos) ? rng.int(184, 198) : rng.int(166, 188),
    condition: 2, fitness: 100, injury: 0, suspended: 0, abilities: {}, max: {},
    style: rng.pick(Object.keys(D.STYLES).filter(s => D.STYLES[s].pos.includes(pos))), traits: [],
    apps: 0, starts: 0, mins: 0, goals: 0, assists: 0, yellow: 0, red: 0, seasonYellow: 0, ratingSum: 0, rated: 0,
    xp: 0, limitBreaks: 0, joined: o.season || 1, history: [],
  };
  const youth = Math.max(0, 24 - age);
  const base = 42 + stars * 6 + (o.bonus || 0) - youth * 1.2;
  for (const k of ABILITIES) {
    let v = base + 12 * Math.min(0.45, WEIGHTS[pos][k] || 0) / 0.45 + rng.range(-5, 5);
    if (k === "gk" && pos !== "GK") v = rng.range(35, 45);
    p.abilities[k] = clamp(Math.floor(v), 40, 99);
    const room = age >= 30 ? rng.int(0, 3) : Math.round((26 - Math.min(age, 26)) * 1.6 + rng.range(2, 8) + (p.growth === "prodigy" ? 6 : 0) + (o.room || 0));
    p.max[k] = clamp(p.abilities[k] + room, p.abilities[k], 99);
  }
  const traitChance = stars >= 7 ? 2 : stars >= 6 ? 1 : stars >= 4 && rng.chance(0.15) ? 1 : 0;
  for (let i = 0; i < traitChance; i++) {
    const pool = Object.keys(D.TRAITS).filter(t => (t === "Big-Match Keeper") === (pos === "GK") && !p.traits.includes(t));
    if (pool.length) p.traits.push(rng.pick(pool));
  }
  if (pos === "GK" && stars >= 6 && !p.traits.length) p.traits.push("Big-Match Keeper");
  return p;
}

// A scouted player: famous (renamed) footballers for 4★+, legends for the Legend Scout.
export function scoutedPlayer(rng, stars, club, o = {}) {
  const taken = new Set([...club.players, ...club.scoutList, ...club.youth].map(p => p.name));
  if (o.legend) {
    const pool = D.LEGENDS.filter(([n]) => !taken.has(n));
    if (pool.length) {
      const [name, nation, pos] = rng.pick(pool);
      return makePlayer(rng, pos, stars, { name, nation, age: rng.int(28, 31), edition: "Legend", bonus: 2, growth: "late", season: club.season });
    }
  }
  if (stars >= 4 && rng.chance(0.75)) {
    const pool = D.STARS.filter(([n, , , s, age]) => !taken.has(n) && Math.abs(s - stars) <= 1 && (!o.young || age <= 21));
    if (pool.length) {
      const [name, nation, pos, , age] = rng.pick(pool);
      return makePlayer(rng, pos, stars, { name, nation, age, edition: age <= 21 ? "Young Star" : stars >= 6 ? "Elite" : "Standard", season: club.season });
    }
  }
  const pos = rng.pick(E.POSITIONS);
  return o.young
    ? makePlayer(rng, pos, stars, { age: rng.int(17, 20), edition: "Young Star", room: 6, season: club.season })
    : makePlayer(rng, pos, stars, { season: club.season });
}

export function value(p) {
  const ovr = overall(p);
  const ageF = p.age <= 22 ? 1.3 : p.age <= 28 ? 1 : p.age <= 31 ? 0.7 : 0.4;
  const room = ABILITIES.reduce((s, k) => s + p.max[k] - p.abilities[k], 0) / ABILITIES.length;
  return Math.round(1000 * Math.max(5, ovr - 40) ** 2.5 * ageF * (1 + room / 60) * (1 + p.stars * 0.05) / 1000) * 1000;
}

const giveId = (club, p) => { p.id = club.nextId++; return p; };
function freeNumber(club) {
  const used = new Set(club.players.map(p => p.number));
  for (let n = 2; n < 100; n++) if (!used.has(n) && n !== 12) return n;
  return 99;
}

// --- club ------------------------------------------------------------------------
export function newClub(seed, o = {}) {
  const rng = new Rng(seed);
  const name = o.name || "Floodlight FC";
  const club = {
    version: SAVE_VERSION, seed, name, manager: o.manager || "Manager", color: o.color || "#00f0ff",
    credits: 8_000_000, stars: 50, supporters: 2000,
    division: 0, division_level: 5, season: 1, matchday: 1, played: 0, formation: "4-4-2",
    tactics: { mentality: 0, press: "normal" },
    players: [], lineup: [], scoutList: [], youth: [], trainers: [], programs: [], market: [],
    items: { free: 3, standard: 1, gold: 0, platinum: 0, young: 0, legend: 0, recovery: 3, limit: 0 },
    facilities: Object.fromEntries(Object.entries(D.FACILITIES).map(([k, f]) => [k, { lv: f.start, until: 0 }])),
    rivals: [], record: newRecord(), results: [], scorers: {}, notice: "", report: null,
    sponsor: null, sponsorOffers: [], agentOffer: [], cup: null, event: { goals: 0, claimed: [] },
    history: [], trophies: [], hof: [], records: { bigWin: null, streak: 0, bestStreak: 0, highestTS: 0 },
    mgr: { xp: 0, w: 0, d: 0, l: 0 }, inbox: [], scoutLog: [], nextId: 1,
  };
  // starting squad: young prospects, experienced pros and low-rarity regulars
  const SHAPE = ["GK", "GK", "CB", "CB", "CB", "CB", "LB", "RB", "LB", "DMF", "CMF", "CMF", "CMF",
    "AMF", "LMF", "RMF", "LWF", "RWF", "SS", "CF", "CF", "CF"];
  SHAPE.forEach((pos, i) => {
    const age = i % 5 === 0 ? rng.int(17, 20) : i % 6 === 1 ? rng.int(29, 33) : rng.int(21, 28);
    const r = rng.randf();
    const p = giveId(club, makePlayer(rng, pos, r < 0.15 ? 3 : r < 0.55 ? 2 : 1, { age }));
    p.number = i === 0 ? 1 : i === 1 ? 12 : freeNumber(club);
    club.players.push(p);
  });
  for (let i = 0; i < 3; i++) club.trainers.push(makeTrainer(rng, club, rng.int(1, 2)));
  club.rivals = newRivals(rng, 0, name);
  club.sponsorOffers = sponsorOffers(rng, club);
  club.agentOffer = [1, 2, 3].map(() => giveId(club, scoutedPlayer(rng, rng.int(2, 3), club)));
  club.cup = newCup(club, rng);
  refillMarket(club, rng);
  autoPick(club);
  inbox(club, "Welcome, boss", `${club.manager}, the board has handed you ${name}. Pick a sponsor, set your XI and climb from the Amateur leagues to Superstar.`);
  return club;
}

// Fill fields added after older saves so a save from v1 keeps playing.
export function migrate(c) {
  if (!c || (c.version !== 1 && c.version !== SAVE_VERSION)) return null;
  const fresh = newClub(c.seed || 1, { name: c.name, color: c.color });
  for (const k of Object.keys(fresh)) if (c[k] === undefined) c[k] = fresh[k];
  if (c.version === 1) {
    c.agentOffer = [];
    c.nextId = Math.max(1000, ...c.players.map(p => p.id + 1));
    c.cup = newCup(c, new Rng(c.seed || 7));
    c.division = Math.min(c.division, DIVISIONS.length - 1);
  }
  const pDefaults = makePlayer(new Rng(1), "CMF", 1);
  for (const p of c.players) {
    if (p.stars === undefined) p.stars = p.badges || 1;
    for (const k of Object.keys(pDefaults)) if (p[k] === undefined) p[k] = structuredClone(pDefaults[k]);
    for (const k of ABILITIES) if (p.max[k] === undefined || p.max[k] < p.abilities[k]) p.max[k] = Math.min(99, p.abilities[k] + 6);
    if (!D.STYLES[p.style]?.pos.includes(p.position)) p.style = Object.keys(D.STYLES).find(s => D.STYLES[s].pos.includes(p.position));
  }
  c.version = SAVE_VERSION;
  return c;
}

export function inbox(club, title, body) {
  club.inbox.unshift({ title, body, season: club.season, md: club.matchday, read: false });
  club.inbox.length = Math.min(club.inbox.length, 40);
}

export const player = (club, id) => club.players.find(p => p.id === id) || null;
export const lineupPlayers = club => club.lineup.map(id => player(club, id));
export const lineupEntries = club => FORMATIONS[club.formation].map((s, i) => [player(club, club.lineup[i]), s[0]]);
export const strength = club => E.teamStrength(lineupEntries(club));
export const reserves = club => club.players.filter(p => !club.lineup.includes(p.id));
export const available = p => !p.injury && !p.suspended;
// The 7 substitutes: best available reserves, one keeper first.
export function benchPlayers(club) {
  const r = reserves(club).filter(available).sort((a, b) => overall(b) - overall(a));
  const gk = r.find(p => p.position === "GK");
  return [...(gk ? [gk] : []), ...r.filter(p => p !== gk)].slice(0, 7);
}

export function autoPick(club) {
  const used = new Set();
  club.lineup = FORMATIONS[club.formation].map(([pos]) => {
    let best = null;
    for (const p of club.players) {
      if (used.has(p.id) || !available(p)) continue;
      const score = ratingAt(p, pos) * E.formFactor(p);
      if (!best || score > ratingAt(best, pos) * E.formFactor(best)) best = p;
    }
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

// Replace injured, suspended or missing starters with the best available reserve. Returns notes.
export function preMatch(club) {
  const notes = [];
  FORMATIONS[club.formation].forEach(([pos], i) => {
    const p = player(club, club.lineup[i]);
    if (p && available(p)) return;
    const pool = reserves(club).filter(available).sort((a, b) => ratingAt(b, pos) - ratingAt(a, pos));
    if (!pool.length) return;
    club.lineup[i] = pool[0].id;
    notes.push(`${p ? p.name + (p.injury ? " (injured)" : " (suspended)") : "Empty slot"} → ${pool[0].name}`);
  });
  return notes;
}

export function table(club) {
  const row = (name, r, me) => ({ ...r, name, me, gd: r.gf - r.ga });
  return [row(club.name, club.record, true), ...club.rivals.map(r => row(r.name, r, false))]
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || (a.name < b.name ? -1 : 1));
}
export const leaguePosition = club => table(club).findIndex(r => r.me) + 1;

// --- league & rivals -----------------------------------------------------------------
export function newRecord() { return { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; }

export function newRivals(rng, lad, exclude) {
  const towns = [...D.TOWNS], big = [...D.BIG_CLUBS], out = [];
  const bigShare = lad >= 20 ? 1 : lad >= 15 ? 0.6 : lad >= 10 ? 0.3 : 0;
  while (out.length < TEAMS - 1) {
    const name = rng.chance(bigShare) && big.length ? big.splice(Math.floor(rng.randf() * big.length), 1)[0]
      : `${towns.splice(Math.floor(rng.randf() * towns.length), 1)[0]} ${rng.pick(D.SUFFIX)}`;
    if (name === exclude || out.some(r => r.name === name)) continue;
    out.push({ name, ts: rng.int(520, 650) + lad * 16 + (D.BIG_CLUBS.includes(name) ? 40 : 0), ...newRecord() });
  }
  return out;
}

// A rival's 4-4-2 XI and 5 substitutes, shifted so the XI's strength is close to ts. Same name, same squad.
export function rivalSquad(name, ts) {
  const rng = new Rng(hash(name));
  const big = D.BIG_CLUBS.includes(name);
  const famous = big ? D.STARS.filter((_, i) => (hash(name + i) % 6) === 0) : [];
  const mk = (pos, i) => {
    const f = famous.find(s => s[2] === pos && !mk.used.has(s[0]));
    if (f) mk.used.add(f[0]);
    const p = makePlayer(rng, pos, 2, f ? { name: f[0], nation: f[1], age: f[4] } : {});
    p.id = -1 - i; p.number = i + 1;
    return p;
  };
  mk.used = new Set();
  const xi = FORMATIONS["4-4-2"].map(([pos], i) => mk(pos, i));
  const bench = ["GK", "CB", "CMF", "LWF", "CF"].map((pos, i) => mk(pos, 11 + i));
  const shift = (ts - E.teamStrength(xi.map(p => [p, p.position])).ts) / 10;
  for (const p of [...xi, ...bench]) for (const k of ABILITIES) p.abilities[k] = clamp(Math.round(p.abilities[k] + shift), 40, 99);
  return { xi, bench };
}

export function rivalColor(name) {
  const hues = ["#ff2bd6", "#b6ff00", "#ff7a00", "#ffe600", "#9d5cff", "#ff3b5c"];
  return hues[hash(name) % hues.length];
}
const rivalByName = (club, n) => club.rivals.find(r => r.name === n);

// [home, away] team indices for matchday 1..18 (circle method; second half reversed). 0 = user.
export function roundPairs(md) {
  const r = (md - 1) % (TEAMS - 1);
  const ring = [0];
  for (let i = 0; i < TEAMS - 1; i++) ring.push(1 + (i + r) % (TEAMS - 1));
  const pairs = [];
  for (let i = 0; i < TEAMS / 2; i++) {
    const p = [ring[i], ring[TEAMS - 1 - i]];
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

// The user's next match: a due cup round first, otherwise the league fixture.
export function nextFixture(club) {
  const cup = club.cup;
  if (cup && cup.alive && cup.round < 3 && club.matchday > CUP_AFTER[cup.round]) {
    const pair = cupPairs(cup.rounds[cup.round]).find(p => p.includes(club.name));
    const opp = pair.find(n => n !== club.name);
    return { type: "cup", name: opp, ts: rivalByName(club, opp)?.ts ?? 650, home: cup.round < 2, label: `Cup ${CUP_ROUNDS[cup.round]}` };
  }
  const f = fixture(club.matchday), r = club.rivals[f.opponent];
  return { type: "league", opponent: f.opponent, name: r.name, ts: r.ts, home: f.home, label: `League Matchday ${club.matchday}` };
}

export function buildMatch(club, seed) {
  const fx = nextFixture(club);
  const rival = rivalSquad(fx.name, fx.ts);
  const mine = { name: club.name, color: club.color, xi: lineupPlayers(club), formation: club.formation,
    bench: benchPlayers(club), tactics: { ...club.tactics }, ts: strength(club).ts };
  const theirs = { name: fx.name, color: rivalColor(fx.name), xi: rival.xi, formation: "4-4-2", bench: rival.bench, ai: true, ts: fx.ts };
  const sim = new E.MatchSim(fx.home ? mine : theirs, fx.home ? theirs : mine, seed, { knockout: fx.type === "cup" });
  return { sim, fx };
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

function addScorer(club, name, clubName, goals, assists, me = false) {
  const k = clubName + "|" + name;
  const s = club.scorers[k] || (club.scorers[k] = { name, club: clubName, goals: 0, assists: 0, me });
  s.goals += goals; s.assists += assists;
}

// Credit AI goals to plausible scorers from the rival's squad.
function aiScorers(club, name, ts, goals, rng) {
  if (!goals) return;
  const { xi } = rivalSquad(name, ts), out = xi.filter(p => p.position !== "GK");
  const w = Object.fromEntries(out.map((p, i) => [i, (p.abilities.atk / 50) ** 3]));
  for (let g = 0; g < goals; g++) {
    addScorer(club, out[+rng.weighted(w)].name, name, 1, 0);
    if (rng.chance(0.6)) addScorer(club, rng.pick(out).name, name, 0, 1);
  }
}

// --- cup ---------------------------------------------------------------------------
export function newCup(club, rng) {
  const others = [...club.rivals.map(r => r.name)];
  const teams = [club.name];
  while (teams.length < 8) teams.push(others.splice(Math.floor(rng.randf() * others.length), 1)[0]);
  return { rounds: [teams], round: 0, alive: true, champion: null, results: [] };
}
export const cupPairs = list => list.reduce((a, n, i) => (i % 2 ? a[a.length - 1].push(n) : a.push([n]), a), []);

function cupTie(club, a, b, rng) {
  const ta = rivalByName(club, a)?.ts ?? 650, tb = rivalByName(club, b)?.ts ?? 650;
  const [ga, gb] = quickScore(ta, tb, rng);
  return ga > gb ? a : gb > ga ? b : rng.chance(0.5) ? a : b;
}

function advanceCup(club, userWinner, rng) {
  const cup = club.cup;
  const winners = cupPairs(cup.rounds[cup.round]).map(([a, b]) => (a === club.name || b === club.name) ? userWinner : cupTie(club, a, b, rng));
  cup.round++;
  if (cup.round >= 3) { cup.champion = winners[0]; return; }
  cup.rounds.push(winners);
  if (!winners.includes(club.name)) { // knocked out: play the rest of the bracket
    cup.alive = false;
    while (cup.round < 3) {
      const w = cupPairs(cup.rounds[cup.round]).map(([a, b]) => cupTie(club, a, b, rng));
      cup.round++;
      if (cup.round >= 3) cup.champion = w[0]; else cup.rounds.push(w);
    }
  }
}

// --- trainers & training -------------------------------------------------------------
export function makeTrainer(rng, club, stars) {
  const cat = rng.pick(Object.keys(D.TRAINING));
  return { id: club.nextId++, name: `${rng.pick(D.FIRST)[0]}. ${rng.pick(D.LAST)}`, stars, cat,
    need: clamp(7 - stars + rng.int(-1, 1), 2, 7), boost: 3 + stars * 2 + rng.int(0, 2), sessions: rng.int(3, 5),
    cond: rng.pick(D.TRAINER_COND) };
}

export function compatible(t, p) {
  const c = t.cond;
  if (c.type === "group") return posGroup(p.position) === c.value;
  if (c.type === "age") return c.value === "young" ? p.age <= 23 : p.age >= 29;
  if (c.type === "tall") return p.height >= c.value;
  return false;
}
export const trainingSlots = club => club.facilities.training.lv;
export function trainingEstimate(club, t, p) {
  const comp = compatible(t, p);
  return { comp, need: Math.max(2, t.need - Math.floor(club.facilities.training.lv / 3)),
    points: Math.round(t.boost * (comp ? 1.3 : 1) * (1 + 0.03 * club.facilities.training.lv)) };
}

export function startTraining(club, pid, tid, cat) {
  const p = player(club, pid), t = club.trainers.find(x => x.id === tid);
  if (!p || !t) return "Pick a player and a trainer";
  if (!D.TRAINING[cat]) return "Pick a training type";
  if (club.programs.length >= trainingSlots(club)) return "All training slots are in use. Upgrade the Training Facility.";
  if (club.programs.some(x => x.pid === pid)) return `${p.name} is already training`;
  if (club.programs.some(x => x.tid === tid)) return "That trainer is busy";
  const room = D.TRAINING[cat].keys.some(k => p.abilities[k] < p.max[k]);
  if (!room) return `${p.name} has reached the limit for ${D.TRAINING[cat].name}`;
  const est = trainingEstimate(club, t, p);
  club.programs.push({ pid, tid, cat, need: est.need, done: 0, points: est.points });
  return "";
}
export function cancelTraining(club, pid) { club.programs = club.programs.filter(x => x.pid !== pid); }

// Raise abilities one point at a time across keys, never past the player's limit.
function grow(p, keys, points) {
  const gains = {};
  let left = points, guard = 0;
  while (left > 0 && guard++ < 200) {
    const open = keys.filter(k => p.abilities[k] < p.max[k]);
    if (!open.length) break;
    const k = open[guard % open.length];
    p.abilities[k]++; gains[k] = (gains[k] || 0) + 1; left--;
  }
  return gains;
}

function progressTraining(club, rng) {
  const results = [];
  for (const prog of [...club.programs]) {
    const p = player(club, prog.pid), t = club.trainers.find(x => x.id === prog.tid);
    if (!p || !t) { cancelTraining(club, prog.pid); continue; }
    if (++prog.done < prog.need) continue;
    const great = rng.chance(0.1);
    const before = overall(p);
    const gains = grow(p, D.TRAINING[prog.cat].keys, Math.round(prog.points * (great ? 1.5 : 1)));
    results.push({ name: p.name, pid: p.id, cat: D.TRAINING[prog.cat].name, gains, great, before, after: overall(p), trainer: t.name });
    cancelTraining(club, p.id);
    if (--t.sessions <= 0) club.trainers = club.trainers.filter(x => x !== t);
  }
  return results;
}

// --- scouting --------------------------------------------------------------------------
export function scoutOdds(club, tier) {
  const s = D.SCOUTS[tier], lv = club.facilities.scouting.lv;
  const keys = Object.keys(s.odds).map(Number).sort((a, b) => a - b);
  const top = keys.slice(-2);
  const raw = Object.fromEntries(keys.map(k => [k, s.odds[k] * (top.includes(k) ? 1 + lv * 0.1 : 1)]));
  const total = Object.values(raw).reduce((a, b) => a + b, 0);
  return Object.fromEntries(keys.map(k => [k, raw[k] / total]));
}

// Returns {error} or {players}. Uses contacts from the inventory first, otherwise pays the price.
export function scout(club, tier, rng, count = 1) {
  const s = D.SCOUTS[tier];
  if (!s) return { error: "Unknown scout" };
  if (club.scoutList.length + count > 40) return { error: "Scouting list is full (40). Promote or release players first." };
  const have = club.items[s.item] || 0;
  if (have < count) {
    if (!s.cost) return { error: `You need ${count} ${s.name}${count > 1 ? "s" : ""}` };
    const need = count - have;
    if (s.cost.credits && club.credits < s.cost.credits * need) return { error: "Not enough credits" };
    if (s.cost.stars && club.stars < s.cost.stars * need) return { error: "Not enough stars" };
    club.credits -= (s.cost.credits || 0) * need;
    club.stars -= (s.cost.stars || 0) * need;
  }
  club.items[s.item] = Math.max(0, have - count);
  const odds = scoutOdds(club, tier), players = [];
  for (let i = 0; i < count; i++) {
    const stars = +rng.weighted(odds);
    const p = giveId(club, scoutedPlayer(rng, stars, club, { legend: s.legend, young: s.young }));
    club.scoutList.push(p);
    players.push(p);
    club.scoutLog.unshift({ season: club.season, md: club.matchday, tier, stars, name: p.name });
  }
  club.scoutLog.length = Math.min(club.scoutLog.length, 100);
  return { players };
}

export function promote(club, pid) {
  const i = club.scoutList.findIndex(p => p.id === pid);
  if (i < 0) return "Player not on the scouting list";
  if (club.players.length >= SQUAD_MAX) return `Squad is full (${SQUAD_MAX})`;
  const p = club.scoutList.splice(i, 1)[0];
  p.number = freeNumber(club);
  p.joined = club.season;
  club.players.push(p);
  return "";
}

// Remove a player from the squad, scouting list or youth list. sell=true pays 70% of value.
export function release(club, pid, sell = false) {
  for (const list of ["scoutList", "youth", "players"]) {
    const i = club[list].findIndex(p => p.id === pid);
    if (i < 0) continue;
    if (list === "players" && club.players.length <= SQUAD_MIN) return `Keep at least ${SQUAD_MIN} players in the squad`;
    const p = club[list].splice(i, 1)[0];
    const fee = sell ? Math.round(value(p) * 0.7) : 0;
    club.credits += fee;
    if (list === "players") {
      cancelTraining(club, pid);
      club.lineup = club.lineup.map(id => id === pid ? -1 : id);
      if (club.lineup.includes(-1)) fillLineup(club);
    }
    return "";
  }
  return "Player not found";
}

function fillLineup(club) {
  FORMATIONS[club.formation].forEach(([pos], i) => {
    if (club.lineup[i] !== -1 && player(club, club.lineup[i])) return;
    const pool = reserves(club).filter(available).sort((a, b) => ratingAt(b, pos) - ratingAt(a, pos));
    club.lineup[i] = pool.length ? pool[0].id : -1;
  });
}

export function pickAgentOffer(club, pid) {
  const p = club.agentOffer.find(x => x.id === pid);
  if (!p) return "Offer expired";
  club.agentOffer = [];
  club.scoutList.push(p);
  inbox(club, "Agent signing", `${p.name} joined your scouting list. Promote them from Scout → Scouting List.`);
  return "";
}

// --- market (offline auctions against AI clubs) ------------------------------------------
export function refillMarket(club, rng) {
  while (club.market.length < 8) {
    const stars = +rng.weighted({ 2: 30, 3: 30, 4: 22, 5: 12, 6: 5, 7: 1 });
    const p = giveId(club, scoutedPlayer(rng, stars, club));
    const v = value(p);
    club.market.push({ lot: club.nextId++, player: p, start: Math.round(v * 0.6 / 1000) * 1000, price: 0, mine: 0,
      deadline: club.played + rng.int(1, 3), aiMax: Math.round(v * rng.range(0.7, 1.4)) });
  }
}
export const minBid = lot => lot.price ? Math.ceil(lot.price * 1.05 / 1000) * 1000 : lot.start;

export function bid(club, lotId, amount) {
  const lot = club.market.find(l => l.lot === lotId);
  if (!lot) return "Auction closed";
  if (amount < minBid(lot)) return `Minimum bid is ${money(minBid(lot))}`;
  const extra = amount - lot.mine;           // funds are reserved; raising your own bid reserves the difference
  if (club.credits < extra) return "Not enough credits";
  club.credits -= extra;
  lot.mine = amount; lot.price = amount;
  return "";
}

function settleMarket(club, rng, news) {
  for (const lot of [...club.market]) {
    // AI clubs may outbid you before the deadline
    if (lot.mine && lot.aiMax > lot.mine && rng.chance(0.4)) {
      club.credits += lot.mine;
      lot.price = Math.min(lot.aiMax, Math.ceil(lot.mine * 1.08 / 1000) * 1000);
      inbox(club, "Outbid", `Another club bid ${money(lot.price)} for ${lot.player.name}. Your ${money(lot.mine)} was refunded.`);
      news.push(`Outbid on ${lot.player.name}`);
      lot.mine = 0;
    }
    if (lot.deadline > club.played) continue;
    club.market.splice(club.market.indexOf(lot), 1);
    if (lot.mine) {
      club.scoutList.push(lot.player);
      inbox(club, "Auction won", `${lot.player.name} is yours for ${money(lot.mine)}. Promote them from the Scouting List.`);
      news.push(`Won ${lot.player.name}`);
    }
  }
  refillMarket(club, rng);
}

// --- hometown ---------------------------------------------------------------------------
export function upgradeCost(club, key) {
  const f = D.FACILITIES[key], lv = club.facilities[key].lv;
  return lv >= f.max ? null : f.cost[lv] * (key === "stadium" ? 1 : 1);
}
export function upgrade(club, key) {
  const f = D.FACILITIES[key], st = club.facilities[key];
  if (!f) return "Unknown building";
  if (st.until > club.played) return "Already under construction";
  if (st.lv >= f.max) return "Already at the top level";
  if (key !== "stadium" && st.lv + 1 > club.facilities.stadium.lv + 1) return "Upgrade the Stadium first";
  const cost = f.cost[st.lv];
  if (club.credits < cost) return `Needs ${money(cost)} credits`;
  club.credits -= cost;
  st.lv++;
  st.until = club.played + Math.ceil(st.lv / 2);
  return "";
}
export const building = (club, key) => club.facilities[key].until > club.played;
export const facilityLv = (club, key) => building(club, key) ? club.facilities[key].lv - 1 : club.facilities[key].lv;
export const capacity = club => D.STADIUM_CAP[Math.max(0, facilityLv(club, "stadium") - 1)];

// --- sponsors ---------------------------------------------------------------------------
export function sponsorOffers(rng, club) {
  const m = 1 + club.division * 0.6;
  const names = [...D.SPONSORS];
  const pick = () => names.splice(Math.floor(rng.randf() * names.length), 1)[0];
  return [
    { name: pick(), kind: "Safe", perMatch: Math.round(300_000 * m), perWin: Math.round(100_000 * m), goalTarget: 0, goalBonus: 0 },
    { name: pick(), kind: "Balanced", perMatch: Math.round(180_000 * m), perWin: Math.round(300_000 * m), goalTarget: 30, goalBonus: Math.round(3_000_000 * m) },
    { name: pick(), kind: "Bold", perMatch: Math.round(80_000 * m), perWin: Math.round(500_000 * m), goalTarget: 45, goalBonus: Math.round(8_000_000 * m) },
  ];
}
export function chooseSponsor(club, i) {
  const o = club.sponsorOffers[i];
  if (!o) return "Offer not available";
  club.sponsor = { ...o, goals: 0 };
  club.sponsorOffers = [];
  return "";
}

// --- shop & items ---------------------------------------------------------------------------
export function buy(club, id, rng) {
  const item = D.SHOP.find(s => s.id === id);
  if (!item) return "Unknown item";
  if (item.price.credits && club.credits < item.price.credits) return "Not enough credits";
  if (item.price.stars && club.stars < item.price.stars) return "Not enough stars";
  club.credits -= item.price.credits || 0;
  club.stars -= item.price.stars || 0;
  if (id === "trainer") club.trainers.push(makeTrainer(rng, club, rng.int(2, 4)));
  else if (id === "stars") club.stars += 50;
  else club.items[id] = (club.items[id] || 0) + 1;
  return "";
}
export function useRecovery(club, pid) {
  const p = player(club, pid);
  if (!p) return "Player not found";
  if (!club.items.recovery) return "No Recovery Kits left";
  if (p.fitness >= 100) return `${p.name} is already fully fit`;
  club.items.recovery--;
  p.fitness = Math.min(100, p.fitness + 35);
  return "";
}
export function limitBreak(club, pid) {
  const p = player(club, pid);
  if (!p) return "Player not found";
  if (!club.items.limit) return "No Limit Break items";
  if (p.limitBreaks >= 3) return "This player already has 3 Limit Breaks";
  if (p.stars < 3) return "Limit Break needs a 3★ or better player";
  club.items.limit--;
  p.limitBreaks++;
  for (const k of ABILITIES) p.max[k] = Math.min(110, p.max[k] + 3);
  return "";
}

// --- after every match ---------------------------------------------------------------------
// Applies the user's result and everything that happens between matches. Returns a report for the UI.
export function settle(club, sim, fx, rng) {
  const res = sim.result();
  const homeMe = fx.home;
  const gf = homeMe ? res.home_goals : res.away_goals, ga = homeMe ? res.away_goals : res.home_goals;
  const won = res.winner === (homeMe ? "home" : "away"), lost = res.winner === (homeMe ? "away" : "home");
  const outcome = won ? "win" : lost ? "loss" : "draw";
  const rep = { fx, gf, ga, pens: res.pens && (homeMe ? res.pens : [res.pens[1], res.pens[0]]), outcome,
    creditsBefore: club.credits, supportersBefore: club.supporters, starsBefore: club.stars, lines: [], training: [], injuries: [], news: [], season: null };
  club.played++;
  const mult = 1 + club.division * 0.5 + (5 - club.division_level) * 0.1;

  // competition
  if (fx.type === "league") {
    apply(club.record, gf, ga);
    apply(club.rivals[fx.opponent], ga, gf);
    club.results[club.matchday - 1] = [gf, ga];
    for (const [h, a] of roundPairs(club.matchday)) {
      if (h === 0 || a === 0) continue;
      const H = club.rivals[h - 1], A = club.rivals[a - 1];
      const [gh, ga2] = quickScore(H.ts, A.ts, rng);
      apply(H, gh, ga2); apply(A, ga2, gh);
      aiScorers(club, H.name, H.ts, gh, rng); aiScorers(club, A.name, A.ts, ga2, rng);
    }
  } else {
    club.cup.results.push({ round: club.cup.round, opp: fx.name, gf, ga, pens: rep.pens || null });
    const prize = won ? CUP_PRIZE[club.cup.round] : 0;
    if (prize) { club.credits += prize; club.stars += 10; rep.lines.push(["Cup prize", prize]); }
    advanceCup(club, won ? club.name : fx.name, rng);
    if (club.cup.champion === club.name) {
      club.trophies.push({ name: "Floodlight Cup", season: club.season });
      club.items.limit++;
      inbox(club, "Cup winners!", "You lifted the Floodlight Cup. Bonus: a Limit Break item.");
    }
  }

  // player records (user side only)
  const mineHome = homeMe;
  for (const r of res.players.filter(r => r.home === mineHome)) {
    const p = player(club, r.id);
    if (!p) continue;
    p.apps++; p.mins += r.minutes; p.goals += r.goals; p.assists += r.assists;
    p.yellow += r.yellow; p.red += r.red; p.seasonYellow += r.yellow;
    p.ratingSum += r.rating; p.rated++;
    if (r.red) p.suspended = 2;               // includes this match; counts down below
    else if (r.yellow && p.seasonYellow % 5 === 0) p.suspended = 2;
    p.xp += r.minutes / 90 * Math.max(0, r.rating - 5);
    if (fx.type === "league" && (r.goals || r.assists)) addScorer(club, p.name, club.name, r.goals, r.assists, true);
  }
  for (const e of res.timeline) if (e.kind === "goal" && e.home !== mineHome && fx.type === "league") {
    addScorer(club, e.name, fx.name, 1, 0);
    if (e.assist_name) addScorer(club, e.assist_name, fx.name, 0, 1);
  }
  for (const id of club.lineup) { const p = player(club, id); if (p) p.starts++; }

  // fitness, injuries, suspensions, condition, natural growth
  const playedIds = new Set(res.players.filter(r => r.home === mineHome).map(r => r.id));
  const med = facilityLv(club, "medical");
  for (const p of club.players) {
    if (p.injury) p.injury--;
    if (p.suspended) p.suspended--;
    const r = res.players.find(x => x.id === p.id && x.home === mineHome);
    if (r) {
      p.fitness = clamp(Math.round(p.fitness - r.minutes / 90 * (24 - p.abilities.phy / 99 * 10)), 0, 100);
      if (rng.chance(0.015 + (p.fitness < 50 ? 0.04 : 0))) {
        p.injury = Math.max(1, rng.int(1, 4) - (med >= 3 ? 1 : 0));
        rep.injuries.push(`${p.name} (${p.injury} match${p.injury > 1 ? "es" : ""})`);
        inbox(club, "Injury", `${p.name} is injured and will miss ${p.injury} match${p.injury > 1 ? "es" : ""}.`);
      }
      if (won && rng.chance(0.5)) p.condition = Math.min(4, p.condition + 1);
      if (lost && rng.chance(0.5)) p.condition = Math.max(0, p.condition - 1);
    } else {
      p.fitness = Math.min(100, p.fitness + 18 + med * 4);
      if (rng.chance(0.15)) p.condition = clamp(p.condition + (rng.chance(0.5) ? 1 : -1), 0, 4);
    }
    while (p.xp >= 6) { // natural development from playing well
      p.xp -= 6;
      const keys = Object.keys(WEIGHTS[p.position]);
      const peakEnd = PEAK[p.growth][1];
      if (p.age <= peakEnd || rng.chance(0.4)) grow(p, [rng.pick(keys)], 1);
    }
    if (playedIds.has(p.id) && p.history.at(-1)?.season !== club.season) p.history.push({ season: club.season, ovr: overall(p) });
  }

  // training, facilities, academy, items
  rep.training = progressTraining(club, rng);
  for (const [k, st] of Object.entries(club.facilities))
    if (st.until === club.played) { inbox(club, "Construction complete", `${D.FACILITIES[k].name} reached level ${st.lv}.`); rep.news.push(`${D.FACILITIES[k].name} Lv ${st.lv} complete`); }
  if (med && club.played % (7 - med) === 0) { club.items.recovery++; rep.news.push("+1 Recovery Kit (Medical Centre)"); }
  const sc = facilityLv(club, "scouting");
  if (sc && club.played % (10 - sc) === 0) { club.items.free++; rep.news.push("+1 Free Contact (Scouting Agency)"); }
  const ac = facilityLv(club, "academy");
  if (ac && club.played % 6 === 0) {
    for (let i = 0; i < ac && club.youth.length < 2 + ac; i++) {
      const wonder = rng.chance(0.04 + ac * 0.01);
      const p = giveId(club, makePlayer(rng, rng.pick(E.POSITIONS), wonder ? 4 : rng.int(1, 3),
        { age: rng.int(15, 17), room: wonder ? 22 : rng.int(4, 14), edition: "Academy", season: club.season }));
      p.report = wonder ? "Exceptional talent. Could become a star." : p.max.atk + p.max.tec + p.max.def > 230 ? "Good potential." : "Squad player at best.";
      club.youth.push(p);
      rep.news.push(`Youth prospect: ${p.name}`);
    }
  }

  // money and supporters
  const matchPay = Math.round(REWARD[outcome] * mult);
  club.credits += matchPay;
  rep.lines.unshift([fx.type === "league" ? "Match reward" : "Cup match fee", matchPay]);
  if (fx.home) {
    const crowd = Math.round(Math.min(capacity(club), club.supporters * rng.range(0.7, 1.1) * (fx.type === "cup" ? 1.3 : 1)));
    const tickets = crowd * TICKET;
    club.credits += tickets;
    rep.crowd = crowd;
    rep.lines.push([`Tickets (${crowd.toLocaleString()} fans)`, tickets]);
  }
  if (club.sponsor) {
    const pay = Math.round((club.sponsor.perMatch + (won ? club.sponsor.perWin : 0)) * (1 + facilityLv(club, "office") * 0.1));
    club.credits += pay;
    club.sponsor.goals += gf;
    rep.lines.push([`Sponsor: ${club.sponsor.name}`, pay]);
  }
  if (won) club.stars += 2;
  club.supporters = Math.max(500, Math.round(club.supporters * (won ? 1.02 + facilityLv(club, "fanclub") * 0.02 : lost ? 0.99 : 1.005) + (won ? 50 : 0)));
  club.mgr.xp += won ? 30 : lost ? 5 : 15;
  club.mgr[won ? "w" : lost ? "l" : "d"]++;

  // records and events
  const R = club.records;
  if (won) { R.streak++; R.bestStreak = Math.max(R.bestStreak, R.streak); } else R.streak = 0;
  if (won && (!R.bigWin || gf - ga > R.bigWin.gf - R.bigWin.ga)) R.bigWin = { gf, ga, opp: fx.name, season: club.season };
  R.highestTS = Math.max(R.highestTS, strength(club).ts);
  club.event.goals += gf;
  for (const m of D.GOAL_EVENT) if (club.event.goals >= m.goals && !club.event.claimed.includes(m.goals)) {
    club.event.claimed.push(m.goals);
    for (const [k, n] of Object.entries(m.reward)) { if (k === "stars") club.stars += n; else club.items[k] = (club.items[k] || 0) + n; }
    inbox(club, "Goal Rush reward", `${m.goals} goals this season: ${m.label}.`);
    rep.news.push(`Goal Rush: ${m.label}`);
  }
  if (won && rng.chance(0.12)) {
    const t = makeTrainer(rng, club, rng.int(1, 3));
    club.trainers.push(t);
    inbox(club, "Coach finder", `Your staff found a ${t.stars}★ ${D.TRAINING[t.cat].name} trainer, ${t.name}.`);
    rep.news.push(`New trainer: ${t.name}`);
  }
  settleMarket(club, rng, rep.news);

  club.notice = "";
  if (fx.type === "league") {
    club.matchday++;
    if (club.matchday > ROUNDS) rep.season = endSeason(club, rng);
  }
  rep.creditsAfter = club.credits; rep.supportersAfter = club.supporters; rep.starsAfter = club.stars;
  return rep;
}

// --- end of season -----------------------------------------------------------------------
export function endSeason(club, rng) {
  const pos = leaguePosition(club), was = divisionName(club);
  let lad = ladder(club), step = 0;
  if (pos <= 3 && lad < LADDER_TOP) step = 1;
  else if (pos > TEAMS - 3 && lad > 0) step = -1;
  lad += step;
  club.division = Math.floor(lad / 5);
  club.division_level = 5 - lad % 5;
  const prize = Math.round((TEAMS + 1 - pos) * 500_000 * (1 + club.division * 0.5));
  club.credits += prize;
  club.stars += (TEAMS + 1 - pos) * 3;
  if (pos === 1) club.trophies.push({ name: `${was} title`, season: club.season });
  let sponsorBonus = 0;
  if (club.sponsor?.goalTarget && club.sponsor.goals >= club.sponsor.goalTarget) { sponsorBonus = club.sponsor.goalBonus; club.credits += sponsorBonus; }
  const top = Object.values(club.scorers).sort((a, b) => b.goals - a.goals)[0];
  const cupRes = club.cup.champion === club.name ? "Winners" : club.cup.alive ? "—" : CUP_ROUNDS[Math.min(2, club.cup.results.length - 1)] ?? "—";
  club.history.push({ season: club.season, division: was, pos, ...club.record, cup: cupRes, top: top ? `${top.name} (${top.goals})` : "—" });

  // aging, development, retirement
  const devs = [], retired = [];
  for (const p of [...club.players]) {
    const before = overall(p);
    p.age++;
    const [ps, pe] = PEAK[p.growth];
    const keys = Object.keys(WEIGHTS[p.position]);
    if (p.age < ps) grow(p, keys, rng.int(3, 6));
    else if (p.age <= pe) grow(p, keys, rng.int(0, 2));
    else {
      const drop = (p.age - pe) * rng.range(0.8, 1.6);
      for (const k of ABILITIES) {
        const physical = k === "spd" || k === "phy";
        p.abilities[k] = Math.max(40, Math.round(p.abilities[k] - drop * (physical ? 1.4 : 0.6)));
      }
    }
    p.seasonYellow = 0;
    const after = overall(p);
    if (after !== before) devs.push({ name: p.name, age: p.age, before, after });
    if (p.age >= 33 && (p.age >= 37 || rng.chance((p.age - 32) * 0.25)) && club.players.length > SQUAD_MIN) {
      club.players.splice(club.players.indexOf(p), 1);
      cancelTraining(club, p.id);
      retired.push(p.name);
      if (p.apps >= 40 || p.goals >= 30 || p.stars >= 6) {
        club.hof.push({ ...structuredClone(p), inducted: club.season, ovr: after });
        inbox(club, "Hall of Fame", `${p.name} retired and was inducted into the Hall of Fame.`);
      }
    }
  }
  for (const p of club.youth) p.age++;
  if (club.lineup.some(id => !player(club, id))) { club.lineup = club.lineup.map(id => player(club, id) ? id : -1); fillLineup(club); }

  let msg = `Season ${club.season} over: ${ordinal(pos)} in ${was}.`;
  if (step > 0) msg += ` Promoted to ${divisionName(club)}!`;
  if (step < 0) msg += ` Relegated to ${divisionName(club)}.`;
  msg += ` Prize ${money(prize)}.`;
  if (sponsorBonus) msg += ` Sponsor goal bonus ${money(sponsorBonus)}.`;
  if (retired.length) msg += ` Retired: ${retired.join(", ")}.`;
  club.notice = msg;
  inbox(club, `Season ${club.season} review`, msg);

  const summary = { pos, was, now: divisionName(club), step, prize, sponsorBonus, devs, retired, season: club.season };
  club.report = summary;
  club.season++;
  club.matchday = 1;
  club.record = newRecord();
  club.results = [];
  club.scorers = {};
  club.event = { goals: 0, claimed: [] };
  club.rivals = newRivals(rng, lad, club.name);
  club.cup = newCup(club, rng);
  club.sponsor = null;
  club.sponsorOffers = sponsorOffers(rng, club);
  club.agentOffer = [1, 2, 3].map(() => giveId(club, scoutedPlayer(rng, clamp(club.division + rng.int(2, 3), 2, 6), club)));
  return summary;
}
