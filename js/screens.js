// Management screens: players, training, scouting, market, hometown, youth, cup,
// standings, schedule, rankings, records, shop, events, inbox, settings.
import * as E from "./club.js";
import * as A from "./art.js";
import { S, show, modal, toast, act, go, save, esc, header, tag, starStr, RARITY, pc, crestOf, abilityBars, status, fitBar,
  condArrow, confirmBox, h, bindGo, SAVE_KEY } from "./ui.js";

const D = E.D;
const C = () => S.club;
const rarity = p => `<span class="stars" style="color:${RARITY[p.stars]}">${starStr(p.stars)}</span>`;
const ovrBox = (p, pos) => `<span class="ovr num" style="--pc:${pc(pos || p.position)}">${pos ? E.ratingAt(p, pos) : E.overall(p)}</span>`;
const edition = p => p.edition && p.edition !== "Standard" ? `<span class="ed ed-${p.edition.replace(/\s/g, "")}">${esc(p.edition)}</span>` : "";

// ---------- player details ----------
export function playerCard(p, { list = "players", refresh } = {}) {
  const c = C(), inSquad = list === "players";
  const avg = p.rated ? (p.ratingSum / p.rated).toFixed(1) : "–";
  const hist = p.history.length > 1 ? `<svg viewBox="0 0 300 80" class="spark">${(() => {
    const v = p.history.map(x => x.ovr), mn = Math.min(...v) - 2, mx = Math.max(...v) + 2;
    const pts = v.map((o, i) => `${10 + i * 280 / Math.max(1, v.length - 1)},${70 - (o - mn) / (mx - mn) * 60}`).join(" ");
    return `<polyline points="${pts}" fill="none" stroke="#00f0ff" stroke-width="3" style="filter:drop-shadow(0 0 4px #00f0ff)"/>`;
  })()}</svg>` : `<div class="label">Career graph appears after a full season</div>`;
  const m = modal(`<div class="pc-head">
      <div class="disc big" style="--pc:${pc(p.position)}"><div class="pos">${p.position}</div><div class="rt num">${E.overall(p)}</div></div>
      <div><h2>${esc(p.name)} ${edition(p)}</h2><div style="font-size:26px">${rarity(p)}</div>
      <div class="label">#${p.number || "–"} · ${p.nationality} · Age ${p.age} · ${p.height} cm · ${p.foot} foot · ${p.growth} developer</div>
      <div class="label" style="color:var(--cy)">${esc(p.style)}${p.traits.length ? " · " + p.traits.map(t => `<span title="${esc(D.TRAITS[t])}" class="trait">${esc(t)}</span>`).join(" ") : ""}</div></div>
      <div class="pc-val"><div class="label">Value</div><div class="num gold">${E.money(E.value(p))}</div>
        ${inSquad ? `<div class="label">Fitness ${p.fitness}% ${condArrow(p)} ${status(p)}</div>` : ""}</div>
    </div>
    <div class="pc-body">
      <div class="pc-abil">${abilityBars(p)}<div class="label" style="margin-top:6px">Bar = current · faint bar = limit · Limit Breaks ${p.limitBreaks}/3</div></div>
      <div class="pc-rec">
        <div class="recgrid">
          <div><b class="num">${p.apps}</b><span>Apps</span></div><div><b class="num">${p.goals}</b><span>Goals</span></div>
          <div><b class="num">${p.assists}</b><span>Assists</span></div><div><b class="num">${avg}</b><span>Avg rating</span></div>
          <div><b class="num">${Math.round(p.mins)}</b><span>Minutes</span></div><div><b class="num">${p.yellow}/${p.red}</b><span>Cards</span></div>
        </div>
        ${hist}
        ${p.traits.map(t => `<div class="label">◆ ${esc(t)}: ${esc(D.TRAITS[t])}</div>`).join("")}
        ${p.report ? `<div class="label neon-ac">Scout report: ${esc(p.report)}</div>` : ""}
      </div>
    </div>
    <div class="actions">
      ${inSquad ? `<button class="btn ghost" data-a="rec">Recovery Kit (${c.items.recovery})</button>
        <button class="btn ghost" data-a="lb">Limit Break (${c.items.limit})</button>
        <button class="btn ghost" data-a="sell">Sell ${E.money(Math.round(E.value(p) * 0.7))}</button>` : ""}
      ${list === "scoutList" ? `<button class="btn ac" data-a="promote">Promote to squad</button>` : ""}
      ${list === "youth" ? `<button class="btn ac" data-a="youth">Promote${p.age < 16 ? " (age 16+)" : ""}</button>` : ""}
      ${list !== "market" ? `<button class="btn ghost" data-a="release">Release</button>` : ""}
      <button class="btn" data-close>Close</button>
    </div>`, "wide");
  const done = () => { m.close(); refresh && refresh(); };
  const on = (a, fn) => { const b = m.querySelector(`[data-a="${a}"]`); if (b) b.onclick = fn; };
  on("rec", () => act(() => E.useRecovery(c, p.id), `${p.name}: fitness ${p.fitness}%`, done));
  on("lb", () => confirmBox(`Use 1 Limit Break on ${esc(p.name)}? Every ability limit rises by 3. This uses the item.`, "Limit Break",
    () => act(() => E.limitBreak(c, p.id), "Limits raised", done)));
  on("sell", () => confirmBox(`Sell ${esc(p.name)} for ${E.money(Math.round(E.value(p) * 0.7))}? The player leaves for good.`, "Sell",
    () => act(() => E.release(c, p.id, true), "Sold", done)));
  on("release", () => confirmBox(`Release ${esc(p.name)} for nothing? This cannot be undone.`, "Release",
    () => act(() => E.release(c, p.id), "Released", done)));
  on("promote", () => act(() => E.promote(c, p.id), `${p.name} joined the squad`, done));
  on("youth", () => act(() => {
    if (p.age < 16) return "Academy players can join the squad from age 16";
    if (c.players.length >= E.SQUAD_MAX) return `Squad is full (${E.SQUAD_MAX})`;
    const i = c.youth.indexOf(p);
    c.youth.splice(i, 1); c.scoutList.push(p);
    return E.promote(c, p.id) || "";
  }, `${p.name} promoted`, done));
}

// ---------- players list ----------
export function players(filter = "all") {
  const c = C();
  const groups = { all: "All", gk: "GK", df: "DF", mf: "MF", fw: "FW" };
  const list = c.players.filter(p => filter === "all" || E.posGroup(p.position) === filter).sort((a, b) => E.overall(b) - E.overall(a));
  show(`${header("Players", `${c.players.length}/${E.SQUAD_MAX} in squad · tap a player for details`, { back: true, home: true })}
    <div class="tabs">${Object.entries(groups).map(([k, v]) => `<button class="tab ${k === filter ? "on" : ""}" data-f="${k}">${v}</button>`).join("")}</div>
    <div class="panel tbl tabbed"><div class="rows">
      <div class="prow h"><div>Pos</div><div>#</div><div class="n">Name</div><div>OVR</div><div>Age</div><div>Fit</div><div>Apps</div><div>Goals</div><div>Value</div></div>
      ${list.map(p => `<div class="prow" data-id="${p.id}"><div>${tag(p.position)}</div><div class="num">${p.number}</div>
        <div class="n">${esc(p.name)} ${rarity(p)} ${edition(p)} ${status(p)}${c.lineup.includes(p.id) ? ' <span class="neon-cy">●</span>' : ""}</div>
        <div>${ovrBox(p)}</div><div>${p.age}</div><div>${fitBar(p)}</div><div>${p.apps}</div><div>${p.goals}</div><div class="num gold">${E.money(E.value(p))}</div></div>`).join("")}
    </div></div>`, () => {
    document.querySelectorAll("[data-f]").forEach(b => b.onclick = () => players(b.dataset.f));
    document.querySelectorAll(".prow[data-id]").forEach(r => r.onclick = () => playerCard(E.player(c, +r.dataset.id), { refresh: () => players(filter) }));
  });
}

// ---------- training ----------
export function training() {
  const c = C(), slots = E.trainingSlots(c);
  const busy = new Set(c.programs.map(x => x.tid));
  const progRows = c.programs.map(x => {
    const p = E.player(c, x.pid), t = c.trainers.find(y => y.id === x.tid);
    return `<div class="trow2"><div class="tp">${tag(p.position)} <b>${esc(p.name)}</b> ${ovrBox(p)}</div>
      <div class="tt"><span class="label">${D.TRAINING[x.cat].name}</span> · ${esc(t?.name)} ${starStr(t?.stars || 0)}</div>
      <div class="progress"><i style="width:${x.done / x.need * 100}%"></i><span>${x.done}/${x.need} matches</span></div>
      <div class="num neon-ac">+${x.points}</div><button class="btn ghost sm" data-cancel="${x.pid}">Stop</button></div>`;
  }).join("");
  const empty = Math.max(0, slots - c.programs.length);
  show(`${header("Training", `${c.programs.length}/${slots} slots · programmes progress with every match`, { back: true, home: true })}
    <div class="panel" style="left:22px;top:100px;width:1040px;bottom:22px;padding:18px 22px">
      <div class="label">Active programmes</div>
      <div class="rows" style="margin-top:12px">${progRows}
        ${Array.from({ length: empty }, () => `<div class="trow2 emptyslot" data-new>＋ Start a training programme</div>`).join("")}
        ${slots <= c.programs.length ? `<div class="label" style="margin-top:12px">All slots in use. Upgrade the Training Facility in My Hometown for more.</div>` : ""}
      </div>
    </div>
    <div class="panel ac" style="left:1082px;top:100px;width:496px;bottom:22px;padding:18px 18px">
      <div class="label">Trainers · ${c.trainers.length}</div>
      <div class="rows" style="margin-top:12px;height:560px">${c.trainers.map(t => `<div class="trainer ${busy.has(t.id) ? "busy" : ""}">
        <div><b>${esc(t.name)}</b> <span class="stars">${starStr(t.stars)}</span></div>
        <div class="label">${D.TRAINING[t.cat].name} · ${t.cond.label}</div>
        <div class="tstats"><span>Efficiency <b class="num">${t.need}</b> m</span><span>Boost <b class="num neon-ac">+${t.boost}</b></span><span>Sessions <b class="num">${t.sessions}</b></span></div>
      </div>`).join("") || `<div class="label">No trainers. Buy one in the Shop or win matches to find one.</div>`}</div>
    </div>`, () => {
    document.querySelectorAll("[data-cancel]").forEach(b => b.onclick = () => { E.cancelTraining(c, +b.dataset.cancel); save(); training(); });
    document.querySelectorAll("[data-new]").forEach(b => b.onclick = () => trainingSetup());
  });
}

function trainingSetup(sel = {}) {
  const c = C();
  const busyP = new Set(c.programs.map(x => x.pid)), busyT = new Set(c.programs.map(x => x.tid));
  const p = sel.pid && E.player(c, sel.pid), t = sel.tid && c.trainers.find(x => x.id === sel.tid);
  const cat = sel.cat || t?.cat;
  const est = p && t ? E.trainingEstimate(c, t, p) : null;
  const m = modal(`<h2>Training Settings</h2>
    <div class="setup">
      <div class="col"><div class="label">1 · Player</div><div class="pick">${c.players.filter(x => !busyP.has(x.id)).sort((a, b) => E.overall(b) - E.overall(a)).map(x =>
        `<div class="opt ${x.id === sel.pid ? "on" : ""}" data-p="${x.id}">${tag(x.position)} ${esc(x.name)} ${ovrBox(x)}</div>`).join("")}</div></div>
      <div class="col"><div class="label">2 · Trainer</div><div class="pick">${c.trainers.filter(x => !busyT.has(x.id)).map(x =>
        `<div class="opt ${x.id === sel.tid ? "on" : ""}" data-t="${x.id}"><b>${esc(x.name)}</b> ${starStr(x.stars)}<br><span class="label">${D.TRAINING[x.cat].name} · ${x.cond.label}${p ? (E.compatible(x, p) ? ' · <span class="neon-ac">Compatible</span>' : "") : ""}</span></div>`).join("") || '<div class="label">No free trainers</div>'}</div></div>
      <div class="col"><div class="label">3 · Training</div><div class="pick">${Object.entries(D.TRAINING).map(([k, v]) =>
        `<div class="opt ${k === cat ? "on" : ""}" data-c="${k}">${v.name}${t && k === t.cat ? ' <span class="label neon-ac">trainer speciality</span>' : ""}</div>`).join("")}</div>
        ${est ? `<div class="estimate"><div>Duration <b class="num">${est.need}</b> matches</div><div>Expected <b class="num neon-ac">+${est.points}</b> points to ${D.TRAINING[cat].keys.map(k => E.ABILITY_NAMES[k]).join(", ")}</div>
          <div>${est.comp ? '<span class="neon-ac">Compatible trainer: +30%</span>' : '<span class="label">Not compatible: no bonus</span>'}</div></div>` : ""}
      </div>
    </div>
    <div class="actions"><button class="btn ghost" data-close>Cancel</button><button class="btn ac" data-ok ${est ? "" : "disabled"}>Confirm</button></div>`, "wide");
  const re = s => { m.close(); trainingSetup({ ...sel, ...s }); };
  m.querySelectorAll("[data-p]").forEach(b => b.onclick = () => re({ pid: +b.dataset.p }));
  m.querySelectorAll("[data-t]").forEach(b => b.onclick = () => re({ tid: +b.dataset.t, cat: c.trainers.find(x => x.id === +b.dataset.t).cat }));
  m.querySelectorAll("[data-c]").forEach(b => b.onclick = () => re({ cat: b.dataset.c }));
  m.querySelector("[data-ok]").onclick = () => act(() => E.startTraining(c, sel.pid, sel.tid, cat), "Training started", () => { m.close(); training(); });
}

// ---------- scouting ----------
export function scout() {
  const c = C();
  const cost = s => s.cost ? (s.cost.credits ? E.money(s.cost.credits) + " ₵" : s.cost.stars + " ✦") : "contact only";
  show(`${header("Scout", `Scouting list ${c.scoutList.length}/40 · odds shown before you scout`, { back: true, home: true })}
    <div class="scoutgrid">${Object.entries(D.SCOUTS).map(([k, s]) => {
      const odds = E.scoutOdds(c, k);
      return `<div class="panel scoutcard ${k}">
        <h3>${s.name}</h3><div class="label">Owned ${c.items[s.item] || 0} · ${cost(s)}</div>
        <div class="odds">${Object.entries(odds).map(([st, p]) => `<div><span style="color:${RARITY[st]}">${st}★</span><i style="width:${p * 100}%;background:${RARITY[st]}"></i><b>${(p * 100).toFixed(1)}%</b></div>`).join("")}</div>
        <div class="sbtns"><button class="btn sm" data-s="${k}" data-n="1">Scout ×1</button><button class="btn mg sm" data-s="${k}" data-n="3">×3</button></div>
      </div>`; }).join("")}
    </div>
    <button class="btn ac" style="position:absolute;right:22px;bottom:22px" data-go="scoutlist">Scouting List (${c.scoutList.length})</button>
    <div class="label" style="position:absolute;left:22px;bottom:34px">Scouting Agency Lv ${E.facilityLv(c, "scouting")} raises the two top rarities by ${E.facilityLv(c, "scouting") * 10}%. Every scout is logged.</div>`, () => {
    document.querySelectorAll("[data-s]").forEach(b => b.onclick = () => {
      const r = E.scout(c, b.dataset.s, new E.Rng(Date.now() >>> 0), +b.dataset.n);
      if (r.error) return toast(r.error, true);
      save();
      reveal(r.players);
    });
  });
}

function reveal(list) {
  const m = modal(`<div class="label" style="text-align:center">Players will be added to the Scouting List</div>
    <div class="reveal">${list.map((p, i) => `<div class="scard" style="animation-delay:${i * 0.25}s;--rc:${RARITY[p.stars]}">
      <div class="sc-stars" style="color:${RARITY[p.stars]}">${starStr(p.stars)}</div>
      <div class="sc-face">${A.crest(p.name, RARITY[p.stars], 64)}</div>
      <div class="sc-name">${esc(p.name)}</div>
      <div class="sc-line">${p.age} · ${tag(p.position)} · <b class="num">${E.overall(p)}</b></div>
      <div class="sc-line label">${esc(p.edition)} · ${esc(p.growth)} developer</div>
      <div class="stamp">SIGNED</div></div>`).join("")}</div>
    <div class="actions"><button class="btn ghost" data-close>End Scout</button><button class="btn ac" data-go="scoutlist">Scouting List</button></div>`, "wide");
  bindGo(m);
}

export function scoutlist() {
  const c = C();
  show(`${header("Scouting List", `${c.scoutList.length}/40 · promote into the squad (${c.players.length}/${E.SQUAD_MAX})`, { back: true, home: true })}
    <div class="panel tbl"><div class="rows">
      <div class="prow h"><div>Pos</div><div>Age</div><div class="n">Name</div><div>OVR</div><div>Max</div><div>Type</div><div>Value</div><div></div><div></div></div>
      ${c.scoutList.map(p => `<div class="prow" data-id="${p.id}"><div>${tag(p.position)}</div><div>${p.age}</div>
        <div class="n">${esc(p.name)} ${rarity(p)} ${edition(p)}</div><div>${ovrBox(p)}</div>
        <div class="num">${E.ratingAt({ ...p, abilities: p.max }, p.position)}</div><div class="label">${esc(p.growth)}</div>
        <div class="num gold">${E.money(E.value(p))}</div>
        <div><button class="btn ac sm" data-pro="${p.id}">Promote</button></div><div><button class="btn ghost sm" data-rel="${p.id}">✕</button></div></div>`).join("")
        || `<div class="label" style="padding:20px">Empty. Scout players or win auctions in the Market.</div>`}
    </div></div>`, () => {
    document.querySelectorAll(".prow[data-id]").forEach(r => r.onclick = () => playerCard(c.scoutList.find(p => p.id === +r.dataset.id), { list: "scoutList", refresh: scoutlist }));
    document.querySelectorAll("[data-pro]").forEach(b => b.onclick = e => { e.stopPropagation(); act(() => E.promote(c, +b.dataset.pro), "Joined the squad", scoutlist); });
    document.querySelectorAll("[data-rel]").forEach(b => b.onclick = e => { e.stopPropagation();
      const p = c.scoutList.find(x => x.id === +b.dataset.rel);
      confirmBox(`Release ${esc(p.name)} from the scouting list?`, "Release", () => act(() => E.release(c, p.id), "Released", scoutlist)); });
  });
}

// ---------- market ----------
export function market() {
  const c = C();
  show(`${header("Transfer Market", "Live auctions · funds are reserved when you bid and refunded if outbid", { back: true, home: true })}
    <div class="panel tbl"><div class="rows">
      <div class="prow mk h"><div>Pos</div><div>Age</div><div class="n">Player</div><div>OVR</div><div>Value</div><div>Current</div><div>Your bid</div><div>Ends</div><div></div></div>
      ${c.market.map(l => { const p = l.player, left = l.deadline - c.played;
        return `<div class="prow mk" data-id="${l.lot}"><div>${tag(p.position)}</div><div>${p.age}</div><div class="n">${esc(p.name)} ${rarity(p)} ${edition(p)}</div>
        <div>${ovrBox(p)}</div><div class="num">${E.money(E.value(p))}</div><div class="num gold">${E.money(l.price || l.start)}</div>
        <div class="num ${l.mine ? "neon-ac" : ""}">${l.mine ? E.money(l.mine) : "–"}</div><div>${left <= 0 ? "next match" : left + " match" + (left > 1 ? "es" : "")}</div>
        <div><button class="btn sm" data-bid="${l.lot}">Bid ${E.money(E.minBid(l))}</button></div></div>`; }).join("")}
    </div></div>`, () => {
    document.querySelectorAll("[data-bid]").forEach(b => b.onclick = e => { e.stopPropagation();
      const l = c.market.find(x => x.lot === +b.dataset.bid);
      bidBox(l); });
    document.querySelectorAll(".prow[data-id]").forEach(r => r.onclick = () => playerCard(c.market.find(l => l.lot === +r.dataset.id).player, { list: "market" }));
  });
}

function bidBox(l) {
  const c = C();
  let amt = E.minBid(l);
  const m = modal(`<h2>Bid for ${esc(l.player.name)}</h2>
    <p class="body">Minimum ${E.money(E.minBid(l))}. Your credits: ${E.money(c.credits)}${l.mine ? ` (+${E.money(l.mine)} already reserved)` : ""}.</p>
    <div class="stepper"><button class="btn ghost" data-d="-1">−</button><span class="num gold" id="amt">${E.money(amt)}</span><button class="btn ghost" data-d="1">+</button></div>
    <div class="actions"><button class="btn ghost" data-close>Cancel</button><button class="btn ac" data-ok>Place bid</button></div>`, "small");
  m.querySelectorAll("[data-d]").forEach(b => b.onclick = () => {
    amt = Math.max(E.minBid(l), amt + +b.dataset.d * Math.max(50_000, Math.round(E.minBid(l) * 0.05 / 1000) * 1000));
    m.querySelector("#amt").textContent = E.money(amt);
  });
  m.querySelector("[data-ok]").onclick = () => act(() => E.bid(c, l.lot, amt), "Bid placed", () => { m.close(); market(); });
}

// ---------- hometown ----------
export function hometown(sel = "stadium") {
  const c = C();
  const list = Object.entries(D.FACILITIES).map(([key, f]) => ({ key, name: f.name, lv: c.facilities[key].lv, building: E.building(c, key) }));
  const f = D.FACILITIES[sel], st = c.facilities[sel], cost = E.upgradeCost(c, sel);
  show(`${header("My Hometown", `${E.D.STADIUM_NAMES[Math.max(0, E.facilityLv(c, "stadium") - 1)]} · ${c.supporters.toLocaleString()} supporters`, { back: true, home: true })}
    <div class="townwrap">${A.town(list, sel)}</div>
    <div class="panel bpanel">
      <div class="label">Building</div><h2>${f.name}</h2>
      <div class="num" style="font-size:40px">Lv ${st.lv}<small>/${f.max}</small></div>
      <div class="label neon-cy" style="margin:8px 0">${st.lv ? f.effect(E.facilityLv(c, sel)) : "Not built yet"}</div>
      ${E.building(c, sel) ? `<div class="neon-mg">Under construction: ready in ${st.until - c.played} match${st.until - c.played > 1 ? "es" : ""}</div>` : ""}
      ${cost !== null ? `<div class="label" style="margin-top:12px">Next level: ${f.effect(st.lv + 1)}</div>
        <button class="btn ac" style="margin-top:14px;width:100%" data-up ${E.building(c, sel) ? "disabled" : ""}>${st.lv ? "Upgrade" : "Build"} · ${E.money(cost)}</button>` : `<div class="neon-ac">Maximum level</div>`}
      <div class="label" style="margin-top:14px">Other buildings can be at most one level above the Stadium.</div>
    </div>`, () => {
    document.querySelectorAll(".bld").forEach(g => g.onclick = () => hometown(g.dataset.b));
    const up = document.querySelector("[data-up]");
    if (up) up.onclick = () => confirmBox(`${st.lv ? "Upgrade" : "Build"} ${f.name} for ${E.money(cost)}?`, "Build",
      () => act(() => E.upgrade(c, sel), "Construction started", () => hometown(sel)));
  });
}

// ---------- youth ----------
export function youth() {
  const c = C(), lv = E.facilityLv(c, "academy");
  show(`${header("Youth Academy", lv ? `Lv ${lv} · ${c.youth.length}/${2 + lv} prospects · new intake every 6 matches` : "Build the Youth Academy in My Hometown", { back: true, home: true })}
    <div class="panel tbl"><div class="rows">
      <div class="prow h"><div>Pos</div><div>Age</div><div class="n">Prospect</div><div>OVR</div><div>Max</div><div class="n" style="grid-column:span 3">Scout report</div><div></div></div>
      ${c.youth.map(p => `<div class="prow" data-id="${p.id}"><div>${tag(p.position)}</div><div>${p.age}</div><div class="n">${esc(p.name)} ${rarity(p)}</div>
        <div>${ovrBox(p)}</div><div class="num neon-ac">${E.ratingAt({ ...p, abilities: p.max }, p.position)}</div>
        <div class="label" style="grid-column:span 3;text-align:left">${esc(p.report)}</div><div><button class="btn ghost sm">View</button></div></div>`).join("")
        || `<div class="label" style="padding:20px">${lv ? "No prospects yet. They arrive every 6 matches." : "No academy yet. Build it in My Hometown to discover young talent."}</div>`}
    </div></div>`, () => {
    document.querySelectorAll(".prow[data-id]").forEach(r => r.onclick = () => playerCard(c.youth.find(p => p.id === +r.dataset.id), { list: "youth", refresh: youth }));
  });
}

// ---------- cup ----------
export function cup() {
  const c = C(), cp = c.cup;
  const col = (names, r) => `<div class="bcol"><div class="label">${["Quarter-finals", "Semi-finals", "Final"][r]}</div>
    ${E.cupPairs(names).map(pair => `<div class="tie">${pair.map(n => `<div class="${n === c.name ? "me" : ""} ${cp.rounds[r + 1]?.includes(n) || (r === 2 && cp.champion === n) ? "won" : ""}">${crestOf(n, 26)} ${esc(n)}</div>`).join("")}</div>`).join("")}</div>`;
  const cols = [0, 1, 2].map(r => cp.rounds[r] ? col(cp.rounds[r], r) : `<div class="bcol"><div class="label">${["Quarter-finals", "Semi-finals", "Final"][r]}</div><div class="tie tbd">To be decided</div></div>`).join("");
  show(`${header("Floodlight Cup", `Knockout · draws go to penalties · rounds after league matchdays ${E.CUP_AFTER.join(", ")}`, { back: true, home: true })}
    <div class="panel bracketp">${cols}
      <div class="bcol champ"><div class="label">Champion</div>${cp.champion ? `<div class="tie won">${crestOf(cp.champion, 40)} ${esc(cp.champion)}</div>` : `<div class="trophy-sm">${A.trophy()}</div>`}
      <div class="label">Prizes: ${E.CUP_PRIZE.map(E.money).join(" / ")} + Limit Break for the winner</div></div>
    </div>`);
}

// ---------- league ----------
export function league() {
  const c = C(), rows = E.table(c);
  show(`${header("Standings", E.divisionName(c) + " · Matchday " + Math.min(c.matchday, E.ROUNDS) + "/" + E.ROUNDS, { back: true, home: true })}
    <div class="divstrip">${E.DIVISIONS.map((d, i) => `<div class="${i === c.division ? "on" : ""}">${d}</div>`).join('<span>›</span>')}</div>
    <div class="panel tbl tabbed"><div class="rows">
      <div class="trow h"><div>#</div><div></div><div class="n">Club</div><div>Pts</div><div>P</div><div>W</div><div>D</div><div>L</div><div>F</div><div>A</div><div>GD</div></div>
      ${rows.map((r, i) => `<div class="trow ${r.me ? "me" : ""}">
        <div><div class="rank ${i < 3 ? "up" : i >= E.TEAMS - 3 ? "down" : ""} num">${i + 1}</div></div>
        <div>${crestOf(r.name, 30)}</div><div class="n">${esc(r.name)}</div><div class="num pts">${r.pts}</div><div>${r.p}</div><div>${r.w}</div><div>${r.d}</div><div>${r.l}</div><div>${r.gf}</div><div>${r.ga}</div><div>${r.gd > 0 ? "+" : ""}${r.gd}</div></div>`).join("")}
    </div></div>
    <button class="btn ghost sm" style="position:absolute;right:22px;top:100px;z-index:3" data-go="rankings">Goal & Assist Rankings</button>`);
}

export function schedule() {
  const c = C();
  let rows = "";
  for (let md = 1; md <= E.ROUNDS; md++) {
    const f = E.fixture(md), opp = c.rivals[f.opponent], r = c.results[md - 1];
    const res = r ? `<span class="res ${r[0] > r[1] ? "w" : r[0] < r[1] ? "l" : "d"} num">${r[0]} - ${r[1]}</span>` : md === c.matchday ? `<span class="neon-mg">NEXT</span>` : `<span style="color:var(--dim)">—</span>`;
    rows += `<div class="srow ${md === c.matchday && E.nextFixture(c).type === "league" ? "next" : ""}"><div class="num" style="padding-left:20px">MD ${md}</div><div class="label">${f.home ? "Home" : "Away"}</div>
      <div>${crestOf(opp.name, 30)}</div><div style="font-weight:700;text-transform:uppercase">${esc(opp.name)} <span class="label">TS ${opp.ts}</span></div><div class="res">${res}</div></div>`;
    const ci = E.CUP_AFTER.indexOf(md);
    if (ci >= 0) {
      const done = c.cup.results.find(x => x.round === ci), nx = E.nextFixture(c);
      rows += `<div class="srow cuprow ${nx.type === "cup" && c.cup.round === ci ? "next" : ""}"><div class="num" style="padding-left:20px">CUP</div><div class="label">${E.CUP_ROUNDS[ci]}</div><div>🏆</div>
        <div style="font-weight:700;text-transform:uppercase">${done ? esc(done.opp) : c.cup.alive && c.cup.round === ci ? esc(nx.name) : c.cup.alive ? "To be decided" : "Knocked out"}</div>
        <div class="res">${done ? `<span class="num res ${done.gf > done.ga || (done.pens && done.pens[0] > done.pens[1]) ? "w" : "l"}">${done.gf} - ${done.ga}${done.pens ? ` (${done.pens[0]}-${done.pens[1]} p)` : ""}</span>` : "—"}</div></div>`;
    }
  }
  show(`${header("Schedule", "Season " + c.season + " · " + E.divisionName(c), { back: true, home: true })}
    <div class="panel tbl"><div class="rows">${rows}</div></div>`);
}

export function rankings() {
  const c = C(), all = Object.values(c.scorers);
  const col = (key, title) => `<div class="rankcol"><div class="label">${title}</div>
    ${all.filter(s => s[key] > 0).sort((a, b) => b[key] - a[key]).slice(0, 10).map((s, i) => `<div class="rk ${s.club === c.name ? "me" : ""}">
      <span class="num rkn">${i + 1}</span>${crestOf(s.club, 30)}<div><b>${esc(s.name)}</b><span class="label">${esc(s.club)}</span></div><b class="num gold">${s[key]}</b></div>`).join("")
      || '<div class="label">No goals yet this season</div>'}</div>`;
  show(`${header("Goal & Assist Rankings", E.divisionName(c) + " · Season " + c.season, { back: true, home: true })}
    <div class="panel tbl" style="display:flex;gap:30px">${col("goals", "Goals")}${col("assists", "Assists")}</div>`);
}

// ---------- records & hall of fame ----------
export function records(tab = "trophies") {
  const c = C(), R = c.records;
  const everyone = [...c.players, ...c.hof];
  const best = k => everyone.reduce((b, p) => (!b || p[k] > b[k] ? p : b), null);
  const tabs = { trophies: "Trophy Room", history: "Seasons", hof: "Hall of Fame", records: "Club Records" };
  let body = "";
  if (tab === "trophies") body = `<div class="trophies">${c.trophies.map(t => `<div class="tro">${A.trophy()}<b>${esc(t.name)}</b><span class="label">Season ${t.season}</span></div>`).join("")
    || '<div class="label" style="padding:20px">No trophies yet. Win a league or the Floodlight Cup.</div>'}</div>`;
  if (tab === "history") body = `<div class="prow h hist"><div>Season</div><div class="n">Division</div><div>Pos</div><div>Pts</div><div>W-D-L</div><div>GF:GA</div><div>Cup</div><div class="n">Top scorer</div></div>
    ${c.history.map(s => `<div class="prow hist"><div class="num">${s.season}</div><div class="n">${esc(s.division)}</div><div class="num">${E.ordinal(s.pos)}</div><div class="num pts">${s.pts}</div>
      <div>${s.w}-${s.d}-${s.l}</div><div>${s.gf}:${s.ga}</div><div>${esc(s.cup)}</div><div class="n">${esc(s.top)}</div></div>`).join("") || '<div class="label" style="padding:20px">Finish a season to see it here.</div>'}`;
  if (tab === "hof") body = c.hof.map(p => `<div class="prow"><div>${tag(p.position)}</div><div class="num">${p.ovr}</div><div class="n">${esc(p.name)} ${rarity(p)}</div>
    <div>${p.apps} apps</div><div>${p.goals} g</div><div>${p.assists} a</div><div class="label">Retired S${p.inducted}</div><div></div><div></div></div>`).join("")
    || '<div class="label" style="padding:20px">Players who retire after a great career (40+ apps, 30+ goals or 6★) are inducted here with a snapshot of their career.</div>';
  if (tab === "records") {
    const sc = best("goals"), ap = best("apps"), as = best("assists");
    body = `<div class="recgrid big">
      <div><b class="num">${c.season - 1}</b><span>Seasons completed</span></div>
      <div><b class="num">${c.trophies.length}</b><span>Trophies</span></div>
      <div><b class="num">${R.bigWin ? `${R.bigWin.gf}-${R.bigWin.ga}` : "–"}</b><span>Biggest win${R.bigWin ? " v " + esc(R.bigWin.opp) : ""}</span></div>
      <div><b class="num">${R.bestStreak}</b><span>Longest winning streak</span></div>
      <div><b class="num">${R.highestTS}</b><span>Highest Team Strength</span></div>
      <div><b class="num">${c.mgr.w}-${c.mgr.d}-${c.mgr.l}</b><span>Manager W-D-L</span></div>
      <div><b>${sc ? esc(sc.name) : "–"}</b><span>All-time top scorer (${sc?.goals ?? 0})</span></div>
      <div><b>${ap ? esc(ap.name) : "–"}</b><span>Most appearances (${ap?.apps ?? 0})</span></div>
      <div><b>${as ? esc(as.name) : "–"}</b><span>Most assists (${as?.assists ?? 0})</span></div>
    </div>`;
  }
  show(`${header("Club Records", `Manager Lv ${E.managerLevel(c.mgr.xp)} · ${esc(c.manager)}`, { back: true, home: true })}
    <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button class="tab ${k === tab ? "on" : ""}" data-t="${k}">${v}</button>`).join("")}</div>
    <div class="panel tbl tabbed"><div class="rows">${body}</div></div>`, () => {
    document.querySelectorAll("[data-t]").forEach(b => b.onclick = () => records(b.dataset.t));
  });
}

// ---------- shop & inventory ----------
export function shop() {
  const c = C();
  const names = { free: "Free Contact", standard: "Standard Contact", gold: "Gold Contact", platinum: "Platinum Contact", young: "Youngstar Contact", legend: "Legend Contact", recovery: "Recovery Kit", limit: "Limit Break" };
  show(`${header("Shop", "No real money: everything costs in-game credits or stars", { back: true, home: true })}
    <div class="shopgrid">${D.SHOP.map(s => `<div class="panel shopitem"><h3>${s.name}</h3><p class="label">${s.desc}</p>
      <button class="btn ${s.price.stars ? "mg" : ""} sm" data-buy="${s.id}">${s.price.credits ? E.money(s.price.credits) + " ₵" : s.price.stars + " ✦"}</button></div>`).join("")}</div>
    <div class="panel inv"><div class="label">Inventory</div>${Object.entries(c.items).map(([k, n]) => `<div class="invrow"><span>${names[k] || k}</span><b class="num">${n}</b></div>`).join("")}
      <div class="invrow"><span>Trainers</span><b class="num">${c.trainers.length}</b></div></div>`, () => {
    document.querySelectorAll("[data-buy]").forEach(b => b.onclick = () => {
      const it = D.SHOP.find(s => s.id === b.dataset.buy);
      confirmBox(`Buy ${it.name} for ${it.price.credits ? E.money(it.price.credits) + " credits" : it.price.stars + " stars"}?`, "Buy",
        () => act(() => E.buy(c, it.id, new E.Rng(Date.now() >>> 0)), `Bought ${it.name}`, shop));
    });
  });
}

// ---------- events ----------
export function events() {
  const c = C(), g = c.event.goals, top = D.GOAL_EVENT.at(-1).goals;
  show(`${header("Events", "Season events reset every season", { back: true, home: true })}
    <div class="panel" style="left:22px;right:22px;top:100px;height:300px;padding:26px 34px">
      <h2 class="neon-mg">Goal Rush</h2><p class="label">Score goals in league and cup matches this season to unlock rewards.</p>
      <div class="evbar"><i style="width:${Math.min(100, g / top * 100)}%"></i>${D.GOAL_EVENT.map(m => `<span class="ms ${g >= m.goals ? "got" : ""}" style="left:${m.goals / top * 100}%"><b>${m.goals}</b><em>${m.label}</em></span>`).join("")}</div>
      <div class="num" style="font-size:36px;margin-top:60px">${g} <small class="label">goals this season</small></div>
    </div>
    <div class="panel ac" style="left:22px;right:22px;top:420px;height:290px;padding:26px 34px">
      <h2 class="neon-ac">Sponsor</h2>
      ${c.sponsor ? `<p style="font-size:24px">${esc(c.sponsor.name)} (${c.sponsor.kind}) · ${E.money(c.sponsor.perMatch)} per match, ${E.money(c.sponsor.perWin)} per win</p>
        ${c.sponsor.goalTarget ? `<p class="label">Goal target ${c.sponsor.goals}/${c.sponsor.goalTarget} → bonus ${E.money(c.sponsor.goalBonus)} at season end</p>` : ""}`
        : `<p class="label">No sponsor this season.</p><button class="btn ac" data-sp>Choose a sponsor</button>`}
    </div>`, () => { const b = document.querySelector("[data-sp]"); if (b) b.onclick = () => sponsorPick(events); });
}

export function sponsorPick(after) {
  const c = C();
  const m = modal(`<h2>Choose a sponsor for season ${c.season}</h2>
    <div class="offers">${c.sponsorOffers.map((o, i) => `<div class="panel offer"><div class="label">${o.kind}</div><h3>${esc(o.name)}</h3>
      <div>${E.money(o.perMatch)} per match</div><div>${E.money(o.perWin)} per win</div>
      <div class="label">${o.goalTarget ? `Score ${o.goalTarget} league+cup goals: +${E.money(o.goalBonus)}` : "No goal target"}</div>
      <button class="btn ac sm" data-o="${i}">Sign</button></div>`).join("")}</div>
    <div class="actions"><button class="btn ghost" data-close>Later</button></div>`, "wide");
  m.querySelectorAll("[data-o]").forEach(b => b.onclick = () => act(() => E.chooseSponsor(c, +b.dataset.o), "Sponsor signed", () => { m.close(); after && after(); }));
}

// ---------- inbox ----------
export function inbox() {
  const c = C();
  const rows = c.inbox.map(m => `<div class="mail ${m.read ? "" : "unread"}"><div class="label">Season ${m.season} · MD ${m.md}</div><b>${esc(m.title)}</b><p>${esc(m.body)}</p></div>`).join("");
  for (const m of c.inbox) m.read = true;
  save();
  show(`${header("Inbox", `${c.inbox.length} messages`, { back: true, home: true })}
    <div class="panel tbl"><div class="rows">${rows || '<div class="label">No messages</div>'}</div></div>`);
}

// ---------- settings ----------
export function settings() {
  const c = C();
  show(`${header("Settings", "Club and save", { back: true, home: true })}
    <div class="panel" style="left:22px;right:22px;top:100px;padding:30px 36px">
      <h2>${esc(c.name)}</h2><p class="label">Manager ${esc(c.manager)} · Lv ${E.managerLevel(c.mgr.xp)} · founded season 1 · progress saves on this device automatically</p>
      <div style="display:flex;gap:16px;margin-top:24px">
        <button class="btn ghost" data-x="export">Copy save to clipboard</button>
        <button class="btn ghost" data-x="import">Paste save</button>
        <button class="btn mg" data-x="reset">Delete club</button>
      </div>
      <p class="label" style="margin-top:30px">Floodlight is an independent game. Footballers and clubs use altered names; no real names, photos or likenesses are used.</p>
    </div>`, () => {
    const on = (x, fn) => document.querySelector(`[data-x="${x}"]`).onclick = fn;
    on("export", async () => { try { await navigator.clipboard.writeText(btoa(unescape(encodeURIComponent(JSON.stringify(c))))); toast("Save copied"); } catch { toast("Clipboard not available", true); } });
    on("import", async () => {
      try {
        const txt = await navigator.clipboard.readText();
        const data = E.migrate(JSON.parse(decodeURIComponent(escape(atob(txt.trim())))));
        if (!data) return toast("That is not a Floodlight save", true);
        confirmBox("Replace your current club with the pasted save?", "Replace", () => { S.club = data; save(); go("home"); });
      } catch { toast("Clipboard does not hold a save", true); }
    });
    on("reset", () => confirmBox(`Delete ${esc(c.name)} and start a new club? This cannot be undone.`, "Delete",
      () => { localStorage.removeItem(SAVE_KEY); S.club = null; location.hash = ""; S.screens.create(); }));
  });
}
