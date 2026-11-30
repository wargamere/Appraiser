// Appraiser's Desk: procedural SVG art for items, customers and the shop.
(() => {
  "use strict";
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const chance = (p) => Math.random() < p;
  const rgb = (h) => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map((c) => c + c).join(""); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  const lt = (c, t = 0.4) => mix(c, "#ffffff", t);
  const dk = (c, t = 0.4) => mix(c, "#000000", t);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ============ palettes ============
  function palette(choose = pick) {
    return {
      metal: choose([["#e2bb62", "#94702a"], ["#d3d6db", "#80868f"], ["#d0925f", "#85532f"]]),
      silver: choose([["#dfe3e8", "#878e98"], ["#e8e4da", "#958f83"]]),
      glaze: choose([["#2f63ad", "#eef2f8"], ["#21806a", "#f2f0e6"], ["#a93b31", "#f5ecdc"], ["#5f3f9e", "#f1ebf6"], ["#1f5f7a", "#f4efe2"]]),
      gem: choose(["#d0263c", "#1f7fd6", "#1f9e58", "#e8f1ff", "#7b3fbf", "#e39b1f"]),
      cover: choose(["#6b1f24", "#1f3b5a", "#2b4a2b", "#5a3a22", "#2a2a2a", "#4a2050"]),
      sky: choose([["#f8d49a", "#d8794e"], ["#bcdcf2", "#4d7fb0"], ["#dfe7d2", "#7a9a6b"], ["#f0c2b6", "#7d4f6d"]]),
      hill: choose(["#4c6b3a", "#5b4a33", "#3c5a5a", "#6b5a3a"]),
      wood: choose([["#b0602e", "#5e2c10"], ["#94501c", "#4a230a"], ["#c27a34", "#6e3a10"], ["#82401c", "#3c1a08"]]),
      sea: choose([["#d6c494", "#a28d5a"], ["#9cc2cf", "#5f8ea3"], ["#e0d2a8", "#b3a06c"]]),
      leather: choose(["#1c1c1c", "#3a2a1f", "#2b2f3a"]),
    };
  }

  // ============ item shading defs ============
  function itemDefs(it, I) {
    const p = it.palette, [m0, m1] = p.metal, [s0, s1] = p.silver, [w0, w1] = p.wood;
    return `
    <linearGradient id="gm${I}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt(m0, 0.55)}"/><stop offset=".28" stop-color="${m0}"/><stop offset=".55" stop-color="${dk(m1, 0.12)}"/><stop offset=".8" stop-color="${m0}"/><stop offset="1" stop-color="${lt(m0, 0.3)}"/></linearGradient>
    <radialGradient id="gmr${I}" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${lt(m0, 0.6)}"/><stop offset=".45" stop-color="${m0}"/><stop offset="1" stop-color="${dk(m1, 0.2)}"/></radialGradient>
    <linearGradient id="gs${I}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${dk(s1, 0.25)}"/><stop offset=".16" stop-color="${s0}"/><stop offset=".3" stop-color="#ffffff"/><stop offset=".48" stop-color="${s1}"/><stop offset=".66" stop-color="${s0}"/><stop offset=".82" stop-color="#f7f8fa"/><stop offset="1" stop-color="${dk(s1, 0.3)}"/></linearGradient>
    <radialGradient id="gsr${I}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="${s0}"/><stop offset=".8" stop-color="${s1}"/><stop offset="1" stop-color="${dk(s1, 0.35)}"/></radialGradient>
    <linearGradient id="gw${I}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lt(w0, 0.18)}"/><stop offset=".5" stop-color="${w0}"/><stop offset="1" stop-color="${w1}"/></linearGradient>
    <radialGradient id="gwr${I}" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="${lt(w0, 0.4)}"/><stop offset=".55" stop-color="${w0}"/><stop offset="1" stop-color="${w1}"/></radialGradient>
    <radialGradient id="gg${I}" cx=".34" cy=".28" r=".95"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="${p.glaze[1]}"/><stop offset="1" stop-color="${dk(p.glaze[1], 0.28)}"/></radialGradient>
    <linearGradient id="sh${I}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".1"/><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>
    <linearGradient id="gold${I}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e092"/><stop offset=".28" stop-color="#cf9f40"/><stop offset=".52" stop-color="#7a561a"/><stop offset=".78" stop-color="#e6be60"/><stop offset="1" stop-color="#a0742a"/></linearGradient>
    <linearGradient id="sky${I}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[1]}"/><stop offset="1" stop-color="${p.sky[0]}"/></linearGradient>
    <radialGradient id="gem${I}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${lt(p.gem, 0.65)}"/><stop offset=".5" stop-color="${p.gem}"/><stop offset="1" stop-color="${dk(p.gem, 0.5)}"/></radialGradient>
    <linearGradient id="lea${I}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt(p.cover, 0.2)}"/><stop offset=".5" stop-color="${p.cover}"/><stop offset="1" stop-color="${dk(p.cover, 0.4)}"/></linearGradient>
    <linearGradient id="steel${I}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bcc3cc"/><stop offset=".6" stop-color="#f1f4f7"/><stop offset="1" stop-color="#848e9a"/></linearGradient>
    <radialGradient id="sea${I}" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="${lt(p.sea[0], 0.4)}"/><stop offset=".6" stop-color="${p.sea[0]}"/><stop offset="1" stop-color="${dk(p.sea[1], 0.35)}"/></radialGradient>
    <radialGradient id="ball${I}" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
    <radialGradient id="shine${I}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <pattern id="dots${I}" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${p.leather}"/><circle cx="2.5" cy="2.5" r="1.1" fill="#fff" opacity=".08"/></pattern>
    <radialGradient id="lens${I}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#5a6fa8"/><stop offset=".45" stop-color="#1b2447"/><stop offset="1" stop-color="#04060e"/></radialGradient>
    <radialGradient id="dial${I}" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fffdf7"/><stop offset="1" stop-color="#e6d9bd"/></radialGradient>
    <linearGradient id="mir${I}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9f1f6"/><stop offset=".45" stop-color="#9fb3c2"/><stop offset=".55" stop-color="#dfe9f0"/><stop offset="1" stop-color="#6f8596"/></linearGradient>`;
  }

  // Deterministic per-item noise, so redraws look the same.
  const noise = (seed, n) => { const x = Math.sin((seed * 1000 + n) * 12.9898) * 43758.5453; return x - Math.floor(x); };

  function drawArt(it, I) {
    const p = it.palette, s = it.seed, u = (k) => `url(#${k}${I})`;
    const r = (n) => noise(s, n);
    const v = it.variant || 0;
    switch (it.catKey) {
      case "watch": {
        const hh = s * 6.28, mm = s * 40;
        const D = [{ dial: u("dial"), num: "#2a2a2a", tick: "#333", hand: "#1c2b55", labels: ["XII", "III", "VI", "IX"] },
          { dial: "#17130f", num: "#e3c27a", tick: "#cbb27a", hand: "#ecd9a4", labels: ["12", "3", "6", "9"] },
          { dial: "#1e3a66", num: "#f2ecdf", tick: "#c9d6ea", hand: "#f2ecdf", labels: ["12", "3", "6", "9"] }][v] || {};
        const roman = D.labels.map((t, k) => { const rad = (k * 90 - 90) * Math.PI / 180; return `<text x="${150 + Math.cos(rad) * 52}" y="${160 + Math.sin(rad) * 52 + 5}" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="${D.num}">${t}</text>`; }).join("");
        return `
          <path d="M163 54 q70 -26 104 34 q20 44 -12 92" fill="none" stroke="${u("gm")}" stroke-width="6" stroke-dasharray="7 3" stroke-linecap="round"/>
          <circle cx="150" cy="48" r="15" fill="none" stroke="${u("gm")}" stroke-width="7"/>
          <rect x="139" y="60" width="22" height="18" rx="4" fill="${u("gm")}"/>
          ${[0, 1, 2, 3, 4].map((i) => `<line x1="${142 + i * 4}" y1="62" x2="${142 + i * 4}" y2="76" stroke="${dk(p.metal[1], 0.3)}" stroke-width="1"/>`).join("")}
          <circle cx="150" cy="160" r="90" fill="${u("gmr")}"/>
          <circle cx="150" cy="160" r="90" fill="none" stroke="${dk(p.metal[1], 0.35)}" stroke-width="2"/>
          <circle cx="150" cy="160" r="81" fill="none" stroke="${u("gm")}" stroke-width="7"/>
          <circle cx="150" cy="160" r="73" fill="${D.dial}"/>
          <circle cx="150" cy="160" r="73" fill="none" stroke="#00000030" stroke-width="3"/>
          <circle cx="150" cy="160" r="65" fill="none" stroke="#3a3a3a" stroke-width=".8"/>
          ${Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0; return `<line x1="${150 + Math.cos(a) * (big ? 61 : 63)}" y1="${160 + Math.sin(a) * (big ? 61 : 63)}" x2="${150 + Math.cos(a) * 66}" y2="${160 + Math.sin(a) * 66}" stroke="${D.tick}" stroke-width="${big ? 2 : 0.7}"/>`; }).join("")}
          ${roman}
          <circle cx="150" cy="198" r="11" fill="none" stroke="${D.tick}" stroke-width=".8"/>
          <line x1="150" y1="198" x2="${150 + 9 * Math.cos(s * 90)}" y2="${198 + 9 * Math.sin(s * 90)}" stroke="#7a1f1f" stroke-width="1.2"/>
          <g stroke="${D.hand}" stroke-linecap="round" fill="none">
            <line x1="150" y1="160" x2="${150 + 36 * Math.cos(hh)}" y2="${160 + 36 * Math.sin(hh)}" stroke-width="4"/>
            <circle cx="${150 + 28 * Math.cos(hh)}" cy="${160 + 28 * Math.sin(hh)}" r="4" stroke-width="2"/>
            <line x1="150" y1="160" x2="${150 + 55 * Math.cos(mm)}" y2="${160 + 55 * Math.sin(mm)}" stroke-width="2.6"/>
            <circle cx="${150 + 44 * Math.cos(mm)}" cy="${160 + 44 * Math.sin(mm)}" r="3.2" stroke-width="1.6"/>
          </g>
          <circle cx="150" cy="160" r="5" fill="${u("gm")}" stroke="#333" stroke-width=".6"/>
          <path d="M92 118 a72 72 0 0 1 88 -30" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".28"/>
          <path d="M98 130 a64 64 0 0 1 14 -22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>`;
      }
      case "vase": {
        const body = "M118 48 h64 v12 q-4 12 -8 26 q48 38 44 102 q-4 60 -44 80 h-48 q-40 -20 -44 -80 q-4 -64 44 -102 q-4 -14 -8 -26 z";
        const flower = (cx, cy, k, sc = 1) => `<g transform="translate(${cx} ${cy}) rotate(${r(k) * 60}) scale(${sc})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-9" rx="5" ry="9" transform="rotate(${a})" fill="${p.glaze[0]}" opacity=".85"/>`).join("")}<circle r="4" fill="${lt(p.glaze[0], 0.6)}"/></g>`;
        if (v === 1) {
          const slim = "M138 48 h24 v40 q2 14 20 34 q30 34 26 84 q-4 40 -34 56 h-48 q-30 -16 -34 -56 q-4 -50 26 -84 q18 -20 20 -34 z";
          return `
          <path d="${slim}" fill="${u("gg")}" stroke="${dk(p.glaze[1], 0.35)}" stroke-width="1.5"/>
          <path d="M98 150 q52 14 104 0 l2 10 q-54 16 -108 0z" fill="${p.glaze[0]}"/>
          ${flower(126, 196, 1, 0.9)}${flower(174, 196, 2, 0.9)}${flower(150, 182, 3, 0.7)}
          <path d="M100 232 q50 14 100 0" stroke="${p.glaze[0]}" stroke-width="5" fill="none"/>
          <path d="M140 96 h20 M140 104 h20" stroke="${p.glaze[0]}" stroke-width="3"/>
          <path d="${slim}" fill="${u("sh")}"/>
          <path d="M112 150 q-12 44 4 92" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".5"/>
          <ellipse cx="150" cy="49" rx="14" ry="4" fill="${dk(p.glaze[1], 0.5)}"/>
          <path d="M126 262 h48 l-4 6 h-40z" fill="${dk(p.glaze[1], 0.25)}"/>`;
        }
        if (v === 2) {
          const jar = "M110 92 q-38 30 -40 86 q0 54 40 84 h80 q40 -30 40 -84 q-2 -56 -40 -86 z";
          return `
          <path d="${jar}" fill="${u("gg")}" stroke="${dk(p.glaze[1], 0.35)}" stroke-width="1.5"/>
          ${Array.from({ length: 7 }, (_, k) => `<g transform="translate(${92 + r(40 + k) * 116} ${120 + r(50 + k) * 110})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-4.5" r="4" transform="rotate(${a})" fill="${p.glaze[0]}" opacity=".8"/>`).join("")}<circle r="2" fill="${lt(p.glaze[0], 0.7)}"/></g>`).join("")}
          <path d="M84 120 q66 -20 132 0" stroke="${p.glaze[0]}" stroke-width="6" fill="none"/>
          <path d="M80 236 q70 20 140 0" stroke="${p.glaze[0]}" stroke-width="6" fill="none"/>
          <path d="${jar}" fill="${u("sh")}"/>
          <path d="M94 140 q-14 50 6 98" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".5"/>
          <path d="M104 94 q46 -54 92 0 z" fill="${u("gg")}" stroke="${dk(p.glaze[1], 0.35)}" stroke-width="1.5"/>
          <path d="M112 86 q38 -22 76 0" stroke="${p.glaze[0]}" stroke-width="4" fill="none"/>
          <circle cx="150" cy="50" r="9" fill="${p.glaze[0]}"/><ellipse cx="150" cy="94" rx="46" ry="5" fill="${dk(p.glaze[1], 0.2)}"/>
          <path d="M126 262 h48 l-4 6 h-40z" fill="${dk(p.glaze[1], 0.25)}"/>`;
        }
        return `
          <path d="${body}" fill="${u("gg")}" stroke="${dk(p.glaze[1], 0.35)}" stroke-width="1.5"/>
          <path d="M92 142 q58 20 116 0 l2 12 q-60 22 -120 0z" fill="${p.glaze[0]}"/>
          <path d="M94 146 ${Array.from({ length: 11 }, (_, i) => `l5 ${i % 2 ? -5 : 5} l5 ${i % 2 ? 5 : -5}`).join(" ")}" fill="none" stroke="${lt(p.glaze[0], 0.75)}" stroke-width="1.6"/>
          ${flower(116, 192, 1)}${flower(150, 202, 2)}${flower(184, 192, 3)}
          <path d="M128 212 q10 18 22 8 M172 212 q-10 18 -22 8" stroke="${p.glaze[0]}" stroke-width="2" fill="none"/>
          <path d="M96 236 q54 18 108 0" stroke="${p.glaze[0]}" stroke-width="4" fill="none"/>
          <path d="M130 100 q20 -14 40 0 q-20 26 -40 0z" fill="${p.glaze[0]}" opacity=".85"/>
          <path d="${body}" fill="${u("sh")}"/>
          <path d="M106 128 q-16 54 4 112" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".55"/>
          <path d="M126 64 q-4 14 -6 24" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".6"/>
          <ellipse cx="150" cy="50" rx="32" ry="7" fill="${dk(p.glaze[1], 0.15)}"/>
          <ellipse cx="150" cy="50" rx="24" ry="4" fill="${dk(p.glaze[1], 0.55)}"/>
          <path d="M126 262 h48 l-4 6 h-40z" fill="${dk(p.glaze[1], 0.25)}"/>`;
      }
      case "painting": {
        const trees = Array.from({ length: 4 }, (_, i) => { const x = 82 + r(10 + i) * 130, y = 186 + r(20 + i) * 10, h = 18 + r(30 + i) * 16; return `<path d="M${x} ${y} l${-h * 0.35} 0 l${h * 0.35} ${-h} l${h * 0.35} ${h}z" fill="${dk(p.hill, 0.35)}"/><rect x="${x - 1.5}" y="${y}" width="3" height="5" fill="#3a2a1a"/>`; }).join("");
        const hx = 96 + r(5) * 100;
        return `
          <rect x="40" y="50" width="220" height="200" rx="3" fill="${u("gold")}"/>
          <rect x="40" y="50" width="220" height="200" rx="3" fill="none" stroke="#5a3d10" stroke-width="2"/>
          <rect x="52" y="62" width="196" height="176" fill="none" stroke="${u("gold")}" stroke-width="5"/>
          <rect x="58" y="68" width="184" height="164" fill="#4a3210"/>
          ${[[46, 56], [254, 56], [46, 244], [254, 244]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${u("gold")}" stroke="#6a4a14" stroke-width="1"/>`).join("")}
          <path d="M120 56 q30 -10 60 0 M120 244 q30 10 60 0" stroke="#fff2b8" stroke-width="2" fill="none" opacity=".6"/>
          ${v === 1 ? `
          <rect x="64" y="74" width="172" height="152" fill="#2a1d12"/>
          <ellipse cx="150" cy="140" rx="90" ry="70" fill="${p.hill}" opacity=".35"/>
          <path d="M92 226 q6 -54 58 -60 q52 6 58 60z" fill="${p.cover}"/>
          <path d="M132 170 l18 20 18 -20 -6 -6 -12 12 -12 -12z" fill="#efe6d0"/>
          <rect x="142" y="150" width="16" height="22" fill="#e2b896"/>
          <ellipse cx="150" cy="128" rx="24" ry="30" fill="#ecc6a2"/>
          <path d="M126 124 q2 -36 26 -34 q24 0 24 34 q-6 -20 -24 -22 q-18 4 -26 22z" fill="${dk(p.hill, 0.4)}"/>
          <circle cx="141" cy="128" r="2.2" fill="#2a1a10"/><circle cx="159" cy="128" r="2.2" fill="#2a1a10"/>
          <path d="M145 144 q5 3 10 0" stroke="#8a4a3a" stroke-width="1.6" fill="none"/>
          <ellipse cx="138" cy="118" rx="6" ry="10" fill="#fff" opacity=".12"/>` : v === 2 ? `
          <rect x="64" y="74" width="172" height="152" fill="${dk(p.sky[1], 0.35)}"/>
          <path d="M64 74 q50 40 30 152 h-30z" fill="${p.cover}" opacity=".7"/>
          <rect x="64" y="186" width="172" height="40" fill="#5a3a20"/><rect x="64" y="186" width="172" height="4" fill="#7a5a34"/>
          <path d="M180 120 h16 v-20 h-16z M176 120 q12 -6 24 0 v62 h-24z" fill="#2f4a3a"/><ellipse cx="184" cy="140" rx="3" ry="16" fill="#fff" opacity=".25"/>
          <path d="M96 168 q40 30 80 0 z" fill="#d9c9a8"/><path d="M96 168 h80" stroke="#a8977a" stroke-width="2"/>
          <circle cx="118" cy="160" r="12" fill="#c0392b"/><circle cx="138" cy="156" r="13" fill="#e3a52a"/><circle cx="156" cy="162" r="11" fill="#7a9a3a"/>
          <ellipse cx="130" cy="150" rx="8" ry="11" fill="#6a2a6a"/><circle cx="114" cy="155" r="3" fill="#fff" opacity=".4"/>
          <circle cx="210" cy="190" r="9" fill="#c0392b"/>` : v === 3 ? `
          <rect x="64" y="74" width="172" height="152" fill="${u("sky")}"/>
          <circle cx="${180 - s * 60}" cy="104" r="12" fill="#fff6d6" opacity=".85"/>
          <rect x="64" y="160" width="172" height="66" fill="${mix(p.sky[1], "#1f3a4a", 0.6)}"/>
          ${[170, 182, 196, 210].map((y, k) => `<path d="M64 ${y} ${Array.from({ length: 9 }, () => "q10 -5 20 0").join(" ")}" stroke="#fff" stroke-width="1.4" fill="none" opacity="${0.5 - k * 0.08}"/>`).join("")}
          <g transform="translate(${100 + s * 50} 160)"><path d="M-26 0 h52 l-8 10 h-36z" fill="#2a1a10"/><path d="M0 0 v-52 M-2 -50 l-22 44 h22z M2 -46 l20 40 h-20z" stroke="#2a1a10" stroke-width="2" fill="#efe6d0"/></g>` : `
          <rect x="64" y="74" width="172" height="152" fill="${u("sky")}"/>
          <circle cx="${100 + s * 100}" cy="${104 + r(4) * 20}" r="15" fill="#fff6d6" opacity=".9"/>
          <g fill="#fff" opacity=".7"><ellipse cx="${90 + r(6) * 40}" cy="96" rx="22" ry="7"/><ellipse cx="${170 + r(7) * 40}" cy="110" rx="26" ry="6"/></g>
          <path d="M64 168 l30 -26 l24 16 l30 -34 l34 28 l22 -14 l32 24 v12 h-172z" fill="${mix(p.hill, p.sky[0], 0.5)}"/>
          <path d="M64 190 q40 -34 84 -10 q40 -30 88 2 v44 h-172z" fill="${p.hill}"/>
          <rect x="64" y="200" width="172" height="26" fill="${mix(p.sky[0], p.hill, 0.4)}"/>
          <path d="M70 206 h40 M120 212 h50 M180 207 h40 M90 218 h60" stroke="#fff" stroke-width="1.2" opacity=".5"/>
          ${trees}
          <rect x="${hx}" y="176" width="16" height="12" fill="#e8dcc4"/><path d="M${hx - 3} 177 l11 -9 l11 9z" fill="#8a3a2a"/><rect x="${hx + 6}" y="181" width="4" height="7" fill="#3a2a1a"/>`}
          <rect x="64" y="74" width="172" height="152" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="4"/>
          <path d="M64 74 L236 74 L64 226 Z" fill="#fff" opacity=".07"/>`;
      }
      case "coin": {
        const legend = ["• FIDES • ET • LABOR •", "• REX • ET • IMPERATOR •", "• DEO • GRATIA • REGINA •", "• CONCORDIA • ANNO •"][Math.floor(r(77) * 4)];
        const mc = mix(p.metal[0], p.metal[1], 0.35), md = dk(p.metal[1], 0.3);
        const emblem = v === 1
          ? `<path d="M126 118 h48 v34 q0 26 -24 36 q-24 -10 -24 -36z" fill="${md}" transform="translate(2 2)" opacity=".5"/><path d="M126 118 h48 v34 q0 26 -24 36 q-24 -10 -24 -36z" fill="${mc}" stroke="${lt(p.metal[0], 0.5)}" stroke-width="1.5"/><path d="M150 118 v70 M126 148 h48" stroke="${md}" stroke-width="2"/><path d="M130 112 l6 -14 7 10 7 -14 7 14 7 -10 6 14z" fill="${mc}" stroke="${md}" stroke-width="1"/>`
          : v === 2
          ? `<path d="M150 112 q-8 6 -6 14 q-30 -14 -44 4 q16 0 30 10 q-14 4 -18 16 q14 -6 24 -2 l-8 30 h44 l-8 -30 q10 -4 24 2 q-4 -12 -18 -16 q14 -10 30 -10 q-14 -18 -44 -4 q2 -8 -6 -14z" fill="${mc}" stroke="${md}" stroke-width="1.2"/><circle cx="147" cy="120" r="1.6" fill="${md}"/>`
          : "";
        const bust = "M126 186 q-6 -50 18 -76 q24 -16 38 4 q7 11 0 20 l9 11 -11 5 q5 15 -9 24 q-11 9 -15 20z";
        return `
          <circle cx="150" cy="150" r="98" fill="${dk(p.metal[1], 0.2)}"/>
          <circle cx="150" cy="150" r="96" fill="${u("gmr")}"/>
          <circle cx="150" cy="150" r="94" fill="none" stroke="${dk(p.metal[1], 0.3)}" stroke-width="4" stroke-dasharray="1.6 2.4"/>
          <circle cx="150" cy="150" r="84" fill="none" stroke="${u("gm")}" stroke-width="4"/>
          <circle cx="150" cy="150" r="81" fill="none" stroke="${dk(p.metal[1], 0.2)}" stroke-width="1" stroke-dasharray="2 3"/>
          <path id="cp${I}" d="M88 150 a62 62 0 0 1 124 0" fill="none"/>
          <text font-family="Georgia,serif" font-size="12.5" letter-spacing="1.5" fill="${dk(p.metal[1], 0.35)}"><textPath href="#cp${I}" startOffset="50%" text-anchor="middle">${legend}</textPath></text>
          ${emblem || `<path d="${bust}" fill="${dk(p.metal[1], 0.3)}" transform="translate(2.5 2.5)" opacity=".6"/>
          <path d="${bust}" fill="${mix(p.metal[0], p.metal[1], 0.35)}"/>
          <path d="M144 110 q24 -16 38 4" stroke="${lt(p.metal[0], 0.6)}" stroke-width="2" fill="none"/>
          <path d="M150 118 q10 -8 22 -2 M146 132 q12 -6 22 0" stroke="${dk(p.metal[1], 0.15)}" stroke-width="1.3" fill="none"/>`}
          <path d="M122 232 h56" stroke="${dk(p.metal[1], 0.25)}" stroke-width="1.5"/>
          <ellipse cx="112" cy="104" rx="34" ry="14" transform="rotate(-40 112 104)" fill="${u("shine")}" opacity=".45"/>`;
      }
      case "ring": {
        const cx = 150, cy = 90, R = 30, rt = 15;
        const pts = (rad, off = 22.5) => Array.from({ length: 8 }, (_, k) => { const a = ((k * 45 + off) * Math.PI) / 180; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.9]; });
        const o = pts(R), t = pts(rt);
        const facets = o.map((pt, k) => { const n = (k + 1) % 8; return `<path d="M${pt[0]} ${pt[1]} L${o[n][0]} ${o[n][1]} L${t[n][0]} ${t[n][1]} L${t[k][0]} ${t[k][1]}Z" fill="${k % 2 ? lt(p.gem, 0.2) : dk(p.gem, 0.25)}" opacity=".85"/>`; }).join("");
        const band = `
          <ellipse cx="150" cy="182" rx="80" ry="64" fill="none" stroke="${dk(p.metal[1], 0.3)}" stroke-width="22"/>
          <ellipse cx="150" cy="182" rx="80" ry="64" fill="none" stroke="${u("gm")}" stroke-width="18"/>
          <ellipse cx="150" cy="182" rx="71" ry="55" fill="none" stroke="${dk(p.metal[1], 0.45)}" stroke-width="2"/>
          <path d="M86 150 a80 64 0 0 1 46 -30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>
          <rect x="130" y="238" width="40" height="5" rx="2" fill="${dk(p.metal[1], 0.2)}" opacity=".6"/>`;
        if (v === 1) return `${band}
          <path d="M118 128 l32 -10 32 10 -8 14 h-48z" fill="${u("gm")}"/>
          ${Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; return `<circle cx="${150 + Math.cos(a) * 30}" cy="${92 + Math.sin(a) * 27}" r="4.2" fill="#f4f8ff" stroke="${u("gm")}" stroke-width="1.2"/>`; }).join("")}
          <circle cx="150" cy="92" r="21" fill="${u("gem")}" stroke="${u("gm")}" stroke-width="2"/>
          <circle cx="150" cy="92" r="12" fill="${lt(p.gem, 0.3)}" opacity=".6"/>
          <g class="twinkle" transform="translate(140 82)"><path d="M0 -10 L2 -2 L10 0 L2 2 L0 10 L-2 2 L-10 0 L-2 -2Z" fill="#fff"/></g>`;
        if (v === 2) return `${band}
          <path d="M108 136 q42 -18 84 0 l-6 10 h-72z" fill="${u("gm")}"/>
          <ellipse cx="150" cy="100" rx="44" ry="34" fill="${dk(p.metal[1], 0.3)}"/>
          <ellipse cx="150" cy="98" rx="42" ry="32" fill="${u("gmr")}"/>
          <ellipse cx="150" cy="98" rx="30" ry="22" fill="none" stroke="${dk(p.metal[1], 0.35)}" stroke-width="2"/>
          <text x="150" y="108" text-anchor="middle" font-family="Georgia,serif" font-size="28" font-style="italic" fill="${dk(p.metal[1], 0.4)}">${"ABCDEHMRSW"[Math.floor(r(9) * 10)]}</text>
          <ellipse cx="132" cy="84" rx="14" ry="6" fill="#fff" opacity=".35" transform="rotate(-20 132 84)"/>`;
        return `
          <ellipse cx="150" cy="182" rx="80" ry="64" fill="none" stroke="${dk(p.metal[1], 0.3)}" stroke-width="22"/>
          <ellipse cx="150" cy="182" rx="80" ry="64" fill="none" stroke="${u("gm")}" stroke-width="18"/>
          <ellipse cx="150" cy="182" rx="71" ry="55" fill="none" stroke="${dk(p.metal[1], 0.45)}" stroke-width="2"/>
          <path d="M86 150 a80 64 0 0 1 46 -30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>
          <path d="M200 232 a80 64 0 0 0 26 -22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".3"/>
          <path d="M120 126 l30 -12 30 12 -8 16 h-44z" fill="${u("gm")}" stroke="${dk(p.metal[1], 0.3)}" stroke-width="1"/>
          ${[[-26, 4], [26, 4], [-14, 24], [14, 24]].map(([dx, dy]) => `<path d="M${cx + dx} ${cy + dy} l${dx > 0 ? 6 : -6} ${14} l${dx > 0 ? -6 : 6} 6z" fill="${u("gm")}"/>`).join("")}
          <path d="${o.map((q, k) => `${k ? "L" : "M"}${q[0]} ${q[1]}`).join(" ")}Z" fill="${u("gem")}"/>
          ${facets}
          <path d="${t.map((q, k) => `${k ? "L" : "M"}${q[0]} ${q[1]}`).join(" ")}Z" fill="${lt(p.gem, 0.35)}" opacity=".9"/>
          <path d="${o.map((q, k) => `${k ? "L" : "M"}${q[0]} ${q[1]}`).join(" ")}Z" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>
          <g class="twinkle" transform="translate(${cx - 10} ${cy - 12})"><path d="M0 -10 L2 -2 L10 0 L2 2 L0 10 L-2 2 L-10 0 L-2 -2Z" fill="#fff"/></g>
          <rect x="130" y="238" width="40" height="5" rx="2" fill="${dk(p.metal[1], 0.2)}" opacity=".6"/>`;
      }
      case "book":
        return `
          <rect x="82" y="58" width="152" height="198" rx="3" fill="#efe6cf"/>
          ${Array.from({ length: 10 }, (_, i) => `<line x1="232" y1="${64 + i * 19}" x2="236" y2="${64 + i * 19}" stroke="#bfb399"/>`).join("")}
          <rect x="74" y="54" width="154" height="200" rx="4" fill="${u("lea")}" stroke="${dk(p.cover, 0.5)}" stroke-width="2"/>
          <rect x="62" y="54" width="28" height="200" rx="4" fill="${dk(p.cover, 0.2)}"/>
          ${[78, 110, 142, 174, 206].map((y) => `<rect x="62" y="${y}" width="28" height="7" rx="2" fill="${lt(p.cover, 0.12)}" stroke="${dk(p.cover, 0.5)}" stroke-width=".8"/>`).join("")}
          ${[90, 122, 154, 186].map((y) => `<rect x="68" y="${y + 4}" width="16" height="3" fill="#d9b25b" opacity=".8"/>`).join("")}
          <rect x="96" y="68" width="120" height="172" rx="2" fill="none" stroke="#d9b25b" stroke-width="2"/>
          <rect x="102" y="74" width="108" height="160" rx="2" fill="none" stroke="#d9b25b" stroke-width=".8" stroke-dasharray="3 2"/>
          ${[[102, 74], [210, 74], [102, 234], [210, 234]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#d9b25b"/>`).join("")}
          <path d="M120 96 h72 v44 h-72z" fill="${dk(p.cover, 0.3)}" stroke="#d9b25b" stroke-width="1.5"/>
          <rect x="128" y="108" width="56" height="5" fill="#e6c26a"/><rect x="136" y="122" width="40" height="3" fill="#e6c26a"/>
          <path d="M156 160 l10 14 -10 14 -10 -14z" fill="none" stroke="#d9b25b" stroke-width="1.5"/>
          <path d="M200 254 l0 22 l6 -6 l6 6 l0 -22z" fill="#9c1f2a"/>
          <ellipse cx="${110 + s * 80}" cy="${200 + s * 30}" rx="16" ry="6" fill="#fff" opacity=".08"/>
          <path d="M80 60 L224 60 L80 250Z" fill="#fff" opacity=".06"/>
          <rect x="74" y="54" width="154" height="200" rx="4" fill="${u("sh")}"/>
          ${v === 1 ? `${[[74, 54, 0], [228, 54, 90], [228, 254, 180], [74, 254, 270]].map(([x, y, a]) => `<path d="M0 0 h22 l-22 22z" fill="${u("gm")}" transform="translate(${x} ${y}) rotate(${a})"/>`).join("")}
          <rect x="214" y="140" width="26" height="26" rx="3" fill="${u("gm")}" stroke="${dk(p.metal[1], 0.35)}"/><circle cx="230" cy="153" r="4" fill="${dk(p.metal[1], 0.4)}"/>` : ""}`;
      case "camera":
        if (v === 1) return `
          <rect x="72" y="118" width="10" height="16" rx="3" fill="${u("gs")}"/><rect x="218" y="118" width="10" height="16" rx="3" fill="${u("gs")}"/>
          <path d="M86 58 h128 l-10 -18 h-108z" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.3)}"/>
          <rect x="82" y="56" width="136" height="190" rx="10" fill="${u("dots")}"/>
          <rect x="82" y="56" width="136" height="190" rx="10" fill="${u("sh")}"/>
          <rect x="82" y="88" width="136" height="18" fill="${u("gs")}"/>
          <circle cx="226" cy="168" r="10" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.4)}"/>
          ${[[150, 140, 26], [150, 204, 30]].map(([cx, cy, rr]) => `<circle cx="${cx}" cy="${cy}" r="${rr + 8}" fill="${u("gsr")}" stroke="${dk(p.silver[1], 0.4)}"/><circle cx="${cx}" cy="${cy}" r="${rr}" fill="#141414"/><circle cx="${cx}" cy="${cy}" r="${rr - 9}" fill="${u("lens")}"/><ellipse cx="${cx - 7}" cy="${cy - 7}" rx="6" ry="4" fill="#fff" opacity=".55"/>`).join("")}`;
        return `
          <rect x="44" y="118" width="10" height="16" rx="3" fill="${u("gs")}"/><rect x="246" y="118" width="10" height="16" rx="3" fill="${u("gs")}"/>
          <path d="M120 88 l10 -26 h40 l10 26z" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.3)}" stroke-width="1"/>
          <rect x="138" y="68" width="24" height="10" rx="2" fill="#1a1d24"/>
          <rect x="56" y="84" width="188" height="30" rx="9" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.3)}" stroke-width="1"/>
          <circle cx="214" cy="80" r="12" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}"/>
          <circle cx="214" cy="80" r="12" fill="none" stroke="${dk(p.silver[1], 0.4)}" stroke-width="2" stroke-dasharray="1.5 1.5"/>
          <circle cx="214" cy="78" r="4" fill="${lt(p.silver[0], 0.4)}"/>
          <circle cx="86" cy="80" r="9" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}"/>
          <rect x="56" y="108" width="188" height="108" rx="9" fill="${u("dots")}"/>
          <rect x="56" y="108" width="188" height="108" rx="9" fill="${u("sh")}"/>
          <rect x="190" y="92" width="22" height="12" rx="2" fill="#1a1d24"/><rect x="192" y="94" width="8" height="4" fill="#6a7fae" opacity=".7"/>
          <circle cx="150" cy="162" r="56" fill="${u("gsr")}" stroke="${dk(p.silver[1], 0.4)}" stroke-width="1.5"/>
          <circle cx="150" cy="162" r="47" fill="none" stroke="#1e1e1e" stroke-width="6" stroke-dasharray="2 1.6"/>
          <circle cx="150" cy="162" r="41" fill="#141414"/>
          <path id="lp${I}" d="M114 162 a36 36 0 0 1 72 0" fill="none"/>
          <text font-family="Georgia,serif" font-size="7" fill="#d9d9d9" letter-spacing="1"><textPath href="#lp${I}" startOffset="50%" text-anchor="middle">1:2.8 f=50mm · Nr. ${Math.floor(s * 900000 + 100000)}</textPath></text>
          <circle cx="150" cy="162" r="28" fill="${u("lens")}"/>
          <circle cx="150" cy="162" r="28" fill="none" stroke="#6f4fb0" stroke-width="2" opacity=".5"/>
          <ellipse cx="141" cy="152" rx="9" ry="6" fill="#fff" opacity=".55"/>
          <circle cx="160" cy="172" r="3" fill="#fff" opacity=".35"/>
          <path d="M126 150 a28 28 0 0 1 10 -12" stroke="#8fd4ff" stroke-width="2" fill="none" opacity=".5"/>
          <rect x="80" y="93" width="40" height="11" rx="2" fill="${dk(p.silver[1], 0.1)}" opacity=".5"/>`;
      case "violin": {
        const body = "M150 112 C110 104 92 132 112 154 C94 170 86 224 150 248 C214 224 206 170 188 154 C208 132 190 104 150 112 Z";
        return `
          <path d="${body}" fill="${u("gwr")}" stroke="${dk(p.wood[1], 0.3)}" stroke-width="3"/>
          <path d="${body}" fill="none" stroke="${dk(p.wood[1], 0.45)}" stroke-width="1.4" transform="translate(150 180) scale(.92) translate(-150 -180)"/>
          <path d="${body}" fill="${u("sh")}"/>
          <ellipse cx="128" cy="138" rx="14" ry="20" fill="#fff" opacity=".16" transform="rotate(-20 128 138)"/>
          <ellipse cx="124" cy="206" rx="16" ry="26" fill="#fff" opacity=".12" transform="rotate(-10 124 206)"/>
          <path d="M126 160 q-8 14 4 32 M174 160 q8 14 -4 32" stroke="#130a04" stroke-width="3.5" fill="none" stroke-linecap="round"/>
          <circle cx="126" cy="160" r="2.5" fill="#130a04"/><circle cx="130" cy="192" r="2.5" fill="#130a04"/><circle cx="174" cy="160" r="2.5" fill="#130a04"/><circle cx="170" cy="192" r="2.5" fill="#130a04"/>
          <rect x="145" y="44" width="10" height="90" fill="${lt(p.wood[0], 0.15)}"/>
          <path d="M143 50 L157 50 L160 196 L140 196 Z" fill="#17100a"/>
          <path d="M146 52 L148 194" stroke="#fff" stroke-width="1" opacity=".18"/>
          <circle cx="150" cy="36" r="11" fill="${u("gwr")}" stroke="${dk(p.wood[1], 0.3)}"/>
          <path d="M150 36 m-6 0 a6 6 0 1 1 6 6 a3 3 0 1 1 -3 -3" stroke="${dk(p.wood[1], 0.4)}" stroke-width="1.5" fill="none"/>
          ${[52, 64].map((y) => `<rect x="130" y="${y}" width="12" height="5" rx="2" fill="#17100a"/><rect x="158" y="${y + 4}" width="12" height="5" rx="2" fill="#17100a"/>`).join("")}
          <path d="M128 200 q22 -8 44 0 l-2 6 h-40z" fill="#e8d2a0" stroke="#a8875a" stroke-width=".8"/>
          <path d="M141 212 h18 l-3 30 h-12z" fill="#17100a"/>
          <ellipse cx="118" cy="236" rx="13" ry="7" fill="#17100a"/>
          ${[146, 149, 151, 154].map((x, i) => `<line x1="${x}" y1="46" x2="${x - 1 + i * 0.6}" y2="214" stroke="#e6e6e6" stroke-width="${0.7 + (3 - i) * 0.15}"/>`).join("")}`;
      }
      case "musicbox":
        return `
          <path d="M66 130 L86 62 L250 62 L232 130 Z" fill="${u("gw")}" stroke="${dk(p.wood[1], 0.4)}" stroke-width="2"/>
          <path d="M96 72 L238 72 L222 122 L80 122 Z" fill="${u("mir")}" opacity=".85"/>
          <path d="M120 72 L140 72 L118 122 L98 122Z" fill="#fff" opacity=".35"/>
          <path d="M62 132 L72 116 L236 116 L238 132Z" fill="${dk(p.wood[1], 0.2)}"/>
          <rect x="86" y="118" width="96" height="10" rx="5" fill="${u("gm")}"/>
          ${Array.from({ length: 16 }, (_, i) => `<circle cx="${90 + i * 6}" cy="${121 + (i % 3) * 2}" r=".9" fill="#5a4010"/>`).join("")}
          ${Array.from({ length: 12 }, (_, i) => `<line x1="${188 + i * 3.5}" y1="119" x2="${188 + i * 3.5}" y2="${128 - (i % 4)}" stroke="#d0d6de" stroke-width="1.6"/>`).join("")}
          <rect x="60" y="130" width="180" height="104" rx="6" fill="${u("gw")}" stroke="${dk(p.wood[1], 0.35)}" stroke-width="2"/>
          ${Array.from({ length: 6 }, (_, i) => `<path d="M62 ${144 + i * 15} q60 ${noise(s, i) * 8 - 4} 176 ${noise(s, i + 9) * 6 - 3}" stroke="${dk(p.wood[1], 0.2)}" stroke-width="1" fill="none" opacity=".35"/>`).join("")}
          <rect x="72" y="140" width="156" height="84" rx="4" fill="none" stroke="#f0d79a" stroke-width="2.5" opacity=".75"/>
          <g transform="translate(150 166)">${[0, 45, 90, 135].map((a) => `<path d="M0 -16 L4 0 L0 16 L-4 0Z" fill="${a % 90 ? "#2a1a0e" : "#f0d79a"}" transform="rotate(${a})" opacity=".85"/>`).join("")}</g>
          <rect x="122" y="196" width="56" height="18" rx="3" fill="${u("gm")}" stroke="${dk(p.metal[1], 0.4)}"/>
          <rect x="60" y="130" width="180" height="104" rx="6" fill="${u("sh")}"/>
          <line x1="240" y1="182" x2="256" y2="182" stroke="${u("gm")}" stroke-width="4"/>
          <path d="M256 170 q12 0 12 12 q0 12 -12 12 q8 -12 0 -24z" fill="${u("gm")}"/>
          ${[72, 228].map((x) => `<circle cx="${x}" cy="238" r="6" fill="${u("gmr")}"/>`).join("")}
          <g class="notes-float" fill="#f0d79a"><text x="${110 + s * 50}" y="96" font-size="18">♪</text><text x="${150 + s * 40}" y="82" font-size="14">♫</text></g>`;
      case "teapot":
        if (v === 1) {
          const pot = "M120 70 q-10 20 -6 40 q-26 40 -22 90 q4 30 24 40 h68 q20 -10 24 -40 q4 -50 -22 -90 q4 -20 -6 -40 z";
          return `
          <path d="M112 104 q-56 20 -30 100" stroke="${dk(p.silver[1], 0.3)}" stroke-width="12" fill="none" stroke-linecap="round"/>
          <path d="M112 104 q-56 20 -30 100" stroke="#3a2414" stroke-width="8" fill="none" stroke-linecap="round"/>
          <path d="M200 176 q40 -10 56 -80 l10 4 q-10 74 -58 96z" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.3)}" stroke-width="1.2"/>
          <path d="${pot}" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}" stroke-width="2"/>
          <path d="${pot}" fill="${u("ball")}" opacity=".7"/>
          <path d="M100 170 q50 14 100 0" stroke="${dk(p.silver[1], 0.25)}" stroke-width="1.4" fill="none" stroke-dasharray="1 3"/>
          <ellipse cx="124" cy="150" rx="10" ry="34" fill="${u("shine")}" opacity=".7"/>
          <path d="M118 70 q32 -30 64 0z" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}"/>
          <circle cx="150" cy="44" r="8" fill="#3a2414"/>
          <ellipse cx="150" cy="240" rx="40" ry="7" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}"/>`;
        }
        return `
          <path d="M80 148 q-48 4 -36 54 q8 28 36 20" stroke="${dk(p.silver[1], 0.3)}" stroke-width="13" fill="none" stroke-linecap="round"/>
          <path d="M80 148 q-48 4 -36 54 q8 28 36 20" stroke="${u("gs")}" stroke-width="9" fill="none" stroke-linecap="round"/>
          <rect x="44" y="164" width="12" height="10" rx="3" fill="#efe4cc" transform="rotate(-70 50 169)"/>
          <path d="M218 178 q36 -8 44 -62 l12 4 q-4 62 -50 80z" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.3)}" stroke-width="1.2"/>
          <ellipse cx="150" cy="180" rx="78" ry="62" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}" stroke-width="2"/>
          <ellipse cx="150" cy="180" rx="78" ry="62" fill="${u("ball")}"/>
          <path d="M84 180 q16 30 66 34 q50 -4 66 -34" stroke="${dk(p.silver[1], 0.25)}" stroke-width="1.4" fill="none" stroke-dasharray="1 3"/>
          <path d="M96 168 q54 -30 108 0" stroke="${dk(p.silver[1], 0.2)}" stroke-width="1.2" fill="none"/>
          ${[110, 130, 150, 170, 190].map((x, i) => `<path d="M${x} ${170 - (i === 2 ? 14 : i % 2 ? 12 : 8)} q4 -6 8 0 q-4 6 -8 0z" fill="none" stroke="${dk(p.silver[1], 0.25)}" stroke-width="1"/>`).join("")}
          <ellipse cx="112" cy="150" rx="20" ry="11" fill="${u("shine")}" transform="rotate(-30 112 150)"/>
          <ellipse cx="150" cy="122" rx="44" ry="13" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}"/>
          <path d="M118 120 q32 -28 64 0" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}"/>
          <circle cx="150" cy="96" r="9" fill="#efe4cc" stroke="#b8a888"/>
          <ellipse cx="150" cy="240" rx="52" ry="9" fill="${u("gs")}" stroke="${dk(p.silver[1], 0.35)}"/>`;
      case "globe": {
        const land = mix(p.sea[1], "#7a5a2a", 0.45);
        return `
          <path d="M146 222 q-8 8 -2 14 q-10 6 -4 14 h20 q6 -8 -4 -14 q6 -6 -2 -14z" fill="${u("gwr")}"/>
          <ellipse cx="150" cy="258" rx="56" ry="12" fill="${u("gw")}" stroke="${dk(p.wood[1], 0.3)}" stroke-width="2"/>
          <ellipse cx="150" cy="254" rx="48" ry="7" fill="${lt(p.wood[0], 0.15)}" opacity=".5"/>
          <circle cx="150" cy="134" r="84" fill="${u("sea")}"/>
          <g fill="${land}" stroke="${dk(land, 0.3)}" stroke-width="1">
            <path d="M100 86 q24 -14 38 6 q4 22 -16 28 q-8 20 -28 6 q-12 -22 6 -40z"/>
            <path d="M162 104 q32 -8 42 14 q8 28 -12 42 q-6 32 -28 22 q-10 -26 0 -42 q-14 -20 -2 -36z"/>
            <path d="M104 176 q20 -6 26 10 q-6 20 -22 10z"/>
            <path d="M196 74 q14 -4 18 8 q-8 8 -18 -8z"/>
          </g>
          <ellipse cx="150" cy="134" rx="84" ry="28" fill="none" stroke="#00000028"/>
          <ellipse cx="150" cy="134" rx="84" ry="56" fill="none" stroke="#00000018"/>
          <ellipse cx="150" cy="134" rx="36" ry="84" fill="none" stroke="#00000028"/>
          <ellipse cx="150" cy="134" rx="66" ry="84" fill="none" stroke="#00000018"/>
          <rect x="98" y="200" width="68" height="12" rx="2" fill="${lt(p.sea[0], 0.5)}" stroke="${dk(p.sea[1], 0.3)}" stroke-width=".6" transform="rotate(-8 132 206)"/>
          <circle cx="150" cy="134" r="84" fill="${u("ball")}"/>
          <ellipse cx="118" cy="96" rx="26" ry="16" fill="${u("shine")}" opacity=".5" transform="rotate(-35 118 96)"/>
          <g transform="rotate(-20 150 134)"><circle cx="150" cy="134" r="93" fill="none" stroke="${u("gold")}" stroke-width="7" stroke-dasharray="292 300" stroke-dashoffset="-146"/>
          <circle cx="150" cy="41" r="4" fill="${u("gold")}"/><circle cx="150" cy="227" r="4" fill="${u("gold")}"/></g>`;
      }
      case "sabre":
        return `
          <path d="M108 206 Q196 160 258 46 Q214 150 116 216 Z" fill="${u("steel")}" stroke="#7d8692" stroke-width="1.5"/>
          <path d="M118 204 Q196 160 248 66" stroke="#8a939f" stroke-width="2.5" fill="none" opacity=".7"/>
          <path d="M114 212 Q200 164 256 52" stroke="#fff" stroke-width="1.2" fill="none" opacity=".9"/>
          <path d="M132 196 q8 -10 16 -6 q-2 8 8 4" stroke="#6d7682" stroke-width=".9" fill="none" opacity=".8"/>
          ${v === 1 ? `<rect x="78" y="207" width="56" height="9" rx="4" fill="${u("gm")}" stroke="${dk(p.metal[1], 0.35)}" transform="rotate(48 106 212)"/><circle cx="106" cy="212" r="7" fill="${u("gmr")}"/>` : `<path d="M90 196 q34 -14 36 22 q-26 26 -46 6" fill="none" stroke="${u("gm")}" stroke-width="6"/>
          <path d="M96 202 q18 -2 22 12" fill="none" stroke="${u("gm")}" stroke-width="3"/>
          <ellipse cx="106" cy="212" rx="20" ry="8" transform="rotate(-40 106 212)" fill="${u("gm")}" stroke="${dk(p.metal[1], 0.35)}" stroke-width="1.2"/>`}
          <line x1="98" y1="220" x2="62" y2="256" stroke="#151515" stroke-width="15" stroke-linecap="round"/>
          <line x1="98" y1="220" x2="62" y2="256" stroke="${p.leather}" stroke-width="12" stroke-linecap="round"/>
          ${Array.from({ length: 7 }, (_, i) => `<line x1="${95 - i * 5}" y1="${217 + i * 5}" x2="${101 - i * 5}" y2="${223 + i * 5}" stroke="${u("gm")}" stroke-width="1.6"/>`).join("")}
          <circle cx="58" cy="260" r="9" fill="${u("gmr")}" stroke="${dk(p.metal[1], 0.35)}"/>`;
    }
    return "";
  }

  // Where the maker's mark and any engraving sit, and how they're styled.
  const MARK_STYLE = {
    ring: { rot: 0 }, coin: { rot: 0 }, watch: { rot: 0 }, teapot: { rot: 0 }, vase: { rot: 0 }, painting: { rot: 0, italic: true },
    book: { rot: 0 }, camera: { rot: 0 }, violin: { rot: 0, label: true }, musicbox: { rot: 0 }, sabre: { rot: -28 }, globe: { rot: -8 },
  };
  function markColor(it) {
    const p = it.palette;
    return {
      ring: dk(p.metal[1], 0.55), coin: dk(p.metal[1], 0.5), watch: it.variant ? "#ecd9a4" : "#4a4234", teapot: dk(p.silver[1], 0.55), sabre: "#4d5660",
      vase: "#24407a", painting: "#1a120a", book: "#ecc872", camera: "#1e1e1e", violin: "#3a2a1a", musicbox: "#3a2408", globe: "#3a2a1a",
    }[it.catKey];
  }
  function engravingSpot(it) { const [mx, my] = it.cat.markSpot; return [mx, my + 7]; }
  function markSvg(it) {
    const [mx, my] = it.cat.markSpot;
    const st = MARK_STYLE[it.catKey] || {};
    const col = markColor(it);
    const rot = st.rot ? ` transform="rotate(${st.rot} ${mx} ${my})"` : "";
    let s = "";
    const hasMark = !it.mark.startsWith("(");
    if (st.label) s += `<rect x="${mx - it.mark.length * 0.95 - 3}" y="${my - 4.5}" width="${it.mark.length * 1.9 + 6}" height="${it.engraving ? 15 : 7}" fill="#eadcbc" opacity=".92"/>`;
    if (hasMark) s += `<text x="${mx}" y="${my + 1.1}" font-size="2.9" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" letter-spacing=".12" fill="${col}"${st.italic ? ' font-style="italic"' : ""}${rot}>${esc(it.mark)}</text>`;
    if (it.engraving) {
      const [ex, ey] = engravingSpot(it);
      s += `<text x="${ex}" y="${ey + 1.2}" font-size="3.3" text-anchor="middle" font-family="Caveat,'Segoe Print',cursive" fill="${col}" opacity=".9"${rot}>${esc(it.engraving)}</text>`;
    }
    return s;
  }
  function internalsSvg(it) {
    let s = (it.internals || []).map((q) => it.fake
      ? `<g transform="translate(${q.x} ${q.y}) rotate(${q.r})" filter="url(#xglow${it.id}x)"><rect x="-11" y="-2" width="22" height="4" fill="#f4fbff"/><rect x="-11" y="-2" width="3.5" height="12" fill="#f4fbff"/><rect x="7.5" y="-2" width="3.5" height="12" fill="#f4fbff"/></g>`
      : `<g transform="translate(${q.x} ${q.y})" opacity=".8"><circle r="6.5" fill="none" stroke="#7fd8ff" stroke-width="2" stroke-dasharray="3 2"/><circle r="2.5" fill="#7fd8ff"/></g>`).join("");
    if (it.treasure && it.treasurePos) {
      const { x, y } = it.treasurePos;
      s += `<g transform="translate(${x} ${y})" filter="url(#xglow${it.id}x)"><circle r="11" fill="none" stroke="#fff6c2" stroke-width="2.5"/><path d="M0 -8 l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4z" fill="#fff6c2"/></g>`;
    }
    return s;
  }

  // Returns an <svg> for an item.
  //   mode "base": as seen on the tray (tiny marks you need the loupe for)
  //   mode "lens": the same, for the magnified copy inside the loupe
  //   mode "uv":   under UV light, repairs glow
  //   mode "xray": inverted, with the inner construction and hidden contents
  //   thumb:       small version for the shelf and ledger
  function drawItem(it, opts = {}) {
    const mode = opts.thumb ? "thumb" : opts.mode || "base";
    const I = it.id + ({ base: "", lens: "l", uv: "u", xray: "x", thumb: "t" }[mode]);
    const art = drawArt(it, I);
    const defs = itemDefs(it, I);
    if (mode === "thumb") {
      return `<svg class="item-svg" viewBox="20 20 260 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs><g>${art}</g></svg>`;
    }
    const scratches = it.scratches.map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ffffff" stroke-opacity=".5" stroke-width="1.1"/>`).join("");
    const artGroup = mode === "uv" ? `<g filter="url(#uvf${I})">${art}</g>` : mode === "xray" ? `<g filter="url(#xrf${I})">${art}</g>` : art;
    const marks = mode === "base" || mode === "lens" ? markSvg(it) : "";
    const uv = mode === "uv" ? it.restorePatches.map((q) => `<circle cx="${q.x}" cy="${q.y}" r="${q.r}" fill="#c6ff5e" filter="url(#glow${I})" opacity=".95"/>`).join("") : "";
    const inner = mode === "xray" ? internalsSvg(it) : "";
    const glint = mode === "base" && it.found.treasure && it.treasurePos ? `<g class="treasure-glint" transform="translate(${it.treasurePos.x} ${it.treasurePos.y})"><circle r="14" fill="none" stroke="#7ef0ff" stroke-width="2.5" stroke-dasharray="4 3"/><path d="M0 -9 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z" fill="#fff6c2"/></g>` : "";
    return `<svg class="item-svg" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(it.cat.label)}">
      <defs>${defs}
        <filter id="glow${I}"><feGaussianBlur stdDeviation="5"/></filter>
        <filter id="xglow${I}"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="white${I}"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
        <mask id="shape${I}"><g filter="url(#white${I})">${art}</g></mask>
        <filter id="uvf${I}"><feColorMatrix type="matrix" values="0.08 0.08 0.08 0 0  0.03 0.03 0.03 0 0.01  0.25 0.25 0.25 0 0.12  0 0 0 1 0"/></filter>
        <filter id="xrf${I}"><feColorMatrix type="matrix" values="0.05 0.05 0.05 0 0.02  0.09 0.09 0.09 0 0.06  0.14 0.14 0.14 0 0.14  0 0 0 1 0"/></filter>
      </defs>
      <g class="item-art">${artGroup}<g mask="url(#shape${I})">${mode === "base" || mode === "lens" ? scratches : ""}</g>${marks}</g>
      <g mask="url(#shape${I})">${uv}${inner}</g>${glint}
    </svg>`;
  }

  // Vintage brass postal scale. The needle (#scale-needle) and readout (#scale-read) are updated by the game.
  function drawScale() {
    const ticks = Array.from({ length: 21 }, (_, i) => {
      const a = ((-120 + i * 12) - 90) * Math.PI / 180, big = i % 5 === 0;
      return `<line x1="${100 + Math.cos(a) * (big ? 38 : 42)}" y1="${138 + Math.sin(a) * (big ? 38 : 42)}" x2="${100 + Math.cos(a) * 47}" y2="${138 + Math.sin(a) * 47}" stroke="#2a1a0b" stroke-width="${big ? 2 : 1}"/>`;
    }).join("");
    const labels = [["1g", -120], ["10", -72], ["100", -24], ["1kg", 24], ["5kg", 72], ["", 120]].map(([t, d]) => { const a = (d - 90) * Math.PI / 180; return `<text x="${100 + Math.cos(a) * 30}" y="${138 + Math.sin(a) * 30 + 3}" text-anchor="middle" font-size="7" font-family="Georgia,serif" fill="#3a2a1a">${t}</text>`; }).join("");
    return `<svg class="scale-svg" viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="sc-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e092"/><stop offset=".35" stop-color="#c9973a"/><stop offset=".6" stop-color="#8a6420"/><stop offset=".85" stop-color="#e8c26a"/><stop offset="1" stop-color="#a87a2a"/></linearGradient>
        <linearGradient id="sc-e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3c5a4c"/><stop offset="1" stop-color="#16261f"/></linearGradient>
        <radialGradient id="sc-f" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#e4d6b6"/></radialGradient>
      </defs>
      <ellipse cx="100" cy="222" rx="86" ry="7" fill="#000" opacity=".35"/>
      <rect x="94" y="40" width="12" height="34" fill="url(#sc-b)"/>
      <ellipse cx="100" cy="40" rx="84" ry="13" fill="#6a4a14"/>
      <ellipse cx="100" cy="37" rx="84" ry="13" fill="url(#sc-b)"/>
      <ellipse cx="100" cy="35" rx="70" ry="8" fill="#fff" opacity=".18"/>
      <path d="M34 214 L44 80 Q100 64 156 80 L166 214 Z" fill="url(#sc-e)" stroke="url(#sc-b)" stroke-width="4"/>
      <path d="M50 92 Q100 80 150 92" stroke="#fff" stroke-opacity=".15" stroke-width="3" fill="none"/>
      <circle cx="100" cy="138" r="54" fill="url(#sc-b)"/>
      <circle cx="100" cy="138" r="49" fill="url(#sc-f)"/>
      ${ticks}${labels}
      <path d="M58 168 a49 49 0 0 0 84 0" fill="#7a1f1f" opacity=".12"/>
      <g id="scale-needle" class="needle" style="transform-origin:100px 138px;transform:rotate(-120deg)"><path d="M98.5 140 L100 96 L101.5 140 Z" fill="#7a1f1f"/><circle cx="100" cy="138" r="5" fill="url(#sc-b)" stroke="#5a3d10"/></g>
      <path d="M62 112 a45 45 0 0 1 40 -22" stroke="#fff" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/>
      <rect x="52" y="192" width="96" height="20" rx="3" fill="#1a120a" stroke="url(#sc-b)" stroke-width="2"/>
      <text id="scale-read" x="100" y="206.5" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#ffe28a">— g</text>
    </svg>`;
  }

  // ============ people ============
  const SKINS = ["#f7dcc8", "#edc4a4", "#dca881", "#c98b65", "#ab6e48", "#8c5636", "#6b3f26"];
  const HAIRS = ["#2a1d16", "#4a3020", "#6e4226", "#a8692e", "#d9b06a", "#161616", "#8a2f1c"];
  const GRAYS = ["#c9c6c0", "#e6e2da", "#9a9893"];
  const EYES = ["#3b2a1a", "#2e5a88", "#3d6b3a", "#5a4636"];
  const COATS = ["#2f3b55", "#4a2f2a", "#2f4a3a", "#5a4a3a", "#3a3a3a", "#6b2f3a", "#7a6a52", "#29445e", "#55406b"];
  const ACCENTS = ["#a8282e", "#c9a14a", "#2e6b8a", "#6b8a2e", "#8a2e6b", "#d97a2e", "#e0d6c2"];
  const HATS = ["#2a2a2a", "#4a3324", "#5a5244", "#2f3b55", "#6b2f3a", "#7a6a52"];

  function makeLook(role) {
    const fem = chance(0.5);
    const age = role === "heir" ? (chance(0.65) ? 2 : 1) : role === "buyer" ? (chance(0.35) ? 1 : 0) : chance(0.3) ? (chance(0.4) ? 2 : 1) : 0;
    const L = { role, fem, age, skin: pick(SKINS), eye: pick(EYES), coat: pick(COATS), accent: pick(ACCENTS), shirt: pick(["#f4f1ea", "#e7eef6", "#f5ecd9"]), hatColor: pick(HATS) };
    L.hair = age === 2 ? pick(GRAYS) : pick(HAIRS);
    L.hairStyle = fem ? pick(["bun", "long", "bob", "curly"]) : age === 2 && chance(0.45) ? "bald" : pick(["short", "side", "curly", "short", "side"]);
    L.beard = !fem && chance(age ? 0.5 : 0.3) ? pick(["mustache", "beard", "goatee"]) : null;
    L.glasses = chance(age ? 0.55 : 0.18) ? pick(["round", "square"]) : null;
    const outfits = {
      clueless: ["sweater", "cardigan", "hoodie", "scarf"],
      heir: fem ? ["dress", "cardigan"] : ["suit", "cardigan", "sweater"],
      shark: ["suit"],
      nervous: ["hoodie", "hoodie", "scarf", "sweater"],
      buyer: fem ? ["dress", "scarf"] : ["suit"],
    };
    L.outfit = pick(outfits[role] || outfits.clueless);
    const hats = {
      clueless: chance(0.3) ? pick(["cap", "beanie"]) : null,
      heir: chance(0.4) ? (fem ? "cloche" : "bowler") : null,
      shark: chance(0.55) ? "fedora" : null,
      nervous: chance(0.65) ? pick(["beanie", "cap"]) : null,
      buyer: chance(0.55) ? (fem ? pick(["cloche", "wide"]) : pick(["top", "fedora", "bowler"])) : null,
    };
    L.hat = hats[role] || null;
    if (role === "shark") { L.coat = pick(["#1c1c1c", "#3b2a4a", "#6b4a2a", "#2b2b3d"]); L.accent = pick(["#d4af37", "#c0392b", "#8e44ad", "#e67e22"]); L.sunglasses = chance(0.35); }
    if (role === "nervous") { L.coat = pick(["#4a4a48", "#3a4a3a", "#2a3240", "#5a4a3a"]); L.sweat = true; }
    if (role === "buyer") { L.monocle = !fem && !L.glasses && chance(0.35); }
    L.pearls = fem && (role === "buyer" || role === "heir") && chance(0.6);
    L.earrings = fem && chance(0.6);
    return L;
  }

  function drawPerson(L, mood = "neutral") {
    const s = L.skin, sd = dk(s, 0.2), hc = L.hair, c = L.coat;
    const parts = [];
    // hair behind the head
    if (L.hairStyle === "long") parts.push(`<path d="M58 96 C50 150 54 196 70 212 L130 212 C146 196 150 150 142 96 Z" fill="${hc}"/>`);
    if (L.hairStyle === "bob") parts.push(`<path d="M57 94 C52 124 56 146 66 152 L134 152 C144 146 148 124 143 94 Z" fill="${hc}"/>`);
    // body
    const bodyPath = "M6 240 C10 200 34 176 72 168 L128 168 C166 176 190 200 194 240 Z";
    parts.push(`<path d="${bodyPath}" fill="${c}"/>`);
    const o = L.outfit;
    if (o === "suit") parts.push(`<path d="M84 168 L100 214 L116 168Z" fill="${L.shirt}"/><path d="M95 170 h10 l-1 8 h-8z" fill="${dk(L.accent, 0.2)}"/><path d="M96 177 h8 l5 38 -9 12 -9 -12z" fill="${L.accent}"/><path d="M84 168 L68 176 L94 236 L100 214Z" fill="${dk(c, 0.28)}"/><path d="M116 168 L132 176 L106 236 L100 214Z" fill="${dk(c, 0.28)}"/><path d="M140 196 l12 -2 -4 8z" fill="${L.shirt}"/>`);
    if (o === "sweater") parts.push(`<path d="M78 166 Q100 186 122 166 L126 172 Q100 196 74 172Z" fill="${dk(c, 0.22)}"/>${[40, 60, 140, 160].map((x) => `<path d="M${x} 200 v40" stroke="${dk(c, 0.15)}" stroke-width="3" stroke-dasharray="4 3"/>`).join("")}`);
    if (o === "cardigan") parts.push(`<path d="M84 168 L100 222 L116 168Z" fill="${L.shirt}"/><path d="M100 222 V240" stroke="${dk(c, 0.3)}" stroke-width="2"/>${[226, 236].map((y) => `<circle cx="104" cy="${y}" r="2.5" fill="${L.accent}"/>`).join("")}`);
    if (o === "hoodie") parts.push(`<path d="M56 180 C66 146 134 146 144 180 C126 168 74 168 56 180Z" fill="${dk(c, 0.18)}"/><path d="M92 178 L89 218 M108 178 L111 218" stroke="${L.shirt}" stroke-width="2.5" stroke-linecap="round"/><path d="M70 236 h60" stroke="${dk(c, 0.2)}" stroke-width="3"/>`);
    if (o === "dress") parts.push(`<path d="M80 166 Q100 186 120 166 L118 172 Q100 190 82 172Z" fill="${dk(c, 0.2)}"/><ellipse cx="89" cy="174" rx="12" ry="6" fill="${L.shirt}"/><ellipse cx="111" cy="174" rx="12" ry="6" fill="${L.shirt}"/><circle cx="100" cy="190" r="5" fill="${L.accent}" stroke="#f0d79a" stroke-width="1.5"/>`);
    if (o === "scarf") parts.push(`<path d="M76 160 Q100 178 124 160 L126 176 Q100 194 74 176Z" fill="${L.accent}"/><path d="M110 178 l10 52 h-14 l-6 -50z" fill="${L.accent}"/><path d="M108 196 h14 M110 210 h13" stroke="${lt(L.accent, 0.5)}" stroke-width="3"/>`);
    parts.push(`<path d="${bodyPath}" fill="url(#pp-body)"/>`);
    // neck & head
    parts.push(`<path d="M84 132 L84 170 Q100 182 116 170 L116 132Z" fill="${s}"/><path d="M84 146 Q100 160 116 146 L116 136 L84 136Z" fill="${sd}" opacity=".6"/>`);
    if (L.pearls) parts.push(`<g>${Array.from({ length: 9 }, (_, i) => { const t = i / 8; return `<circle cx="${80 + t * 40}" cy="${170 + Math.sin(t * Math.PI) * 12}" r="3" fill="#f7f3ea" stroke="#cfc6b4" stroke-width=".6"/>`; }).join("")}</g>`);
    parts.push(`<ellipse cx="61" cy="104" rx="7" ry="11" fill="${s}"/><ellipse cx="139" cy="104" rx="7" ry="11" fill="${s}"/><ellipse cx="62" cy="105" rx="3" ry="6" fill="${sd}" opacity=".5"/><ellipse cx="138" cy="105" rx="3" ry="6" fill="${sd}" opacity=".5"/>`);
    if (L.earrings) parts.push(`<circle cx="60" cy="118" r="3" fill="#e3b45a"/><circle cx="140" cy="118" r="3" fill="#e3b45a"/>`);
    parts.push(`<ellipse cx="100" cy="98" rx="39" ry="47" fill="${s}"/><ellipse cx="100" cy="98" rx="39" ry="47" fill="url(#pp-face)"/>`);
    // age lines
    if (L.age >= 1) parts.push(`<path d="M86 70 q14 -4 28 0 M89 76 q11 -3 22 0" stroke="${sd}" stroke-width="1.2" fill="none" opacity=".55"/><path d="M76 106 l-5 3 M124 106 l5 3" stroke="${sd}" stroke-width="1.2" opacity=".6"/>`);
    if (L.age >= 2) parts.push(`<path d="M88 120 q-8 6 -6 14 M112 120 q8 6 6 14" stroke="${sd}" stroke-width="1.2" fill="none" opacity=".6"/>`);
    // cheeks
    const blush = mood === "angry" ? 0.5 : mood === "annoyed" ? 0.3 : 0.18;
    parts.push(`<ellipse cx="76" cy="116" rx="9" ry="6" fill="#e05050" opacity="${blush}"/><ellipse cx="124" cy="116" rx="9" ry="6" fill="#e05050" opacity="${blush}"/>`);
    // eyes
    const eye = (x) => mood === "delighted"
      ? `<path d="M${x - 7} 101 q7 -7 14 0" stroke="#2a1a10" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="100" rx="${mood === "shocked" ? 7.5 : 6.5}" ry="${mood === "shocked" ? 7 : 5}" fill="#fff"/><circle cx="${x + 0.5}" cy="100.5" r="3.6" fill="${L.eye}"/><circle cx="${x + 0.5}" cy="100.5" r="1.7" fill="#111"/><circle cx="${x - 1}" cy="99" r="1.1" fill="#fff"/>`;
    parts.push(`<g class="eyes">${eye(86)}${eye(114)}</g>`);
    if (mood !== "delighted") parts.push(`<path d="M79 96 q7 -5 14 0 M107 96 q7 -5 14 0" stroke="${dk(s, 0.35)}" stroke-width="1.3" fill="none"/>`);
    // brows
    const browC = L.age === 2 ? dk(hc, 0.15) : dk(hc, 0.1);
    const brows = {
      happy: "M77 86 q9 -7 18 0 M105 86 q9 -7 18 0",
      delighted: "M77 84 q9 -8 18 0 M105 84 q9 -8 18 0",
      neutral: "M77 86 q9 -3 18 0 M105 86 q9 -3 18 0",
      annoyed: "M77 84 l18 4 M105 88 l18 -4",
      angry: "M77 81 l18 8 M105 89 l18 -8",
      shocked: "M77 80 q9 -8 18 -2 M105 78 q9 -6 18 2",
    }[mood] || "M77 86 q9 -3 18 0 M105 86 q9 -3 18 0";
    parts.push(`<path d="${brows}" stroke="${browC}" stroke-width="3.6" stroke-linecap="round" fill="none"/>`);
    // nose
    parts.push(`<path d="M100 100 q-6 14 -2 18 q4 2 8 -1" fill="none" stroke="${dk(s, 0.32)}" stroke-width="2" stroke-linecap="round"/>`);
    // mouth
    const mouth = {
      happy: `<path d="M86 125 q14 14 28 0 q-14 5 -28 0z" fill="#7a2a2a"/><path d="M89 126 q11 3 22 0" stroke="#fff" stroke-width="2"/>`,
      delighted: `<path d="M84 123 q16 20 32 0 q-16 5 -32 0z" fill="#7a2a2a"/><path d="M88 124 q12 3 24 0" stroke="#fff" stroke-width="2.4"/><path d="M94 134 q6 3 12 0" stroke="#e57373" stroke-width="3"/>`,
      neutral: `<path d="M90 129 q10 3 20 0" stroke="#7a3a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
      annoyed: `<path d="M90 131 q10 -5 20 0" stroke="#7a3a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
      angry: `<path d="M87 134 q13 -12 26 0 q-13 -3 -26 0z" fill="#6a2020"/><path d="M90 132 h20" stroke="#fff" stroke-width="1.5"/>`,
      shocked: `<ellipse cx="100" cy="130" rx="6" ry="8" fill="#5a1a1a"/>`,
    }[mood] || "";
    parts.push(`<g class="mouth">${mouth}</g>`);
    // facial hair
    const stache = `<path d="M85 121 q15 -9 30 0 q-6 7 -15 3 q-9 4 -15 -3z" fill="${hc}"/>`;
    if (L.beard === "mustache") parts.push(stache);
    if (L.beard === "beard") parts.push(`<path d="M61 104 C62 152 82 156 100 156 C118 156 138 152 139 104 C133 134 121 140 100 140 C79 140 67 134 61 104Z" fill="${hc}"/>${stache}`);
    if (L.beard === "goatee") parts.push(`<path d="M92 136 q8 16 16 0 q-8 4 -16 0z" fill="${hc}"/>${stache}`);
    // front hair
    const hl = lt(hc, 0.25);
    const front = {
      short: `<path d="M59 98 C52 46 90 38 108 42 C138 46 149 70 141 98 C134 78 120 68 100 68 C80 68 66 78 59 98Z" fill="${hc}"/><path d="M76 62 q20 -12 44 -4" stroke="${hl}" stroke-width="3" fill="none" opacity=".6"/>`,
      side: `<path d="M58 100 C49 44 96 34 120 42 C146 50 151 80 142 100 C138 82 128 70 112 68 C96 76 74 74 58 100Z" fill="${hc}"/><path d="M84 58 q24 -10 48 6" stroke="${hl}" stroke-width="3" fill="none" opacity=".6"/>`,
      bald: `<path d="M60 106 C57 92 62 84 67 80 L67 112Z" fill="${hc}"/><path d="M140 106 C143 92 138 84 133 80 L133 112Z" fill="${hc}"/><ellipse cx="88" cy="62" rx="14" ry="6" fill="#fff" opacity=".25" transform="rotate(-20 88 62)"/>`,
      bun: `<circle cx="100" cy="48" r="17" fill="${hc}"/><path d="M59 102 C53 42 147 42 141 102 C136 70 64 70 59 102Z" fill="${hc}"/><path d="M78 60 q22 -12 44 0" stroke="${hl}" stroke-width="3" fill="none" opacity=".6"/>`,
      long: `<path d="M57 110 C49 38 151 38 143 110 C138 78 114 60 100 58 C86 60 62 78 57 110Z" fill="${hc}"/><path d="M100 62 q-26 8 -34 40" stroke="${hl}" stroke-width="3" fill="none" opacity=".5"/>`,
      bob: `<path d="M57 104 C49 38 151 38 143 104 C130 84 118 76 100 78 C82 76 70 84 57 104Z" fill="${hc}"/><path d="M74 70 q26 -14 52 0" stroke="${hl}" stroke-width="3" fill="none" opacity=".5"/>`,
      curly: Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1.05 + i * 0.09); return `<circle cx="${100 + Math.cos(a) * 40}" cy="${86 + Math.sin(a) * 38}" r="13" fill="${hc}"/>`; }).join("") + `<circle cx="100" cy="52" r="14" fill="${hc}"/>`,
    }[L.hairStyle];
    if (!(L.hat && (L.hat === "top" || L.hat === "beanie" || L.hat === "cloche") && L.hairStyle !== "long" && L.hairStyle !== "bob")) parts.push(front);
    else parts.push(`<path d="M60 104 C58 92 62 86 66 84 L66 112Z" fill="${hc}"/><path d="M140 104 C142 92 138 86 134 84 L134 112Z" fill="${hc}"/>`);
    // eyewear
    if (L.glasses === "round") parts.push(`<g fill="#fff" fill-opacity=".12" stroke="#2a2a2a" stroke-width="2.2"><circle cx="86" cy="100" r="10.5"/><circle cx="114" cy="100" r="10.5"/></g><path d="M96.5 99 q3.5 -3 7 0 M75.5 98 L63 95 M124.5 98 L137 95" stroke="#2a2a2a" stroke-width="2" fill="none"/>`);
    if (L.glasses === "square") parts.push(`<g fill="#fff" fill-opacity=".12" stroke="#3a2a1a" stroke-width="2.4"><rect x="75" y="92" width="22" height="16" rx="3"/><rect x="103" y="92" width="22" height="16" rx="3"/></g><path d="M97 98 h6 M75 97 L63 95 M125 97 L137 95" stroke="#3a2a1a" stroke-width="2"/>`);
    if (L.sunglasses) parts.push(`<path d="M73 93 h26 v7 q0 10 -13 10 q-13 0 -13 -10z M101 93 h26 v7 q0 10 -13 10 q-13 0 -13 -10z" fill="#111"/><path d="M99 96 h2 M73 94 L63 92 M127 94 L137 92" stroke="#111" stroke-width="2.5"/><path d="M78 97 l6 -2 M106 97 l6 -2" stroke="#fff" stroke-width="2" opacity=".5"/>`);
    if (L.monocle) parts.push(`<circle cx="114" cy="100" r="11" fill="#fff" fill-opacity=".15" stroke="#d4af37" stroke-width="2.5"/><path d="M124 106 q12 30 6 64" stroke="#d4af37" stroke-width="1.4" fill="none" stroke-dasharray="3 2"/>`);
    // hats
    const h = L.hatColor;
    const hats = {
      cap: `<path d="M57 86 C58 50 142 46 146 80 C148 88 120 82 100 84 C84 84 68 90 57 86Z" fill="${h}"/><path d="M96 84 C122 78 152 82 162 94 C140 96 110 93 96 88Z" fill="${dk(h, 0.25)}"/><path d="M80 60 q20 -10 44 -2" stroke="${lt(h, 0.2)}" stroke-width="2" fill="none"/>`,
      beanie: `<path d="M57 92 C54 40 146 40 143 92Z" fill="${L.accent}"/><rect x="54" y="80" width="92" height="16" rx="7" fill="${dk(L.accent, 0.2)}"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${60 + i * 10} 82 v12" stroke="${dk(L.accent, 0.35)}" stroke-width="1.5"/>`).join("")}<circle cx="100" cy="40" r="10" fill="${lt(L.accent, 0.3)}"/>`,
      bowler: `<path d="M64 76 C64 30 136 30 136 76Z" fill="${h}"/><rect x="64" y="66" width="72" height="9" fill="${dk(h, 0.4)}"/><ellipse cx="100" cy="77" rx="54" ry="8" fill="${dk(h, 0.15)}"/><path d="M78 48 q16 -12 34 -8" stroke="${lt(h, 0.25)}" stroke-width="3" fill="none"/>`,
      fedora: `<path d="M64 78 C62 40 84 32 100 42 C116 32 138 40 136 78Z" fill="${h}"/><path d="M64 66 h72 v11 h-72z" fill="${L.accent}"/><path d="M34 82 C60 66 140 66 166 82 C140 90 60 90 34 82Z" fill="${dk(h, 0.15)}"/><path d="M88 40 q12 6 24 0" stroke="${dk(h, 0.35)}" stroke-width="2" fill="none"/>`,
      top: `<rect x="70" y="8" width="60" height="68" rx="3" fill="${h}"/><rect x="70" y="60" width="60" height="10" fill="${L.accent}"/><ellipse cx="100" cy="76" rx="52" ry="8" fill="${dk(h, 0.2)}"/><rect x="76" y="12" width="6" height="56" fill="${lt(h, 0.2)}" opacity=".6"/>`,
      cloche: `<path d="M54 100 C48 44 152 44 146 100 C130 84 70 84 54 100Z" fill="${h}"/><path d="M56 90 C80 80 120 80 144 90" stroke="${L.accent}" stroke-width="5" fill="none"/><circle cx="68" cy="84" r="7" fill="${L.accent}"/><circle cx="68" cy="84" r="3" fill="${lt(L.accent, 0.5)}"/>`,
      wide: `<ellipse cx="100" cy="76" rx="76" ry="14" fill="${dk(h, 0.1)}"/><path d="M66 76 C66 38 134 38 134 76Z" fill="${h}"/><path d="M66 68 h68 v8 h-68z" fill="${L.accent}"/><path d="M130 66 q18 -10 22 4" stroke="${L.accent}" stroke-width="4" fill="none"/>`,
    };
    if (L.hat) parts.push(hats[L.hat]);
    if (L.sweat) parts.push(`<path class="sweat" d="M136 72 q7 11 0 16 q-7 -5 0 -16z" fill="#a8dbff" stroke="#6fb6e8" stroke-width=".8"/>`);
    return `<svg class="person-svg" viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="pp-body" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>
        <radialGradient id="pp-face" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>
      </defs>${parts.join("")}</svg>`;
  }

  // ============ shop backdrop ============
  function shelfWares(y, x0, x1) {
    const out = [];
    let x = x0;
    const bookColors = ["#7a2a2a", "#2a4a6a", "#3a5a3a", "#6a4a2a", "#a8803a", "#4a2a4a", "#2a2a2a", "#8a5a2a", "#1f4a4a"];
    while (x < x1 - 30) {
      const kind = pick(["books", "books", "jar", "candle", "bust", "bottle", "vase", "clock", "books"]);
      if (kind === "books") {
        const n = 3 + Math.floor(Math.random() * 6);
        for (let i = 0; i < n && x < x1 - 20; i++) {
          const w = 14 + Math.random() * 10, h = 58 + Math.random() * 38, col = pick(bookColors);
          const lean = i === n - 1 && chance(0.35);
          out.push(`<g ${lean ? `transform="rotate(14 ${x} ${y})"` : ""}><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${col}"/><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="url(#bd-bookshade)"/><rect x="${x + 2}" y="${y - h + 8}" width="${w - 4}" height="3" fill="#d9b25b" opacity=".75"/><rect x="${x + 2}" y="${y - 16}" width="${w - 4}" height="3" fill="#d9b25b" opacity=".6"/></g>`);
          x += w + 1;
        }
        x += 14;
      } else if (kind === "jar") {
        const col = pick(["#7aa36a", "#c9874a", "#a84a4a", "#d9c46a"]);
        out.push(`<rect x="${x}" y="${y - 52}" width="38" height="52" rx="8" fill="#cfe3e8" opacity=".35" stroke="#e8f4f6" stroke-opacity=".5"/><rect x="${x + 3}" y="${y - 30}" width="32" height="28" rx="6" fill="${col}" opacity=".7"/><rect x="${x + 4}" y="${y - 60}" width="30" height="10" rx="3" fill="#8a6a3a"/><rect x="${x + 6}" y="${y - 46}" width="4" height="36" rx="2" fill="#fff" opacity=".5"/>`);
        x += 52;
      } else if (kind === "candle") {
        out.push(`<path d="M${x + 4} ${y} h28 l-6 -8 h-16z" fill="url(#bd-brass)"/><rect x="${x + 16}" y="${y - 40}" width="4" height="32" fill="url(#bd-brass)"/><rect x="${x + 12}" y="${y - 70}" width="12" height="30" rx="2" fill="#f2ead6"/><path class="flame" d="M${x + 18} ${y - 86} q7 10 0 16 q-7 -6 0 -16z" fill="#ffd36a"/><circle cx="${x + 18}" cy="${y - 78}" r="18" fill="url(#bd-flameglow)"/>`);
        x += 46;
      } else if (kind === "bust") {
        out.push(`<rect x="${x + 6}" y="${y - 16}" width="40" height="16" fill="#cfcac0"/><path d="M${x + 8} ${y - 16} q18 -22 36 0z" fill="#dcd7cc"/><ellipse cx="${x + 26}" cy="${y - 50}" rx="14" ry="18" fill="#e4dfd4"/><path d="M${x + 12} ${y - 58} q14 -18 30 -2" fill="#cfc9bd"/><ellipse cx="${x + 30}" cy="${y - 50}" rx="10" ry="16" fill="#000" opacity=".08"/>`);
        x += 56;
      } else if (kind === "bottle") {
        out.push(`<ellipse cx="${x + 34}" cy="${y - 16}" rx="34" ry="15" fill="#9fd0c0" opacity=".3" stroke="#cfeee4" stroke-opacity=".5"/><rect x="${x + 64}" y="${y - 21}" width="14" height="10" rx="3" fill="#8a6a3a"/><path d="M${x + 18} ${y - 12} h30 l-4 6 h-22z" fill="#6a3a1a"/><path d="M${x + 32} ${y - 12} v-16 l10 12z" fill="#f2ead6"/><path d="M${x + 30} ${y - 12} v-12 l-8 10z" fill="#e8dcc0"/><path d="M${x + 10} ${y - 24} q20 -8 44 -2" stroke="#fff" stroke-width="2" opacity=".5" fill="none"/>`);
        x += 88;
      } else if (kind === "vase") {
        const col = pick(["#2f63ad", "#a93b31", "#21806a", "#d9b25b"]);
        out.push(`<path d="M${x + 10} ${y} q-12 -30 6 -46 v-12 h16 v12 q18 16 6 46z" fill="${col}"/><path d="M${x + 12} ${y - 10} q-6 -18 4 -30" stroke="#fff" stroke-width="3" opacity=".35" fill="none"/>`);
        x += 50;
      } else if (kind === "clock") {
        out.push(`<path d="M${x} ${y} v-40 q24 -26 48 0 v40z" fill="#5a3418"/><circle cx="${x + 24}" cy="${y - 34}" r="14" fill="#f4ecd8" stroke="url(#bd-brass)" stroke-width="3"/><path d="M${x + 24} ${y - 34} l0 -9 M${x + 24} ${y - 34} l6 3" stroke="#222" stroke-width="1.5"/>`);
        x += 60;
      }
    }
    return out.join("");
  }

  function drawBackdrop(align = "xMidYMax") {
    const rain = Array.from({ length: 60 }, () => { const x = 1270 + Math.random() * 240, y = 120 + Math.random() * 340; return `<line x1="${x}" y1="${y}" x2="${x - 5}" y2="${y + 16}"/>`; }).join("");
    const snow = Array.from({ length: 50 }, () => `<circle cx="${1270 + Math.random() * 240}" cy="${120 + Math.random() * 340}" r="${1.5 + Math.random() * 2}"/>`).join("");
    const lit = Array.from({ length: 10 }, () => `<rect x="${1280 + Math.random() * 220}" y="${360 + Math.random() * 60}" width="7" height="9" fill="#ffd77a"/>`).join("");
    const panels = Array.from({ length: 8 }, (_, i) => `<rect x="${30 + i * 200}" y="560" width="170" height="220" rx="4" fill="url(#bd-panel)" stroke="#20120a" stroke-width="3"/><rect x="${40 + i * 200}" y="570" width="150" height="200" rx="3" fill="none" stroke="#7a4f2c" stroke-opacity=".5" stroke-width="2"/>`).join("");
    return `<svg class="backdrop" viewBox="0 0 1600 800" preserveAspectRatio="${align} slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <pattern id="bd-wall" width="90" height="120" patternUnits="userSpaceOnUse">
          <rect width="90" height="120" fill="#1b3a36"/>
          <rect x="0" width="3" height="120" fill="#153028"/>
          <path d="M45 8 C62 28 62 50 45 60 C28 50 28 28 45 8Z" fill="#24504a"/>
          <path d="M45 60 C64 72 64 100 45 112 C26 100 26 72 45 60Z" fill="#20463f"/>
          <path d="M45 22 v26 M37 35 h16" stroke="#c9a14a" stroke-opacity=".28" stroke-width="2"/>
          <circle cx="0" cy="60" r="4" fill="#c9a14a" opacity=".3"/><circle cx="90" cy="60" r="4" fill="#c9a14a" opacity=".3"/>
          <circle cx="45" cy="86" r="3" fill="#c9a14a" opacity=".22"/>
        </pattern>
        <linearGradient id="bd-panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5f3a1e"/><stop offset="1" stop-color="#3a2210"/></linearGradient>
        <linearGradient id="bd-wain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f3019"/><stop offset="1" stop-color="#2a170a"/></linearGradient>
        <linearGradient id="bd-shelf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6638"/><stop offset="1" stop-color="#5a3418"/></linearGradient>
        <linearGradient id="bd-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d98a"/><stop offset=".5" stop-color="#b8862e"/><stop offset="1" stop-color="#e8c06a"/></linearGradient>
        <linearGradient id="bd-bookshade" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
        <radialGradient id="bd-flameglow"><stop offset="0" stop-color="#ffd36a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd36a" stop-opacity="0"/></radialGradient>
        <linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1"><stop id="bd-sky0" offset="0" stop-color="#7fb6e8"/><stop id="bd-sky1" offset="1" stop-color="#f3d9b0"/></linearGradient>
        <linearGradient id="bd-curt" x1="0" x2="1"><stop offset="0" stop-color="#5a0f1a"/><stop offset=".2" stop-color="#94283a"/><stop offset=".4" stop-color="#600f1c"/><stop offset=".6" stop-color="#9a2e40"/><stop offset=".8" stop-color="#5c0f1a"/><stop offset="1" stop-color="#8a2232"/></linearGradient>
        <radialGradient id="bd-vig" cx=".5" cy=".42" r=".78"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
        <radialGradient id="bd-lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset=".4" stop-color="#ffd27a" stop-opacity=".25"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
        <linearGradient id="bd-shade" x1="0" x2="1"><stop offset="0" stop-color="#0d4a32"/><stop offset=".35" stop-color="#2f9a6c"/><stop offset=".6" stop-color="#11583a"/><stop offset="1" stop-color="#073020"/></linearGradient>
        <linearGradient id="bd-frame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d98a"/><stop offset=".4" stop-color="#a87a2a"/><stop offset=".7" stop-color="#e8c06a"/><stop offset="1" stop-color="#7a5418"/></linearGradient>
        <linearGradient id="bd-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b48a"/><stop offset=".5" stop-color="#8aa0a0"/><stop offset="1" stop-color="#3a5a64"/></linearGradient>
        <clipPath id="bd-win"><rect x="1270" y="140" width="240" height="300"/></clipPath>
      </defs>
      <rect width="1600" height="800" fill="url(#bd-wall)"/>
      <rect width="1600" height="160" fill="#000" opacity=".25"/>
      <rect y="0" width="1600" height="28" fill="#2e1a0c"/><rect y="28" width="1600" height="6" fill="#c9a14a" opacity=".55"/><rect y="34" width="1600" height="10" fill="#3a2210"/>
      <rect y="520" width="1600" height="280" fill="url(#bd-wain)"/>
      <rect y="514" width="1600" height="20" fill="#6a4222"/><rect y="514" width="1600" height="4" fill="#c99a5a" opacity=".5"/><rect y="534" width="1600" height="6" fill="#20120a" opacity=".6"/>
      ${panels}
      <g>
        <rect x="86" y="252" width="480" height="14" fill="url(#bd-shelf)"/><rect x="86" y="266" width="480" height="5" fill="#2a170a" opacity=".6"/>
        <rect x="86" y="402" width="480" height="14" fill="url(#bd-shelf)"/><rect x="86" y="416" width="480" height="5" fill="#2a170a" opacity=".6"/>
        ${[110, 530].map((x) => `<path d="M${x} 266 l20 0 l-20 26z M${x} 416 l20 0 l-20 26z" fill="#4a2a14"/>`).join("")}
        ${shelfWares(252, 100, 560)}
        ${shelfWares(402, 100, 560)}
      </g>
      <g>
        <rect x="620" y="140" width="220" height="190" fill="url(#bd-frame)"/>
        <rect x="634" y="154" width="192" height="162" fill="url(#bd-sea)"/>
        <path d="M634 270 q48 -10 96 0 q48 10 96 0 v46 h-192z" fill="#2a4652"/>
        <path d="M700 268 h56 l-8 12 h-40z" fill="#3a2414"/><path d="M728 268 v-62 M728 206 l26 52 h-26z M726 214 l-24 48 h24z" stroke="#3a2414" stroke-width="2" fill="#efe4cc"/>
        <path d="M634 154 L826 154 L634 316Z" fill="#fff" opacity=".06"/>
        <rect x="620" y="140" width="220" height="190" fill="none" stroke="#5a3d10" stroke-width="3"/>
        <rect x="700" y="336" width="60" height="12" rx="2" fill="url(#bd-brass)"/>
      </g>
      <g>
        <line x1="1010" y1="44" x2="1010" y2="120" stroke="#1a1a1a" stroke-width="3"/>
        <circle cx="1010" cy="200" r="190" fill="url(#bd-lamp)" class="lampglow"/>
        <path d="M955 178 Q1010 108 1065 178 Z" fill="url(#bd-shade)"/>
        <rect x="995" y="112" width="30" height="14" rx="4" fill="url(#bd-brass)"/>
        <path d="M955 178 h110" stroke="url(#bd-brass)" stroke-width="4"/>
        <ellipse cx="1010" cy="182" rx="22" ry="7" fill="#fff5d0"/>
      </g>
      <g>
        <rect x="1120" y="282" width="44" height="120" rx="6" fill="#4a2a14" stroke="#2a170a" stroke-width="3"/>
        <rect x="1128" y="292" width="28" height="100" rx="3" fill="#1a1008" opacity=".8"/>
        <g class="pendulum"><line x1="1142" y1="286" x2="1142" y2="370" stroke="url(#bd-brass)" stroke-width="2"/><circle cx="1142" cy="374" r="9" fill="url(#bd-brass)"/></g>
        <circle cx="1142" cy="230" r="58" fill="#4a2a14" stroke="#2a170a" stroke-width="3"/>
        <circle cx="1142" cy="230" r="50" fill="url(#bd-brass)"/>
        <circle cx="1142" cy="230" r="44" fill="#f4ecd8"/>
        ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<line x1="${1142 + Math.cos(a) * 36}" y1="${230 + Math.sin(a) * 36}" x2="${1142 + Math.cos(a) * 41}" y2="${230 + Math.sin(a) * 41}" stroke="#222" stroke-width="${i % 3 ? 1.5 : 3}"/>`; }).join("")}
        <line id="bd-hh" x1="1142" y1="230" x2="1142" y2="206" stroke="#222" stroke-width="4" stroke-linecap="round"/>
        <line id="bd-mh" x1="1142" y1="230" x2="1142" y2="196" stroke="#222" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="1142" cy="230" r="3.5" fill="#222"/>
      </g>
      <g>
        <g clip-path="url(#bd-win)">
          <rect x="1270" y="140" width="240" height="300" fill="url(#bd-sky)"/>
          <circle id="bd-sun" cx="1400" cy="220" r="22" fill="#fff4c4"/>
          <circle id="bd-moon" cx="1460" cy="190" r="16" fill="#f2f0e6" opacity="0"/>
          <g id="bd-clouds" class="clouds" fill="#fff" opacity=".75"><ellipse cx="1320" cy="200" rx="40" ry="12"/><ellipse cx="1345" cy="192" rx="26" ry="12"/><ellipse cx="1460" cy="250" rx="46" ry="11"/><ellipse cx="1430" cy="244" rx="24" ry="10"/></g>
          <path d="M1270 360 h30 v-40 h20 v-18 h8 v18 h26 v26 h30 v-50 l20 -16 20 16 v40 h24 v-30 h34 v24 h28 v80 h-240z" fill="#47506a"/>
          <path d="M1270 400 h50 v-26 h40 v16 h40 v-36 h30 v30 h50 v-20 h30 v76 h-240z" fill="#30364a"/>
          <g id="bd-lit" opacity="0">${lit}</g>
          <g id="bd-rain" class="rain" stroke="#cfe0f2" stroke-width="1.4" opacity=".7" style="display:none">${rain}</g>
          <g id="bd-snow" class="snow" fill="#fff" opacity=".9" style="display:none">${snow}</g>
          <rect id="bd-dusk" x="1270" y="140" width="240" height="300" fill="#140c2e" opacity="0"/>
        </g>
        <rect x="1262" y="132" width="256" height="316" fill="none" stroke="#5a3418" stroke-width="16"/>
        <path d="M1390 140 v300 M1270 290 h240" stroke="#5a3418" stroke-width="8"/>
        <rect x="1248" y="446" width="284" height="18" rx="3" fill="url(#bd-shelf)"/>
        <path d="M1300 446 l6 -32 h28 l6 32z" fill="#a8582e"/><path d="M1320 416 q-30 -40 -10 -60 q10 30 10 60 q4 -50 30 -60 q0 40 -30 60 q24 -30 40 -24 q-16 20 -40 24z" fill="#3f7a3a"/>
        <path d="M1218 112 C1250 200 1236 360 1258 480 L1300 480 C1290 360 1300 200 1300 112Z" fill="url(#bd-curt)"/>
        <path d="M1562 112 C1530 200 1544 360 1522 480 L1480 480 C1490 360 1480 200 1480 112Z" fill="url(#bd-curt)"/>
        <rect x="1206" y="98" width="368" height="22" rx="8" fill="url(#bd-brass)"/>
        <path d="M1210 118 ${Array.from({ length: 12 }, () => "q15 22 30 0").join(" ")} v-4 h-360z" fill="#7a1a28"/>
      </g>
      <rect width="1600" height="800" fill="url(#bd-vig)"/>
    </svg>`;
  }

  // Sky colour keyframes over the business day (0 = opening, 1 = closing).
  const SKY = [
    [0, "#8fc3ea", "#fbe3c0"], [0.45, "#62a8e6", "#cfe7f8"], [0.75, "#7d9fd2", "#f6c58e"], [1, "#3e3a6e", "#ea8c5a"], [1.2, "#141a33", "#3a2f55"],
  ];
  function skyAt(f) {
    for (let i = 0; i < SKY.length - 1; i++) {
      const [a, ta, ba] = SKY[i], [b, tb, bb] = SKY[i + 1];
      if (f <= b) { const t = Math.max(0, (f - a) / (b - a)); return [mix(ta, tb, t), mix(ba, bb, t)]; }
    }
    return [SKY[SKY.length - 1][1], SKY[SKY.length - 1][2]];
  }
  function setTime(root, f, weather) {
    if (!root) return;
    const q = (id) => root.querySelector("#" + id);
    let [top, bot] = skyAt(f);
    const gray = { cloudy: 0.4, rain: 0.6, snow: 0.35 }[weather] || 0;
    top = mix(top, "#8a8f99", gray); bot = mix(bot, "#b5b8bf", gray);
    q("bd-sky0").setAttribute("stop-color", top);
    q("bd-sky1").setAttribute("stop-color", bot);
    const sunUp = f < 1.02;
    const sx = 1300 + Math.min(1, f) * 180, sy = 400 - Math.sin(Math.PI * Math.min(1, f) * 0.9 + 0.15) * 230;
    q("bd-sun").setAttribute("cx", sx); q("bd-sun").setAttribute("cy", sy);
    q("bd-sun").setAttribute("opacity", sunUp && weather !== "rain" ? (weather === "cloudy" ? 0.5 : 1) : 0);
    q("bd-sun").setAttribute("fill", f > 0.8 ? "#ffc27a" : "#fff4c4");
    q("bd-moon").setAttribute("opacity", f > 1 ? 1 : 0);
    q("bd-lit").setAttribute("opacity", Math.max(0, Math.min(1, (f - 0.72) / 0.3)));
    q("bd-dusk").setAttribute("opacity", Math.max(0, Math.min(0.45, (f - 0.85) * 1.4)));
    q("bd-clouds").setAttribute("opacity", weather === "sunny" ? 0.45 : 0.85);
    q("bd-rain").style.display = weather === "rain" ? "" : "none";
    q("bd-snow").style.display = weather === "snow" ? "" : "none";
    const hours = 9 + f * 10, h = Math.floor(hours), m = Math.floor((hours - h) * 60);
    q("bd-hh").setAttribute("transform", `rotate(${((h % 12) + m / 60) * 30} 1142 230)`);
    q("bd-mh").setAttribute("transform", `rotate(${m * 6} 1142 230)`);
    return `${h}:${String(m).padStart(2, "0")}`;
  }

  function drawCounter() {
    const panels = Array.from({ length: 8 }, (_, i) => `<rect x="${22 + i * 200}" y="86" width="176" height="130" rx="5" fill="url(#ct-pan)" stroke="#1e1006" stroke-width="3"/><rect x="${32 + i * 200}" y="96" width="156" height="110" rx="3" fill="none" stroke="#a0703f" stroke-opacity=".35" stroke-width="2"/>`).join("");
    const grain = Array.from({ length: 10 }, (_, i) => `<path d="M0 ${6 + i * 4} q400 ${Math.random() * 4 - 2} 800 0 t800 0" stroke="#3a1f0c" stroke-opacity=".18" stroke-width="1" fill="none"/>`).join("");
    return `<svg class="counter" viewBox="0 0 1600 240" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="ct-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c08850"/><stop offset=".5" stop-color="#9a6234"/><stop offset="1" stop-color="#7a4620"/></linearGradient>
        <linearGradient id="ct-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e361a"/><stop offset="1" stop-color="#2e180a"/></linearGradient>
        <linearGradient id="ct-pan" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6e4220"/><stop offset="1" stop-color="#3e220e"/></linearGradient>
      </defs>
      <rect x="0" y="0" width="1600" height="48" fill="url(#ct-top)"/>${grain}
      <rect x="0" y="3" width="1600" height="3" fill="#fff" opacity=".22"/>
      <rect x="0" y="48" width="1600" height="16" fill="#3e220e"/><rect x="0" y="48" width="1600" height="3" fill="#d6a06a" opacity=".5"/>
      <rect x="0" y="64" width="1600" height="176" fill="url(#ct-front)"/>
      ${panels}
      <rect x="0" y="226" width="1600" height="14" fill="#1e1006"/>
    </svg>`;
  }

  function drawRegister() {
    return `<svg class="register-svg" viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="rg-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e092"/><stop offset=".35" stop-color="#c9973a"/><stop offset=".6" stop-color="#8a6420"/><stop offset=".85" stop-color="#e8c26a"/><stop offset="1" stop-color="#a87a2a"/></linearGradient>
        <linearGradient id="rg-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1208"/><stop offset="1" stop-color="#3a2a12"/></linearGradient>
      </defs>
      <path d="M40 18 h120 l10 30 h-140z" fill="url(#rg-b)" stroke="#6a4a14" stroke-width="2"/>
      <rect x="52" y="24" width="96" height="20" rx="3" fill="url(#rg-d)"/>
      <text id="reg-amt" x="100" y="39" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#ffe28a">$0</text>
      <path d="M22 48 h156 l10 80 h-176z" fill="url(#rg-b)" stroke="#6a4a14" stroke-width="2"/>
      ${Array.from({ length: 4 }, (_, row) => Array.from({ length: 6 }, (_, col) => `<circle cx="${46 + col * 22 - row * 2}" cy="${66 + row * 16}" r="6" fill="#f4ecd8" stroke="#6a4a14" stroke-width="1.5"/>`).join("")).join("")}
      <path d="M30 70 q-8 6 0 14 M170 70 q8 6 0 14" stroke="#6a4a14" stroke-width="2" fill="none"/>
      <rect x="6" y="128" width="188" height="58" rx="4" fill="url(#rg-b)" stroke="#6a4a14" stroke-width="2"/>
      <rect x="20" y="140" width="160" height="34" rx="3" fill="none" stroke="#6a4a14" stroke-width="2"/>
      <circle cx="100" cy="157" r="5" fill="#6a4a14"/>
      <line x1="188" y1="96" x2="200" y2="96" stroke="#6a4a14" stroke-width="5"/>
      <circle cx="198" cy="86" r="6" fill="#f4ecd8" stroke="#6a4a14" stroke-width="2"/>
      <path d="M28 52 l40 0" stroke="#fff" stroke-width="3" opacity=".4"/>
    </svg>`;
  }

  const VARIANTS = { vase: 3, painting: 4, coin: 3, ring: 3, watch: 3, teapot: 2, camera: 2, book: 2, sabre: 2 };
  window.Art = { VARIANTS, palette, drawItem, drawScale, engravingSpot, makeLook, drawPerson, drawBackdrop, setTime, drawCounter, drawRegister, mix, lt, dk };
})();
