// Run: node tests/engine.test.mjs
import * as E from "../js/club.js";

let checks = 0, failed = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failed++; console.log("FAIL", msg); } };
const playOut = (club, seed) => {
  E.preMatch(club);
  const { sim, fx } = E.buildMatch(club, seed);
  while (!sim.finished) sim.step();
  return { sim, fx };
};

// --- club ---
const c = E.newClub(42);
ok(c.players.length === 22, "22 players");
ok(new Set(c.players.map(p => p.number)).size === 22, "unique shirt numbers");
ok(new Set(c.players.map(p => p.id)).size === 22, "unique ids");
ok(c.lineup.length === 11 && !c.lineup.includes(-1), "full XI");
ok(c.rivals.length === 9, "9 rivals");
ok(c.players.some(p => p.age <= 20) && c.players.some(p => p.age >= 29), "mix of young and experienced");
ok(c.players.every(p => E.ABILITIES.every(k => p.max[k] >= p.abilities[k])), "limits never below abilities");
const ts = E.strength(c).ts;
ok(ts > 450 && ts < 900, "team strength in range " + ts);
const allEighty = { position: "CB", abilities: Object.fromEntries(E.ABILITIES.map(k => [k, 80])) };
ok(E.teamStrength(Array(11).fill([allEighty, "CB"])).ts === 800, "all-80 XI = 800");
ok(Object.values(E.FORMATIONS).every(f => f.length === 11 && f[0][0] === "GK"), "every formation has 11 slots with a GK first");

// --- fixtures ---
const seen = {};
for (let md = 1; md <= E.ROUNDS; md++) {
  const f = E.fixture(md);
  seen[f.opponent + (f.home ? "h" : "a")] = true;
  ok(E.roundPairs(md).flat().sort((a, b) => a - b).join() === "0,1,2,3,4,5,6,7,8,9", "round " + md + " uses every team");
}
ok(Object.keys(seen).length === 18, "each rival home and away");
const sq = E.rivalSquad("Harbor City", 650);
ok(Math.abs(E.teamStrength(sq.xi.map(p => [p, p.position])).ts - 650) <= 15, "rival XI near target strength");
ok(sq.bench.length === 5, "rival has 5 substitutes");

// --- match ---
const m1 = playOut(E.newClub(7), 3).sim, m2 = playOut(E.newClub(7), 3).sim;
ok(JSON.stringify(m1.result()) === JSON.stringify(m2.result()), "deterministic");
ok(m1.minute() === 90, "full 90 minutes");
let goals = 0, cards = 0, upsets = 0;
for (let s = 0; s < 30; s++) {
  const { sim } = playOut(E.newClub(7), 100 + s);
  goals += sim.home.goals + sim.away.goals;
  cards += sim.home.stats.yellow + sim.away.stats.yellow;
  ok(sim.home.stats.on_target <= sim.home.stats.shots, "on target <= shots");
  ok(sim.home.units.length >= 7 && sim.away.units.length >= 7, "at least 7 players stay on");
  ok(sim.result().players.every(p => p.rating >= 3 && p.rating <= 10), "ratings in range");
}
ok(goals / 30 > 1 && goals / 30 < 5, "goals per match " + (goals / 30).toFixed(2));
ok(cards > 0, "fouls produce cards (" + cards + ")");

// substitutions: legal and illegal
{
  const club = E.newClub(11);
  const { sim, fx } = E.buildMatch(club, 5);
  const me = fx.home ? sim.home : sim.away;
  const onPitch = me.units[5], sub = me.bench[1];
  ok(sim.substitute(me, onPitch, sub) === "", "legal substitution");
  ok(me.units.some(u => u.id === sub.id) && !me.units.includes(onPitch), "sub is on, player is off");
  ok(sim.substitute(me, me.units[4], sub) !== "", "cannot bring on the same player twice");
  ok(sim.substitute(me, onPitch, me.bench[0]) !== "", "cannot take off a player who already left");
  for (let i = 0; i < 4; i++) sim.substitute(me, me.units[1 + i], me.bench[0]);
  ok(me.subsUsed === 5 && sim.substitute(me, me.units[6], me.bench[0] || sub) !== "", "max 5 substitutions");
  while (!sim.finished) sim.step();
  ok(sim.result().players.filter(p => p.home === fx.home).length === 16, "16 players recorded for the side");
}

// shootout always decides a knockout match
{
  const club = E.newClub(12);
  let shootouts = 0;
  for (let s = 0; s < 40; s++) {
    const { sim } = E.buildMatch(club, 900 + s);
    sim.knockout = true;
    while (!sim.finished) sim.step();
    const r = sim.result();
    ok(r.winner !== "draw", "knockout has a winner");
    if (r.pens) { shootouts++; ok(r.pens[0] !== r.pens[1], "shootout not level"); }
  }
  ok(shootouts > 0, "some knockout matches go to penalties (" + shootouts + ")");
}

// tactics change behaviour, not hidden odds
{
  const shots = m => { let s = 0; for (let i = 0; i < 15; i++) { const club = E.newClub(21); club.tactics.mentality = m;
    const { sim, fx } = E.buildMatch(club, 300 + i); while (!sim.finished) sim.step(); s += (fx.home ? sim.home : sim.away).stats.shots; } return s; };
  const att = shots(2), def = shots(-2);
  ok(att > def, `attacking mentality shoots more (${att} vs ${def})`);
}

// --- season, money, promotion ---
{
  const club = E.newClub(9);
  const rng = new E.Rng(1);
  const credits = club.credits;
  let seasons = 0;
  for (let i = 0; i < 40 && club.season === 1; i++) {
    const { sim, fx } = E.buildMatch(club, i + 1);
    while (!sim.finished) sim.step();
    // force wins to test promotion: overwrite goals in favour of the user
    if (fx.home) { sim.home.goals = 3; sim.away.goals = 0; } else { sim.home.goals = 0; sim.away.goals = 3; }
    E.settle(club, sim, fx, rng);
    seasons = club.season;
  }
  ok(seasons === 2 && club.matchday === 1, "season rolled over");
  ok(club.division_level === 4, "promoted after winning every game");
  ok(club.credits > credits, "paid");
  ok(club.history.length === 1 && club.history[0].pos === 1, "season history recorded");
  ok(club.trophies.some(t => t.name.includes("title")), "league title trophy");
  ok(club.trophies.some(t => t.name === "Floodlight Cup"), "won the cup by winning every round");
  ok(club.report && Array.isArray(club.report.devs), "development report");
  ok(club.players.every(p => p.age >= 16), "players aged");
}

// relegation from the bottom is impossible
{
  const club = E.newClub(3), rng = new E.Rng(2);
  for (const r of club.rivals) r.pts = 10;
  club.matchday = E.ROUNDS + 1;
  E.endSeason(club, rng);
  ok(club.division === 0 && club.division_level === 5, "bottom division cannot drop");
}

// --- training ---
{
  const club = E.newClub(5), rng = new E.Rng(5);
  const p = club.players.find(x => x.position === "CF");
  const t = club.trainers[0];
  for (const k of E.ABILITIES) p.max[k] = 99;
  const before = { ...p.abilities };
  ok(E.startTraining(club, p.id, t.id, t.cat) === "", "training starts");
  ok(E.startTraining(club, p.id, club.trainers[1].id, "speed") !== "", "one programme per player");
  club.facilities.training.lv = 1;
  ok(E.startTraining(club, club.players[3].id, club.trainers[1].id, "speed") !== "", "slot limit enforced");
  const need = club.programs[0].need;
  for (let i = 0; i < need; i++) { const { sim, fx } = playOut(club, 50 + i); E.settle(club, sim, fx, rng); }
  ok(club.programs.length === 0, "programme completed after its matches");
  const keys = E.D.TRAINING[t.cat].keys;
  ok(keys.some(k => p.abilities[k] > before[k]), "training raised the trained abilities");
  ok(E.ABILITIES.every(k => p.abilities[k] <= p.max[k]), "growth stays within limits");
}

// --- scouting ---
{
  const club = E.newClub(8), rng = new E.Rng(8);
  for (const tier of Object.keys(E.D.SCOUTS)) {
    const odds = E.scoutOdds(club, tier);
    ok(Math.abs(Object.values(odds).reduce((a, b) => a + b, 0) - 1) < 1e-9, tier + " odds sum to 1");
  }
  const free = club.items.free;
  const r = E.scout(club, "free", rng, 1);
  ok(r.players?.length === 1 && club.items.free === free - 1, "free contact used");
  club.items.free = 0;
  ok(E.scout(club, "free", rng, 1).error, "no free contact left -> error");
  club.stars = 1000;
  const counts = {};
  for (let i = 0; i < 300; i++) { const s = E.scout(club, "gold", rng, 1); if (s.players) counts[s.players[0].stars] = (counts[s.players[0].stars] || 0) + 1;
    club.scoutList.length = 0; }
  ok(Object.keys(counts).every(s => s >= 4), "gold contact never gives below 4★");
  ok((counts[4] || 0) > (counts[7] || 0), "rarer stars come up less often");
  club.stars = 1000;
  const sl = E.scout(club, "legend", rng, 1).players[0];
  ok(sl.edition === "Legend", "legend scout gives a legend");
  const n = club.players.length;
  ok(E.promote(club, sl.id) === "" && club.players.length === n + 1, "promote to squad");
}

// --- market: fund reservation and refunds ---
{
  const club = E.newClub(14), rng = new E.Rng(14);
  const lot = club.market[0], start = club.credits;
  ok(E.bid(club, lot.lot, lot.start - 1000) !== "", "bid below minimum rejected");
  ok(E.bid(club, lot.lot, lot.start) === "" && club.credits === start - lot.start, "bid reserves funds");
  ok(E.bid(club, lot.lot, E.minBid(lot)) === "" && club.credits === start - lot.mine, "raising reserves only the difference");
  for (let i = 0; i < 4; i++) { const { sim, fx } = playOut(club, 70 + i); E.settle(club, sim, fx, rng); }
  const won = club.scoutList.some(p => p.id === lot.player.id);
  ok(!club.market.includes(lot), "auction closed by its deadline");
  ok(won || club.inbox.some(m => m.title === "Outbid"), "either won the player or was refunded");
}

// --- hometown ---
{
  const club = E.newClub(15), rng = new E.Rng(15);
  club.credits = 1e9;
  const lv = club.facilities.medical.lv;
  ok(E.upgrade(club, "training") !== "", "training above stadium level + 1 is blocked");
  ok(E.upgrade(club, "medical") === "", "upgrade starts");
  ok(E.upgrade(club, "medical") !== "", "cannot upgrade while building");
  ok(E.facilityLv(club, "medical") === lv, "old level applies during construction");
  for (let i = 0; i < 3; i++) { const { sim, fx } = playOut(club, 80 + i); E.settle(club, sim, fx, rng); }
  ok(E.facilityLv(club, "medical") === lv + 1, "construction completes");
  ok(E.upgrade(club, "stadium") === "" && club.credits < 1e9, "stadium upgrade charged");
}

// --- aging & retirement ---
{
  const club = E.newClub(16), rng = new E.Rng(16);
  const vet = club.players[5];
  vet.age = 36; vet.growth = "early";
  const ovr = E.overall(vet);
  const kid = club.players[0];
  club.matchday = E.ROUNDS + 1;
  E.endSeason(club, rng);
  ok(!club.players.includes(vet) || E.overall(vet) < ovr, "veteran declines or retires");
  ok(club.players.length >= E.SQUAD_MIN, "squad never below minimum");
  ok(kid.age >= 18, "everyone ages");
}

// --- save migration from v1 ---
{
  const old = { version: 1, name: "Old FC", color: "#00f0ff", credits: 1, stars: 1, division: 0, division_level: 5, season: 1,
    matchday: 3, formation: "4-4-2", lineup: [], rivals: E.newClub(1).rivals, record: E.newRecord(), results: [], notice: "",
    players: E.newClub(2).players.map(p => { const q = { ...p, badges: p.stars }; delete q.stars; delete q.max; return q; }) };
  const m = E.migrate(structuredClone(old));
  ok(m && m.version === E.SAVE_VERSION && m.matchday === 3, "v1 save migrates and keeps progress");
  ok(m.players.every(p => p.stars >= 1 && p.max && p.fitness === 100), "players get new fields");
  ok(E.migrate({ version: 99 }) === null, "unknown version rejected");
}

console.log(failed ? `${failed}/${checks} FAILED` : `ALL PASSED (${checks} checks)`);
process.exit(failed ? 1 : 0);
