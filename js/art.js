// Rendered vector art: crests, trophy, tile scenes and icons. All drawn in SVG with
// metallic gradients and glows so they read as lit 3D objects, with no image files.

let uid = 0;
const id = p => `${p}${++uid}`;

export function initials(name) {
  return name.split(" ").filter(w => w && w !== "FC").map(w => w[0]).join("").slice(0, 3).toUpperCase();
}

export function crest(name, color, size = 80) {
  const g = id("cg"), s = id("cs");
  return `<svg width="${size}" height="${size * 1.15}" viewBox="0 0 100 115">
  <defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a313c"/><stop offset=".5" stop-color="#0a0d12"/><stop offset="1" stop-color="#1b212b"/></linearGradient>
    <linearGradient id="${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <path d="M50 3 L94 16 L90 62 Q84 94 50 112 Q16 94 10 62 L6 16 Z" fill="url(#${g})" stroke="${color}" stroke-width="4" style="filter:drop-shadow(0 0 5px ${color})"/>
  <path d="M50 13 L84 23 L81 60 Q76 86 50 101 Q24 86 19 60 L16 23 Z" fill="none" stroke="${color}" stroke-opacity=".45" stroke-width="1.5"/>
  <path d="M28 40 H72" stroke="${color}" stroke-width="3" stroke-opacity=".8"/>
  <text x="50" y="76" text-anchor="middle" font-family="Orbitron, sans-serif" font-weight="900" font-size="25" fill="#fff" style="filter:drop-shadow(0 0 3px ${color})">${initials(name)}</text>
  <path d="M50 3 L94 16 L92 40 Q50 52 8 40 L6 16 Z" fill="url(#${s})"/>
</svg>`;
}

export function trophy() {
  const m = id("tm"), h = id("th"), b = id("tb");
  return `<svg class="trophy" viewBox="0 0 200 220">
  <defs>
    <linearGradient id="${m}" x1="0" x2="1"><stop offset="0" stop-color="#5d6b78"/><stop offset=".18" stop-color="#f4fbff"/><stop offset=".35" stop-color="#9aa8b5"/>
      <stop offset=".6" stop-color="#e6f2fa"/><stop offset=".82" stop-color="#6b7884"/><stop offset="1" stop-color="#c9d6e0"/></linearGradient>
    <linearGradient id="${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00f0ff" stop-opacity=".9"/><stop offset="1" stop-color="#ff2bd6" stop-opacity=".9"/></linearGradient>
    <linearGradient id="${b}" x1="0" x2="1"><stop offset="0" stop-color="#0b0e13"/><stop offset=".5" stop-color="#2a3340"/><stop offset="1" stop-color="#0b0e13"/></linearGradient>
  </defs>
  <ellipse cx="100" cy="206" rx="70" ry="9" fill="#00f0ff" opacity=".25"/>
  <path d="M58 36 Q14 34 22 76 Q30 106 70 110" fill="none" stroke="url(#${m})" stroke-width="9"/>
  <path d="M142 36 Q186 34 178 76 Q170 106 130 110" fill="none" stroke="url(#${m})" stroke-width="9"/>
  <path d="M48 22 H152 L146 74 Q138 124 100 132 Q62 124 54 74 Z" fill="url(#${m})"/>
  <path d="M48 22 H152 L150 34 H50 Z" fill="#fff" opacity=".35"/>
  <path d="M70 30 Q66 80 86 118" stroke="#fff" stroke-width="5" opacity=".55" fill="none"/>
  <rect x="88" y="130" width="24" height="30" fill="url(#${m})"/>
  <path d="M66 160 H134 L142 196 H58 Z" fill="url(#${b})" stroke="url(#${h})" stroke-width="2.5"/>
  <rect x="74" y="172" width="52" height="10" rx="2" fill="url(#${h})" opacity=".85"/>
</svg>`;
}

export function podium() {
  const f = (x, y, w, h, top, side, front, n) => `
    <path d="M${x} ${y} l${w} 0 l14 -10 l-${w} 0 z" fill="${top}"/>
    <path d="M${x + w} ${y} l14 -10 l0 ${h} l-14 10 z" fill="${side}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${front}"/>
    <text x="${x + w / 2}" y="${y + 34}" text-anchor="middle" font-family="Orbitron" font-weight="900" font-size="26" fill="#000" opacity=".7">${n}</text>`;
  return `<svg viewBox="0 0 220 160" style="width:100%;height:100%">
    ${f(20, 70, 56, 80, "#9df9ff", "#0099a8", "#00e0f0", 2)}
    ${f(80, 40, 60, 110, "#fff6b0", "#a88600", "#ffd84a", 1)}
    ${f(144, 90, 56, 60, "#ffb3ef", "#a0007f", "#ff2bd6", 3)}
  </svg>`;
}

export function calendar() {
  let cells = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
    const on = r === 1 && c === 2;
    cells += `<rect x="${24 + c * 30}" y="${52 + r * 28}" width="24" height="22" rx="3" fill="${on ? "#ff2bd6" : "rgba(255,255,255,.12)"}" ${on ? 'style="filter:drop-shadow(0 0 6px #ff2bd6)"' : ""}/>`;
  }
  return `<svg viewBox="0 0 220 150" style="width:100%;height:100%">
    <rect x="12" y="16" width="196" height="128" rx="10" fill="#0b0f15" stroke="#ff2bd6" stroke-width="2.5" style="filter:drop-shadow(0 0 8px #ff2bd6)"/>
    <rect x="12" y="16" width="196" height="28" rx="10" fill="#ff2bd6" opacity=".85"/>
    <rect x="50" y="6" width="8" height="22" rx="3" fill="#ddd"/><rect x="162" y="6" width="8" height="22" rx="3" fill="#ddd"/>
    ${cells}
  </svg>`;
}

export function playerCards() {
  const card = (x, rot, c, n) => `<g transform="translate(${x} 18) rotate(${rot} 45 70)">
    <rect width="90" height="128" rx="10" fill="#0b0f15" stroke="${c}" stroke-width="2.5" style="filter:drop-shadow(0 0 8px ${c})"/>
    <circle cx="45" cy="48" r="22" fill="${c}" opacity=".85"/><path d="M15 112 Q45 70 75 112 Z" fill="${c}" opacity=".85"/>
    <text x="12" y="24" font-family="Orbitron" font-weight="900" font-size="18" fill="#fff">${n}</text></g>`;
  return `<svg viewBox="0 0 260 170" style="width:100%;height:100%">${card(20, -12, "#b6ff00", 74)}${card(150, 12, "#ff2bd6", 71)}${card(85, 0, "#00f0ff", 78)}</svg>`;
}

export function miniPitch() {
  const spots = [[8, 50, 1], [25, 20, 1], [25, 80, 1], [45, 35, 1], [45, 65, 1], [62, 50, 0], [78, 25, 0], [78, 75, 0], [92, 50, 0]];
  return `<div class="mini-pitch">${spots.map(([x, y, b]) => `<i class="${b ? "b" : ""}" style="left:${x}%;top:${y}%"></i>`).join("")}</div>`;
}

const ICONS = {
  mail: '<rect x="4" y="8" width="24" height="17" rx="2"/><path d="M4 9 L16 18 L28 9"/>',
  gear: '<circle cx="16" cy="16" r="4.5"/><path d="M16 3 V8 M16 24 V29 M3 16 H8 M24 16 H29 M6.8 6.8 L10.3 10.3 M21.7 21.7 L25.2 25.2 M6.8 25.2 L10.3 21.7 M21.7 10.3 L25.2 6.8"/>',
  sub: '<path d="M6 11 H24 L19 6 M26 21 H8 L13 26"/>',
  tactic: '<circle cx="8" cy="9" r="3"/><circle cx="24" cy="23" r="3"/><path d="M11 11 Q20 12 22 20"/><path d="M20 6 L26 12 M26 6 L20 12"/>',
  home: '<path d="M4 12 L16 3 L28 12 V28 H20 V19 H12 V28 H4 Z"/>',
  back: '<path d="M18 6 L8 16 L18 26 M8 16 H28"/>',
  info: '<circle cx="16" cy="16" r="12"/><path d="M16 14 V23 M16 9 V10"/>',
};
export const icon = name => `<svg viewBox="0 0 32 32">${ICONS[name]}</svg>`;

// ---- tile scenes ----
const svgWrap = (inner, vb = "0 0 220 150") => `<svg viewBox="${vb}" style="width:100%;height:100%">${inner}</svg>`;
const glow = c => `style="filter:drop-shadow(0 0 6px ${c})"`;

export function cones() {
  let s = "";
  [[40, 110], [90, 95], [140, 110], [190, 95]].forEach(([x, y], i) => {
    s += `<path d="M${x} ${y - 46} L${x + 16} ${y} H${x - 16} Z" fill="${i % 2 ? "#ff2bd6" : "#b6ff00"}" ${glow(i % 2 ? "#ff2bd6" : "#b6ff00")}/>
      <rect x="${x - 10}" y="${y - 28}" width="20" height="5" fill="#fff" opacity=".8"/><ellipse cx="${x}" cy="${y + 2}" rx="22" ry="5" fill="#000" opacity=".5"/>`;
  });
  return svgWrap(`<path d="M10 128 Q110 100 210 128" stroke="#00f0ff" stroke-width="2" fill="none" stroke-dasharray="6 6" ${glow("#00f0ff")}/>${s}
    <circle cx="112" cy="128" r="9" fill="#fff" ${glow("#fff")}/>`);
}

export function scoutCard() {
  return svgWrap(`<g transform="rotate(-8 110 75)"><rect x="70" y="12" width="84" height="122" rx="8" fill="#f2efe6" ${glow("#ffd84a")}/>
    <text x="112" y="34" text-anchor="middle" font-family="Orbitron" font-size="11" font-weight="900" fill="#333">★★★★★</text>
    <circle cx="112" cy="64" r="18" fill="#2a313c"/><path d="M84 112 Q112 76 140 112 Z" fill="#2a313c"/>
    <circle cx="136" cy="112" r="16" fill="none" stroke="#e0234e" stroke-width="3" opacity=".85"/>
    <text x="136" y="116" text-anchor="middle" font-size="8" font-weight="900" fill="#e0234e" transform="rotate(-20 136 112)">SIGNED</text></g>
    <rect x="22" y="40" width="50" height="70" rx="6" fill="#0b0f15" stroke="#00f0ff" stroke-width="2" ${glow("#00f0ff")} transform="rotate(-18 47 75)"/>
    <rect x="152" y="40" width="50" height="70" rx="6" fill="#0b0f15" stroke="#ff2bd6" stroke-width="2" ${glow("#ff2bd6")} transform="rotate(16 177 75)"/>`);
}

export function gavel() {
  return svgWrap(`<rect x="40" y="112" width="140" height="16" rx="4" fill="#1b212b" stroke="#ffd84a" stroke-width="2" ${glow("#ffd84a")}/>
    <g transform="rotate(-35 120 60)"><rect x="80" y="34" width="70" height="30" rx="6" fill="#ffd84a" ${glow("#ffd84a")}/><rect x="112" y="64" width="8" height="66" rx="3" fill="#c9a227"/></g>
    <text x="40" y="40" font-family="Orbitron" font-weight="900" font-size="22" fill="#b6ff00" ${glow("#b6ff00")}>₵</text>`);
}

export function sprout() {
  return svgWrap(`<path d="M110 130 V70" stroke="#b6ff00" stroke-width="5" ${glow("#b6ff00")}/>
    <path d="M110 86 Q70 80 62 46 Q100 50 110 86" fill="#2bd96b" ${glow("#2bd96b")}/><path d="M110 74 Q150 66 160 32 Q120 38 110 74" fill="#b6ff00" ${glow("#b6ff00")}/>
    <ellipse cx="110" cy="132" rx="50" ry="8" fill="#00f0ff" opacity=".3"/>
    <text x="150" y="120" font-family="Orbitron" font-weight="900" font-size="20" fill="#ffd84a" ${glow("#ffd84a")}>★</text>`);
}

export function bracket() {
  const l = (d) => `<path d="${d}" stroke="#00f0ff" stroke-width="2.5" fill="none" ${glow("#00f0ff")}/>`;
  let s = "";
  for (let i = 0; i < 4; i++) s += `<rect x="14" y="${14 + i * 32}" width="40" height="18" rx="3" fill="#1b212b" stroke="#00f0ff"/>` + `<rect x="166" y="${14 + i * 32}" width="40" height="18" rx="3" fill="#1b212b" stroke="#ff2bd6"/>`;
  s += l("M54 23 H66 V55 H54 M66 39 H80") + l("M54 87 H66 V119 H54 M66 103 H80") + l("M80 39 V103 M80 71 H96");
  s += `<path d="M166 23 H154 V55 H166 M154 39 H140 M166 87 H154 V119 H166 M154 103 H140 M140 39 V103 M140 71 H124" stroke="#ff2bd6" stroke-width="2.5" fill="none" ${glow("#ff2bd6")}/>`;
  return svgWrap(s + `<text x="110" y="80" text-anchor="middle" font-size="30" ${glow("#ffd84a")}>🏆</text>`);
}

export function bars() {
  const hs = [50, 80, 110, 70, 95];
  return svgWrap(hs.map((v, i) => `<rect x="${28 + i * 36}" y="${135 - v}" width="24" height="${v}" rx="3" fill="${["#00f0ff", "#b6ff00", "#ffd84a", "#ff2bd6", "#00f0ff"][i]}" ${glow(["#00f0ff", "#b6ff00", "#ffd84a", "#ff2bd6", "#00f0ff"][i])}/>`).join(""));
}

export function medal() {
  return svgWrap(`<path d="M86 10 L110 60 L134 10" stroke="#ff2bd6" stroke-width="10" fill="none"/><circle cx="110" cy="92" r="40" fill="#ffd84a" ${glow("#ffd84a")}/>
    <circle cx="110" cy="92" r="30" fill="none" stroke="#a88600" stroke-width="3"/><text x="110" y="104" text-anchor="middle" font-family="Orbitron" font-weight="900" font-size="32" fill="#5a4600">1</text>`);
}

export function bag() {
  return svgWrap(`<path d="M60 50 H160 L170 135 H50 Z" fill="#0b0f15" stroke="#b6ff00" stroke-width="3" ${glow("#b6ff00")}/>
    <path d="M85 52 Q85 18 110 18 Q135 18 135 52" stroke="#b6ff00" stroke-width="4" fill="none"/>
    <text x="110" y="108" text-anchor="middle" font-family="Orbitron" font-weight="900" font-size="34" fill="#ffd84a" ${glow("#ffd84a")}>✦</text>`);
}

export function burst() {
  let rays = "";
  for (let i = 0; i < 12; i++) rays += `<path d="M110 75 L${110 + Math.cos(i * Math.PI / 6) * 70} ${75 + Math.sin(i * Math.PI / 6) * 60}" stroke="${i % 2 ? "#ff2bd6" : "#00f0ff"}" stroke-width="3" ${glow(i % 2 ? "#ff2bd6" : "#00f0ff")}/>`;
  return svgWrap(rays + `<circle cx="110" cy="75" r="26" fill="#000" stroke="#ffd84a" stroke-width="3"/><text x="110" y="85" text-anchor="middle" font-family="Orbitron" font-weight="900" font-size="24" fill="#ffd84a">GO</text>`);
}

export function envelope() {
  return svgWrap(`<rect x="40" y="35" width="140" height="90" rx="8" fill="#0b0f15" stroke="#00f0ff" stroke-width="3" ${glow("#00f0ff")}/>
    <path d="M42 38 L110 88 L178 38" stroke="#00f0ff" stroke-width="3" fill="none"/>`);
}

// ---- isometric hometown ----
// buildings: [{key, name, lv, max, building}] ; returns an SVG where each building is a <g data-b=key>.
const ISO = { w: 64, h: 32 };
const iso = (gx, gy) => [800 + (gx - gy) * ISO.w, 120 + (gx + gy) * ISO.h];
function block(gx, gy, w, d, height, top, left, right, stroke) {
  const [x, y] = iso(gx, gy), [x1, y1] = iso(gx + w, gy), [x2, y2] = iso(gx + w, gy + d), [x3, y3] = iso(gx, gy + d);
  const up = (px, py) => `${px},${py - height}`;
  return `<polygon points="${up(x, y)} ${up(x1, y1)} ${up(x2, y2)} ${up(x3, y3)}" fill="${top}" stroke="${stroke}" stroke-width="1.5"/>
    <polygon points="${up(x3, y3)} ${up(x2, y2)} ${x2},${y2} ${x3},${y3}" fill="${left}" stroke="${stroke}" stroke-width="1.5"/>
    <polygon points="${up(x2, y2)} ${up(x1, y1)} ${x1},${y1} ${x2},${y2}" fill="${right}" stroke="${stroke}" stroke-width="1.5"/>`;
}
export const TOWN_LAYOUT = {
  stadium: [4, 3, 3, 2, "#00f0ff"], training: [1, 1, 2, 2, "#b6ff00"], medical: [8, 1, 1, 2, "#ff3b5c"],
  scouting: [1, 5, 2, 1, "#ffd84a"], academy: [5, 7, 2, 1, "#2bd96b"], office: [8, 4, 1, 1, "#9d5cff"], fanclub: [8, 7, 1, 1, "#ff2bd6"],
};
export function town(buildings, sel) {
  let ground = "";
  for (let gx = 0; gx < 10; gx++) for (let gy = 0; gy < 9; gy++) {
    const [x, y] = iso(gx, gy), [x1, y1] = iso(gx + 1, gy), [x2, y2] = iso(gx + 1, gy + 1), [x3, y3] = iso(gx, gy + 1);
    ground += `<polygon points="${x},${y} ${x1},${y1} ${x2},${y2} ${x3},${y3}" fill="${(gx + gy) % 2 ? "#06140c" : "#071a10"}" stroke="rgba(0,240,255,.12)"/>`;
  }
  const roads = [[0, 4, 10, 0.4], [3, 0, 0.4, 9], [7, 0, 0.4, 9]].map(([gx, gy, w, d]) => block(gx, gy, w, d, 0, "#11161f", "#11161f", "#11161f", "rgba(255,255,255,.08)")).join("");
  const order = Object.entries(TOWN_LAYOUT).sort((a, b) => (a[1][0] + a[1][1]) - (b[1][0] + b[1][1]));
  let bld = "";
  for (const [key, [gx, gy, w, d, c]] of order) {
    const b = buildings.find(x => x.key === key);
    const lv = b.lv, hgt = lv ? 18 + lv * 12 : 4, on = sel === key;
    const top = lv ? c : "#1b212b";
    let g = block(gx, gy, w, d, hgt, top, "#0b0f15", "#141a24", on ? "#fff" : c);
    if (key === "stadium" && lv) { // bowl and pitch on top
      const [px, py] = iso(gx + 0.5, gy + 0.4), [qx, qy] = iso(gx + w - 0.5, gy + d - 0.4);
      g += `<ellipse cx="${(px + qx) / 2}" cy="${(py + qy) / 2 - hgt}" rx="${70 + lv * 6}" ry="${30 + lv * 3}" fill="#063a1f" stroke="#fff" stroke-width="2"/>`;
      for (let i = 0; i < Math.min(4, Math.ceil(lv / 2)); i++) {
        const [fx, fy] = iso(gx + (i % 2 ? w : 0), gy + (i > 1 ? d : 0));
        g += `<line x1="${fx}" y1="${fy - hgt}" x2="${fx}" y2="${fy - hgt - 40}" stroke="#ddd" stroke-width="3"/><circle cx="${fx}" cy="${fy - hgt - 42}" r="6" fill="#fff" style="filter:drop-shadow(0 0 10px #aff)"/>`;
      }
    }
    if (b.building) { const [bx, by] = iso(gx + w / 2, gy + d / 2); g += `<text x="${bx}" y="${by - hgt - 14}" text-anchor="middle" font-size="26">🏗️</text>`; }
    const [lx, ly] = iso(gx + w / 2, gy + d / 2);
    g += `<g transform="translate(${lx} ${ly - hgt - (lv ? 34 : 18)})"><rect x="-80" y="-15" width="160" height="28" rx="8" fill="rgba(0,0,0,.8)" stroke="${c}"/>
      <text y="5" text-anchor="middle" font-family="Rajdhani" font-weight="700" font-size="16" fill="#fff">${b.name} · ${lv ? "Lv " + lv : "Build"}</text></g>`;
    bld += `<g class="bld" data-b="${key}" style="cursor:pointer;filter:drop-shadow(0 0 ${on ? 16 : 8}px ${c})">${g}</g>`;
  }
  return `<svg viewBox="140 40 1320 640" style="width:100%;height:100%">${ground}${roads}${bld}</svg>`;
}
