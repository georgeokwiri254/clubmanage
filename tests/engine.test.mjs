// Run: node tests/engine.test.mjs
import * as E from "../js/engine.js";

let checks = 0, failed = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failed++; console.log("FAIL", msg); } };

// club
const c = E.newClub(42);
ok(c.players.length === 22, "22 players");
ok(new Set(c.players.map(p => p.number)).size === 22, "unique shirt numbers");
ok(c.lineup.length === 11 && !c.lineup.includes(-1), "full XI");
ok(c.rivals.length === 9, "9 rivals");
const ts = E.strength(c).ts;
ok(ts > 500 && ts < 900, "team strength in range " + ts);
const allEighty = { position: "CB", abilities: Object.fromEntries(E.ABILITIES.map(k => [k, 80])) };
ok(E.teamStrength(Array(11).fill([allEighty, "CB"])).ts === 800, "all-80 XI = 800");

// fixtures: every rival met once home and once away
const seen = {};
for (let md = 1; md <= E.ROUNDS; md++) {
  const f = E.fixture(md);
  seen[f.opponent + (f.home ? "h" : "a")] = true;
  ok(E.roundPairs(md).flat().sort((a, b) => a - b).join() === "0,1,2,3,4,5,6,7,8,9", "round " + md + " uses every team");
}
ok(Object.keys(seen).length === 18, "each rival home and away");

// rival XI hits its target strength
const xi = E.rivalXI("Harbor City", 650);
ok(Math.abs(E.teamStrength(xi.map(p => [p, p.position])).ts - 650) <= 15, "rival XI near target");

// match determinism and sanity
const play = seed => { const m = E.buildMatch(E.newClub(7), seed); while (!m.finished) m.step(); return m; };
const m1 = play(3), m2 = play(3);
ok(JSON.stringify(m1.result()) === JSON.stringify(m2.result()), "deterministic");
ok(m1.minute() === 90, "full 90 minutes");
let goals = 0;
for (let s = 0; s < 20; s++) { const m = play(100 + s); goals += m.home.goals + m.away.goals;
  ok(m.home.stats.on_target <= m.home.stats.shots, "on target <= shots"); }
ok(goals / 20 > 1 && goals / 20 < 5, "goals per match " + goals / 20);

// a whole season promotes or relegates and pays out
const club = E.newClub(9);
const rng = new E.Rng(1);
const credits = club.credits;
for (let md = 1; md <= E.ROUNDS; md++) {
  const home = E.fixture(md).home;
  E.playMatchday(club, { home_goals: home ? 3 : 0, away_goals: home ? 0 : 3, timeline: [] }, rng);
}
ok(club.season === 2 && club.matchday === 1, "season rolled over");
ok(club.division_level === 4, "promoted after winning every game");
ok(club.credits > credits, "paid");

console.log(failed ? `${failed}/${checks} FAILED` : `ALL PASSED (${checks} checks)`);
process.exit(failed ? 1 : 0);
