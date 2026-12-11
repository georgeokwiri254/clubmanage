import * as E from "./club.js";
import * as A from "./art.js";
import * as SC from "./screens.js";
import { S, stage, load, save, fitStage, show, modal, toast, act, go, route, esc, header, tag, pc, crestOf, h, status,
  fitBar, condArrow } from "./ui.js";

addEventListener("resize", fitStage);
fitStage();
addEventListener("hashchange", route);
const C = () => S.club;

// ---------- club creation ----------
const COLORS = ["#00f0ff", "#ff2bd6", "#b6ff00", "#ffd84a", "#ff7a00", "#9d5cff"];
function create() {
  let color = COLORS[0];
  show(`<div class="panel create">
      <h1 class="neon-cy">FLOODLIGHT</h1><div class="label">Found your club</div>
      <label>Club name<input id="cn" maxlength="22" value="Floodlight FC"></label>
      <label>Manager name<input id="mn" maxlength="22" value="Coach"></label>
      <div class="label">Club colour</div>
      <div class="swatches">${COLORS.map((c, i) => `<button class="sw ${i ? "" : "on"}" data-c="${c}" style="background:${c};box-shadow:0 0 14px ${c}"></button>`).join("")}</div>
      <div id="prev">${A.crest("Floodlight FC", color, 90)}</div>
      <button class="btn mg" id="go">Found club ▶</button>
      <p class="label">You start in Amateur 5 with 22 players, 3 trainers, scout contacts and 8M credits.</p>
    </div>`, () => {
    const prev = () => document.querySelector("#prev").innerHTML = A.crest(document.querySelector("#cn").value || "FC", color, 90);
    document.querySelector("#cn").oninput = prev;
    document.querySelectorAll(".sw").forEach(b => b.onclick = () => {
      color = b.dataset.c; document.querySelectorAll(".sw").forEach(x => x.classList.toggle("on", x === b)); prev();
    });
    document.querySelector("#go").onclick = () => {
      const name = document.querySelector("#cn").value.trim() || "Floodlight FC";
      const manager = document.querySelector("#mn").value.trim() || "Coach";
      S.club = E.newClub(Date.now() >>> 0, { name, manager, color });
      save();
      location.hash = "home";
      home();
    };
  });
}

// ---------- home ----------
const TILES = [
  ["squad", "Edit Team", () => A.miniPitch(), "var(--cy)", c => `${c.formation} · TS ${E.strength(c).ts}`],
  ["players", "Players", () => A.playerCards(), "var(--ac)", c => `${c.players.length} in squad`],
  ["training", "Training", () => A.cones(), "var(--ac)", c => `${c.programs.length}/${E.trainingSlots(c)} slots`],
  ["scout", "Scout", () => A.scoutCard(), "var(--gold)", c => `${c.items.free + c.items.standard + c.items.gold} contacts`],
  ["market", "Market", () => A.gavel(), "var(--gold)", c => `${c.market.length} auctions`],
  ["hometown", "My Hometown", null, "var(--cy)", c => `${c.supporters.toLocaleString()} fans`],
  ["youth", "Youth Academy", () => A.sprout(), "var(--mf)", c => E.facilityLv(c, "academy") ? `${c.youth.length} prospects` : "Not built"],
  ["cup", "Cup", () => A.bracket(), "var(--mg)", c => c.cup.champion ? `Won by ${c.cup.champion}` : c.cup.alive ? E.CUP_ROUNDS[c.cup.round] : "Knocked out"],
  ["league", "Standings", () => A.podium(), "var(--gold)", c => `${E.ordinal(E.leaguePosition(c))} place`],
  ["schedule", "Schedule", () => A.calendar(), "var(--mg)", c => `Matchday ${c.matchday}/${E.ROUNDS}`],
  ["rankings", "Rankings", () => A.bars(), "var(--cy)", () => "Goals & assists"],
  ["records", "Club Records", () => A.medal(), "var(--gold)", c => `${c.trophies.length} trophies`],
  ["events", "Events", () => A.burst(), "var(--mg)", c => `Goal Rush ${c.event.goals}`],
  ["shop", "Shop", () => A.bag(), "var(--ac)", () => "Contacts, kits, trainers"],
];

function home() {
  const c = C(), fx = E.nextFixture(c);
  const [hn, an] = fx.home ? [c.name, fx.name] : [fx.name, c.name];
  const st = E.strength(c), pos = E.leaguePosition(c);
  const unfit = c.players.filter(p => c.lineup.includes(p.id) && (!E.available(p) || p.fitness < 60)).length;
  const town = Object.entries(E.D.FACILITIES).map(([key, f]) => ({ key, name: f.name, lv: c.facilities[key].lv, building: E.building(c, key) }));
  const alerts = [
    !c.sponsor && c.sponsorOffers.length && `<button class="alert" data-a="sponsor">✦ Choose a sponsor</button>`,
    c.agentOffer.length && `<button class="alert" data-a="agent">★ Agent offer: pick 1 of 3 players</button>`,
    c.report && `<button class="alert" data-a="report">▲ Development report</button>`,
    unfit && `<button class="alert bad" data-go="squad">⚠ ${unfit} starter${unfit > 1 ? "s" : ""} unfit or unavailable</button>`,
  ].filter(Boolean).join("");
  show(`${header(c.name, `${E.divisionName(c)} · Season ${c.season} · Manager Lv ${E.managerLevel(c.mgr.xp)}`)}
    <div class="panel matchcard">
      <div class="glowline"></div>
      <div class="head">${fx.label}</div>
      <div class="sub">${fx.type === "cup" ? (fx.home ? "Home" : "Neutral") : fx.home ? "Home" : "Away"} · ${E.divisionName(c)}</div>
      <div class="versus">
        <div class="side">${crestOf(hn, 96)}<b>${esc(hn)}</b></div>
        <div class="vs neon-mg">VS</div>
        <div class="side">${crestOf(an, 96)}<b>${esc(an)}</b></div>
      </div>
      ${A.trophy()}
      <div class="tsmeter"><div class="label">Your TS</div><div class="big num">${st.ts}</div><div class="label" style="margin-top:8px">Rival ${fx.ts}</div></div>
      <div class="strip">${alerts ? `<div class="alerts">${alerts}</div>` : `<span class="label">${c.notice ? esc(c.notice) : `Record ${c.record.w}-${c.record.d}-${c.record.l} · ${c.record.pts} pts`}</span>`}
        <button class="btn mg" id="kick">Kick off ▶</button></div>
    </div>
    <div class="panel sidecard" style="top:102px" data-go="league">
      <div class="label">Standings</div><div class="big num neon-cy">${E.ordinal(pos)}</div><div class="label">of ${E.TEAMS} · ${c.record.pts} pts</div>
      <div class="ico">${A.podium()}</div>
    </div>
    <div class="panel mg sidecard" style="top:275px" data-go="hometown">
      <div class="label">My Hometown</div><div style="font-size:24px;font-weight:700;text-transform:uppercase">${E.D.STADIUM_NAMES[Math.max(0, E.facilityLv(c, "stadium") - 1)]}</div>
      <div class="label">${c.supporters.toLocaleString()} supporters · ${E.capacity(c).toLocaleString()} seats</div>
    </div>
    <div class="tiles">${TILES.map(([g, title, art, col, sub]) => `<div class="tile" style="--tc:${col}" data-go="${g}">
      <div class="art ${g === "squad" ? "" : "pad"} ${g === "hometown" ? "townart" : ""}">${art ? art() : A.town(town)}</div><h3>${title}</h3><p>${sub(c)}</p></div>`).join("")}</div>
    <div class="brand">FLOODLIGHT</div>`, () => {
    document.querySelector("#kick").onclick = kickOff;
    const on = (a, fn) => { const b = document.querySelector(`[data-a="${a}"]`); if (b) b.onclick = fn; };
    on("sponsor", () => SC.sponsorPick(home));
    on("agent", agentPick);
    on("report", devReport);
  });
}

function kickOff() {
  const c = C();
  const notes = E.preMatch(c);
  if (c.lineup.includes(-1)) return toast("Not enough fit players for a full XI", true);
  save();
  if (notes.length) toast("Changes: " + notes.join("; "));
  go("match");
}

function agentPick() {
  const c = C();
  const m = modal(`<h2>Agent Offer</h2><p class="label">Pick one player. They join your scouting list for free.</p>
    <div class="reveal">${c.agentOffer.map(p => `<div class="scard" style="--rc:var(--gold)" data-p="${p.id}">
      <div class="sc-stars stars">${"★".repeat(p.stars)}</div><div class="sc-face">${A.crest(p.name, "#ffd84a", 64)}</div>
      <div class="sc-name">${esc(p.name)}</div><div class="sc-line">${p.age} · ${tag(p.position)} · <b class="num">${E.overall(p)}</b></div>
      <div class="sc-line label">${esc(p.edition)} · ${esc(p.style)}</div><button class="btn ac sm">Sign</button></div>`).join("")}</div>
    <div class="actions"><button class="btn ghost" data-close>Later</button></div>`, "wide");
  m.querySelectorAll("[data-p]").forEach(b => b.onclick = () => act(() => E.pickAgentOffer(c, +b.dataset.p), "Signed to your scouting list", () => { m.close(); home(); }));
}

function devReport() {
  const c = C(), r = c.report;
  const m = modal(`<h2>Development Report · Season ${r.season}</h2>
    <p class="body">${E.ordinal(r.pos)} in ${esc(r.was)} → now ${esc(r.now)}. Prize ${E.money(r.prize)}.</p>
    <div class="rows" style="max-height:380px">${[...r.devs].sort((a, b) => (b.after - b.before) - (a.after - a.before)).map(d => `<div class="devrow"><b>${esc(d.name)}</b><span>Age ${d.age}</span>
      <span class="num">${d.before} ▶ ${d.after}</span><span class="num ${d.after > d.before ? "neon-ac" : "neon-mg"}">${d.after > d.before ? "+" : ""}${d.after - d.before}</span></div>`).join("")}
      ${r.retired.length ? `<p class="label" style="margin-top:10px">Retired: ${r.retired.map(esc).join(", ")}</p>` : ""}</div>
    <div class="actions"><button class="btn" data-ok>OK</button></div>`, "wide");
  m.querySelector("[data-ok]").onclick = () => { c.report = null; save(); m.close(); home(); };
}

// ---------- squad / edit team ----------
function chip(p, slotPos, style = "", benchNo = 0) {
  if (!p) return `<div class="chip" style="${style}"><div class="disc" style="--pc:#333"><div class="pos">${slotPos}</div></div><div class="nm">Empty</div></div>`;
  const pos = slotPos || p.position, r = E.ratingAt(p, pos);
  return `<div class="chip ${E.available(p) ? "" : "out"}" data-id="${p.id}" style="${style}">
    <div class="disc" style="--pc:${pc(pos)}"><div class="pos">${pos}</div><div class="rt num">${r}</div></div>
    <div class="nm ${slotPos && slotPos !== p.position ? "off" : ""}">${benchNo ? `<i class="subno">S${benchNo}</i>` : ""}${esc(p.name)} ${status(p)}</div>
    <div class="chipfoot">${condArrow(p)}${fitBar(p)}</div></div>`;
}

function squad() {
  const c = C();
  let sel = null;
  const draw = () => {
    const slots = E.FORMATIONS[c.formation], st = E.strength(c);
    const subs = E.benchPlayers(c).map(p => p.id);
    const res = E.reserves(c).sort((a, b) => (subs.includes(b.id) - subs.includes(a.id)) || E.overall(b) - E.overall(a));
    const ment = ["Very defensive", "Defensive", "Balanced", "Attacking", "Very attacking"];
    show(`${header("Edit Team", `${c.formation} · tap two players to swap · tap again for details`, { back: true, home: true })}
      <div class="panel pitch">
        <svg class="lines" viewBox="0 0 1040 520" preserveAspectRatio="none" fill="none" stroke="rgba(0,240,255,.5)" stroke-width="2">
          <rect x="10" y="10" width="1020" height="500"/><line x1="520" y1="10" x2="520" y2="510"/><circle cx="520" cy="260" r="70"/>
          <rect x="10" y="140" width="130" height="240"/><rect x="900" y="140" width="130" height="240"/><rect x="10" y="205" width="45" height="110"/><rect x="985" y="205" width="45" height="110"/>
        </svg>
        ${slots.map(([pos, x, y], i) => chip(E.player(c, c.lineup[i]), pos, `left:${6 + x / 0.82 * 86}%;top:${9 + y * 82}%`)).join("")}
      </div>
      <div class="panel benchpanel"><div class="label">Subs S1–S7 auto-picked · reserves ${res.length}</div>
        <div class="grid">${res.map(p => chip(p, null, "", subs.indexOf(p.id) + 1)).join("")}</div></div>
      <div class="bar">
        <div class="stat ts"><div class="label">Team Strength</div><div class="num">${st.ts}</div></div>
        <div class="stat"><div class="label">Attack</div><div class="num">${st.atk}</div></div>
        <div class="stat"><div class="label">Defence</div><div class="num">${st.def}</div></div>
        <div class="stat"><div class="label">Teamwork</div><div class="num">${st.twk}</div></div>
        <select id="form">${Object.keys(E.FORMATIONS).map(f => `<option ${f === c.formation ? "selected" : ""}>${f}</option>`).join("")}</select>
        <div class="tact"><div class="label">Mentality · ${ment[c.tactics.mentality + 2]}</div><div class="seg">${[-2, -1, 0, 1, 2].map(v => `<button class="${v === c.tactics.mentality ? "on" : ""}" data-m="${v}">${["◀◀", "◀", "●", "▶", "▶▶"][v + 2]}</button>`).join("")}</div>
          <div class="label">Pressing</div><div class="seg">${["low", "normal", "high"].map(v => `<button class="${v === c.tactics.press ? "on" : ""}" data-pr="${v}">${v}</button>`).join("")}</div></div>
        <button class="btn ghost" id="auto">Auto</button>
        <button class="btn ac confirm" data-go="home">Confirm</button>
      </div>`, () => {
      document.querySelectorAll(".chip[data-id]").forEach(el => el.onclick = () => {
        const id = +el.dataset.id;
        if (sel === id) { sel = null; SC.playerCard(E.player(c, id), { refresh: draw }); return; }
        if (sel === null) { sel = id; el.classList.add("sel"); return; }
        if (c.lineup.includes(sel) || c.lineup.includes(id)) { E.swap(c, sel, id); save(); }
        sel = null; draw();
      });
      document.querySelector("#form").onchange = e => { c.formation = e.target.value; save(); draw(); };
      document.querySelector("#auto").onclick = () => { E.autoPick(c); save(); draw(); toast("Best available XI picked"); };
      document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { c.tactics.mentality = +b.dataset.m; save(); draw(); });
      document.querySelectorAll("[data-pr]").forEach(b => b.onclick = () => { c.tactics.press = b.dataset.pr; save(); draw(); });
    });
  };
  draw();
}

// ---------- match ----------
function match() {
  const c = C();
  if (!c.lineup.length || c.lineup.includes(-1)) { toast("Pick a full XI first", true); return go("squad"); }
  const seed = Date.now() >>> 0;
  const { sim, fx } = E.buildMatch(c, seed);
  const mine = fx.home ? sim.home : sim.away;
  const code = n => A.initials(n).padEnd(3, n.replace(/\s/g, "").toUpperCase()).slice(0, 3);
  const ofSide = (side, id, kinds) => sim.timeline.filter(e => kinds.includes(e.kind) && e.home === (side === sim.home) && e.id === id);
  const lineupCol = (side, cls) => `<div class="panel lineup ${cls}" id="lu-${cls}">
    <div class="who">${crestOf(side.name, 44)}<span>${esc(side.name)}</span></div>
    ${side.units.map(u => `<div class="lrow"><span class="tag" style="--pc:${pc(u.slot)}">${u.slot}</span><span class="num" style="color:var(--gold)">${u.number}</span>
      <span class="ln">${esc(u.name)}</span><span class="g">${"●".repeat(ofSide(side, u.id, ["goal"]).length)}${ofSide(side, u.id, ["yellow", "red"]).map(e => `<i class="card ${e.kind}"></i>`).join("")}</span>
      <span class="en"><i style="width:${u.energy * 100}%"></i></span></div>`).join("")}
    <div class="label" style="margin-top:6px">Subs ${side.subsUsed}/${E.MAX_SUBS}</div></div>`;

  show(`${lineupCol(sim.home, "l")}${lineupCol(sim.away, "r")}
    <div class="score"><div style="color:${sim.home.color}">${code(sim.home.name)}</div><div class="sc num" id="sc">0 - 0</div><div style="color:${sim.away.color}">${code(sim.away.name)}</div><div class="clock num" id="clk">00:00</div></div>
    <div class="fxlabel label">${esc(fx.label)}</div>
    <div class="pitchwrap"><canvas id="cv"></canvas></div>
    <div class="panel mbar">
      <button class="btn ghost" id="pause">Pause</button>
      <button class="btn ghost on" data-sp="1">1x</button><button class="btn ghost" data-sp="2">2x</button><button class="btn ghost" data-sp="4">4x</button>
      <button class="btn ghost" id="tac">Tactics</button><button class="btn ghost" id="subs">Subs</button>
      <button class="btn ghost" id="skip">Skip ▶▶</button>
      <div class="ticker" id="tick">Kick off</div>
    </div>`);

  const cv = stage.querySelector("#cv"), ctx = cv.getContext("2d");
  const W = 1040 * 2, H = 558 * 2;
  cv.width = W; cv.height = H;
  const pad = 40, sx = (W - pad * 2) / E.LENGTH, sy = (H - pad * 2) / E.WIDTH;
  const P = p => [pad + p.x * sx, pad + p.y * sy];
  let speed = 1, paused = false, acc = 0, last = performance.now(), prev = new Map(), bannerUntil = 0, loop = 0, left = false, lastLineup = 0;
  S.onLeave = () => { cancelAnimationFrame(loop); left = true; };

  const refreshLineups = () => {
    stage.querySelector("#lu-l").outerHTML = lineupCol(sim.home, "l");
    stage.querySelector("#lu-r").outerHTML = lineupCol(sim.away, "r");
  };
  const tick = t => { stage.querySelector("#tick").textContent = t; };
  const handle = ev => {
    const side = ev.home ? sim.home : sim.away;
    if (ev.kind === "goal") {
      tick(`${ev.minute}' GOAL · ${ev.name}${ev.how === "penalty" ? " (pen)" : ev.how === "freekick" ? " (free kick)" : ""}`);
      stage.querySelector(".lower3")?.remove();
      stage.querySelector(".screen").appendChild(h(`<div class="lower3"><div class="badge">${crestOf(side.name, 74)}</div>
        <div class="body"><div class="k">GOAL · ${ev.minute}'</div><div class="p"><span class="num" style="color:var(--gold)">${ev.number}</span> ${esc(ev.name)}</div>
        <div class="a">${ev.assist_name ? "Assist " + esc(ev.assist_name) + " · " : ""}${esc(side.name)}</div></div></div>`));
      bannerUntil = sim.t + 6;
      refreshLineups();
    } else if (ev.kind === "save") tick(`${sim.minute()}' Saved by ${ev.keeper}`);
    else if (ev.kind === "miss") tick(`${sim.minute()}' ${ev.name} shoots wide`);
    else if (ev.kind === "penalty") tick(`${sim.minute()}' PENALTY · ${ev.name} steps up`);
    else if (ev.kind === "freekick") tick(`${sim.minute()}' Free kick · ${ev.name}`);
    else if (ev.kind === "yellow" || ev.kind === "red") { tick(`${ev.minute}' ${ev.kind === "red" ? "RED CARD" : "Yellow card"} · ${ev.name}`); refreshLineups(); }
    else if (ev.kind === "sub") { tick(`${sim.minute()}' ${side.name}: ${ev.in} on, ${ev.out} off`); refreshLineups(); }
    else if (ev.kind === "half_time") tick("Half time");
    else if (ev.kind === "shootout") tick(`Penalties ${ev.home} - ${ev.away}`);
    else if (ev.kind === "full_time") fullTime();
  };
  const stepSim = () => {
    prev = new Map(sim.allUnits().map(u => [u, { ...u.pos }]));
    prev.set("ball", { ...sim.ball });
    sim.step();
    for (const ev of sim.events.splice(0)) handle(ev);
  };

  const draw = frac => {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? "#06331c" : "#073d21"; ctx.fillRect(pad + i * (W - pad * 2) / 12, pad, (W - pad * 2) / 12 + 1, H - pad * 2); }
    const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * 0.7);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = "rgba(0,240,255,.85)"; ctx.lineWidth = 4; ctx.shadowColor = "#00f0ff"; ctx.shadowBlur = 14;
    const line = pts => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](...P(p))); ctx.stroke(); };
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
    if (sim.passFrom && sim.passTo) { // passing trajectory
      ctx.save(); ctx.setLineDash([10, 10]); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(...P(sim.ball)); ctx.lineTo(...P(sim.passTo.pos)); ctx.stroke(); ctx.restore();
    }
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
    const b0 = prev.get("ball") || sim.ball, b = P({ x: b0.x + (sim.ball.x - b0.x) * frac, y: b0.y + (sim.ball.y - b0.y) * frac });
    ctx.save(); ctx.shadowColor = "#b6ff00"; ctx.shadowBlur = 22; ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(b[0], b[1], 0.55 * sx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    stage.querySelector("#sc").textContent = `${sim.home.goals} - ${sim.away.goals}`;
    const secs = Math.min(5400, Math.floor(sim.t / E.MATCH_SECONDS * 5400));
    stage.querySelector("#clk").textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
    if (bannerUntil && sim.t > bannerUntil) { stage.querySelector(".lower3")?.remove(); bannerUntil = 0; }
    if (sim.t - lastLineup > 4) { lastLineup = sim.t; refreshLineups(); } // stamina bars
  };

  const frame = now => {
    if (left) return;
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
  stage.querySelector("#skip").onclick = () => { mine.ai = true; while (!sim.finished) stepSim(); };

  stage.querySelector("#tac").onclick = () => {
    if (sim.finished) return;
    const was = paused; paused = true;
    const ment = ["Very defensive", "Defensive", "Balanced", "Attacking", "Very attacking"];
    const m = modal(`<h2>Tactics</h2><div class="label">Mentality</div>
      <div class="seg big">${[-2, -1, 0, 1, 2].map(v => `<button class="${v === mine.tactics.mentality ? "on" : ""}" data-m="${v}">${ment[v + 2]}</button>`).join("")}</div>
      <div class="label" style="margin-top:16px">Defensive style</div>
      <div class="seg big">${[["low", "All-out Defence"], ["normal", "Balanced Press"], ["high", "Frontline Pressure"]].map(([v, l]) => `<button class="${v === mine.tactics.press ? "on" : ""}" data-pr="${v}">${l}</button>`).join("")}</div>
      <p class="label" style="margin-top:14px">Attacking mentality pushes the shape up, passes forward and shoots more. Frontline pressure sends 3 players at the ball but tires legs faster and gives away more fouls.</p>
      <div class="actions"><button class="btn" data-close>Resume</button></div>`);
    m.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { sim.setTactics(mine, { mentality: +b.dataset.m }); m.querySelectorAll("[data-m]").forEach(x => x.classList.toggle("on", x === b)); });
    m.querySelectorAll("[data-pr]").forEach(b => b.onclick = () => { sim.setTactics(mine, { press: b.dataset.pr }); m.querySelectorAll("[data-pr]").forEach(x => x.classList.toggle("on", x === b)); });
    m.querySelector("[data-close]").addEventListener("click", () => { paused = was; });
  };

  stage.querySelector("#subs").onclick = () => {
    if (sim.finished) return;
    const was = paused; paused = true;
    let out = null;
    const m = modal(`<h2>Substitutions</h2><div class="label subleft">${E.MAX_SUBS - mine.subsUsed} substitutions left</div><div class="subcols"></div>
      <div class="actions"><button class="btn" data-close>Resume</button></div>`, "wide");
    const render = () => {
      m.querySelector(".subleft").textContent = `${E.MAX_SUBS - mine.subsUsed} substitutions left`;
      m.querySelector(".subcols").innerHTML = `<div><div class="label">On the pitch: tap to take off</div>${mine.units.map(u => `<div class="opt ${u === out ? "on" : ""}" data-u="${u.id}">
        ${tag(u.slot)} ${esc(u.name)} <span class="en inline"><i style="width:${u.energy * 100}%"></i></span></div>`).join("")}</div>
        <div><div class="label">Bench: tap to bring on</div>${mine.bench.map(p => `<div class="opt" data-b="${p.id}">${tag(p.position)} ${esc(p.name)} <b class="num">${E.overall(p)}</b></div>`).join("") || '<div class="label">No substitutes left</div>'}</div>`;
      m.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { out = mine.units.find(u => u.id === +b.dataset.u); render(); });
      m.querySelectorAll("[data-b]").forEach(b => b.onclick = () => {
        if (!out) return toast("First tap the player to take off", true);
        const err = sim.substitute(mine, out, mine.bench.find(p => p.id === +b.dataset.b));
        if (err) return toast(err, true);
        for (const ev of sim.events.splice(0)) handle(ev);
        out = null; render();
      });
    };
    render();
    m.querySelector("[data-close]").addEventListener("click", () => { paused = was; });
  };

  function fullTime() {
    cancelAnimationFrame(loop);
    const rep = E.settle(c, sim, fx, new E.Rng((seed ^ 0x9e3779b9) >>> 0));
    save();
    refreshLineups();
    draw(1);
    stage.querySelector(".lower3")?.remove();
    const hs = sim.home.stats, as = sim.away.stats, tot = hs.possession + as.possession || 1;
    const res = sim.result();
    const rows = [["Possession", Math.round(hs.possession / tot * 100), Math.round(as.possession / tot * 100), "%"],
      ["Shots", hs.shots, as.shots], ["On target", hs.on_target, as.on_target], ["xG", +hs.xg.toFixed(1), +as.xg.toFixed(1)],
      ["Passes", hs.passes, as.passes], ["Pass %", Math.round(hs.passes_ok / Math.max(1, hs.passes) * 100), Math.round(as.passes_ok / Math.max(1, as.passes) * 100), "%"],
      ["Tackles", hs.tackles, as.tackles], ["Fouls", hs.fouls, as.fouls], ["Cards", hs.yellow + hs.red, as.yellow + as.red], ["Saves", hs.saves, as.saves], ["Corners", hs.corners, as.corners]];
    const myRatings = res.players.filter(p => p.home === fx.home).sort((a, b) => b.rating - a.rating);
    const name = id => mine.played.find(u => u.id === id)?.name;
    const m = modal(`<h2 class="neon-cy" style="text-align:center">Full Time</h2>
      <div class="bigres">${crestOf(sim.home.name, 64)}<span class="num">${sim.home.goals} - ${sim.away.goals}</span>${crestOf(sim.away.name, 64)}</div>
      ${res.pens ? `<div class="label" style="text-align:center;margin-top:-10px">Penalties ${res.pens[0]} - ${res.pens[1]}</div>` : ""}
      <div class="ftcols"><div>${rows.map(([l, a, b, u = ""]) => { const mx = Math.max(a, b, 1); return `<div class="statrow" style="--hc:${sim.home.color};--ac2:${sim.away.color}">
        <div class="v num">${a}${u}</div><div class="bh"><i style="width:${a / mx * 100}%"></i></div><div class="lbl">${l}</div><div class="ba"><i style="width:${b / mx * 100}%"></i></div><div class="v num">${b}${u}</div></div>`; }).join("")}</div>
        <div class="ratings"><div class="label">Your player ratings</div>${myRatings.map((p, i) => `<div class="rt-row"><span>${i === 0 ? "★ " : ""}${esc(name(p.id))}</span><b class="num ${p.rating >= 7.5 ? "neon-ac" : p.rating < 5.5 ? "neon-mg" : ""}">${p.rating.toFixed(1)}</b></div>`).join("")}</div></div>
      <div class="actions"><button class="btn">Proceed</button></div>`, "wide");
    m.querySelector(".btn").onclick = () => { m.remove(); reward(rep); };
  }

  function reward(rep) {
    const [word, cls] = rep.outcome === "win" ? ["Win", "neon-ac"] : rep.outcome === "draw" ? ["Draw", "neon-cy"] : ["Loss", "neon-mg"];
    const r = modal(`<div class="reward"><div class="label">${esc(rep.fx.label)} · Match Reward</div><div class="outcome ${cls}">${word}</div></div>
      <div class="rwgrid">
        <div class="rwbox"><div class="label">Credits</div><div class="num">${E.money(rep.creditsBefore)} ▶ <span class="gold">${E.money(rep.creditsAfter)}</span></div>
          ${rep.lines.map(([l, v]) => `<div class="rwline"><span>${esc(l)}</span><b class="num neon-ac">+${E.money(v)}</b></div>`).join("")}</div>
        <div class="rwbox"><div class="label">Fan base</div><div class="num">${rep.supportersBefore.toLocaleString()} ▶ ${rep.supportersAfter.toLocaleString()}</div>
          <div class="label" style="margin-top:8px">Stars ${rep.starsBefore} ▶ ${rep.starsAfter}</div>
          ${rep.injuries.length ? `<div class="neon-mg" style="margin-top:8px">Injured: ${rep.injuries.map(esc).join(", ")}</div>` : ""}
          ${rep.news.map(n => `<div class="label neon-cy">• ${esc(n)}</div>`).join("")}</div>
      </div>
      ${rep.training.length ? `<div class="rwbox" style="margin-top:12px"><div class="label">Training results</div>${rep.training.map(t => `<div class="rwline"><span>${esc(t.name)} · ${t.cat}${t.great ? ' <b class="neon-mg">GREAT!</b>' : ""}</span>
        <span>${Object.entries(t.gains).map(([k, v]) => `${E.ABILITY_NAMES[k]} +${v}`).join(", ") || "at limit"}</span><b class="num">${t.before} ▶ ${t.after}</b></div>`).join("")}</div>` : ""}
      ${rep.season ? `<p class="neon-ac" style="font-size:22px;margin-top:12px">${esc(C().notice)}</p>` : ""}
      <div class="actions"><button class="btn mg">Next</button></div>`, "wide");
    r.querySelector(".btn").onclick = () => go(rep.fx.type === "cup" ? "cup" : "league");
  }
}

S.screens = { create, home, squad, match, players: SC.players, training: SC.training, scout: SC.scout, scoutlist: SC.scoutlist,
  market: SC.market, hometown: SC.hometown, youth: SC.youth, cup: SC.cup, league: SC.league, schedule: SC.schedule,
  rankings: SC.rankings, records: SC.records, shop: SC.shop, events: SC.events, inbox: SC.inbox, settings: SC.settings };

load();
route();

if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js");
