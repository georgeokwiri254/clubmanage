import * as E from "./engine.js";
import * as A from "./art.js";

const SAVE_KEY = "floodlight.club";
const stage = document.getElementById("stage");
let club = load();

// ---------- save / load ----------
function load() {
  try {
    const c = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (c && c.version === E.SAVE_VERSION) return c;
  } catch { /* unreadable save: start a new club */ }
  const c = E.newClub(Date.now() >>> 0);
  localStorage.setItem(SAVE_KEY, JSON.stringify(c));
  return c;
}
const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(club));

// ---------- stage scaling ----------
function fitStage() {
  const s = Math.min(innerWidth / 1600, innerHeight / 740);
  stage.style.transform = `scale(${s}) translate(-50%, -50%)`;
}
addEventListener("resize", fitStage);
fitStage();

// ---------- helpers ----------
const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const PC = { gk: "var(--gk)", df: "var(--df)", mf: "var(--mf)", fw: "var(--fw)" };
const pc = pos => PC[E.posGroup(pos)];
const stars = n => "★".repeat(n);
const opponent = () => club.rivals[E.fixture(club.matchday).opponent];
const BACKDROP = `<div class="backdrop"><div class="sky"></div><div class="photo"></div><div class="stands"></div><div class="beam l"></div><div class="beam r"></div><div class="turf"></div><div class="vignette"></div></div>`;

function header(title, sub, { back = false, home = false } = {}) {
  return `<div class="hdr">
    ${back ? `<button class="iconbtn" data-go="home">${A.icon("back")}</button>` : A.crest(club.name, club.color, 54)}
    <div class="title"><b>${esc(title)}</b><span>${esc(sub)}</span></div>
    <div class="grow"></div>
    <div class="pill"><i style="background:var(--gold)">₵</i><span class="num">${E.money(club.credits)}</span><b class="plus">+</b></div>
    <div class="pill"><i style="background:var(--mg)">✦</i><span class="num">${club.stars}</span><b class="plus">+</b></div>
    ${home ? `<button class="iconbtn" data-go="home">${A.icon("home")}</button>` : `<button class="iconbtn" data-act="about">${A.icon("info")}</button>`}
  </div>`;
}

function show(html, bind) {
  stopMatch();
  stage.innerHTML = BACKDROP + `<div class="screen">${html}</div>`;
  stage.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  stage.querySelectorAll('[data-act="about"]').forEach(b => b.onclick = about);
  bind && bind();
}

function modal(inner, cls = "") {
  const m = h(`<div class="shade"><div class="panel sheet ${cls}">${inner}</div></div>`);
  stage.appendChild(m);
  return m;
}

function toast(msg) {
  const t = h(`<div class="toast">${esc(msg)}</div>`);
  stage.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

// ---------- router ----------
const SCREENS = { home, squad, league, schedule, players, match };
function go(name) { if (location.hash === "#" + name) route(); else location.hash = name; }
addEventListener("hashchange", route);
function route() { (SCREENS[location.hash.slice(1)] || home)(); }

// ---------- home ----------
function home() {
  const f = E.fixture(club.matchday), opp = opponent();
  const [hn, hc, an, ac] = f.home ? [club.name, club.color, opp.name, E.rivalColor(opp.name)] : [opp.name, E.rivalColor(opp.name), club.name, club.color];
  const ts = E.strength(club).ts, pos = E.leaguePosition(club);
  const next = [1, 2].map(i => club.matchday + i).filter(md => md <= E.ROUNDS).map(md => club.rivals[E.fixture(md).opponent].name);
  show(`${header(club.name, E.divisionName(club) + " · Season " + club.season)}
    <div class="panel matchcard">
      <div class="glowline"></div>
      <div class="head">League · Matchday ${club.matchday}</div>
      <div class="sub">${f.home ? "Home" : "Away"} · ${E.divisionName(club)}</div>
      <div class="versus">
        <div class="side">${A.crest(hn, hc, 96)}<b>${esc(hn)}</b></div>
        <div class="vs neon-mg">VS</div>
        <div class="side">${A.crest(an, ac, 96)}<b>${esc(an)}</b></div>
      </div>
      ${A.trophy()}
      <div class="tsmeter"><div class="label">Your TS</div><div class="big num">${ts}</div><div class="label" style="margin-top:8px">Rival ${opp.ts}</div></div>
      <div class="strip"><span class="label">${club.notice ? esc(club.notice) : `Record ${club.record.w}-${club.record.d}-${club.record.l} · ${club.record.pts} pts`}</span>
        <button class="btn mg" data-go="match">Kick off ▶</button></div>
    </div>
    <div class="panel sidecard" style="top:102px" data-go="league">
      <div class="label">Standings</div><div class="big num neon-cy">${E.ordinal(pos)}</div><div class="label">of ${E.TEAMS} · ${club.record.pts} pts</div>
      <div class="ico">${A.podium()}</div>
    </div>
    <div class="panel mg sidecard" style="top:275px" data-go="schedule">
      <div class="label">Schedule</div><div style="font-size:24px;font-weight:700;text-transform:uppercase;max-width:290px">${next.length ? "Then: " + esc(next[0]) : "Season finale"}</div><div class="label">${E.ROUNDS - club.matchday + 1} matches left</div>
      <div class="ico">${A.calendar()}</div>
    </div>
    <div class="tiles">
      <div class="tile" data-go="squad"><div class="art">${A.miniPitch()}</div><h3>Edit Team</h3><p>${club.formation} · TS ${ts}</p></div>
      <div class="tile" style="--tc:var(--ac)" data-go="players"><div class="art" style="padding:56px 40px 40px">${A.playerCards()}</div><h3>Players</h3><p>${club.players.length} in squad</p></div>
      <div class="tile" style="--tc:var(--gold)" data-go="league"><div class="art" style="padding:60px 60px 40px">${A.podium()}</div><h3>Standings</h3><p>${E.ordinal(pos)} place</p></div>
      <div class="tile" style="--tc:var(--mg)" data-go="schedule"><div class="art" style="padding:60px 60px 40px">${A.calendar()}</div><h3>Schedule</h3><p>Matchday ${club.matchday}/${E.ROUNDS}</p></div>
    </div>
    <div class="brand">FLOODLIGHT</div>`);
}

function about() {
  const m = modal(`<h2 class="neon-cy">Floodlight</h2>
    <p style="font-size:22px;margin:16px 0;color:var(--dim)">A football club manager. Pick your XI, play league matches in the live 2D engine, climb five tiers from Sunday League to Legends. Progress saves on this device.</p>
    <div class="actions"><button class="btn ghost" data-x="reset">New club</button><button class="btn" data-x="close">Close</button></div>`);
  m.querySelector('[data-x="close"]').onclick = () => m.remove();
  m.querySelector('[data-x="reset"]').onclick = () => {
    m.querySelector(".actions").innerHTML = `<span style="font-size:22px;margin-right:auto;color:var(--fw)">Delete this club and start again?</span><button class="btn ghost" data-x="no">Keep</button><button class="btn mg" data-x="yes">Delete</button>`;
    m.querySelector('[data-x="no"]').onclick = () => m.remove();
    m.querySelector('[data-x="yes"]').onclick = () => { localStorage.removeItem(SAVE_KEY); club = load(); m.remove(); home(); };
  };
}

// ---------- squad ----------
function chip(p, slotPos, style = "") {
  if (!p) return `<div class="chip" style="${style}"><div class="disc" style="--pc:#333"><div class="pos">${slotPos}</div></div><div class="nm">Empty</div></div>`;
  const pos = slotPos || p.position, r = E.ratingAt(p, pos);
  return `<div class="chip" data-id="${p.id}" style="${style}">
    <div class="disc" style="--pc:${pc(pos)}"><div class="pos">${pos}</div><div class="rt num">${r}</div></div>
    <div class="nm ${slotPos && slotPos !== p.position ? "off" : ""}">${esc(p.name)}</div>
    <div class="cond" style="width:${30 + p.condition * 11}px"></div></div>`;
}

function squad() {
  let sel = null;
  const draw = () => {
    const slots = E.FORMATIONS[club.formation], st = E.strength(club);
    show(`${header("Edit Team", club.formation + " · tap two players to swap", { back: true, home: true })}
      <div class="panel pitch">
        <svg class="lines" viewBox="0 0 1040 520" preserveAspectRatio="none" fill="none" stroke="rgba(0,240,255,.5)" stroke-width="2">
          <rect x="10" y="10" width="1020" height="500"/><line x1="520" y1="10" x2="520" y2="510"/><circle cx="520" cy="260" r="70"/>
          <rect x="10" y="140" width="130" height="240"/><rect x="900" y="140" width="130" height="240"/><rect x="10" y="205" width="45" height="110"/><rect x="985" y="205" width="45" height="110"/>
        </svg>
        ${slots.map(([pos, x, y], i) => chip(E.player(club, club.lineup[i]), pos, `left:${6 + x / 0.82 * 86}%;top:${9 + y * 82}%`)).join("")}
      </div>
      <div class="panel benchpanel"><div class="label">Reserves · ${E.bench(club).length}</div>
        <div class="grid">${E.bench(club).sort((a, b) => E.overall(b) - E.overall(a)).map(p => chip(p)).join("")}</div></div>
      <div class="bar">
        <div class="stat ts"><div class="label">Team Strength</div><div class="num">${st.ts}</div></div>
        <div class="stat"><div class="label">Attack</div><div class="num">${st.atk}</div></div>
        <div class="stat"><div class="label">Defence</div><div class="num">${st.def}</div></div>
        <div class="stat"><div class="label">Teamwork</div><div class="num">${st.twk}</div></div>
        <select id="form">${Object.keys(E.FORMATIONS).map(f => `<option ${f === club.formation ? "selected" : ""}>${f}</option>`).join("")}</select>
        <button class="btn ghost" id="auto">Auto</button>
        <button class="btn ac confirm" data-go="home">Confirm</button>
      </div>`, () => {
      stage.querySelectorAll(".chip[data-id]").forEach(c => c.onclick = () => {
        const id = +c.dataset.id;
        if (sel === id) { sel = null; playerCard(E.player(club, id)); return; }
        if (sel === null) { sel = id; c.classList.add("sel"); return; }
        if (club.lineup.includes(sel) || club.lineup.includes(id)) { E.swap(club, sel, id); save(); }
        sel = null; draw();
      });
      stage.querySelector("#form").onchange = e => { club.formation = e.target.value; save(); draw(); };
      stage.querySelector("#auto").onclick = () => { E.autoPick(club); save(); draw(); toast("Best XI picked"); };
    });
  };
  draw();
}

function playerCard(p) {
  const m = modal(`<div style="display:flex;gap:30px;align-items:center">
      <div class="disc" style="--pc:${pc(p.position)};width:120px;height:120px"><div class="pos" style="font-size:24px;top:12px">${p.position}</div><div class="rt num" style="font-size:40px;bottom:12px">${E.overall(p)}</div></div>
      <div><h2>${esc(p.name)}</h2><div class="stars" style="font-size:28px">${stars(p.badges)}</div>
      <div class="label" style="margin-top:6px">#${p.number} · ${p.nationality} · Age ${p.age} · ${p.height} cm · ${p.growth}</div></div>
      <div style="margin-left:auto;text-align:right"><div class="label">Career</div><div class="num" style="font-size:26px">${p.apps} apps · <span class="neon-ac">${p.goals}</span> g · ${p.assists} a</div></div>
    </div>
    <div style="margin-top:20px;columns:2;column-gap:50px">
      ${E.ABILITIES.map(k => `<div class="abar"><span>${E.ABILITY_NAMES[k]}</span><div class="track"><div class="fill" style="width:${p.abilities[k]}%"></div></div><span class="num">${p.abilities[k]}</span></div>`).join("")}
    </div>
    <div class="actions"><button class="btn">Close</button></div>`);
  m.querySelector(".btn").onclick = () => m.remove();
}

// ---------- players ----------
function players() {
  const list = [...club.players].sort((a, b) => E.overall(b) - E.overall(a));
  show(`${header("Players", club.players.length + " in squad", { back: true, home: true })}
    <div class="panel tbl"><div class="rows">
      <div class="prow trow h" style="cursor:default"><div>Pos</div><div>#</div><div class="n">Name</div><div>OVR</div><div>Age</div><div>Apps</div><div>Goals</div><div>XI</div></div>
      ${list.map(p => `<div class="prow" data-id="${p.id}"><div><span class="tag" style="--pc:${pc(p.position)}">${p.position}</span></div><div class="num">${p.number}</div>
        <div class="n">${esc(p.name)} <span class="stars" style="font-size:16px">${stars(p.badges)}</span></div><div class="num" style="color:var(--gold)">${E.overall(p)}</div>
        <div>${p.age}</div><div>${p.apps}</div><div>${p.goals}</div><div class="neon-cy">${club.lineup.includes(p.id) ? "●" : ""}</div></div>`).join("")}
    </div></div>`, () => {
    stage.querySelectorAll(".prow[data-id]").forEach(r => r.onclick = () => playerCard(E.player(club, +r.dataset.id)));
  });
}

// ---------- league ----------
function league() {
  const rows = E.table(club);
  show(`${header("Standings", E.divisionName(club) + " · Matchday " + Math.min(club.matchday, E.ROUNDS) + "/" + E.ROUNDS, { back: true, home: true })}
    <div class="panel tbl"><div class="rows">
      <div class="trow h"><div>#</div><div></div><div class="n">Club</div><div>Pts</div><div>P</div><div>W</div><div>D</div><div>L</div><div>F</div><div>A</div><div>GD</div></div>
      ${rows.map((r, i) => `<div class="trow ${r.me ? "me" : ""}">
        <div><div class="rank ${i < 3 ? "up" : i >= E.TEAMS - 3 ? "down" : ""} num">${i + 1}</div></div>
        <div>${A.crest(r.name, r.me ? club.color : E.rivalColor(r.name), 34)}</div>
        <div class="n">${esc(r.name)}</div><div class="num pts">${r.pts}</div><div>${r.p}</div><div>${r.w}</div><div>${r.d}</div><div>${r.l}</div><div>${r.gf}</div><div>${r.ga}</div><div>${r.gd > 0 ? "+" : ""}${r.gd}</div></div>`).join("")}
      <div class="label" style="margin-top:10px"><span class="neon-ac">■</span> Top 3 promoted &nbsp; <span style="color:var(--fw)">■</span> Bottom 3 relegated</div>
    </div></div>`);
}

// ---------- schedule ----------
function schedule() {
  let rows = "";
  for (let md = 1; md <= E.ROUNDS; md++) {
    const f = E.fixture(md), opp = club.rivals[f.opponent], r = club.results[md - 1];
    const res = r ? `<span class="res ${r[0] > r[1] ? "w" : r[0] < r[1] ? "l" : "d"} num">${r[0]} - ${r[1]}</span>` : md === club.matchday ? `<span class="neon-mg">NEXT</span>` : `<span style="color:var(--dim)">—</span>`;
    rows += `<div class="srow ${md === club.matchday ? "next" : ""}"><div class="num" style="padding-left:20px">MD ${md}</div><div class="label">${f.home ? "Home" : "Away"}</div>
      <div>${A.crest(opp.name, E.rivalColor(opp.name), 34)}</div><div style="font-weight:700;text-transform:uppercase">${esc(opp.name)} <span class="label">TS ${opp.ts}</span></div><div class="res">${res}</div></div>`;
  }
  show(`${header("Schedule", "Season " + club.season + " · " + E.divisionName(club), { back: true, home: true })}
    <div class="panel tbl"><div class="rows">${rows}</div></div>`);
}

// ---------- match ----------
let loop = null;
function stopMatch() { if (loop) cancelAnimationFrame(loop); loop = null; }

function match() {
  const sim = E.buildMatch(club, Date.now() >>> 0);
  const myHome = E.fixture(club.matchday).home;
  const mine = myHome ? sim.home : sim.away;
  const code = n => A.initials(n).padEnd(3, n.replace(/\s/g, "").toUpperCase()).slice(0, 3);
  const goalsOf = (side, id) => sim.timeline.filter(e => e.home === (side === sim.home) && e.id === id).length;
  const lineupCol = (side, cls) => `<div class="panel lineup ${cls}" id="lu-${cls}">
    <div class="who">${A.crest(side.name, side.color, 44)}<span>${esc(side.name)}</span></div>
    ${side.units.map(u => `<div class="lrow"><span class="tag" style="--pc:${pc(u.slot)}">${u.slot}</span><span class="num" style="color:var(--gold)">${u.number}</span>
      <span style="white-space:nowrap;overflow:hidden">${esc(u.name)}</span><span class="g">${"●".repeat(goalsOf(side, u.id))}</span></div>`).join("")}</div>`;

  show(`${lineupCol(sim.home, "l")}${lineupCol(sim.away, "r")}
    <div class="score"><div style="color:${sim.home.color}">${code(sim.home.name)}</div><div class="sc num" id="sc">0 - 0</div><div style="color:${sim.away.color}">${code(sim.away.name)}</div><div class="clock num" id="clk">00:00</div></div>
    <div class="pitchwrap"><canvas id="cv"></canvas></div>
    <div class="panel mbar">
      <button class="btn ghost" id="pause">Pause</button>
      <button class="btn ghost on" data-sp="1">1x</button><button class="btn ghost" data-sp="2">2x</button><button class="btn ghost" data-sp="4">4x</button>
      <button class="btn ghost" id="skip">Skip ▶▶</button>
      <div class="ticker" id="tick">Kick off</div>
    </div>`);

  const cv = stage.querySelector("#cv"), ctx = cv.getContext("2d");
  const W = 1040 * 2, H = 558 * 2;  // canvas backing size (2x for sharp lines)
  cv.width = W; cv.height = H;
  const pad = 40, sx = (W - pad * 2) / E.LENGTH, sy = (H - pad * 2) / E.WIDTH;
  const P = p => [pad + p.x * sx, pad + p.y * sy];
  let speed = 1, paused = false, acc = 0, last = performance.now(), prev = new Map(), bannerUntil = 0;

  const refreshLineups = () => {
    stage.querySelector("#lu-l").outerHTML = lineupCol(sim.home, "l");
    stage.querySelector("#lu-r").outerHTML = lineupCol(sim.away, "r");
  };
  const handle = ev => {
    const tick = stage.querySelector("#tick");
    if (ev.kind === "goal") {
      const side = ev.home ? sim.home : sim.away;
      tick.textContent = `${ev.minute}' Goal · ${ev.name}`;
      stage.querySelector(".lower3")?.remove();
      stage.querySelector(".screen").appendChild(h(`<div class="lower3"><div class="badge">${A.crest(side.name, side.color, 74)}</div>
        <div class="body"><div class="k">GOAL · ${ev.minute}'</div><div class="p"><span class="num" style="color:var(--gold)">${ev.number}</span> ${esc(ev.name)}</div>
        <div class="a">${ev.assist_name ? "Assist " + esc(ev.assist_name) + " · " : ""}${esc(side.name)}</div></div></div>`));
      bannerUntil = sim.t + 6;
      refreshLineups();
    } else if (ev.kind === "save") tick.textContent = `${sim.minute()}' Saved by ${ev.keeper}`;
    else if (ev.kind === "miss") tick.textContent = `${sim.minute()}' ${ev.name} shoots wide`;
    else if (ev.kind === "half_time") tick.textContent = "Half time";
    else if (ev.kind === "full_time") fullTime();
  };

  const stepSim = () => {
    prev = new Map([...sim.home.units, ...sim.away.units].map(u => [u, { ...u.pos }]));
    prev.set("ball", { ...sim.ball });
    sim.step();
    for (const ev of sim.events.splice(0)) handle(ev);
  };

  const draw = frac => {
    ctx.clearRect(0, 0, W, H);
    // turf stripes
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? "#06331c" : "#073d21"; ctx.fillRect(pad + i * (W - pad * 2) / 12, pad, (W - pad * 2) / 12 + 1, H - pad * 2); }
    const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * 0.7);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // neon lines
    ctx.save(); ctx.strokeStyle = "rgba(0,240,255,.85)"; ctx.lineWidth = 4; ctx.shadowColor = "#00f0ff"; ctx.shadowBlur = 14;
    const line = (pts) => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](...P(p))); ctx.stroke(); };
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    line([{ x: E.LENGTH / 2, y: 0 }, { x: E.LENGTH / 2, y: E.WIDTH }]);
    ctx.beginPath(); ctx.ellipse(...P({ x: E.LENGTH / 2, y: E.WIDTH / 2 }), 9.15 * sx, 9.15 * sy, 0, 0, Math.PI * 2); ctx.stroke();
    for (const x0 of [0, E.LENGTH]) {
      const d = x0 ? -1 : 1;
      line([{ x: x0, y: 13.84 }, { x: x0 + d * 16.5, y: 13.84 }, { x: x0 + d * 16.5, y: 54.16 }, { x: x0, y: 54.16 }]);
      line([{ x: x0, y: 24.84 }, { x: x0 + d * 5.5, y: 24.84 }, { x: x0 + d * 5.5, y: 43.16 }, { x: x0, y: 43.16 }]);
      ctx.strokeStyle = "rgba(255,43,214,.95)"; ctx.shadowColor = "#ff2bd6";
      line([{ x: x0, y: 30.34 }, { x: x0 - d * 1.5, y: 30.34 }, { x: x0 - d * 1.5, y: 37.66 }, { x: x0, y: 37.66 }]);
      ctx.strokeStyle = "rgba(0,240,255,.85)"; ctx.shadowColor = "#00f0ff";
    }
    ctx.restore();
    // players
    const r = 1.75 * sx;
    for (const side of [sim.home, sim.away]) for (const u of side.units) {
      const a = prev.get(u) || u.pos, p = { x: a.x + (u.pos.x - a.x) * frac, y: a.y + (u.pos.y - a.y) * frac };
      const [x, y] = P(p);
      ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(x + 6, y + 10, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.shadowColor = side.color; ctx.shadowBlur = u === sim.owner ? 34 : 16;
      const grd = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 2, x, y, r);
      grd.addColorStop(0, "#fff"); grd.addColorStop(0.35, side.color); grd.addColorStop(1, "#000");
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = u === sim.owner ? 5 : 3; ctx.strokeStyle = u === sim.owner ? "#fff" : u === side.keeper ? "#000" : "rgba(255,255,255,.6)"; ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#000"; ctx.font = `900 ${Math.round(r * 0.9)}px Orbitron, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(u.number, x, y + 1);
    }
    // ball
    const b0 = prev.get("ball") || sim.ball, b = P({ x: b0.x + (sim.ball.x - b0.x) * frac, y: b0.y + (sim.ball.y - b0.y) * frac });
    ctx.save(); ctx.shadowColor = "#b6ff00"; ctx.shadowBlur = 22; ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(b[0], b[1], 0.55 * sx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    // hud
    stage.querySelector("#sc").textContent = `${sim.home.goals} - ${sim.away.goals}`;
    const secs = Math.min(5400, Math.floor(sim.t / E.MATCH_SECONDS * 5400));
    stage.querySelector("#clk").textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
    if (bannerUntil && sim.t > bannerUntil) { stage.querySelector(".lower3")?.remove(); bannerUntil = 0; }
  };

  const frame = now => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!paused && !sim.finished) {
      acc += dt * speed;
      while (acc >= E.DT && !sim.finished) { stepSim(); acc -= E.DT; }
    }
    if (!stage.querySelector("#cv")) return;
    draw(sim.finished ? 1 : Math.min(1, acc / E.DT));
    if (!sim.finished) loop = requestAnimationFrame(frame);
  };
  loop = requestAnimationFrame(frame);

  stage.querySelector("#pause").onclick = e => { paused = !paused; e.target.textContent = paused ? "Play" : "Pause"; };
  stage.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => {
    speed = +b.dataset.sp; stage.querySelectorAll("[data-sp]").forEach(x => x.classList.toggle("on", x === b));
  });
  stage.querySelector("#skip").onclick = () => { while (!sim.finished) stepSim(); };

  function fullTime() {
    stopMatch();
    const res = sim.result();
    const credits = club.credits;
    const earned = E.playMatchday(club, res, new E.Rng(Date.now() >>> 0));
    save();
    refreshLineups();
    draw(1);
    stage.querySelector(".lower3")?.remove();
    const hs = sim.home.stats, as = sim.away.stats, tot = hs.possession + as.possession || 1;
    const rows = [["Possession", Math.round(hs.possession / tot * 100), Math.round(as.possession / tot * 100), "%"],
      ["Shots", hs.shots, as.shots], ["On target", hs.on_target, as.on_target], ["Passes", hs.passes, as.passes],
      ["Pass %", Math.round(hs.passes_ok / Math.max(1, hs.passes) * 100), Math.round(as.passes_ok / Math.max(1, as.passes) * 100), "%"],
      ["Tackles", hs.tackles, as.tackles], ["Saves", hs.saves, as.saves], ["Corners", hs.corners, as.corners]];
    const m = modal(`<h2 class="neon-cy" style="text-align:center">Full Time</h2>
      <div class="bigres">${A.crest(sim.home.name, sim.home.color, 70)}<span class="num">${sim.home.goals} - ${sim.away.goals}</span>${A.crest(sim.away.name, sim.away.color, 70)}</div>
      ${rows.map(([l, a, b, u = ""]) => { const mx = Math.max(a, b, 1); return `<div class="statrow" style="--hc:${sim.home.color};--ac2:${sim.away.color}">
        <div class="v num">${a}${u}</div><div class="bh"><i style="width:${a / mx * 100}%"></i></div><div class="lbl">${l}</div><div class="ba"><i style="width:${b / mx * 100}%"></i></div><div class="v num">${b}${u}</div></div>`; }).join("")}
      <div class="actions"><button class="btn">Proceed</button></div>`);
    m.querySelector(".btn").onclick = () => {
      m.remove();
      const gf = mine.goals, ga = (mine === sim.home ? sim.away : sim.home).goals;
      const [word, cls] = gf > ga ? ["Win", "neon-ac"] : gf === ga ? ["Draw", "neon-cy"] : ["Loss", "neon-mg"];
      const r = modal(`<div class="reward"><div class="label">Match Reward</div><div class="outcome ${cls}">${word}</div>
        <div class="earn num">+${E.money(earned)}</div>
        <div class="label" style="margin-top:10px">Credits ${E.money(credits)} ▶ ${E.money(club.credits)}</div>
        ${club.notice ? `<p style="font-size:24px;margin-top:18px" class="neon-ac">${esc(club.notice)}</p>` : ""}</div>
        <div class="actions"><button class="btn mg">Next</button></div>`);
      r.querySelector(".btn").onclick = () => go("league");
    };
  }
}

route();

if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js");
