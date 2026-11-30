// Appraiser's Desk — buy low, inspect carefully, sell at auction.
(() => {
  "use strict";

  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const money = (n) => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");
  const round10 = (n) => Math.max(5, Math.round(n / 10) * 10);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  };

  // ---------- tiny sound ----------
  let actx = null;
  function beep(freq = 600, dur = 0.08, type = "sine", vol = 0.05) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = vol;
      o.connect(g); g.connect(actx.destination);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.start(); o.stop(actx.currentTime + dur);
    } catch { /* no audio */ }
  }
  const sfx = {
    coin: () => { beep(880, 0.07, "triangle"); setTimeout(() => beep(1320, 0.12, "triangle"), 70); },
    bad: () => beep(180, 0.2, "sawtooth", 0.04),
    tool: () => beep(520, 0.05, "square", 0.03),
    gavel: () => { beep(140, 0.12, "square", 0.06); },
  };

  // ---------- content ----------
  // Each category: makers from most to least prestigious. Top 2 can be forged.
  const CATS = {
    watch: {
      label: "Pocket watch", markSpot: [150, 190],
      makers: [
        { name: "Brevik", mark: "BREVIK ✦ GENÈVE", base: 4200 },
        { name: "Hartwell & Sons", mark: "HARTWELL & SONS · LONDON", base: 1300 },
        { name: "Calloway", mark: "CALLOWAY WATCH CO.", base: 320 },
        { name: "Unbranded", mark: "(no maker's mark)", base: 60 },
      ],
    },
    vase: {
      label: "Porcelain vase", markSpot: [150, 262],
      makers: [
        { name: "Kiyomori Kiln", mark: "KIYOMORI KILN · EST. 1781", base: 3400 },
        { name: "Delmont Pottery", mark: "DELMONT · HAND PAINTED", base: 850 },
        { name: "Rowe Ceramics", mark: "ROWE CERAMICS", base: 160 },
        { name: "Unmarked", mark: "(no maker's mark)", base: 40 },
      ],
    },
    painting: {
      label: "Oil painting", markSpot: [222, 212],
      makers: [
        { name: "A. Verhoeven", mark: "A. Verhoeven", base: 7800 },
        { name: "M. Castellane", mark: "M. Castellane", base: 2400 },
        { name: "J. Pike", mark: "J. Pike", base: 300 },
        { name: "Unknown artist", mark: "(unsigned)", base: 70 },
      ],
    },
    coin: {
      label: "Old coin", markSpot: [150, 232],
      makers: [
        { name: "Imperial Mint", mark: "IMPERIAL MINT · ONE SOVEREIGN", base: 1900 },
        { name: "Royal Crown Mint", mark: "ROYAL CROWN · FIVE SHILLINGS", base: 620 },
        { name: "Common issue", mark: "ONE PENNY", base: 18 },
      ],
    },
    ring: {
      label: "Gem ring", markSpot: [150, 210],
      makers: [
        { name: "Lavergne", mark: "LAVERGNE PARIS 18K", base: 3600 },
        { name: "Orsini", mark: "ORSINI 14K", base: 900 },
        { name: "Sterling", mark: "STERLING 925", base: 85 },
      ],
    },
    book: {
      label: "Antique book", markSpot: [96, 238],
      makers: [
        { name: "Hollis & Grey", mark: "HOLLIS & GREY · FIRST EDITION", base: 2300 },
        { name: "Penwright Press", mark: "PENWRIGHT PRESS", base: 420 },
        { name: "Book club edition", mark: "BOOK CLUB EDITION", base: 22 },
      ],
    },
  };
  const ERAS = [
    { name: "1880s", mult: 1.6 },
    { name: "1910s", mult: 1.35 },
    { name: "1930s", mult: 1.15 },
    { name: "1950s", mult: 1.0 },
    { name: "1970s", mult: 0.8 },
  ];
  const GRADES = [
    { min: 0.9, name: "Mint (A+)" }, { min: 0.78, name: "Excellent (A)" }, { min: 0.62, name: "Good (B)" },
    { min: 0.45, name: "Fair (C)" }, { min: 0, name: "Poor (D)" },
  ];
  const grade = (c) => GRADES.find((g) => c >= g.min).name;

  const FIRST = ["Agnes", "Walter", "Mabel", "Otto", "Rosa", "Felix", "Iris", "Bernard", "Dot", "Harvey", "Lena", "Cyril", "Nell", "Rudy", "Vera", "Gus"];
  const LAST = ["Pembrook", "Quill", "Ashby", "Marlow", "Finch", "Dunmore", "Thistle", "Crane", "Holloway", "Bexley"];
  const FACES = ["👵", "👴", "🧔", "👩‍🦰", "🧑‍🦳", "👨‍🦲", "👩", "🧑", "🧕", "👱‍♀️", "🧑‍🎨", "🤠"];

  const TYPES = {
    clueless: {
      label: "Attic clearer", fakeChance: 0.1, askMul: [0.3, 0.75], minMul: [0.55, 0.8], patience: 3,
      lines: [
        "Found this clearing out my aunt's attic. No idea what it is — {claim}",
        "My kids say it's junk. I just want it gone. {claim}",
        "Picked it up in a box lot at a yard sale. {claim}",
      ],
    },
    heir: {
      label: "Family heirloom", fakeChance: 0.18, askMul: [0.8, 1.15], minMul: [0.62, 0.82], patience: 3,
      lines: [
        "This was my grandfather's. It's a {claim} I hate to part with it.",
        "Been in the family for generations. {claim}",
        "Mother always said this was special. {claim}",
      ],
    },
    shark: {
      label: "Fast talker", fakeChance: 0.5, askMul: [1.05, 1.5], minMul: [0.7, 0.88], patience: 2,
      lines: [
        "Genuine {claim} Rare piece. You won't see another one this year.",
        "Look, I've got three other buyers lined up. Authentic {claim}",
        "Straight from a private collection. {claim} Papers? Lost 'em in the move.",
      ],
    },
  };

  const RENT = [200, 300, 450, 600, 800, 1000, 1250];
  const DAYS = RENT.length;
  const CUSTOMERS_PER_DAY = 5;

  const UPGRADES = [
    { id: "loupe", name: "Jeweler's loupe 10×", desc: "The loupe flags marks that look forged.", cost: 900 },
    { id: "time", name: "Longer lunch break", desc: "+1 inspection action per customer.", cost: 700 },
    { id: "tongue", name: "Silver tongue", desc: "Sellers accept ~8% less and have +1 patience.", cost: 800 },
    { id: "contacts", name: "Auction contacts", desc: "Better bidders: +10% on auction prices.", cost: 1000 },
  ];

  // ---------- forgery ----------
  const MUTATIONS = [
    (s) => s.replace("I", "l"),
    (s) => s.replace("O", "0"),
    (s) => s.replace("È", "E"),
    (s) => s.replace("&", "AND"),
    (s) => s.replace("18K", "18KT"),
    (s) => s.replace("·", "-"),
    (s) => { const m = s.match(/([A-Za-z])([A-Za-z])/g); if (!m) return s; const i = s.search(/[A-Za-z][A-Za-z]{3,}/); if (i < 0) return s; const j = i + 1 + randi(0, 1); return s.slice(0, j) + s[j + 1] + s[j] + s.slice(j + 2); },
    (s) => { const i = s.search(/[A-Za-z]{4,}/); if (i < 0) return s; const j = i + randi(1, 2); return s.slice(0, j) + s[j] + s.slice(j); },
    (s) => s.replace(/E(?!.*E)/, "F"),
    (s) => s.replace("ee", "e").replace("Ve", "Vu"),
  ];
  function forgeMark(mark) {
    const opts = MUTATIONS.map((f) => f(mark)).filter((m) => m !== mark);
    return pick(opts);
  }

  // ---------- state ----------
  let S;
  function newGame() {
    S = {
      day: 1, cust: 0, cash: 1000, upgrades: {}, notebook: store.get("appraiser.notebook", {}),
      today: [], customer: null, uvOn: false, over: false, history: [],
    };
  }

  function genuineValue(cat, maker, era, cond) {
    return maker.base * era.mult * (0.35 + 0.65 * cond);
  }

  function makeCustomer() {
    const catKey = pick(Object.keys(CATS));
    const cat = CATS[catKey];
    const type = pick(["clueless", "clueless", "heir", "heir", "shark"]);
    const T = TYPES[type];
    // Weighted maker: prestige is rarer, except sharks love "prestige".
    const w = type === "shark" ? [0.45, 0.35, 0.15, 0.05] : [0.14, 0.26, 0.35, 0.25];
    let r = Math.random(), mi = 0;
    for (; mi < cat.makers.length - 1; mi++) { r -= w[mi]; if (r < 0) break; }
    let fake = false;
    if (mi <= 1 && Math.random() < T.fakeChance) fake = true;
    const maker = cat.makers[mi];
    const era = pick(ERAS);
    const cond = Math.min(1, Math.max(0.2, rand(0.25, 1.05)));
    const restored = Math.random() < (type === "shark" ? 0.4 : 0.2);
    const claimedValue = genuineValue(cat, maker, era, cond);
    let trueValue = claimedValue * (restored ? 0.55 : 1);
    if (fake) trueValue = claimedValue * rand(0.02, 0.06);

    const knowsMaker = type !== "clueless" || Math.random() < 0.3;
    const lowTier = mi === cat.makers.length - 1;
    let claim;
    if (!knowsMaker) claim = `${era.name} maybe? That's all I know.`;
    else if (lowTier) claim = `${cat.label.toLowerCase()} from the ${era.name}.`;
    else claim = `${maker.name} ${cat.label.toLowerCase()}, ${era.name}.`;

    const tongue = S.upgrades.tongue ? 0.92 : 1;
    // Sellers price off what they *believe*, rounded.
    const believed = knowsMaker ? claimedValue : genuineValue(cat, maker, era, cond) * rand(0.2, 0.6);
    const ask = round10(believed * rand(...T.askMul));
    const min = round10(ask * rand(...T.minMul) * tongue);

    const restorePatches = restored
      ? Array.from({ length: randi(1, 3) }, () => ({ x: rand(95, 205), y: rand(95, 205), r: rand(14, 28) }))
      : [];
    const scratches = Array.from({ length: Math.round((1 - cond) * 14) }, () => {
      const x = rand(90, 210), y = rand(80, 220), a = rand(0, Math.PI), l = rand(10, 34);
      return [x, y, x + Math.cos(a) * l, y + Math.sin(a) * l];
    });

    return {
      name: `${pick(FIRST)} ${pick(LAST)}`, face: pick(FACES), type, T,
      speech: pick(T.lines).replace("{claim}", claim),
      patience: T.patience + (S.upgrades.tongue ? 1 : 0),
      ask, min, lastOffer: 0,
      item: {
        catKey, cat, maker, makerIndex: mi, era, cond, restored, fake, trueValue, knowsMaker,
        mark: fake ? forgeMark(maker.mark) : maker.mark,
        palette: makePalette(catKey), restorePatches, scratches, seed: Math.random(),
      },
      found: { loupe: false, uv: false, cat: false },
      time: 3 + (S.upgrades.time ? 1 : 0),
      notes: [],
    };
  }

  function makePalette(catKey) {
    const metals = [["#d9b25b", "#9c7a2c"], ["#c9ccd1", "#8a8f98"], ["#c98b5b", "#8b5a35"]];
    const glazes = [["#3d6fb5", "#e8eef7"], ["#2f8a6d", "#f1efe4"], ["#b2453a", "#f3e9d8"], ["#6d4aa8", "#efe8f5"]];
    const gems = ["#d0263c", "#1f8fd6", "#22a35c", "#f2f2f2", "#7b3fbf"];
    const covers = ["#6b1f24", "#1f3b5a", "#2b4a2b", "#4a3424", "#2a2a2a"];
    const skies = [["#f4c58a", "#c96f4a"], ["#9cc3e6", "#4d7fb0"], ["#cfd8c4", "#7a9a6b"], ["#e8b3a8", "#7d4f6d"]];
    return { metal: pick(metals), glaze: pick(glazes), gem: pick(gems), cover: pick(covers), sky: pick(skies), hill: pick(["#4c6b3a", "#5b4a33", "#3c5a5a", "#6b5a3a"]) };
  }

  // ---------- art ----------
  function drawItem(it) {
    const p = it.palette;
    let art = "";
    switch (it.catKey) {
      case "watch":
        art = `
          <path d="M150 52 a14 14 0 1 1 0.1 0" fill="none" stroke="${p.metal[0]}" stroke-width="7"/>
          <rect x="140" y="62" width="20" height="18" rx="4" fill="${p.metal[1]}"/>
          <circle cx="150" cy="160" r="86" fill="${p.metal[0]}" stroke="${p.metal[1]}" stroke-width="6"/>
          <circle cx="150" cy="160" r="70" fill="#fbf6ea" stroke="${p.metal[1]}" stroke-width="2"/>
          ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; const r1 = i % 3 ? 62 : 56; return `<line x1="${150 + Math.cos(a) * r1}" y1="${160 + Math.sin(a) * r1}" x2="${150 + Math.cos(a) * 67}" y2="${160 + Math.sin(a) * 67}" stroke="#333" stroke-width="${i % 3 ? 1.5 : 3}"/>`; }).join("")}
          <line x1="150" y1="160" x2="${150 + 35 * Math.cos(it.seed * 6.28)}" y2="${160 + 35 * Math.sin(it.seed * 6.28)}" stroke="#222" stroke-width="4" stroke-linecap="round"/>
          <line x1="150" y1="160" x2="${150 + 52 * Math.cos(it.seed * 40)}" y2="${160 + 52 * Math.sin(it.seed * 40)}" stroke="#222" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="150" cy="160" r="4" fill="#222"/>
          <rect x="128" y="186" width="44" height="8" rx="2" fill="#e9e0cc"/>`;
        break;
      case "vase":
        art = `
          <path d="M120 50 h60 v14 q-4 10 -6 24 q44 40 40 100 q-4 58 -42 78 h-44 q-38 -20 -42 -78 q-4 -60 40 -100 q-2 -14 -6 -24 z" fill="${p.glaze[1]}" stroke="#00000033" stroke-width="2"/>
          <path d="M94 150 q56 18 112 0" stroke="${p.glaze[0]}" stroke-width="10" fill="none"/>
          <path d="M96 190 q54 18 108 0" stroke="${p.glaze[0]}" stroke-width="4" fill="none"/>
          ${Array.from({ length: 5 }, (_, i) => `<circle cx="${110 + i * 20}" cy="${172 + (i % 2) * 4}" r="5" fill="${p.glaze[0]}"/>`).join("")}
          <path d="M128 112 q22 -14 44 0 q-22 24 -44 0z" fill="${p.glaze[0]}" opacity=".8"/>
          <ellipse cx="150" cy="56" rx="30" ry="6" fill="#00000022"/>
          <rect x="128" y="258" width="44" height="8" rx="2" fill="#00000022"/>`;
        break;
      case "painting":
        art = `
          <rect x="52" y="62" width="196" height="176" fill="#8a6a2e" stroke="#5c4519" stroke-width="4"/>
          <rect x="66" y="76" width="168" height="148" fill="url(#sky)"/>
          <circle cx="${110 + it.seed * 80}" cy="118" r="16" fill="#fff4c9" opacity=".85"/>
          <path d="M66 190 q40 -40 84 -10 q40 -34 84 0 v44 h-168z" fill="${p.hill}"/>
          <path d="M66 205 q60 -20 168 4 v15 h-168z" fill="#00000033"/>
          <path d="M${90 + it.seed * 60} 192 v-24 m-8 8 l8 -8 8 8" stroke="#2a2a1a" stroke-width="3" fill="none"/>`;
        break;
      case "coin":
        art = `
          <circle cx="150" cy="150" r="96" fill="${p.metal[0]}" stroke="${p.metal[1]}" stroke-width="8"/>
          <circle cx="150" cy="150" r="80" fill="none" stroke="${p.metal[1]}" stroke-width="2" stroke-dasharray="3 4"/>
          <path d="M128 182 q-4 -46 18 -70 q22 -14 34 4 q6 10 0 18 l8 10 -10 4 q4 14 -8 22 q-10 8 -14 18z" fill="${p.metal[1]}" opacity=".75"/>
          <rect x="120" y="226" width="60" height="10" rx="2" fill="${p.metal[1]}" opacity=".5"/>`;
        break;
      case "ring":
        art = `
          <ellipse cx="150" cy="180" rx="78" ry="62" fill="none" stroke="${p.metal[0]}" stroke-width="16"/>
          <ellipse cx="150" cy="180" rx="78" ry="62" fill="none" stroke="${p.metal[1]}" stroke-width="2"/>
          <path d="M126 124 l24 -16 24 16 -8 14 h-32z" fill="${p.metal[1]}"/>
          <path d="M150 64 l30 26 -30 34 -30 -34z" fill="${p.gem}" stroke="#ffffff88" stroke-width="2"/>
          <path d="M150 64 l-12 26 h24z M120 90 h60" stroke="#ffffffaa" stroke-width="1.5" fill="none"/>
          <rect x="128" y="206" width="44" height="7" rx="2" fill="${p.metal[1]}" opacity=".6"/>`;
        break;
      case "book":
        art = `
          <rect x="78" y="58" width="150" height="196" rx="4" fill="${p.cover}" stroke="#00000055" stroke-width="3"/>
          <rect x="70" y="58" width="22" height="196" rx="3" fill="${p.cover}" stroke="#00000066" stroke-width="2" style="filter:brightness(.8)"/>
          <rect x="74" y="80" width="14" height="4" fill="#d9b25b"/><rect x="74" y="226" width="14" height="4" fill="#d9b25b"/>
          <rect x="108" y="92" width="96" height="58" fill="none" stroke="#d9b25b" stroke-width="2"/>
          <rect x="120" y="108" width="72" height="6" fill="#d9b25b"/><rect x="128" y="124" width="56" height="4" fill="#d9b25b"/>
          <path d="M228 64 v186" stroke="#efe6d0" stroke-width="5"/>
          <rect x="84" y="234" width="24" height="10" fill="#00000033"/>`;
        break;
    }
    const scratches = it.scratches.map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.2"/>`).join("");
    const uv = it.restorePatches.map((r) => `<circle class="uvspot" cx="${r.x}" cy="${r.y}" r="${r.r}" fill="#c6ff5e" filter="url(#glow)"/>`).join("");
    const [mx, my] = it.cat.markSpot;
    return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(it.cat.label)}">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="5"/></filter>
        <filter id="uvf"><feColorMatrix type="matrix" values="0.08 0.08 0.08 0 0  0.03 0.03 0.03 0 0.01  0.25 0.25 0.25 0 0.12  0 0 0 1 0"/></filter>
      </defs>
      <ellipse cx="150" cy="275" rx="100" ry="12" fill="#00000055"/>
      <g class="item-art">${art}${scratches}</g>
      ${uv}
      <circle class="markring" cx="${mx}" cy="${my}" r="22" fill="none" stroke="#ffe28a" stroke-width="3" stroke-dasharray="5 4"/>
    </svg>`;
  }

  // ---------- rendering ----------
  function renderTop() {
    $("day").textContent = `${S.day}/${DAYS}`;
    $("cust").textContent = `${Math.min(S.cust + 1, CUSTOMERS_PER_DAY)}/${CUSTOMERS_PER_DAY}`;
    $("cash").textContent = money(S.cash);
    $("rent").textContent = money(RENT[S.day - 1]);
  }

  function renderCustomer() {
    const c = S.customer, it = c.item;
    $("avatar").textContent = c.face;
    $("sellerName").textContent = c.name;
    $("sellerType").textContent = c.T.label;
    $("patience").textContent = "😊".repeat(Math.max(0, c.patience)) || "😤";
    $("speech").textContent = c.speech;
    $("ask").textContent = money(c.ask);
    $("itemTitle").textContent = `${it.cat.label} · ${it.era.name}`;
    const stage = $("stage");
    stage.innerHTML = drawItem(it);
    stage.classList.toggle("uv", S.uvOn);
    stage.classList.toggle("marked", c.found.loupe);
    $("uvView").disabled = !c.found.uv;
    $("uvView").textContent = S.uvOn ? "Turn UV view off" : "Turn UV view on";
    renderTools();
    renderNotes();
  }

  function renderTools() {
    const c = S.customer;
    const max = 3 + (S.upgrades.time ? 1 : 0);
    $("timePips").textContent = "●".repeat(c.time) + "○".repeat(max - c.time);
    $("timePips").title = `${c.time} inspection action(s) left`;
    $("tLoupe").disabled = c.found.loupe || c.time <= 0;
    $("tUV").disabled = c.found.uv || c.time <= 0;
    $("tCat").disabled = c.found.cat || (c.time <= 0 && !S.notebook[refKey(c.item)]);
  }

  function renderNotes() {
    const c = S.customer, it = c.item;
    const out = [];
    const visibleWear = it.scratches.length;
    out.push({ cls: "", html: `<b>First look:</b> ${visibleWear > 8 ? "Heavily worn." : visibleWear > 3 ? "Some visible wear." : "Looks clean."}` });
    const key = refKey(it);
    if (c.found.loupe) {
      out.push({ cls: "", html: `<b>Mark reads:</b><br><span class="mark">${esc(it.mark)}</span>` });
      if (S.upgrades.loupe && it.fake) out.push({ cls: "bad", html: "⚠️ The 10× loupe shows uneven engraving. This mark looks <b>forged</b>." });
      else if (S.upgrades.loupe && it.makerIndex <= 1) out.push({ cls: "good", html: "✔️ Engraving is crisp and consistent." });
    }
    if (c.found.uv) {
      out.push({ cls: it.restored ? "bad" : "good", html: `<b>Condition:</b> ${grade(it.cond)}<br>${it.restored ? "⚠️ Glowing patches under UV — <b>restored</b>. Collectors pay less." : "No restoration under UV."}` });
    }
    if (c.found.cat || S.notebook[key]) {
      const ref = it.maker;
      const em = it.era.mult;
      const lo = round10(ref.base * em * 0.45), hi = round10(ref.base * em);
      const learned = S.notebook[key] && !c.found.cat ? " <small>(from your notebook)</small>" : "";
      if (c.found.cat || c.found.loupe || it.knowsMaker) {
        out.push({ cls: "", html: `<b>Catalog — ${esc(ref.name)}, ${it.era.name}:</b>${learned}<br>Genuine mark:<br><span class="mark">${esc(ref.mark)}</span><br>Value if genuine: <b>${money(lo)} – ${money(hi)}</b> <small>(poor → mint)</small>` });
      }
    }
    $("notes").innerHTML = out.map((n) => `<li class="${n.cls}">${n.html}</li>`).join("");
  }

  function refKey(it) { return `${it.catKey}:${it.maker.name}`; }

  function renderInventory() {
    const inv = $("inv");
    if (!S.today.length) { inv.innerHTML = `<span class="muted">Nothing yet.</span>`; $("invTotal").textContent = ""; return; }
    inv.innerHTML = S.today.map((b) => `<span class="chip">${esc(b.item.cat.label)} (${esc(b.item.era.name)}) · paid <b>${money(b.paid)}</b></span>`).join("");
    $("invTotal").textContent = `· ${money(S.today.reduce((s, b) => s + b.paid, 0))} spent`;
  }

  function say(text, shake) {
    $("speech").textContent = text;
    if (shake) { const el = $("speech"); el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
  }

  let toastT;
  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.add("hidden"), 2200);
  }

  function setDealEnabled(on) {
    ["bOffer", "bAccept", "bPass", "offer", "tLoupe", "tUV", "tCat"].forEach((id) => { $(id).disabled = !on; });
    document.querySelectorAll(".quick button").forEach((b) => (b.disabled = !on));
    if (on) renderTools();
  }

  // ---------- flow ----------
  function nextCustomer() {
    if (S.cust >= CUSTOMERS_PER_DAY) return endDay();
    S.uvOn = false;
    S.customer = makeCustomer();
    $("offer").value = round10(S.customer.ask * 0.6);
    renderTop(); renderCustomer(); renderInventory();
    setDealEnabled(true);
  }

  function finishCustomer(msg) {
    setDealEnabled(false);
    if (msg) say(msg);
    S.cust++;
    setTimeout(() => { renderTop(); nextCustomer(); }, 1300);
  }

  function useTool(kind) {
    const c = S.customer;
    if (kind === "cat") {
      const key = refKey(c.item);
      if (!c.item.knowsMaker && !c.found.loupe) { toast("Who made it? Use the loupe first to find a maker's mark."); return; }
      if (!S.notebook[key]) { if (c.time <= 0) return; c.time--; }
      c.found.cat = true;
      S.notebook[key] = true; store.set("appraiser.notebook", S.notebook);
    } else {
      if (c.time <= 0) return;
      c.time--;
      c.found[kind] = true;
      if (kind === "uv") S.uvOn = true;
      if (kind === "loupe") {
        const st = $("stage"); st.classList.remove("loupe-anim"); void st.offsetWidth; st.classList.add("loupe-anim");
      }
    }
    sfx.tool();
    renderCustomer();
  }

  function buy(price) {
    const c = S.customer;
    if (price > S.cash) { toast("You don't have that much cash."); sfx.bad(); return; }
    S.cash -= price;
    S.today.push({ item: c.item, paid: price, seller: c.name });
    sfx.coin();
    renderTop(); renderInventory();
    finishCustomer(pick(["Pleasure doing business!", "Deal. Take good care of it.", "Sold! Thank you kindly.", "Done. Cash is cash."]));
  }

  function makeOffer() {
    const c = S.customer;
    const offer = Math.round(Number($("offer").value));
    if (!Number.isFinite(offer) || offer <= 0) { toast("Enter an offer first."); return; }
    if (offer > S.cash) { toast("You don't have that much cash."); sfx.bad(); return; }
    if (offer >= c.ask) return buy(c.ask);
    if (offer >= c.min) return buy(offer);
    if (offer <= c.lastOffer) {
      c.patience -= 1;
      say("You already offered that. Are you even listening?", true);
    } else {
      const insult = offer < c.min * 0.5;
      c.patience -= insult ? 2 : 1;
      // Seller comes down part of the way.
      const newAsk = round10(Math.max(c.min, c.ask - (c.ask - offer) * rand(0.25, 0.45)));
      if (c.patience > 0) {
        say(insult
          ? pick([`${money(offer)}?! That's insulting. ${money(newAsk)}, final-ish.`, `Ha! No. I could do ${money(newAsk)}.`])
          : pick([`Hmm… meet me at ${money(newAsk)}?`, `I can't go that low. How about ${money(newAsk)}?`, `Tempting, but ${money(newAsk)}.`]), insult);
        c.ask = newAsk;
      }
      c.lastOffer = offer;
    }
    sfx.bad();
    if (c.patience <= 0) {
      $("patience").textContent = "😤";
      return finishCustomer(pick(["Forget it. I'll take it somewhere else.", "You're wasting my time. Goodbye!", "Unbelievable. I'm leaving."]));
    }
    renderTop();
    $("patience").textContent = "😊".repeat(c.patience);
    $("ask").textContent = money(c.ask);
  }

  // ---------- end of day ----------
  function showModal(html) { $("modalCard").innerHTML = html; $("modal").classList.remove("hidden"); }
  function hideModal() { $("modal").classList.add("hidden"); }

  function endDay() {
    setDealEnabled(false);
    const items = S.today;
    const bonus = S.upgrades.contacts ? 1.1 : 1;
    let total = 0, spent = 0;
    const rows = items.map((b) => {
      const it = b.item;
      const sold = it.fake ? round10(it.trueValue) : round10(it.trueValue * rand(0.85, 1.15) * bonus);
      total += sold; spent += b.paid;
      const p = sold - b.paid;
      let tag = "";
      if (it.fake) tag = `<br><small class="neg">Forgery — mark was “${esc(it.mark)}”</small>`;
      else if (it.restored) tag = `<br><small>Restored — bidders discounted it</small>`;
      else if (p > b.paid * 1.5 && p > 300) tag = `<br><small class="pos">A real find!</small>`;
      return { html: `<div class="row"><div>${esc(it.cat.label)} — <b>${esc(it.maker.name)}</b>, ${it.era.name}, ${grade(it.cond)}${tag}</div><div style="text-align:right">paid ${money(b.paid)}<br>sold <b>${money(sold)}</b> <span class="${p >= 0 ? "pos" : "neg"}">${p >= 0 ? "+" : ""}${money(p)}</span></div></div>`, sold };
    });

    let i = 0;
    const rent = RENT[S.day - 1];
    const header = `<h2>🔨 Evening auction — Day ${S.day}</h2>`;
    function step() {
      if (i < rows.length) {
        sfx.gavel();
        i++;
        showModal(header + rows.slice(0, i).map((r) => r.html).join("") + `<div class="btnrow"><button class="primary" id="mNext">${i < rows.length ? "Next lot" : "Settle up"}</button></div>`);
        $("mNext").onclick = step;
        return;
      }
      // Settle
      S.cash += total;
      S.history.push({ day: S.day, spent, sold: total, rent });
      const after = S.cash - rent;
      const pl = total - spent;
      const summary = `${header}
        ${items.length ? rows.map((r) => r.html).join("") : "<p class='muted'>You didn't buy anything today.</p>"}
        <div class="row"><span>Today's trading</span><span class="${pl >= 0 ? "pos" : "neg"}">${pl >= 0 ? "+" : ""}${money(pl)}</span></div>
        <div class="row"><span>Rent</span><span class="neg">-${money(rent)}</span></div>
        <div class="row"><span><b>Cash</b></span><span><b>${money(after)}</b></span></div>`;
      if (total > 0) sfx.coin();
      if (after < 0) {
        S.cash = after;
        return gameOver(false, summary);
      }
      S.cash = after;
      if (S.day >= DAYS) return gameOver(true, summary);
      showModal(summary + `<div class="btnrow"><button class="primary" id="mShop">Visit the supplier</button></div>`);
      $("mShop").onclick = shop;
    }
    step();
  }

  function shop() {
    const render = () => {
      showModal(`<h2>🧰 Supplier</h2><p class="muted">Cash: <b>${money(S.cash)}</b> · Tomorrow's rent: <b>${money(RENT[S.day])}</b></p>
        ${UPGRADES.map((u) => `<div class="upg"><b>${u.name}</b>
          <button ${S.upgrades[u.id] || S.cash < u.cost ? "disabled" : ""} data-u="${u.id}">${S.upgrades[u.id] ? "Owned" : money(u.cost)}</button>
          <div class="desc">${u.desc}</div></div>`).join("")}
        <div class="btnrow"><button class="primary" id="mDay">Open shop — Day ${S.day + 1}</button></div>`);
      $("modalCard").querySelectorAll("[data-u]").forEach((b) => b.onclick = () => {
        const u = UPGRADES.find((x) => x.id === b.dataset.u);
        if (S.cash >= u.cost && !S.upgrades[u.id]) { S.cash -= u.cost; S.upgrades[u.id] = true; sfx.coin(); renderTop(); render(); }
      });
      $("mDay").onclick = () => { hideModal(); S.day++; S.cust = 0; S.today = []; renderInventory(); nextCustomer(); };
    };
    render();
  }

  function gameOver(won, summary) {
    const best = store.get("appraiser.best", 0);
    const score = Math.max(0, Math.round(S.cash));
    const isBest = won && score > best;
    if (isBest) store.set("appraiser.best", score);
    renderTop();
    showModal(summary + (won
      ? `<h2 style="margin-top:16px">🏆 A week well spent</h2><p>You survived all ${DAYS} days with <b>${money(score)}</b> in the till.</p><p class="muted">${isBest ? "New personal best!" : `Personal best: ${money(best)}`}</p>`
      : `<h2 style="margin-top:16px">📦 Shop closed</h2><p>You couldn't make rent on day ${S.day}. The landlord changes the locks.</p><p class="muted">Personal best: ${money(best)}</p>`)
      + `<div class="btnrow"><button class="primary" id="mAgain">Play again</button></div>`);
    $("mAgain").onclick = () => { hideModal(); start(); };
  }

  function intro() {
    const best = store.get("appraiser.best", 0);
    showModal(`<h2>🔍 Appraiser's Desk</h2>
      <p>You run a small antiques counter. Sellers walk in with curiosities, and every evening the auction house sells what you bought.</p>
      <ul class="howto">
        <li><b>Inspect</b> each item. You have a few actions per customer:
          🔎 <b>Loupe</b> reads the maker's mark, 🔦 <b>UV lamp</b> shows true condition and hidden repairs, 📖 <b>Catalog</b> gives the genuine mark and price range.</li>
        <li><b>Spot forgeries.</b> Compare the mark letter by letter with the catalog. Forgers slip up: <i>l</i> for <i>I</i>, <i>0</i> for <i>O</i>, missing accents…</li>
        <li><b>Haggle.</b> Lowball too hard and the seller walks. Fast talkers carry the most fakes.</li>
        <li>Makers you look up go into your <b>notebook</b>, so later lookups are free.</li>
        <li>Pay rent every night for ${DAYS} days. Finish with as much cash as you can.</li>
      </ul>
      ${best ? `<p class="muted">Personal best: ${money(best)}</p>` : ""}
      <div class="btnrow"><button class="primary" id="mStart">Open the shop</button></div>`);
    $("mStart").onclick = () => { hideModal(); nextCustomer(); };
  }

  function start() {
    newGame();
    renderTop();
    renderInventory();
    intro();
  }

  // ---------- wiring ----------
  $("tLoupe").onclick = () => useTool("loupe");
  $("tUV").onclick = () => useTool("uv");
  $("tCat").onclick = () => useTool("cat");
  $("uvView").onclick = () => { S.uvOn = !S.uvOn; renderCustomer(); };
  $("bOffer").onclick = makeOffer;
  $("bAccept").onclick = () => buy(S.customer.ask);
  $("bPass").onclick = () => finishCustomer(pick(["Suit yourself.", "Your loss!", "Fine, fine. Good day."]));
  $("offer").addEventListener("keydown", (e) => { if (e.key === "Enter") makeOffer(); });
  document.querySelectorAll(".quick button").forEach((b) => b.onclick = () => { $("offer").value = round10(S.customer.ask * Number(b.dataset.pct)); });

  start();
})();
