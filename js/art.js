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
  home: '<path d="M4 12 L16 3 L28 12 V28 H20 V19 H12 V28 H4 Z"/>',
  back: '<path d="M18 6 L8 16 L18 26 M8 16 H28"/>',
  info: '<circle cx="16" cy="16" r="12"/><path d="M16 14 V23 M16 9 V10"/>',
};
export const icon = name => `<svg viewBox="0 0 32 32">${ICONS[name]}</svg>`;
