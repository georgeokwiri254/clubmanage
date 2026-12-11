// Shared UI helpers: stage, state, save, header, modals, router.
import * as E from "./club.js";
import * as A from "./art.js";

export const SAVE_KEY = "floodlight.club";
export const stage = document.getElementById("stage");
export const S = { club: null, screens: {}, onLeave: null };

export function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    const c = E.migrate(raw);
    if (c) { S.club = c; save(); return true; }
  } catch { /* unreadable save: onboarding creates a new club */ }
  return false;
}
export const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(S.club));

export function fitStage() {
  const s = Math.min(innerWidth / 1600, innerHeight / 740);
  stage.style.transform = `scale(${s}) translate(-50%, -50%)`;
}

export const h = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const PC = { gk: "var(--gk)", df: "var(--df)", mf: "var(--mf)", fw: "var(--fw)" };
export const pc = pos => PC[E.posGroup(pos)];
export const starStr = n => "★".repeat(n);
export const tag = pos => `<span class="tag" style="--pc:${pc(pos)}">${pos}</span>`;
export const RARITY = ["", "#8a95a5", "#8a95a5", "#4fd1ff", "#4fd1ff", "#b6ff00", "#ff2bd6", "#ffd84a"];
export const BACKDROP = `<div class="backdrop"><div class="sky"></div><div class="photo"></div><div class="stands"></div><div class="beam l"></div><div class="beam r"></div><div class="turf"></div><div class="vignette"></div></div>`;
export const crestOf = (name, size) => A.crest(name, name === S.club.name ? S.club.color : E.rivalColor(name), size);

export function header(title, sub, { back = false, home = false } = {}) {
  const c = S.club, unread = c.inbox.filter(m => !m.read).length;
  return `<div class="hdr">
    ${back ? `<button class="iconbtn" data-go="home">${A.icon("back")}</button>` : A.crest(c.name, c.color, 54)}
    <div class="title"><b>${esc(title)}</b><span>${esc(sub)}</span></div>
    <div class="grow"></div>
    <div class="pill" title="Credits"><i style="background:var(--gold)">₵</i><span class="num">${E.money(c.credits)}</span><b class="plus" data-go="shop">+</b></div>
    <div class="pill" title="Stars"><i style="background:var(--mg)">✦</i><span class="num">${c.stars}</span><b class="plus" data-go="shop">+</b></div>
    <button class="iconbtn badge-host" data-go="inbox">${A.icon("mail")}${unread ? `<b class="dot">${unread}</b>` : ""}</button>
    ${home ? `<button class="iconbtn" data-go="home">${A.icon("home")}</button>` : `<button class="iconbtn" data-go="settings">${A.icon("gear")}</button>`}
  </div>`;
}

export function show(html, bind) {
  if (S.onLeave) { S.onLeave(); S.onLeave = null; }
  stage.innerHTML = BACKDROP + `<div class="screen">${html}</div>`;
  bindGo(stage);
  bind && bind();
}
export function bindGo(root) { root.querySelectorAll("[data-go]").forEach(b => b.onclick = e => { e.stopPropagation(); go(b.dataset.go); }); }

export function modal(inner, cls = "") {
  const m = h(`<div class="shade"><div class="panel sheet ${cls}">${inner}</div></div>`);
  stage.appendChild(m);
  m.close = () => m.remove();
  m.querySelectorAll("[data-close]").forEach(b => b.onclick = m.close);
  bindGo(m);
  return m;
}

// Confirmation for irreversible actions. Calls yes() only on confirm.
export function confirmBox(text, yesLabel, yes) {
  const m = modal(`<h2>Confirm</h2><p class="body">${text}</p>
    <div class="actions"><button class="btn ghost" data-close>Cancel</button><button class="btn mg" data-yes>${esc(yesLabel)}</button></div>`, "small");
  m.querySelector("[data-yes]").onclick = () => { m.close(); yes(); };
}

export function toast(msg, bad = false) {
  stage.querySelector(".toast")?.remove();
  const t = h(`<div class="toast ${bad ? "bad" : ""}">${esc(msg)}</div>`);
  stage.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}
// Run an action that returns "" on success or an error message.
export function act(fn, okMsg, after) {
  const err = fn();
  if (err) { toast(err, true); return false; }
  save();
  if (okMsg) toast(okMsg);
  after && after();
  return true;
}

export function go(name) {
  if (location.hash === "#" + name) route(); else location.hash = name;
}
export function route() {
  if (!S.club) return S.screens.create();
  const [name, arg] = location.hash.slice(1).split("/");
  (S.screens[name] || S.screens.home)(arg);
}

export function abilityBars(p, keys = E.ABILITIES) {
  return keys.map(k => `<div class="abar"><span>${E.ABILITY_NAMES[k]}</span>
    <div class="track"><div class="cap" style="width:${Math.min(100, p.max?.[k] ?? 0)}%"></div><div class="fill" style="width:${Math.min(100, p.abilities[k])}%"></div></div>
    <span class="num">${p.abilities[k]}<small>/${p.max?.[k] ?? "–"}</small></span></div>`).join("");
}

export function status(p) {
  const s = [];
  if (p.injury) s.push(`<span class="st inj" title="Injured">✚ ${p.injury}</span>`);
  if (p.suspended) s.push(`<span class="st sus" title="Suspended">■ ${p.suspended}</span>`);
  return s.join("");
}
export const fitBar = p => `<div class="fitbar" title="Fitness ${p.fitness}"><i style="width:${p.fitness}%;background:${p.fitness > 70 ? "var(--ac)" : p.fitness > 45 ? "var(--gold)" : "var(--fw)"}"></i></div>`;
export const condArrow = p => `<span class="cond c${p.condition}" title="Condition">${["▼", "↘", "▶", "↗", "▲"][p.condition]}</span>`;
