// Appraiser's Desk — buy low, inspect carefully, sell smart.
(() => {
  "use strict";

  // ================= helpers =================
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chance = (p) => Math.random() < p;
  const money = (n) => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");
  const round10 = (n) => Math.max(5, Math.round(n / 10) * 10);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = randi(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtWeight = (g) => (g < 10 ? `${g.toFixed(2)} g` : g < 1000 ? `${g.toFixed(1)} g` : `${(g / 1000).toFixed(2)} kg`);
  const Art = window.Art;

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  };

  // ================= sound =================
  let actx = null;
  let muted = store.get("appraiser.muted", false);
  function beep(freq = 600, dur = 0.08, type = "sine", vol = 0.05) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = vol;
      o.connect(g); g.connect(actx.destination);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.start(); o.stop(actx.currentTime + dur);
    } catch { /* no audio */ }
  }
  // A soft music-box tune, generated on the fly.
  const music = { on: store.get("appraiser.music", true), timer: null, bar: 0, gain: null };
  const NOTES = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };
  const PROG = [["C4", "E5", "G5", "C6"], ["A4", "C5", "E5", "A5"], ["D4", "D5", "A5", "C6"], ["G4", "D5", "G5", "A5"]];
  function chime(f, t, dur, vol) {
    const o1 = actx.createOscillator(), o2 = actx.createOscillator(), g = actx.createGain();
    o1.type = "sine"; o2.type = "sine"; o1.frequency.value = f; o2.frequency.value = f * 2.01;
    const g2 = actx.createGain(); g2.gain.value = 0.25;
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(music.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function musicBar() {
    if (!music.on || muted || !actx) return;
    const t0 = actx.currentTime + 0.05, chord = PROG[music.bar % PROG.length];
    const pattern = [1, 2, 3, 2, 1, 3, 2, 3];
    chime(NOTES[chord[0]] / 2, t0, 3.6, 0.05);
    pattern.forEach((k, i) => { if (Math.random() < 0.9) chime(NOTES[chord[k]], t0 + i * 0.5, 1.4, 0.03 + Math.random() * 0.015); });
    music.bar++;
  }
  function startMusic() {
    if (!music.on || muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      if (!music.gain) {
        music.gain = actx.createGain(); music.gain.gain.value = 0.8;
        const delay = actx.createDelay(); delay.delayTime.value = 0.33;
        const fb = actx.createGain(); fb.gain.value = 0.28;
        music.gain.connect(actx.destination); music.gain.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(actx.destination);
      }
      if (!music.timer) { musicBar(); music.timer = setInterval(musicBar, 4000); }
    } catch { /* no audio */ }
  }
  function stopMusic() { clearInterval(music.timer); music.timer = null; }

  const sfx = {
    coin: () => { beep(880, 0.07, "triangle"); setTimeout(() => beep(1320, 0.12, "triangle"), 70); },
    bad: () => beep(180, 0.2, "sawtooth", 0.04),
    tool: () => beep(520, 0.05, "square", 0.03),
    tick: () => beep(1200, 0.02, "square", 0.015),
    gavel: () => { beep(140, 0.12, "square", 0.07); setTimeout(() => beep(90, 0.1, "square", 0.05), 60); },
    find: () => { [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => beep(f, 0.09, "triangle"), i * 80)); },
    bell: () => { beep(1568, 0.25, "sine", 0.04); setTimeout(() => beep(2093, 0.3, "sine", 0.025), 40); },
  };

  // ================= content =================
  // Makers run from most to least prestigious. The top two can be forged.
  // g = genuine weight in grams; markSpot = where the mark sits on the 300×300 drawing.
  const CATS = {
    ring: {
      label: "Gem ring", icon: "💍", metal: true, metalKind: "gold", markSpot: [150, 240],
      makers: [
        { name: "Lavergne", mark: "LAVERGNE PARIS 18K", base: 3600, g: 6.2 },
        { name: "Orsini", mark: "ORSINI 14K", base: 900, g: 4.8 },
        { name: "Sterling", mark: "STERLING 925", base: 85, g: 3.9 },
      ],
    },
    coin: {
      label: "Old coin", icon: "🪙", metal: true, metalKind: "gold", markSpot: [150, 232],
      makers: [
        { name: "Imperial Mint", mark: "IMPERIAL MINT · ONE SOVEREIGN", base: 1900, g: 7.99 },
        { name: "Royal Crown Mint", mark: "ROYAL CROWN · FIVE SHILLINGS", base: 620, g: 28.3 },
        { name: "Common issue", mark: "ONE PENNY", base: 18, g: 9.4 },
      ],
    },
    vase: {
      label: "Porcelain vase", icon: "🏺", metal: false, markSpot: [150, 262],
      makers: [
        { name: "Kiyomori Kiln", mark: "KIYOMORI KILN · EST. 1781", base: 3400, g: 1850 },
        { name: "Delmont Pottery", mark: "DELMONT · HAND PAINTED", base: 850, g: 1420 },
        { name: "Rowe Ceramics", mark: "ROWE CERAMICS", base: 160, g: 980 },
        { name: "Unmarked", mark: "(no maker's mark)", base: 40, g: 760 },
      ],
    },
    teapot: {
      label: "Silver teapot", icon: "🫖", metal: true, metalKind: "silver", markSpot: [150, 240],
      makers: [
        { name: "Ashcombe", mark: "ASHCOMBE · STERLING · LION", base: 1900, g: 720 },
        { name: "Blythe & Rowe", mark: "BLYTHE & ROWE · SHEFFIELD", base: 460, g: 610 },
        { name: "Unmarked plate", mark: "(no maker's mark)", base: 30, g: 540 },
      ],
    },
    watch: {
      label: "Pocket watch", icon: "⌚", metal: true, metalKind: "gold", markSpot: [150, 136],
      makers: [
        { name: "Brevik", mark: "BREVIK ✦ GENÈVE", base: 4200, g: 94 },
        { name: "Hartwell & Sons", mark: "HARTWELL & SONS · LONDON", base: 1300, g: 102 },
        { name: "Calloway", mark: "CALLOWAY WATCH CO.", base: 320, g: 86 },
        { name: "Unbranded", mark: "(no maker's mark)", base: 60, g: 71 },
      ],
    },
    painting: {
      label: "Oil painting", icon: "🖼️", metal: false, markSpot: [214, 216],
      makers: [
        { name: "A. Verhoeven", mark: "A. Verhoeven", base: 7800, g: 3400 },
        { name: "M. Castellane", mark: "M. Castellane", base: 2400, g: 2900 },
        { name: "J. Pike", mark: "J. Pike", base: 300, g: 2100 },
        { name: "Unknown artist", mark: "(unsigned)", base: 70, g: 1700 },
      ],
    },
    book: {
      label: "Antique book", icon: "📕", metal: false, markSpot: [156, 226],
      makers: [
        { name: "Hollis & Grey", mark: "HOLLIS & GREY · FIRST EDITION", base: 2300, g: 1240 },
        { name: "Penwright Press", mark: "PENWRIGHT PRESS", base: 420, g: 880 },
        { name: "Book club edition", mark: "BOOK CLUB EDITION", base: 22, g: 520 },
      ],
    },
    camera: {
      label: "Film camera", icon: "📷", metal: false, markSpot: [100, 98],
      makers: [
        { name: "Zeissler", mark: "ZEISSLER OPTIK · JENA", base: 2600, g: 610 },
        { name: "Kodiak", mark: "KODIAK CAMERA CO.", base: 500, g: 480 },
        { name: "Brownline", mark: "BROWNLINE SNAPPY", base: 60, g: 260 },
      ],
    },
    violin: {
      label: "Violin", icon: "🎻", metal: false, markSpot: [172, 176],
      makers: [
        { name: "P. Guarnelli", mark: "Pietro Guarnelli · Cremona", base: 9000, g: 398 },
        { name: "J.T. Marsh", mark: "J.T. MARSH · BRISTOL", base: 1800, g: 432 },
        { name: "Student model", mark: "STUDENT MODEL 4/4", base: 120, g: 510 },
      ],
    },
    musicbox: {
      label: "Music box", icon: "🎶", metal: false, markSpot: [150, 206],
      makers: [
        { name: "Montclair Frères", mark: "MONTCLAIR FRÈRES · STE-CROIX", base: 2700, g: 2600 },
        { name: "Albrecht Werke", mark: "ALBRECHT WERKE", base: 650, g: 1900 },
        { name: "Souvenir box", mark: "SOUVENIR", base: 35, g: 450 },
      ],
    },
    sabre: {
      label: "Cavalry sabre", icon: "⚔️", metal: true, metalKind: "steel", markSpot: [142, 189],
      makers: [
        { name: "Kastell", mark: "KASTELL · SOLINGHEIM", base: 2800, g: 1180 },
        { name: "Fenwick Arms", mark: "FENWICK ARMS · PATTERN 1896", base: 700, g: 1050 },
        { name: "Theatre prop", mark: "(no maker's mark)", base: 40, g: 620 },
      ],
    },
    globe: {
      label: "Desk globe", icon: "🌐", metal: false, markSpot: [132, 207],
      makers: [
        { name: "Halvard & Vane", mark: "HALVARD & VANE · CARTOGRAPHERS", base: 3200, g: 3900 },
        { name: "Pelling Maps", mark: "PELLING MAPS LTD.", base: 600, g: 2700 },
        { name: "Schoolroom globe", mark: "SCHOOL SUPPLY CO.", base: 50, g: 1300 },
      ],
    },
  };

  // When each category starts showing up at the counter.
  const ARRIVALS = [
    { day: 1, cats: ["ring", "coin", "vase", "teapot", "watch", "painting"] },
    { day: 3, cats: ["book", "camera"] },
    { day: 5, cats: ["violin", "musicbox"] },
    { day: 7, cats: ["sabre", "globe"] },
  ];
  const plural = (label) => (/(ch|sh|x|s)$/.test(label) ? label + "es" : label + "s");
  const availableCats = (day) => ARRIVALS.filter((a) => a.day <= day).flatMap((a) => a.cats);

  const GUIDES = {
    jewelry: { name: "Jewelry & Coins", cats: ["ring", "coin"], cost: 0 },
    silver: { name: "Ceramics & Silverware", cats: ["vase", "teapot"], cost: 0 },
    time: { name: "Watches & Cameras", cats: ["watch", "camera"], cost: 450 },
    art: { name: "Fine Art & Books", cats: ["painting", "book"], cost: 650 },
    music: { name: "Instruments & Music Boxes", cats: ["violin", "musicbox"], cost: 600 },
    curio: { name: "Militaria & Curiosities", cats: ["sabre", "globe"], cost: 550 },
  };
  const guideFor = (catKey) => Object.keys(GUIDES).find((g) => GUIDES[g].cats.includes(catKey));

  // Hand tools are free. Lab tools use up one of the customer's lab tests.
  const TOOLS = {
    loupe: { icon: "🔎", name: "Loupe", desc: "Sweep it over the item", cost: 0, hand: true },
    scale: { icon: "⚖️", name: "Scale", desc: "Drag the item onto it", cost: 0, hand: true },
    catalog: { icon: "📖", name: "Catalog", desc: "Genuine marks & weights", cost: 0, hand: true },
    uv: { icon: "🔦", name: "UV lamp", desc: "Repairs glow under it", cost: 450 },
    acid: { icon: "🧪", name: "Acid kit", desc: "Drop it on metal", cost: 650 },
    dating: { icon: "⏳", name: "Dating kit", desc: "Sample the true age", cost: 800 },
    xray: { icon: "🦴", name: "X-ray", desc: "Look inside", cost: 1200 },
  };

  const UPGRADES = [
    { id: "hotsheet", name: "Police hot-sheet", desc: "The paper lists full details of stolen goods, and your loupe flags matches.", cost: 300 },
    { id: "display", name: "Display cabinet", desc: "Stash holds 8 items instead of 4.", cost: 500 },
    { id: "time1", name: "Steady hands", desc: "+1 lab test per customer.", cost: 600 },
    { id: "tongue", name: "Silver tongue", desc: "Sellers accept ~8% less, buyers pay ~8% more, +1 patience all round.", cost: 800 },
    { id: "loupe10", name: "Jeweler's loupe 10×", desc: "When you read a mark, the loupe flags ones that look forged.", cost: 900 },
    { id: "contacts", name: "Auction contacts", desc: "Better bidders: +12% on auction prices.", cost: 1000 },
    { id: "time2", name: "Workshop assistant", desc: "Another +1 lab test per customer.", cost: 1500, needs: "time1" },
  ];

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

  const TREASURES = [
    { name: "a folded 1890s banknote", value: [250, 600] },
    { name: "a tiny gold locket", value: [400, 900] },
    { name: "a letter signed by a famous composer", value: [900, 2400] },
    { name: "a loose sapphire", value: [700, 1600] },
    { name: "an old savings bond", value: [300, 800] },
    { name: "a pencil sketch by the original artist", value: [1200, 3000] },
  ];

  const FIRST = ["Agnes", "Walter", "Mabel", "Otto", "Rosa", "Felix", "Iris", "Bernard", "Dot", "Harvey", "Lena", "Cyril", "Nell", "Rudy", "Vera", "Gus", "Edith", "Monty", "Pearl", "Sid"];
  const LAST = ["Pembrook", "Quill", "Ashby", "Marlow", "Finch", "Dunmore", "Thistle", "Crane", "Holloway", "Bexley", "Moss", "Larkin"];
  const STREETS = ["Elm Street", "Larkspur Lane", "Harbor Road", "Old Mill Row", "Kingsgate", "Willow Crescent"];
  const LETTERS = "ABCDEFGHJKLMNPRSTW";
  const initials = () => `${pick(LETTERS)}.${pick(LETTERS)}.`;
  const WEATHER = { sunny: "☀️ Sunny", cloudy: "☁️ Overcast", rain: "🌧️ Rain", snow: "❄️ Snow" };

  const TYPES = {
    clueless: {
      label: "Attic clearer", w: 0.32, fake: 0.1, repro: 0.08, restored: 0.18, askMul: [0.3, 0.75], minMul: [0.55, 0.8], patience: 3,
      lines: [
        "Found this clearing out my aunt's attic. No idea what it is. {claim}",
        "My kids say it's junk. I just want it gone. {claim}",
        "Picked it up in a box lot at a yard sale. {claim}",
      ],
    },
    heir: {
      label: "Family heirloom", w: 0.32, fake: 0.15, repro: 0.15, restored: 0.2, askMul: [0.8, 1.15], minMul: [0.62, 0.82], patience: 3,
      lines: [
        "This was my grandfather's. It's a {claim} I hate to part with it.",
        "Been in the family for generations. {claim}",
        "Mother always said this was special. {claim}",
      ],
    },
    shark: {
      label: "Fast talker", w: 0.22, fake: 0.45, repro: 0.3, restored: 0.35, askMul: [1.05, 1.5], minMul: [0.7, 0.88], patience: 2,
      lines: [
        "Genuine {claim} Rare piece. You won't see another one this year.",
        "Look, I've got three other buyers lined up. Authentic {claim}",
        "Straight from a private collection. {claim} Papers? Lost 'em in the move.",
      ],
    },
    nervous: {
      label: "Nervous seller", w: 0.14, fake: 0.12, repro: 0.1, restored: 0.15, askMul: [0.25, 0.5], minMul: [0.6, 0.85], patience: 2,
      lines: [
        "Need cash quick, no questions, yeah? {claim}",
        "Just… make me an offer. Quickly. {claim}",
        "It's mine, all legit. Cash only. {claim}",
      ],
    },
  };

  const RENT = [150, 250, 350, 480, 620, 780, 950, 1150, 1400, 1700];
  const DAYS = RENT.length;
  const rentFor = (day) => (day <= DAYS ? RENT[day - 1] : round10(RENT[DAYS - 1] * Math.pow(1.15, day - DAYS)));
  const dayLabel = () => (S.endless ? `${S.day} ∞` : `${S.day}/${DAYS}`);
  const PER_DAY_BASE = 6;
  const AUCTION_FEE = 0.1;
  const STOLEN_FINE = 200;
  const LENS_ZOOM = 2.6;

  const TIPS = [
    "Forgers slip on single letters. Compare marks with the catalog character by character.",
    "Weigh everything. Fakes are usually too light or too heavy for the maker.",
    "Fast talkers carry the most fakes and reproductions. Attic clearers carry the bargains.",
    "Buyers usually pay more than the auction house, but they might spot your fakes.",
    "Sweep the X-ray over furniture, books and instruments. Things get hidden inside.",
    "A reproduction looks right but is younger than claimed. Only a dating kit proves it.",
    "Hot categories sell for much more. Check the market column before you haggle.",
  ];

  // ================= forgery =================
  const MUTATIONS = [
    (s) => s.replace("I", "l"),
    (s) => s.replace("O", "0"),
    (s) => s.replace("È", "E"),
    (s) => s.replace("&", "AND"),
    (s) => s.replace("18K", "18KT"),
    (s) => s.replace("·", "-"),
    (s) => s.replace(/E(?!.*E)/, "F"),
    (s) => s.replace("rn", "m"),
    (s) => { const i = s.search(/[A-Za-z]{4,}/); if (i < 0) return s; const j = i + randi(1, 2); return s.slice(0, j) + s[j + 1] + s[j] + s.slice(j + 2); },
    (s) => { const i = s.search(/[A-Za-z]{4,}/); if (i < 0) return s; const j = i + randi(1, 2); return s.slice(0, j) + s[j] + s.slice(j); },
  ];
  const forgeMark = (mark) => pick(MUTATIONS.map((f) => f(mark)).filter((m) => m !== mark));

  // ================= state =================
  let S;
  let uid = 0;
  function newGame() {
    S = {
      day: 1, cust: 0, cash: 800,
      tools: { loupe: true, scale: true, catalog: true },
      guides: { jewelry: true, silver: true },
      upgrades: {},
      stash: [], customer: null, paper: null, busy: false, evening: false,
      stats: { bought: 0, sold: 0 }, rep: 0, commissions: [], tut: null, hints: 3,
    };
  }
  const has = (u) => !!S.upgrades[u];
  const stashCap = () => (has("display") ? 8 : 4);
  const maxTime = () => 2 + (has("time1") ? 1 : 0) + (has("time2") ? 1 : 0);
  const condF = (c) => 0.35 + 0.65 * c;
  const claimedValue = (it) => it.maker.base * it.claimedEra.mult * condF(it.cond);
  function trueValue(it) {
    if (it.fake) return it.fakeValue;
    let v = it.maker.base * it.trueEra.mult * condF(it.cond) * (it.restored ? 0.55 : 1);
    if (it.treasure && it.found.treasure) v += it.treasure.value;
    return v;
  }
  const market = (catKey) => (S.paper && S.paper.market[catKey]) || 1;

  // ================= collector's ledger (kept across games) =================
  const ledger = () => store.get("appraiser.ledger", {});
  function recordFind(it) {
    if (!it || it.fake) return;
    const L = ledger(), k = `${it.catKey}:${it.makerIndex}`;
    if (L[k]) return;
    L[k] = true; store.set("appraiser.ledger", L);
    setTimeout(() => toast(`📜 New in your ledger: ${it.maker.name} ${it.cat.label.toLowerCase()}`, 3000), 400);
  }
  function ledgerHTML() {
    const L = ledger();
    const total = Object.values(CATS).reduce((a, c) => a + c.makers.length, 0);
    const have = Object.keys(L).length;
    return `<div class="ledger"><div class="ledger-head"><b>📜 Collector's ledger</b><span>${have}/${total} makers owned</span></div>
      <div class="ledger-grid">${Object.entries(CATS).map(([k, c]) => `<div class="lg-cat" title="${esc(c.label)}"><span>${c.icon}</span>${c.makers.map((m, i) => `<i class="${L[`${k}:${i}`] ? "on" : ""}" title="${esc(m.name)}"></i>`).join("")}</div>`).join("")}</div></div>`;
  }

  // ================= daily events =================
  const CELEBS = ["Sir Barnaby Vale", "Odette Lumière", "Rex Mortimer", "Duchess Amelia Thorn"];
  function makeEvent() {
    if (S.day < 2 || !chance(0.55)) return null;
    const cats = availableCats(S.day);
    const list = [
      { id: "estate", title: "Estate sale in town", text: "A big old estate is being cleared out. Expect plenty of attic clearers who don't know what they've got.", mod: { clueless: 2.4 } },
      { id: "forgers", title: "Forgery ring at large", text: "Police warn that a gang is passing off fakes around town. Check every mark twice today.", mod: { fake: 1.8 } },
      { id: "convention", title: "Collectors' convention", text: "Collectors are in town for the convention. More buyers will visit today, and they're paying 15% more.", mod: { buyer: 0.6, buyerPay: 1.15 } },
      { id: "slump", title: "Auction slump", text: "Bidders are nervous this week. Tonight's auction pays 15% less, so sell to buyers if you can.", mod: { auction: 0.85 } },
      { id: "fever", title: "Auction fever", text: "A bidding war is expected tonight. The auction pays 20% more.", mod: { auction: 1.2 } },
    ];
    const ck = pick(cats), who = pick(CELEBS);
    list.push({ id: "celeb", title: `${who} is in town`, text: `${who} collects ${plural(CATS[ck].label.toLowerCase())} and will pay double for a genuine one. Watch for them at the counter!`, mod: { celeb: ck, celebName: who } });
    return pick(list);
  }
  const evMod = (k, d) => (S.paper && S.paper.event && S.paper.event.mod[k] != null ? S.paper.event.mod[k] : d);

  // ================= newspaper =================
  function makePaper() {
    const cats = availableCats(S.day);
    const m = {};
    const sh = shuffle(cats.slice());
    m[sh[0]] = +rand(1.35, 1.7).toFixed(2);
    m[sh[1]] = +rand(1.15, 1.35).toFixed(2);
    m[sh[2]] = +rand(0.6, 0.8).toFixed(2);
    const newCats = (ARRIVALS.find((a) => a.day === S.day && a.day > 1) || { cats: [] }).cats;
    newCats.forEach((c) => { m[c] = Math.max(m[c] || 0, +rand(1.2, 1.45).toFixed(2)); });
    let stolen = null;
    if (S.day >= 2 && chance(0.75)) {
      const catKey = pick(cats);
      stolen = { catKey, makerIndex: randi(0, 1), engraving: `To ${initials()}`, street: pick(STREETS), arrives: chance(0.7) ? randi(0, perDay() - 1) : -1 };
    }
    const r = Math.random();
    const weather = r < 0.4 ? "sunny" : r < 0.7 ? "cloudy" : r < 0.9 || S.day < 5 ? "rain" : "snow";
    return { market: m, stolen, newCats, tip: pick(TIPS), weather, event: makeEvent() };
  }

  function showPaper(onClose) {
    const p = S.paper;
    const mk = Object.entries(p.market).sort((a, b) => b[1] - a[1]).map(([k, v]) =>
      `<div class="row"><span>${CATS[k].icon} ${esc(CATS[k].label)}</span><span class="${v >= 1 ? "pos" : "neg"}">${v >= 1 ? "▲" : "▼"} ×${v.toFixed(2)}</span></div>`).join("");
    let crime = "<p class='muted'>A quiet night. No burglaries reported.</p>";
    if (p.stolen) {
      const c = CATS[p.stolen.catKey];
      crime = has("hotsheet")
        ? `<p><b>Burglary on ${p.stolen.street}.</b> Stolen: a <b>${esc(c.makers[p.stolen.makerIndex].name)} ${esc(c.label.toLowerCase())}</b>, engraved <b>“${esc(p.stolen.engraving)}”</b>. Anyone who buys it will be fined and lose it.</p>`
        : `<p><b>Burglary on ${p.stolen.street}.</b> A ${esc(c.label.toLowerCase())} was among the items taken. Police warn dealers to be careful. <span class="muted">(The police hot-sheet would give you the details.)</span></p>`;
    }
    const arrivals = p.newCats.length
      ? `<p class="news-new">🆕 <b>Word is spreading!</b> Owners of <b>${p.newCats.map((k) => plural(CATS[k].label.toLowerCase())).join("</b> and <b>")}</b> will start visiting your shop.${p.newCats.some((k) => !S.guides[guideFor(k)]) ? " A matching guide at the supplier helps you value them." : ""}</p>`
      : "";
    showModal(`<div class="paper"><div class="masthead">The Daily Gavel</div>
      <div class="dateline"><span>${S.endless ? `Day ${S.day} · endless` : `Day ${S.day} of ${DAYS}`}</span><span>${WEATHER[p.weather]}</span><span>Rent tonight ${money(rentFor(S.day))}</span></div>
      ${p.event ? `<div class="headline"><b>${esc(p.event.title)}</b><p>${esc(p.event.text)}</p></div>` : ""}
      ${arrivals}
      <div class="cols"><div><h4>Market watch</h4>${mk}</div>
      <div><h4>Police blotter</h4>${crime}${p.letters && p.letters.fresh ? `<h4>In the post</h4><p>✉️ <b>${esc(p.letters.fresh.who)}</b> writes: “${esc(p.letters.fresh.text)}. I'll pay ${money(p.letters.fresh.reward)} if it reaches me within ${p.letters.fresh.due - S.day + 1} days.”</p>` : ""}${p.letters && p.letters.expired.length ? `<p class="muted">${p.letters.expired.map((c) => esc(c.who)).join(", ")} gave up waiting.</p>` : ""}<h4>Dealer's tip</h4><p>${esc(p.tip)}</p></div></div></div>
      <div class="btnrow"><button class="primary" id="mPaper">${onClose ? "Open the shop" : "Close"}</button></div>`);
    $("mPaper").onclick = () => { hideModal(); if (onClose) onClose(); };
  }

  // ================= customers =================
  function weightedType() {
    const w = Object.entries(TYPES).map(([k, t]) => [k, t.w * (k === "clueless" ? evMod("clueless", 1) : 1)]);
    let r = Math.random() * w.reduce((a, [, x]) => a + x, 0);
    for (const [k, x] of w) { r -= x; if (r < 0) return k; }
    return "heir";
  }

  const innerPoint = () => ({ x: rand(118, 182), y: rand(118, 182) });

  function makeItem(catKey, type, opts = {}) {
    const cat = CATS[catKey], T = TYPES[type];
    let mi;
    if (opts.makerIndex != null) mi = opts.makerIndex;
    else {
      const rk = rankIndex();
      const w = type === "shark" ? [0.45, 0.35, 0.15, 0.05] : [0.15 + 0.03 * rk, 0.28 + 0.02 * rk, 0.35 - 0.02 * rk, 0.22 - 0.03 * rk];
      let r = Math.random(); mi = 0;
      for (; mi < cat.makers.length - 1; mi++) { r -= w[mi]; if (r < 0) break; }
    }
    const maker = cat.makers[mi];
    const fake = !opts.genuine && mi <= 1 && chance(Math.min(0.85, T.fake * evMod("fake", 1)));
    const ci = randi(0, ERAS.length - 1);
    let ti = ci;
    if (!opts.genuine && ci < ERAS.length - 1 && chance(T.repro)) ti = randi(ci + 1, ERAS.length - 1);
    const cond = Math.min(1, Math.max(0.2, rand(0.25, 1.05)));
    const it = {
      id: ++uid, catKey, cat, maker, makerIndex: mi,
      claimedEra: ERAS[ci], trueEra: ERAS[ti], repro: ti !== ci,
      cond, restored: chance(T.restored), fake,
      treasure: !cat.metal && !fake && chance(0.08) ? (() => { const t = pick(TREASURES); return { name: t.name, value: round10(rand(...t.value)) }; })() : null,
      engraving: opts.engraving || (chance(0.25) ? `To ${initials()}` : null),
      stolen: !!opts.stolen,
      palette: Art.palette(), seed: Math.random(),
      found: {}, paid: 0, seen: {},
      buyerNotices: chance(0.6),
    };
    it.mark = fake ? forgeMark(maker.mark) : maker.mark;
    it.variant = randi(0, (Art.VARIANTS[catKey] || 1) - 1);
    it.weight = maker.g * (fake ? (chance(0.5) ? rand(0.72, 0.88) : rand(1.12, 1.25)) : 1 + rand(-0.02, 0.02));
    it.fakeValue = claimedValue(it) * rand(0.02, 0.06);
    it.restorePatches = it.restored ? Array.from({ length: randi(1, 3) }, () => ({ ...innerPoint(), r: rand(12, 22) })) : [];
    it.internals = Array.from({ length: randi(2, 3) }, () => ({ ...innerPoint(), r: rand(-40, 40) }));
    it.treasurePos = it.treasure ? innerPoint() : null;
    it.scratches = Array.from({ length: Math.round((1 - cond) * 14) }, () => {
      const x = rand(90, 210), y = rand(80, 220), a = rand(0, Math.PI), l = rand(10, 34);
      return [x, y, x + Math.cos(a) * l, y + Math.sin(a) * l];
    });
    return it;
  }

  function makeSeller() {
    const p = S.paper;
    const stolenNow = p.stolen && p.stolen.arrives === S.cust;
    const tutorial = S.tut === 0 && S.day === 1 && S.cust === 0;
    const type = tutorial ? "heir" : stolenNow ? "nervous" : weightedType();
    const T = TYPES[type];
    const it = tutorial
      ? makeItem(pick(["coin", "ring", "teapot"]), type, { makerIndex: 1, genuine: true })
      : stolenNow
      ? makeItem(p.stolen.catKey, type, { makerIndex: p.stolen.makerIndex, engraving: p.stolen.engraving, stolen: true, genuine: true })
      : makeItem(pick(availableCats(S.day)), type);
    it.knowsMaker = tutorial || type === "shark" || (type === "heir" ? chance(0.85) : chance(0.3));
    if (tutorial) { it.restored = false; it.restorePatches = []; it.engraving = null; }
    const lowTier = it.makerIndex === it.cat.makers.length - 1;
    const label = it.cat.label.toLowerCase();
    let claim;
    if (!it.knowsMaker) claim = `${it.claimedEra.name} maybe? That's all I know.`;
    else if (lowTier) claim = `${label} from the ${it.claimedEra.name}.`;
    else claim = `${it.maker.name} ${label}, ${it.claimedEra.name}.`;

    const tongue = has("tongue") ? 0.92 : 1;
    const believed = it.knowsMaker && type !== "nervous" ? claimedValue(it) : claimedValue(it) * rand(0.25, 0.6);
    const ask = round10(believed * rand(...T.askMul));
    const patience = T.patience + (has("tongue") ? 1 : 0);
    return {
      uid: ++uid, kind: "seller", type, T, look: Art.makeLook(type),
      name: `${pick(FIRST)} ${pick(LAST)}`,
      speech: (pick(T.lines).replace("{claim}", claim) + " " + pick([`I'm asking ${money(ask)}.`, `I'd like ${money(ask)} for it.`, `${money(ask)} and it's yours.`])).replace(/([.!?…]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase()),
      patience, maxPatience: patience,
      ask, min: round10(ask * rand(...T.minMul) * tongue), lastOffer: 0,
      item: it, time: maxTime(), used: {},
    };
  }

  function makeBuyer() {
    const celeb = evMod("celeb", null);
    if (celeb && !S.paper.celebSeen && S.stash.some((i) => i.catKey === celeb) && chance(0.6)) {
      S.paper.celebSeen = true;
      const patience = 4;
      return { uid: ++uid, kind: "buyer", celeb: true, look: Art.makeLook("buyer"), name: evMod("celebName", "A celebrity"), want: celeb,
        speech: `Darling, I simply must have a ${CATS[celeb].label.toLowerCase()}. Money is no object… for a genuine one.`, patience, maxPatience: patience, quotes: {}, selected: null };
    }
    const stashCats = [...new Set(S.stash.map((i) => i.catKey))];
    const r = Math.random();
    let want = null;
    if (r < 0.65 && stashCats.length) want = pick(stashCats);
    else if (r < 0.85) want = pick(availableCats(S.day));
    const speech = want
      ? pick([`I collect ${plural(CATS[want].label.toLowerCase())}. Got anything good?`, `Looking for a nice ${CATS[want].label.toLowerCase()}. What do you have?`, `My partner's birthday is coming. Any ${plural(CATS[want].label.toLowerCase())}?`])
      : pick(["I'm furnishing a new place. Show me your best piece!", "Just browsing… anything special today?"]);
    const patience = 3 + (has("tongue") ? 1 : 0);
    return {
      uid: ++uid, kind: "buyer", look: Art.makeLook("buyer"),
      name: `${pick(FIRST)} ${pick(LAST)}`, want, speech,
      patience, maxPatience: patience, quotes: {}, selected: null,
    };
  }

  function buyerQuote(c, it) {
    if (c.quotes[it.id]) return c.quotes[it.id];
    const tongue = (has("tongue") ? 1.08 : 1) * (1 + 0.03 * rankIndex()) * evMod("buyerPay", 1) * (c.celeb ? 2 : 1);
    const wantBonus = c.want === it.catKey ? 1.1 : 0.95;
    let max;
    if (it.fake && it.buyerNotices) max = 0;
    else {
      const base = it.fake ? claimedValue(it) * 0.85 : trueValue(it);
      max = round10(base * market(it.catKey) * rand(1.0, 1.4) * tongue * wantBonus);
    }
    const q = { max, offer: round10(max * rand(0.6, 0.78)) };
    c.quotes[it.id] = q;
    return q;
  }

  // ================= notes / knowledge =================
  const hasGuide = (catKey) => !!S.guides[guideFor(catKey)];
  const hasMark = (it) => !it.mark.startsWith("(");
  const isHot = (it) => { const st = S.paper && S.paper.stolen; return has("hotsheet") && st && it.found.engr && it.engraving === st.engraving && it.catKey === st.catKey; };
  const weightRange = (m) => `${fmtWeight(m.g * 0.97)} – ${fmtWeight(m.g * 1.03)}`;

  const gradeWord = (c) => grade(c).split(" ")[0];
  const METAL_WORD = { gold: "solid gold", silver: "sterling silver", steel: "carbon steel" };

  // Findings: short one-line facts, like a checklist. Flaws you can use in the haggle get a "Point out" button.
  function itemNotes(it, { forSale = false } = {}) {
    const out = [];
    const f = it.found;
    const c = S.customer;
    const live = !forSale && c && c.kind === "seller" && c.item === it && !S.busy;
    const arg = (id) => (live && !c.used[id] ? id : null);
    if (live && c.hintText) out.push({ cls: "hint", html: `💡 ${esc(c.hintText)}` });
    if (live) out.push({ cls: "claim", html: `🗣 They say: <b>${it.knowsMaker ? esc(it.maker.name) + " · " : ""}${it.claimedEra.name}</b>` });
    if (f.loupe) out.push(hasMark(it) ? { cls: "", html: `🔎 Mark: <span class="mark">${esc(it.mark)}</span>` } : { cls: "", html: "🔎 No maker's mark" });
    if (has("loupe10") && f.loupe && it.fake) out.push({ cls: "bad", html: "🔎 10× loupe: the mark looks forged" });
    if (f.engr) out.push({ cls: isHot(it) ? "bad" : "", html: `✒️ Engraved: <i>“${esc(it.engraving)}”</i>${isHot(it) ? " · 🚨 <b>matches the stolen list!</b>" : ""}` });
    if (f.weight) out.push({ cls: "", html: `⚖️ Weight: <b>${fmtWeight(it.weight)}</b>` });
    if (f.cond || f.uv) out.push({ cls: it.cond < 0.62 ? "warn" : "", html: `🩹 Condition: <b>${gradeWord(it.cond)}</b>`, arg: it.cond < 0.62 ? arg("worn") : null });
    if (f.uv) out.push(it.seen.patch ? { cls: "bad", html: "🔦 UV: a repair glows. It's <b>restored</b>", arg: arg("restored") } : f.uvClear ? { cls: "good", html: "🔦 UV: no repairs" } : { cls: "", html: "🔦 UV: keep sweeping…" });
    if (f.acid) out.push(it.fake ? { cls: "bad", html: "🧪 Acid: plated metal. <b>Fake!</b>", arg: arg("proof") } : { cls: "good", html: `🧪 Acid: ${it.makerIndex <= 1 ? METAL_WORD[it.cat.metalKind] : "as expected"} ✓` });
    if (f.dating) out.push(it.repro ? { cls: "bad", html: `⏳ Age: really the <b>${it.trueEra.name}</b>. Reproduction`, arg: arg("repro") } : { cls: "good", html: `⏳ Age: ${it.trueEra.name} ✓` });
    if (f.xstruct) out.push(it.fake ? { cls: "bad", html: "🦴 X-ray: modern staples. <b>Fake!</b>", arg: arg("proof") } : { cls: "good", html: "🦴 X-ray: period construction ✓" });
    if (f.treasure) out.push({ cls: "good", html: `✨ Hidden inside: ${esc(it.treasure.name)} (~${money(it.treasure.value)})` });
    else if (f.xclear) out.push({ cls: "", html: "🦴 X-ray: nothing hidden" });
    const m = market(it.catKey);
    if (m !== 1) out.push({ cls: m > 1 ? "good" : "bad", html: `📰 ${esc(plural(it.cat.label))} are ${m > 1 ? "hot" : "cold"} today ×${m.toFixed(2)}` });
    if (!out.some((n) => !["claim", "hint", "good", "bad"].includes(n.cls) || n.html.startsWith("🔎") || n.html.startsWith("⚖️")) && !forSale && !Object.keys(f).length) out.push({ cls: "empty", html: "Inspect the item with your tools…" });
    if (forSale && !Object.keys(f).filter((k) => k !== "catalog").length) out.push({ cls: "empty", html: "You never inspected this one closely." });
    return out;
  }

  function knownFlags(it) {
    const fl = [];
    if ((it.found.acid || it.found.xstruct) && it.fake) fl.push("❌ fake");
    else if (has("loupe10") && it.found.loupe && it.fake) fl.push("⚠️ forged?");
    if (it.seen.patch) fl.push("🛠 restored");
    if (it.found.dating && it.repro) fl.push("⏳ repro");
    if (it.found.treasure) fl.push("✨ treasure");
    if (isHot(it)) fl.push("🚨 stolen");
    return fl;
  }

  // ================= reputation & rank =================
  const RANKS = [
    { name: "Junk Peddler", at: 0, perk: "" },
    { name: "Curio Shop", at: 8, perk: "One more customer a day, and better pieces walk in." },
    { name: "Antiques Dealer", at: 18, perk: "Buyers trust you and pay a little more." },
    { name: "Fine Arts House", at: 32, perk: "Another extra customer a day, and room for three commissions." },
    { name: "Grand Curator", at: 50, perk: "The finest collections in town come to you first." },
  ];
  function rankIndex() { return RANKS.reduce((r, k, i) => (S && S.rep >= k.at ? i : r), 0); }
  function perDay() { const r = rankIndex(); return PER_DAY_BASE + (r >= 1 ? 1 : 0) + (r >= 3 ? 1 : 0); }
  function renderRank() {
    const r = rankIndex(), cur = RANKS[r], next = RANKS[r + 1];
    $("rankName").textContent = cur.name;
    $("rankStars").innerHTML = `<span class="on">${"★".repeat(r)}</span><span class="off">${"★".repeat(RANKS.length - 1 - r)}</span>`;
    $("rankFill").style.width = next ? `${Math.round(((S.rep - cur.at) / (next.at - cur.at)) * 100)}%` : "100%";
    $("rankPlaque").title = next ? `Reputation ${S.rep} · ${next.at - S.rep} more to become a ${next.name}` : `Reputation ${S.rep} · top rank`;
  }
  function addRep(n, why) {
    if (!n) return;
    const before = rankIndex();
    S.rep = Math.max(0, S.rep + n);
    renderRank();
    const pl = $("rankPlaque"); pl.classList.remove("bump", "drop"); void pl.offsetWidth; pl.classList.add(n > 0 ? "bump" : "drop");
    if (why) repToast(`${n > 0 ? "+" : ""}${n} ★ ${why}`, n > 0);
    const after = rankIndex();
    if (after > before) setTimeout(() => { sfx.find(); toast(`⭐ Your shop is now a ${RANKS[after].name}! ${RANKS[after].perk}`, 5000); }, 900);
  }
  function repToast(msg, good) {
    const el = document.createElement("div");
    el.className = "rep-pop " + (good ? "good" : "bad");
    el.textContent = msg;
    const r = $("rankPlaque").getBoundingClientRect();
    el.style.left = r.left + r.width / 2 + "px"; el.style.top = r.bottom + 6 + "px";
    $("fxLayer").appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }

  // ================= commissions =================
  const COLLECTORS = ["Professor Albright", "Lady Merriweather", "Captain Holt", "Dr. Okafor", "Mme. Duval", "Mr. Ishikawa", "Countess Varga", "Judge Pemberton"];
  function makeCommission() {
    const catKey = pick(availableCats(S.day));
    const cat = CATS[catKey];
    const label = cat.label.toLowerCase();
    let com;
    if (chance(0.5)) {
      const mi = randi(0, 1), m = cat.makers[mi];
      com = { kind: "maker", mi, text: `A genuine ${m.name} ${label}`, reward: round10(m.base * rand(0.95, 1.35)), rep: 4 };
    } else {
      const ei = randi(0, 2);
      com = { kind: "era", ei, text: `Any genuine ${label} made in the ${ERAS[ei].name} or earlier`, reward: round10(rand(320, 720)), rep: 3 };
    }
    return { id: ++uid, who: pick(COLLECTORS), catKey, due: S.day + randi(2, 4), ...com };
  }
  const comMatches = (com, it) => it.catKey === com.catKey && !it.fake && (com.kind === "maker" ? it.makerIndex === com.mi : ERAS.indexOf(it.trueEra) <= com.ei);
  const maxCommissions = () => (rankIndex() >= 3 ? 3 : 2);
  function refreshCommissions() {
    const expired = S.commissions.filter((c) => c.due < S.day);
    S.commissions = S.commissions.filter((c) => c.due >= S.day);
    let fresh = null;
    if (S.commissions.length < maxCommissions() && (S.day === 1 || chance(0.75))) { fresh = makeCommission(); S.commissions.push(fresh); }
    return { expired, fresh };
  }
  function renderLetters() {
    const el = $("letters");
    if (!S.commissions.length) { el.innerHTML = `<h3>Commission letters</h3><p class="muted letters-empty">No commissions right now. Collectors write in the morning.</p>`; return; }
    el.innerHTML = `<h3>Commission letters <small>${S.commissions.length}/${maxCommissions()}</small></h3>` + S.commissions.map((c) => {
      const have = S.stash.some((i) => i.catKey === c.catKey);
      const left = c.due - S.day;
      return `<div class="letter${have ? " have" : ""}"><span class="seal">${CATS[c.catKey].icon}</span><div><b>${esc(c.text)}</b><small>${esc(c.who)} · pays <b>${money(c.reward)}</b> + ${c.rep}★ · ${left <= 0 ? "due <b>tonight</b>" : `due in ${left} day${left > 1 ? "s" : ""}`}${have ? " · ✉ you have a candidate" : ""}</small></div></div>`;
    }).join("");
  }
  function deliverCommissions(next) {
    const open = S.commissions.filter((c) => S.stash.some((i) => i.catKey === c.catKey));
    if (!open.length) return next();
    showModal(`<h2>✉️ Commission letters</h2>
      <p class="muted">Collectors pay well, but they check everything. A wrong piece costs you reputation (you keep the item).</p>
      ${open.map((c) => `<div class="row deliver"><div><b>${esc(c.text)}</b><br><small>${esc(c.who)} · pays ${money(c.reward)} + ${c.rep}★</small></div>
        <select data-com="${c.id}"><option value="">Don't deliver</option>${S.stash.filter((i) => i.catKey === c.catKey).map((i) => `<option value="${i.id}">${esc(i.cat.label)} ${esc(i.claimedEra.name)} · paid ${money(i.paid)}${knownFlags(i).length ? " · " + knownFlags(i).join(" ") : ""}</option>`).join("")}</select></div>`).join("")}
      <div class="btnrow"><button class="primary" id="mDeliver">Send the deliveries</button></div>`);
    $("mDeliver").onclick = () => {
      const results = [];
      const used = new Set();
      $("modalCard").querySelectorAll("select[data-com]").forEach((sel) => {
        const id = Number(sel.value);
        if (!id || used.has(id)) return;
        const com = S.commissions.find((c) => c.id === Number(sel.dataset.com));
        const it = S.stash.find((i) => i.id === id);
        if (!com || !it) return;
        used.add(id);
        if (comMatches(com, it)) {
          S.stash = S.stash.filter((i) => i !== it);
          recordFind(it);
          S.commissions = S.commissions.filter((c) => c !== com);
          S.cash += com.reward;
          addRep(com.rep);
          results.push(`<div class="row"><span>✅ ${esc(com.who)} is delighted with the ${esc(it.maker.name)} ${esc(it.cat.label.toLowerCase())}.</span><span class="pos">+${money(com.reward)} · +${com.rep}★</span></div>`);
        } else {
          addRep(-2);
          const why = it.fake ? "it's a forgery" : com.kind === "maker" ? `it's a ${it.maker.name}, not what they asked for` : `it was made in the ${it.trueEra.name}`;
          results.push(`<div class="row"><span>❌ ${esc(com.who)} sends it back: ${esc(why)}.</span><span class="neg">-2★</span></div>`);
        }
      });
      renderTop(); renderLetters(); renderStash();
      if (!results.length) return next();
      sfx.coin();
      showModal(`<h2>✉️ Replies</h2>${results.join("")}<div class="btnrow"><button class="primary" id="mDelOk">On to the auction</button></div>`);
      $("mDelOk").onclick = next;
    };
  }

  // ================= haggling with evidence =================
  function argumentsFor(c) {
    const it = c.item, f = it.found, out = [];
    if (it.seen.patch) out.push({ id: "restored", label: "🛠 It's been restored", f: 0.78 });
    if ((f.cond || f.uv) && it.cond < 0.62) out.push({ id: "worn", label: `🩹 Only in ${gradeWord(it.cond).toLowerCase()} condition`, f: 0.87 });
    if (f.dating && it.repro) out.push({ id: "repro", label: `⏳ It's a ${it.trueEra.name} reproduction`, f: 0.55 });
    if ((f.acid || f.xstruct) && it.fake) out.push({ id: "proof", label: "🧪 Lab proof: it's a fake", fake: true, proof: true });
    else if ((f.loupe || f.weight) && (it.makerIndex <= 1 || it.knowsMaker)) out.push({ id: "accuse", label: "❌ I think it's a fake", fake: true });
    return out.filter((a) => !c.used[a.id]);
  }
  function renderArgue() {
    const c = S.customer;
    const el = $("argue");
    if (!c || c.kind !== "seller" || S.busy) { el.innerHTML = ""; return; }
    const acc = argumentsFor(c).find((a) => a.id === "accuse");
    el.innerHTML = acc ? `<button class="accuse" data-arg="accuse" title="Right: price drops to scrap. Wrong: the seller is insulted.">❌ Call it a fake</button>` : "";
    el.querySelectorAll("[data-arg]").forEach((b) => (b.onclick = () => argue(b.dataset.arg)));
  }
  function argue(id) {
    const c = S.customer;
    if (!c || c.kind !== "seller" || S.busy) return;
    const a = argumentsFor(c).find((x) => x.id === id);
    if (!a) return;
    c.used[id] = true;
    const it = c.item;
    let line;
    if (a.fake) {
      if (it.fake) {
        c.used.accuse = c.used.proof = true;
        addRep(2, "Caught a forgery");
        const scrap = round10(Math.max(10, trueValue(it) * rand(0.8, 1.4)));
        if (c.type === "shark" && !a.proof && chance(0.35)) return leave(pick(["Fake? Ha. I'll find a less fussy buyer.", "Whatever. Plenty of other shops in town."]));
        c.ask = scrap; c.min = round10(scrap * 0.7); c.lastOffer = 0;
        line = c.type === "shark" ? pick([`…Fine. Sharp eyes. ${money(scrap)} and it's yours.`, `Tch. Alright, alright. Scrap price: ${money(scrap)}.`]) : pick([`A fake?! Oh no… I had no idea. I suppose ${money(scrap)} is fair, then.`, `Forged? Grandad swore it was real… ${money(scrap)}, then?`]);
        flashMood(c, "shocked", 1800);
      } else {
        c.patience -= 2;
        addRep(-1, "False accusation");
        c.ask = round10(c.ask * 1.05);
        sfx.bad();
        if (c.patience <= 0) return leave("A FAKE?! How dare you. I'm taking this somewhere respectable.");
        line = pick(["A FAKE?! How dare you. This is genuine, and the price just went up.", "Excuse me? It's real. I've had it appraised twice."]);
        flashMood(c, "angry", 1800);
        render(); say(line, true);
        return;
      }
    } else {
      c.ask = Math.max(round10(c.ask * a.f), 5);
      c.min = Math.max(round10(c.min * a.f), 5);
      const lines = {
        restored: [`Restored? …Well, I suppose that matters to collectors. ${money(c.ask)}, then.`, `Hm. I didn't think anyone would notice. Fine, ${money(c.ask)}.`],
        worn: [`It's seen some life, sure. ${money(c.ask)}?`, `Fair enough, it's a bit tired. ${money(c.ask)}.`],
        repro: [`A reproduction? Oh dear. ${money(c.ask)} then, I suppose.`, `That's… not what I was told. ${money(c.ask)}.`],
      };
      line = pick(lines[id]);
      flashMood(c, "neutral", 1500);
      sfx.tool();
    }
    render();
    say(line);
  }

  // ================= save & continue =================
  const serItem = (it) => { const { cat, maker, claimedEra, trueEra, lGrid, uvGrid, xGrid, ...rest } = it; return { ...rest, ci: ERAS.indexOf(claimedEra), ti: ERAS.indexOf(trueEra) }; };
  const deItem = (d) => { const cat = CATS[d.catKey]; const it = { ...d, cat, maker: cat.makers[d.makerIndex], claimedEra: ERAS[d.ci], trueEra: ERAS[d.ti], id: ++uid }; delete it.ci; delete it.ti; return it; };
  function saveGame() {
    store.set("appraiser.save", { v: 2, endless: !!S.endless, day: S.day, paper: S.paper, cash: S.cash, tools: S.tools, guides: S.guides, upgrades: S.upgrades, rep: S.rep, stats: S.stats, commissions: S.commissions, stash: S.stash.map(serItem) });
  }
  function loadGame() {
    const d = store.get("appraiser.save", null);
    if (!d || d.v !== 2) return false;
    try {
      newGame();
      S.paper = d.paper || null;
      Object.assign(S, { endless: !!d.endless, day: d.day, cash: d.cash, tools: d.tools, guides: d.guides, upgrades: d.upgrades, rep: d.rep || 0, stats: d.stats, commissions: d.commissions || [] });
      S.stash = (d.stash || []).map(deItem);
      S.commissions.forEach((c) => { uid = Math.max(uid, c.id); });
      return true;
    } catch { return false; }
  }

  // ================= tutorial =================
  const TUT = [
    { target: "#speech", text: "Your first customer! Read what they claim about the item, and remember it.", next: true },
    { target: '[data-tool="loupe"]', text: "Pick up the loupe (or press 1).", done: () => ui.tool === "loupe" },
    { target: "#itemBox", text: "Move the lens slowly over the item until you find the tiny maker's mark.", done: () => sellerItem() && sellerItem().found.loupe },
    { target: '[data-tool="catalog"]', text: "Now open the catalog and compare the mark letter by letter. Forgers slip on single letters.", done: () => sellerItem() && sellerItem().found.catalog && $("modal").classList.contains("hidden") },
    { target: "#scale", text: "Drag the item onto the scale (or click the scale). Genuine pieces weigh what the catalog says.", done: () => sellerItem() && sellerItem().found.weight },
    { target: "#offer", text: "Mark and weight match: it looks genuine! Slide your price, then press Offer. Go lower than asking, but not so low they walk out.", done: () => S.cust >= 1 },
    { target: "#letters", text: "Collectors send commission letters. Find what they want, deliver it in the evening, and earn cash and reputation. Good luck!", next: true },
  ];
  let tutTimer = null;
  function startTutorial() {
    S.tut = 0;
    showTutStep();
    clearInterval(tutTimer);
    tutTimer = setInterval(tutTick, 250);
  }
  function endTutorial() {
    S.tut = null;
    clearInterval(tutTimer);
    $("coach").classList.add("hidden");
    document.querySelectorAll(".coach-target").forEach((e) => e.classList.remove("coach-target"));
    store.set("appraiser.tutDone", true);
  }
  function showTutStep() {
    const step = TUT[S.tut];
    if (!step) return endTutorial();
    $("coachText").innerHTML = `<b>${S.tut + 1}/${TUT.length}</b> ${esc(step.text)}`;
    $("coachNext").classList.toggle("hidden", !step.next);
    $("coachNext").textContent = S.tut === TUT.length - 1 ? "Got it" : "Next";
    $("coach").classList.remove("hidden");
    tutTick();
  }
  function tutTick() {
    if (S.tut == null) return;
    const step = TUT[S.tut];
    if (!step) return endTutorial();
    if (step.done && step.done()) { S.tut++; return showTutStep(); }
    document.querySelectorAll(".coach-target").forEach((e) => e.classList.remove("coach-target"));
    const t = document.querySelector(step.target);
    const coach = $("coach");
    if (!t || !$("modal").classList.contains("hidden")) { coach.style.visibility = "hidden"; return; }
    coach.style.visibility = "visible";
    t.classList.add("coach-target");
    const r = t.getBoundingClientRect(), cw = coach.offsetWidth, ch = coach.offsetHeight;
    let top = r.bottom + 14, arrow = "up";
    if (top + ch > window.innerHeight - 8) { top = r.top - ch - 14; arrow = "down"; }
    if (top < 8) { top = Math.min(window.innerHeight - ch - 8, r.top + 14); arrow = "none"; }
    const left = Math.max(8, Math.min(window.innerWidth - cw - 8, r.left + r.width / 2 - cw / 2));
    coach.style.top = top + "px"; coach.style.left = left + "px";
    coach.dataset.arrow = arrow;
    coach.style.setProperty("--ax", `${Math.max(16, Math.min(cw - 16, r.left + r.width / 2 - left))}px`);
  }
  $("coachNext").onclick = () => { if (S.tut != null) { S.tut++; showTutStep(); } };
  $("coachSkip").onclick = endTutorial;


  // ================= interactive tools =================
  const ui = { tool: null, zone: {}, lastP: null, drag: null, weighing: false };
  const sellerItem = () => { const c = S.customer; return c && c.kind === "seller" ? c.item : null; };
  const benchItem = () => { const c = S.customer; if (!c) return null; return c.kind === "seller" ? c.item : S.stash.find((i) => i.id === c.selected) || null; };

  function toolState(id) {
    const c = S.customer;
    const t = TOOLS[id];
    if (!S.tools[id]) return { ok: false, why: `🔒 ${money(t.cost)}`, locked: true };
    if (!c || S.busy) return { ok: false, why: t.desc };
    if (id === "catalog") {
      const it = benchItem();
      return { ok: true, why: it && !hasGuide(it.catKey) ? "No guide for this one" : t.desc };
    }
    if (c.kind !== "seller") return { ok: false, why: t.desc };
    const it = c.item;
    if (id === "loupe") return { ok: true, why: it.found.loupe ? "Mark read ✓" : t.desc, done: it.found.loupe };
    if (id === "scale") return { ok: !ui.weighing, why: it.found.weight ? fmtWeight(it.weight) : t.desc, done: it.found.weight };
    if (id === "acid" && !it.cat.metal) return { ok: false, why: "Metal items only" };
    if (id === "acid" || id === "dating") {
      if (it.found[id]) return { ok: false, why: "Done", done: true };
      if (c.time <= 0) return { ok: false, why: "No lab tests left" };
      return { ok: true, why: t.desc };
    }
    if (id === "uv" || id === "xray") {
      if (it[id + "Paid"]) return { ok: true, why: "Paid, keep scanning", done: id === "uv" ? it.found.uvClear || it.seen.patch : it.found.xclear || it.found.treasure };
      if (c.time <= 0) return { ok: false, why: "No lab tests left" };
      return { ok: true, why: t.desc };
    }
    return { ok: true, why: t.desc };
  }

  const HINTS = {
    none: "Pick a tool below, or drag the item onto the scale.",
    loupe: "Move the loupe slowly over the item to find and read its marks.",
    uv: "Sweep the UV beam over the whole item. Repairs glow green.",
    xray: "Sweep the X-ray over the item to look inside.",
    acid: "Click a spot on the item to apply a drop of acid.",
    dating: "Click a spot on the item to take a tiny sample.",
    buyer: "Click an item on your stash shelf to show the buyer.",
  };
  function setHint() {
    const c = S.customer;
    let h = "";
    if (c && !S.busy) h = c.kind === "buyer" ? (c.selected ? "" : HINTS.buyer) : HINTS[ui.tool || "none"];
    if (ui.tool && window.matchMedia("(hover: hover)").matches) h += " Press Esc to put it down.";
    $("benchHint").textContent = h;
  }

  function setTool(id) {
    const c = S.customer;
    const it = sellerItem();
    if (id === ui.tool) id = null;
    if (id && (!it || S.busy || ui.weighing)) return;
    if (id === "uv" || id === "xray") {
      if (!it[id + "Paid"]) {
        if (c.time <= 0) { toast("No lab tests left for this customer."); sfx.bad(); return; }
        c.time--; it[id + "Paid"] = true;
        if (id === "uv") it.found.uv = true;
      }
    }
    if ((id === "acid" || id === "dating") && c.time <= 0) { toast("No lab tests left for this customer."); sfx.bad(); return; }
    ui.tool = id;
    ui.zone = {};
    const bench = $("bench");
    ["loupe", "uv", "xray", "acid", "dating"].forEach((t) => bench.classList.toggle("tool-" + t, id === t));
    bench.classList.toggle("uv-on", id === "uv");
    bench.classList.toggle("xray-on", id === "xray");
    $("lens").classList.toggle("hidden", id !== "loupe");
    $("lens").style.visibility = "hidden";
    $("beam").className = "beam " + (id === "uv" ? "uv" : id === "xray" ? "xray" : "hidden");
    $("beam").style.visibility = "hidden";
    $("itemUV").innerHTML = id === "uv" ? Art.drawItem(it, { mode: "uv" }) : "";
    $("itemX").innerHTML = id === "xray" ? Art.drawItem(it, { mode: "xray" }) : "";
    $("itemUV").style.clipPath = $("itemX").style.clipPath = "circle(0 at 50% 50%)";
    if (id === "loupe") {
      $("lensInner").innerHTML = Art.drawItem(it, { mode: "lens" });
      const r = $("itemBox").getBoundingClientRect();
      $("lensInner").style.width = r.width + "px"; $("lensInner").style.height = r.height + "px";
    }
    if (id) sfx.tool();
    setHint();
    renderTools();
    renderNotes(it ? itemNotes(it) : []);
  }

  function svgPoint(cx, cy) {
    const r = $("itemBox").getBoundingClientRect();
    return { x: ((cx - r.left) / r.width) * 300, y: ((cy - r.top) / r.height) * 300, rx: cx - r.left, ry: cy - r.top, w: r.width };
  }
  function cover(it, key, x, y) {
    if (x < 90 || x >= 210 || y < 90 || y >= 210) return 0;
    it[key] = it[key] || new Set();
    it[key].add(Math.floor((x - 90) / 20) * 6 + Math.floor((y - 90) / 20));
    return it[key].size;
  }
  function dwell(key, inZone, fn) {
    const now = performance.now();
    if (!inZone) { ui.zone[key] = 0; return; }
    if (!ui.zone[key]) ui.zone[key] = now;
    else if (now - ui.zone[key] > 280) { ui.zone[key] = 0; fn(); }
  }

  function fxAt(cls, rx, ry, opts = {}) {
    const el = document.createElement("div");
    el.className = "fx " + cls;
    el.style.left = rx + "px"; el.style.top = ry + "px";
    Object.entries(opts.style || {}).forEach(([k, v]) => el.style.setProperty(k, v));
    if (opts.text) el.textContent = opts.text;
    $("itemBox").appendChild(el);
    setTimeout(() => el.remove(), opts.ms || 1400);
  }
  const svgToBox = (x, y) => { const r = $("itemBox").getBoundingClientRect(); return [(x / 300) * r.width, (y / 300) * r.height]; };

  function discovered(it, msg, x, y) {
    sfx.find();
    if (msg) toast(msg);
    if (x != null) { const [bx, by] = svgToBox(x, y); fxAt("fx-spark", bx, by, { ms: 800 }); }
    renderNotes(itemNotes(it));
    renderTools();
    renderStash();
  }

  function checkLoupe(it, P) {
    const [mx, my] = it.cat.markSpot;
    const rot = it.catKey === "sabre" ? -28 : it.catKey === "globe" ? -8 : 0;
    const rad = (-rot * Math.PI) / 180;
    const dx = P.x - mx, dy = P.y - my;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad), ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    if (hasMark(it) && !it.found.loupe) dwell("mark", Math.abs(lx) < it.mark.length * 0.9 + 4 && Math.abs(ly) < 8, () => {
      it.found.loupe = true;
      $("lens").classList.add("found"); setTimeout(() => $("lens").classList.remove("found"), 700);
      discovered(it, "You read the maker's mark.", mx, my);
    });
    if (it.engraving && !it.found.engr) {
      const [ex, ey] = Art.engravingSpot(it);
      const ex2 = P.x - ex, ey2 = P.y - ey;
      const lx2 = ex2 * Math.cos(rad) - ey2 * Math.sin(rad), ly2 = ex2 * Math.sin(rad) + ey2 * Math.cos(rad);
      dwell("engr", Math.abs(lx2) < 14 && Math.abs(ly2) < 7, () => { it.found.engr = true; discovered(it, "There's an engraving!", ex, ey); });
    }
    const n = cover(it, "lGrid", P.x, P.y);
    if (!it.found.cond && n >= 10) { it.found.cond = true; renderNotes(itemNotes(it)); renderArgue(); }
    if (!hasMark(it) && !it.found.loupe && n >= 16) { it.found.loupe = true; discovered(it, "No maker's mark anywhere on it."); }
  }

  function checkBeam(it, P, R, kind) {
    const Rs = (R / P.w) * 300;
    if (kind === "uv") {
      it.restorePatches.forEach((q) => {
        if (!it.seen.patch && Math.hypot(P.x - q.x, P.y - q.y) < Rs * 0.7 + q.r * 0.4) { it.seen.patch = true; discovered(it, "A patch glows under UV. This piece has been restored!", q.x, q.y); }
      });
      const n = cover(it, "uvGrid", P.x, P.y);
      if (!it.seen.patch && !it.found.uvClear && n >= 18) { it.found.uvClear = true; discovered(it, "No repairs glow anywhere."); }
    } else {
      if (!it.found.xstruct && it.internals.some((q) => Math.hypot(P.x - q.x, P.y - q.y) < Rs * 0.65)) {
        it.found.xstruct = true;
        if (it.fake) discovered(it, "Modern staples inside. It's a fake!"); else { sfx.tool(); renderNotes(itemNotes(it)); }
      }
      if (it.treasurePos && !it.found.treasure && Math.hypot(P.x - it.treasurePos.x, P.y - it.treasurePos.y) < Rs * 0.6) {
        it.found.treasure = true;
        discovered(it, `Something is hidden inside: ${it.treasure.name}!`, it.treasurePos.x, it.treasurePos.y);
        renderBench(it, true);
      }
      const n = cover(it, "xGrid", P.x, P.y);
      if (!it.found.treasure && !it.found.xclear && n >= 18) { it.found.xclear = true; renderNotes(itemNotes(it)); renderTools(); }
    }
  }

  function onBenchMove(e) {
    const t = ui.tool;
    const it = sellerItem();
    if (!t || !it) return;
    const bm = $("benchMain").getBoundingClientRect();
    const P = svgPoint(e.clientX, e.clientY);
    ui.lastP = P;
    const touch = e.pointerType === "touch";
    if (t === "loupe") {
      const lens = $("lens");
      const L = lens.offsetWidth;
      const oy = touch ? L * 0.7 : 0;
      lens.style.visibility = "visible";
      lens.style.transform = `translate(${e.clientX - bm.left - L / 2}px, ${e.clientY - bm.top - L / 2 - oy}px)`;
      $("lensInner").style.transform = `translate(${L / 2 - P.rx * LENS_ZOOM}px, ${L / 2 - P.ry * LENS_ZOOM}px) scale(${LENS_ZOOM})`;
      checkLoupe(it, P);
    } else if (t === "uv" || t === "xray") {
      const R = P.w * 0.17;
      const beam = $("beam");
      beam.style.visibility = "visible";
      beam.style.width = beam.style.height = 2 * R + "px";
      beam.style.transform = `translate(${e.clientX - bm.left - R}px, ${e.clientY - bm.top - R}px)`;
      (t === "uv" ? $("itemUV") : $("itemX")).style.clipPath = `circle(${R}px at ${P.rx}px ${P.ry}px)`;
      const main = $("benchMain");
      main.style.setProperty("--bx", `${e.clientX - bm.left}px`);
      main.style.setProperty("--by", `${e.clientY - bm.top}px`);
      main.style.setProperty("--br", `${R * 1.25}px`);
      checkBeam(it, P, R, t);
    }
  }
  function onBenchLeave() {
    $("lens").style.visibility = "hidden";
    $("beam").style.visibility = "hidden";
    $("itemUV").style.clipPath = $("itemX").style.clipPath = "circle(0 at 50% 50%)";
    $("benchMain").style.setProperty("--br", "0px");
  }

  function applySample(e) {
    const c = S.customer, it = sellerItem(), t = ui.tool;
    if (!it || (t !== "acid" && t !== "dating")) return;
    if (c.time <= 0) { toast("No lab tests left for this customer."); return; }
    const P = svgPoint(e.clientX, e.clientY);
    c.time--;
    if (t === "acid") {
      fxAt("fx-drop", P.rx, P.ry, { ms: 600 });
      setTimeout(() => {
        const col = it.fake ? "#ff6a4a" : "#9dff7a";
        fxAt("fx-stain", P.rx, P.ry, { ms: 4000, style: { background: `radial-gradient(circle, ${col}aa, transparent 70%)` } });
        for (let i = 0; i < 12; i++) fxAt("fx-fizz", P.rx, P.ry, { ms: 1100, style: { background: col, "--dx": `${rand(-50, 50)}px`, "--dy": `${rand(-80, -15)}px`, "animation-delay": `${i * 30}ms` } });
        it.found.acid = true;
        if (it.fake) sfx.bad(); else sfx.tool();
        renderNotes(itemNotes(it)); renderTools(); renderStash();
      }, 480);
    } else {
      fxAt("fx-hourglass", P.rx, P.ry, { ms: 1150, text: "⏳" });
      setTimeout(() => { it.found.dating = true; sfx.tool(); renderNotes(itemNotes(it)); renderTools(); renderStash(); }, 900);
    }
    setTool(null);
  }

  // ----- dragging onto the scale -----
  function onItemDown(e) {
    if (ui.tool === "acid" || ui.tool === "dating") { applySample(e); return; }
    if (ui.tool || ui.weighing || S.busy || !sellerItem()) return;
    ui.drag = { x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId };
    $("itemBox").setPointerCapture(e.pointerId);
  }
  function onItemMove(e) {
    const d = ui.drag;
    if (!d) return;
    if (!d.ghost && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
      d.ghost = document.createElement("div");
      d.ghost.className = "drag-ghost";
      d.ghost.innerHTML = Art.drawItem(sellerItem(), { thumb: true });
      document.body.appendChild(d.ghost);
      $("itemBox").classList.add("away");
    }
    if (d.ghost) {
      d.ghost.style.left = e.clientX + "px"; d.ghost.style.top = e.clientY + "px";
      $("scale").classList.toggle("target", overScale(e));
    }
  }
  function overScale(e) { const r = $("scale").getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top - 40 && e.clientY < r.bottom; }
  function onItemUp(e) {
    const d = ui.drag;
    if (!d) return;
    ui.drag = null;
    $("scale").classList.remove("target");
    if (d.ghost) {
      d.ghost.remove();
      if (overScale(e)) weigh(); else $("itemBox").classList.remove("away");
    }
  }

  function weigh() {
    const it = sellerItem();
    if (!it || ui.weighing || S.busy) return;
    if (ui.tool) setTool(null);
    ui.weighing = true;
    $("itemBox").classList.add("away");
    $("scaleItem").innerHTML = Art.drawItem(it, { thumb: true });
    const w = it.weight;
    const frac = Math.min(1, Math.log10(1 + w) / Math.log10(1 + 6000));
    const needle = document.getElementById("scale-needle");
    needle.style.transform = `rotate(${-120 + 240 * frac}deg)`;
    const read = document.getElementById("scale-read");
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 1300);
      const jitter = k < 1 ? 1 + Math.sin(k * 30) * (1 - k) * 0.25 : 1;
      read.textContent = fmtWeight(w * k * jitter);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    sfx.tick();
    setTimeout(() => { it.found.weight = true; sfx.tool(); renderNotes(itemNotes(it)); renderTools(); }, 1350);
    setTimeout(() => {
      $("scaleItem").innerHTML = "";
      needle.style.transform = "rotate(-120deg)";
      $("itemBox").classList.remove("away");
      ui.weighing = false;
      renderTools();
    }, 2600);
  }
  function resetScale() {
    $("scaleItem").innerHTML = "";
    const needle = document.getElementById("scale-needle");
    if (needle) needle.style.transform = "rotate(-120deg)";
    const read = document.getElementById("scale-read");
    if (read) read.textContent = "— g";
    $("itemBox").classList.remove("away");
    ui.weighing = false;
  }

  // ----- catalog book: tabs for every category, price table by condition -----
  const GRADE_BANDS = [["Mint", 0.9, 1], ["Excellent", 0.78, 0.9], ["Good", 0.62, 0.78], ["Fair", 0.45, 0.62], ["Poor", 0.2, 0.45]];
  const FAKE_TIPS = [
    ["🔎 Read the mark", "Sweep the loupe over the item. Forged marks differ by one letter: <i>l</i> for <i>I</i>, <i>0</i> for <i>O</i>, swapped or doubled letters, a missing accent, “AND” for “&amp;”."],
    ["⚖️ Weigh it", "Genuine pieces weigh within ±3% of the catalog. Fakes are usually 12–28% too light or too heavy."],
    ["🩹 Check the condition", "Sweep the loupe over most of the item to judge its condition, then read the price off the table for that condition."],
    ["🔦 UV lamp", "Repairs glow green under UV. Restored pieces are worth about half, so point it out to the seller."],
    ["🧪 Acid & 🦴 X-ray", "Plated metal fizzes red, and fakes have modern staples inside. Either one is proof, so call it a fake with confidence."],
    ["⏳ Dating kit", "Reproductions look right but are younger than the seller claims. Older pieces are worth much more."],
    ["🗣 Read the seller", "Fast talkers carry the most fakes. Attic clearers often don't know what they have, and nervous sellers sometimes bring stolen goods."],
  ];
  function openCatalog(tab) {
    const it = benchItem();
    const cats = availableCats(S.day);
    tab = tab || (it && cats.includes(it.catKey) ? it.catKey : cats[0]);
    const sellerDesk = it && S.customer && S.customer.kind === "seller" && S.customer.item === it;
    if (sellerDesk && tab === it.catKey && hasGuide(tab)) it.found.catalog = true;
    const tabs = cats.map((k) => `<button class="ctab${k === tab ? " active" : ""}${hasGuide(k) ? "" : " locked"}${it && it.catKey === k ? " desk" : ""}" data-ctab="${k}">${CATS[k].icon} ${esc(plural(CATS[k].label))}</button>`).join("")
      + `<button class="ctab tips${tab === "tips" ? " active" : ""}" data-ctab="tips">🔍 Spotting fakes</button>`;
    let body;
    if (tab === "tips") {
      body = `<div class="tips-list">${FAKE_TIPS.map(([h, t]) => `<div class="tip"><b>${h}</b><p>${t}</p></div>`).join("")}</div>`;
    } else if (!hasGuide(tab)) {
      const g = GUIDES[guideFor(tab)];
      body = `<div class="cat-locked">🔒 You don't own the <b>${esc(g.name)}</b> guide yet.<br>The supplier sells it in the evening for <b>${money(g.cost)}</b>.</div>`;
    } else {
      const cat = CATS[tab];
      const onDesk = it && it.catKey === tab && (it.knowsMaker || it.found.loupe) ? it.makerIndex : -1;
      const era = it && it.catKey === tab ? it.claimedEra : ERAS[3];
      body = cat.makers.map((m, i) => `<div class="cat-entry${i === onDesk ? " claimed" : ""}">
        <div class="cat-top"><span class="cat-icon">${cat.icon}</span><div>
          <div class="cat-name">${esc(m.name)}${i === onDesk ? ' <span class="desk-badge">ON YOUR DESK</span>' : ""}</div>
          <div class="meta">Mark: <span class="mark">${esc(m.mark)}</span></div>
          <div class="meta">Weight: <b>${fmtWeight(m.g)}</b> (±3%)${cat.metal && i <= 1 ? ` · ${METAL_WORD[cat.metalKind]}` : ""}</div>
        </div></div>
        <table class="ptable">${GRADE_BANDS.map(([g, lo, hi]) => `<tr${it && it.catKey === tab && (it.found.cond || it.found.uv) && gradeWord(it.cond) === g && i === onDesk ? ' class="here"' : ""}><td>${g}</td><td>${money(round10(m.base * era.mult * condF(lo)))} – ${money(round10(m.base * era.mult * condF(hi)))}</td></tr>`).join("")}</table>
      </div>`).join("") + `<p class="era-note">Prices for pieces from the <b>${era.name}</b>. Age matters: 1880s ×1.6 · 1910s ×1.35 · 1930s ×1.15 · 1950s ×1 · 1970s ×0.8.</p>`;
    }
    const scroll = $("modal").classList.contains("hidden") ? 0 : $("modalCard").scrollTop;
    $("modalCard").classList.add("book");
    showModal(`<div class="cat-head"><h2>📖 Collector's Catalog</h2><button class="primary small" id="mCat">Close</button></div>
      <div class="ctabs">${tabs}</div><div class="cat-body">${body}</div>`);
    $("modalCard").scrollTop = scroll;
    $("modalCard").querySelectorAll("[data-ctab]").forEach((b) => (b.onclick = () => openCatalog(b.dataset.ctab)));
    $("mCat").onclick = () => { hideModal(); render(); };
  }

  // ----- hints: a few nudges a day -----
  function hint() {
    const c = S.customer;
    if (!c || c.kind !== "seller" || S.busy) return;
    if (S.hints <= 0) { toast("No hints left today."); return; }
    const it = c.item, f = it.found;
    let h;
    if (!f.loupe) h = "Pick up the loupe and look for the maker's mark. It's tiny!";
    else if (!f.catalog && hasGuide(it.catKey)) h = "Open the catalog and compare the mark letter by letter.";
    else if (!f.weight) h = "Put it on the scale and compare the weight with the catalog.";
    else if (it.fake) h = hasMark(it) ? "Something doesn't add up. Compare the mark and the weight with the catalog again, carefully." : "Something doesn't add up. Check the weight again.";
    else if (isHotCandidate(it) && !it.found.engr) h = "That engraving… check today's police report in the paper.";
    else if (it.repro && !f.dating) h = S.tools.dating ? "Are they sure about the age? Try the dating kit." : "Hmm, the age might not be what they claim.";
    else if (it.restored && !f.uv) h = S.tools.uv ? "Check it under the UV lamp for repairs." : "It might have been repaired. A UV lamp would tell.";
    else { const v = trueValue(it); h = `Looks genuine. A fair value is around ${money(round10(v * 0.85))}–${money(round10(v * 1.15))}.`; }
    S.hints--;
    c.hintText = h;
    sfx.tool();
    render();
  }
  const isHotCandidate = (it) => it.stolen && it.engraving && !it.found.engr;

  // ================= scene rendering =================
  let lastPersonKey = "", lastBenchKey = "";
  function moodOf(c) {
    if (c.flash) return c.flash;
    const r = c.patience / c.maxPatience;
    if (r >= 0.66) return c.type === "nervous" ? "neutral" : "happy";
    if (r >= 0.34) return "neutral";
    if (r > 0) return "annoyed";
    return "angry";
  }
  function flashMood(c, mood, ms = 1300) {
    c.flash = mood;
    renderPerson();
    setTimeout(() => { if (S.customer === c && c.flash === mood) { c.flash = null; renderPerson(); } }, ms);
  }
  function renderPerson() {
    const c = S.customer;
    if (!c) return;
    const mood = moodOf(c);
    const key = `${c.uid}:${mood}`;
    if (key === lastPersonKey) return;
    lastPersonKey = key;
    $("person").innerHTML = Art.drawPerson(c.look, mood);
  }
  function personEnter() {
    const el = $("person");
    el.style.transition = "none";
    el.classList.remove("leaving");
    el.classList.add("out");
    void el.offsetWidth;
    el.style.transition = "";
    requestAnimationFrame(() => el.classList.remove("out"));
    sfx.bell();
  }

  function renderBench(it, force) {
    const base = $("itemBase");
    if (!it) {
      if (lastBenchKey !== "empty") { base.innerHTML = S.customer && S.customer.kind === "buyer" ? `<div class="stage-hint">Show them something<br>from your stash ↓</div>` : ""; lastBenchKey = "empty"; }
      return;
    }
    const key = `${it.id}:${it.found.treasure ? 1 : 0}`;
    if (key !== lastBenchKey || force) {
      const isNew = !lastBenchKey.startsWith(it.id + ":");
      lastBenchKey = key;
      base.innerHTML = Art.drawItem(it);
      if (isNew) { const b = $("itemBox"); b.classList.remove("drop"); void b.offsetWidth; b.classList.add("drop"); }
    }
  }

  function setClock() {
    const f = S.customer ? S.cust / perDay() : S.evening ? 1.1 : S.cust / perDay();
    const t = Art.setTime($("backdrop").querySelector("svg"), f, S.paper ? S.paper.weather : "sunny");
    if (t) $("clockLabel").textContent = `🕰 ${t}`;
    $("scene").style.setProperty("--dim", f > 0.8 ? Math.min(0.5, (f - 0.8) * 1.2).toFixed(2) : 0);
  }

  // ================= rendering =================
  function renderTop() {
    $("day").textContent = dayLabel();
    $("cust").textContent = `${Math.min(S.cust + 1, perDay())}/${perDay()}`;
    $("cash").textContent = money(S.cash);
    $("wallet").textContent = money(S.cash);
    $("rent").textContent = money(rentFor(S.day));
    renderRank();
  }

  function renderStash() {
    const c = S.customer;
    const buyerMode = c && c.kind === "buyer";
    $("stashCount").textContent = `${S.stash.length}/${stashCap()}${buyerMode ? " · click an item to show the buyer" : ""}`;
    if (!S.stash.length) { $("inv").innerHTML = `<span class="empty">Your shelf is empty. Buy items, then sell them to buyers or at the evening auction.</span>`; return; }
    $("inv").innerHTML = S.stash.map((it) => {
      const flags = knownFlags(it);
      const sel = buyerMode && c.selected === it.id ? " selected" : "";
      const wanted = buyerMode && (!c.want || c.want === it.catKey) ? " wanted" : "";
      return `<button class="chip${sel}${wanted}" data-id="${it.id}" title="${esc(it.cat.label)}, ${esc(it.claimedEra.name)}" ${buyerMode && !S.busy ? "" : "disabled"}>
        <span class="thumb">${Art.drawItem(it, { thumb: true })}</span>
        <span class="ptag">${money(it.paid)}</span>
        <span class="flags">${flags.join(" ")}</span></button>`;
    }).join("");
    $("inv").querySelectorAll(".chip").forEach((b) => (b.onclick = () => selectForBuyer(Number(b.dataset.id))));
  }

  function renderTools() {
    const c = S.customer;
    const seller = c && c.kind === "seller";
    $("timePips").innerHTML = seller ? Array.from({ length: maxTime() }, (_, i) => `<i class="${i < c.time ? "" : "spent"}"></i>`).join("") : "";
    $("toolList").innerHTML = Object.entries(TOOLS).map(([id, t]) => {
      const st = toolState(id);
      const cls = ["tool", st.locked ? "locked" : "", st.done ? "done" : "", ui.tool === id ? "active" : ""].join(" ");
      return `<button class="${cls}" data-tool="${id}" ${st.ok ? "" : "disabled"} title="${esc(t.name)}: ${esc(t.desc)}"><span class="medal"><span>${t.icon}</span>${t.hand && !st.locked ? '<span class="free">FREE</span>' : ""}</span><b>${t.name}</b><small>${esc(st.why)}</small></button>`;
    }).join("");
    $("toolList").querySelectorAll("[data-tool]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.tool;
      if (id === "scale") weigh(); else if (id === "catalog") openCatalog(); else setTool(id);
    }));
    $("scale").classList.toggle("disabled", !seller || S.busy);
  }

  function renderNotes(list) {
    $("notes").innerHTML = list.map((n) => `<li class="${n.cls}"><span>${n.html}</span>${n.arg ? `<button class="pointout" data-arg="${n.arg}" title="Use this to push the price down">Point out</button>` : ""}</li>`).join("");
    $("notes").querySelectorAll("[data-arg]").forEach((b) => (b.onclick = () => argue(b.dataset.arg)));
  }
  const notesForSale = (it) => [{ cls: "", html: `You paid <b>${money(it.paid)}</b> for this.` }, ...itemNotes(it, { forSale: true })];

  // ----- price slider -----
  const stepFor = (v) => (v < 200 ? 5 : v < 1000 ? 10 : v < 5000 ? 25 : 50);
  function setSlider(max, value) {
    const s = $("offer"), st = stepFor(max);
    s.step = st; s.min = st; s.max = Math.max(st, Math.ceil(max / st) * st);
    s.value = Math.max(0, Math.min(Number(s.max), Math.round(value / st) * st));
    syncOfferLabel();
  }
  function syncOfferLabel() {
    const c = S.customer, s = $("offer"), v = Number(s.value);
    $("bOffer").textContent = c && c.kind === "buyer" ? `Ask ${money(v)}` : `Offer ${money(v)}`;
    s.style.setProperty("--fill", `${(v / Number(s.max || 1)) * 100}%`);
    if (c) c.offerV = v;
  }
  function nudge(d) { const s = $("offer"); s.value = Number(s.value) + d * Number(s.step); syncOfferLabel(); }

  function setAsk(text) {
    const el = $("ask");
    if (el.textContent !== text) {
      el.textContent = text;
      const tag = $("tag"); tag.classList.remove("swing"); void tag.offsetWidth; tag.classList.add("swing");
    }
  }

  function render() {
    renderTop();
    const c = S.customer;
    if (c) {
      renderPerson();
      $("sellerName").textContent = c.name;
      $("patience").textContent = c.patience > 0 ? "♥".repeat(c.patience) + "♡".repeat(Math.max(0, c.maxPatience - c.patience)) : "💢";
      if (c.kind === "seller") {
        const it = c.item;
        $("sellerType").textContent = c.T.label;
        $("askLabel").textContent = "Asking";
        setAsk(money(c.ask));
        $("itemTitle").textContent = `${it.cat.icon} ${it.cat.label} · ${it.claimedEra.name}`;
        renderBench(it);
        const notes = itemNotes(it);
        if (S.stash.length >= stashCap()) notes.unshift({ cls: "bad", html: `📦 <b>Your stash is full</b> (${stashCap()} items). Sell to a buyer, auction tonight, or buy a display cabinet.` });
        renderNotes(notes);
        $("bAccept").textContent = `Pay ${money(c.ask)}`;
        $("bPass").textContent = "Decline";
        setSlider(c.ask, c.offerV != null ? Math.min(c.offerV, c.ask) : c.ask * 0.6);
      } else {
        $("sellerType").textContent = c.want ? `Buyer · wants a ${CATS[c.want].label.toLowerCase()}` : "Buyer · anything nice";
        $("askLabel").textContent = "Their offer";
        const it = S.stash.find((i) => i.id === c.selected);
        $("bPass").textContent = "Decline";
        renderBench(it);
        if (it) {
          const q = buyerQuote(c, it);
          setAsk(q.max ? money(q.offer) : "—");
          $("itemTitle").textContent = `${it.cat.icon} ${it.cat.label} · ${it.claimedEra.name}`;
          renderNotes(notesForSale(it));
          $("bAccept").textContent = q.max ? `Accept ${money(q.offer)}` : "Accept";
          if (q.max) setSlider(round10(q.offer * 2.4), c.offerV != null ? c.offerV : q.offer * 1.3);
        } else {
          setAsk("—");
          $("itemTitle").textContent = "A buyer is waiting";
          renderNotes([{ cls: "empty", html: "Pick something from your stash shelf to show them. Buyers pay for the <b>real</b> value, and some spot fakes." }]);
          $("bAccept").textContent = "Accept";
        }
      }
    }
    renderTools();
    renderStash();
    renderArgue();
    renderLetters();
    syncButtons();
    setHint();
  }

  function syncButtons() {
    const c = S.customer;
    const off = S.busy || !c;
    let noItem = false;
    if (c && c.kind === "seller" && S.stash.length >= stashCap()) noItem = true;
    if (c && c.kind === "buyer") {
      const it = S.stash.find((i) => i.id === c.selected);
      noItem = !it || !buyerQuote(c, it).max;
    }
    $("bOffer").disabled = off || noItem;
    $("bAccept").disabled = off || noItem;
    $("bPass").disabled = off;
    $("offer").disabled = off || noItem;
    $("sMinus").disabled = $("sPlus").disabled = off || noItem;
    $("hintBtn").disabled = off || !c || c.kind !== "seller" || S.hints <= 0;
    $("hintBtn").textContent = `💡 Hint · ${S.hints} left`;
  }

  function say(text, shake) {
    const b = $("speech");
    b.innerHTML = esc(text).replace(/\$[\d,]+/g, (m) => `<b class="price">${m}</b>`);
    b.classList.remove("pop", "shake", "hide"); void b.offsetWidth;
    b.classList.add(shake ? "shake" : "pop");
    const p = $("person");
    p.classList.remove("talking"); void p.offsetWidth; p.classList.add("talking");
  }

  let toastT;
  function toast(msg, ms = 2600) {
    const t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.add("hidden"), ms);
  }

  function flyCoins(fromEl, toEl, n = 8) {
    if (!fromEl || !toEl) return;
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    if (!a.width || !b.width) return;
    for (let i = 0; i < n; i++) {
      const c = document.createElement("div");
      c.className = "coin";
      const sx = a.left + a.width / 2 + rand(-30, 30), sy = a.top + a.height / 2 + rand(-20, 20);
      c.style.left = sx + "px"; c.style.top = sy + "px";
      $("fxLayer").appendChild(c);
      setTimeout(() => {
        c.style.transform = `translate(${b.left + b.width / 2 - sx}px, ${b.top + b.height / 2 - sy}px) scale(.6)`;
        c.style.opacity = "0.2";
      }, 20 + i * 45);
      setTimeout(() => c.remove(), 1000 + i * 45);
    }
    setTimeout(() => { const pl = $("cashPlaque"); pl.classList.remove("bump"); void pl.offsetWidth; pl.classList.add("bump"); }, 700);
  }

  // ================= flow =================
  function nextCustomer() {
    if (S.cust >= perDay()) return endDay();
    S.busy = false;
    if (ui.tool) setTool(null);
    resetScale();
    const firstEver = S.day === 1 && S.cust === 0;
    S.customer = !firstEver && S.stash.length && chance(evMod("buyer", 0.38)) ? makeBuyer() : makeSeller();
    const c = S.customer;
    lastBenchKey = "";
    c.offerV = null;
    setClock();
    render();
    personEnter();
    say(c.speech);
    if (S.tut === 0 && S.cust === 0 && S.day === 1 && !tutTimer) startTutorial();
    if (c.kind === "buyer") {
      const match = S.stash.find((i) => !c.want || i.catKey === c.want);
      if (match) setTimeout(() => { if (S.customer === c && !c.selected) selectForBuyer(match.id); }, 1400);
      else leave(c.speech + " …Nothing? Well, I'll check back another day.");
    }
  }

  function leave(msg) {
    if (ui.tool) setTool(null);
    S.busy = true;
    render();
    if (msg) say(msg);
    S.cust++;
    setTimeout(() => { $("person").classList.add("leaving"); $("speech").classList.add("hide"); }, 1100);
    setTimeout(nextCustomer, 1800);
  }

  // ----- seller deals -----
  function buy(price) {
    const c = S.customer;
    if (price > S.cash) { toast("You don't have that much cash."); sfx.bad(); return; }
    if (S.stash.length >= stashCap()) { toast(`Your stash is full (${stashCap()} items). Sell something first, or buy a display cabinet.`); sfx.bad(); return; }
    S.cash -= price;
    c.item.paid = price;
    S.stash.push(c.item);
    S.stats.bought++;
    sfx.coin();
    flyCoins($("cashPlaque"), $("person"), 7);
    flashMood(c, "delighted", 3000);
    leave(pick(["Pleasure doing business!", "Deal. Take good care of it.", "Sold! Thank you kindly.", "Done. Cash is cash."]));
  }

  function sellerOffer(offer) {
    const c = S.customer;
    if (offer > S.cash) { toast("You don't have that much cash."); sfx.bad(); return; }
    if (offer >= c.ask) return buy(c.ask);
    if (offer >= c.min) return buy(offer);
    let line, shake = false;
    if (offer <= c.lastOffer) {
      c.patience -= 1;
      line = "You already offered that. Are you even listening?"; shake = true;
    } else {
      const insult = offer < c.min * 0.5;
      c.patience -= insult ? 2 : 1;
      const newAsk = round10(Math.max(c.min, c.ask - (c.ask - offer) * rand(0.25, 0.45)));
      if (c.patience > 0) {
        line = insult
          ? pick([`${money(offer)}?! That's insulting. ${money(newAsk)}, and that's generous.`, `Ha! No. I could do ${money(newAsk)}.`])
          : pick([`Hmm… meet me at ${money(newAsk)}?`, `I can't go that low. How about ${money(newAsk)}?`, `Tempting, but ${money(newAsk)}.`]);
        shake = insult;
        c.ask = newAsk;
        if (insult) flashMood(c, "shocked");
      }
      c.lastOffer = offer;
    }
    sfx.bad();
    if (c.patience <= 0) return leave(pick(["Forget it. I'll take it somewhere else.", "You're wasting my time. Goodbye!", "Unbelievable. I'm leaving."]));
    render();
    say(line, shake);
  }

  // ----- buyer deals -----
  function selectForBuyer(id) {
    const c = S.customer;
    if (!c || c.kind !== "buyer" || S.busy) return;
    const it = S.stash.find((i) => i.id === id);
    if (!it) return;
    if (c.want && it.catKey !== c.want) { say(`That's not a ${CATS[c.want].label.toLowerCase()}…`, true); return; }
    c.selected = id;
    const q = buyerQuote(c, it);
    c.offerV = null;
    render();
    if (!q.max) {
      if (!c.caught) { c.caught = true; c.patience -= 2; addRep(-1, "Tried to sell a fake"); }
      sfx.bad();
      if (c.patience <= 0) return leave("A fake? You're trying to sell me a FAKE? I'm telling my friends about this shop!");
      render();
      flashMood(c, "angry", 2000);
      say(pick(["Hold on, this is a fake. Nice try. Show me something real.", "This mark is wrong. It's a forgery! What else have you got?"]), true);
      return;
    }
    say(pick([`Oh, lovely. I'd give you ${money(q.offer)} for it.`, `Hmm, not bad. ${money(q.offer)}?`, `I could do ${money(q.offer)}.`]));
  }

  function sell(it, price) {
    S.stash = S.stash.filter((i) => i !== it);
    S.cash += price;
    S.stats.sold++;
    recordFind(it);
    sfx.coin();
    addRep(1, "Happy customer");
    flyCoins($("person"), $("cashPlaque"), 10);
    flashMood(S.customer, "delighted", 3000);
    const p = price - it.paid;
    toast(`Sold for ${money(price)} (${p >= 0 ? "+" : ""}${money(p)} profit)`);
    leave(pick(["Wonderful, I'll take it!", "A pleasure. I'll be back!", "Sold. My collection grows!"]));
  }

  function buyerCounter(price) {
    const c = S.customer;
    const it = S.stash.find((i) => i.id === c.selected);
    if (!it) return;
    const q = buyerQuote(c, it);
    if (!q.max) return;
    if (price <= q.max) return sell(it, price);
    const greedy = price > q.max * 1.6;
    c.patience -= greedy ? 2 : 1;
    sfx.bad();
    if (c.patience <= 0) return leave(pick(["Too rich for me. Good day.", "You're dreaming. I'm off."]));
    q.offer = round10(Math.min(q.max, q.offer + (q.max - q.offer) * rand(0.35, 0.6)));
    if (greedy) flashMood(c, "shocked");
    render();
    say(greedy ? `${money(price)}?! Don't be absurd. ${money(q.offer)}.` : pick([`Too steep. I'll go to ${money(q.offer)}.`, `How about ${money(q.offer)}?`, `Meet me at ${money(q.offer)}?`]), greedy);
  }

  // ================= end of day =================
  function showModal(html) { $("modalCard").innerHTML = html; $("modal").classList.remove("hidden"); $("modalCard").scrollTop = 0; }
  function hideModal() { $("modal").classList.add("hidden"); $("modalCard").classList.remove("book"); }

  function endDay() {
    if (ui.tool) setTool(null);
    resetScale();
    S.busy = true;
    S.customer = null;
    S.evening = true;
    $("person").classList.add("leaving");
    $("speech").classList.add("hide");
    $("itemBase").innerHTML = ""; lastBenchKey = "";
    $("itemTitle").textContent = "Closed for the evening";
    $("sellerName").textContent = "Shop closed"; $("sellerType").textContent = "See you tomorrow"; $("patience").textContent = "";
    $("ask").textContent = "—";
    setClock();
    render();
    $("benchHint").textContent = "";
    const stolen = S.stash.filter((i) => i.stolen);
    if (stolen.length) {
      S.stash = S.stash.filter((i) => !i.stolen);
      const fine = STOLEN_FINE * stolen.length;
      S.cash -= fine;
      addRep(-3, "Caught with stolen goods");
      sfx.bad();
      showModal(`<h2>🚓 A detective drops by</h2>
        <p>“Evening. We've traced stolen goods to this shop.”</p>
        ${stolen.map((i) => `<div class="lot"><span class="thumb">${Art.drawItem(i, { thumb: true })}</span><span>${esc(i.cat.label)} engraved “${esc(i.engraving)}”</span><span class="neg">confiscated<br><small>you paid ${money(i.paid)}</small></span></div>`).join("")}
        <div class="row"><span>Fine</span><span class="neg">-${money(fine)}</span></div>
        <div class="btnrow"><button class="primary" id="mGo">Ugh. Fine.</button></div>`);
      $("mGo").onclick = () => deliverCommissions(chooseAuction);
    } else deliverCommissions(chooseAuction);
  }

  function chooseAuction() {
    const last = !S.endless && S.day >= DAYS;
    if (!S.stash.length) return runAuction([]);
    showModal(`<h2><span class="gavel">🔨</span> Evening auction</h2>
      <p class="muted">${last ? "Final night: everything goes under the hammer." : `Choose what to send to auction. The house keeps ${AUCTION_FEE * 100}%. Anything you hold back stays in your stash for tomorrow's buyers.`}</p>
      ${S.stash.map((it) => {
        const m = market(it.catKey);
        const flags = knownFlags(it);
        return `<label class="row pick"><span><input type="checkbox" data-id="${it.id}" checked ${last ? "disabled" : ""}> ${it.cat.icon} ${esc(it.cat.label)} <small>${esc(it.claimedEra.name)} · paid ${money(it.paid)}</small>${flags.length ? ` <small>${flags.join(" ")}</small>` : ""}</span><span class="${m > 1 ? "pos" : m < 1 ? "neg" : "muted"}">${m === 1 ? "" : "×" + m.toFixed(2)}</span></label>`;
      }).join("")}
      <div class="btnrow"><button class="primary" id="mAuction">Start the auction</button></div>`);
    $("mAuction").onclick = () => {
      const ids = [...$("modalCard").querySelectorAll("input[type=checkbox]")].filter((x) => x.checked).map((x) => Number(x.dataset.id));
      runAuction(S.stash.filter((i) => ids.includes(i.id)));
    };
  }

  function auctionReceipt(it, net) {
    const p = net - it.paid;
    const tags = [];
    if (it.fake) tags.push(`<span class="neg">Forgery: the mark read “${esc(it.mark)}”, weight ${fmtWeight(it.weight)}</span>`);
    if (it.repro && !it.fake) tags.push(`Reproduction from the ${it.trueEra.name}`);
    if (it.restored && !it.fake) tags.push("Restored, so bidders discounted it");
    if (it.treasure && it.found.treasure) tags.push(`<span class="pos">Includes ${esc(it.treasure.name)}</span>`);
    if (it.treasure && !it.found.treasure) tags.push(`The winning bidder found ${esc(it.treasure.name)} inside. Too bad!`);
    if (!it.fake && p > it.paid * 1.5 && p > 300) tags.push(`<span class="pos">A real find!</span>`);
    return `<div class="lot"><span class="thumb">${Art.drawItem(it, { thumb: true })}</span><div><b>${esc(it.maker.name)}</b> ${esc(it.cat.label.toLowerCase())}<br><small>${it.trueEra.name} · ${grade(it.cond)}</small>${tags.length ? `<br><small>${tags.join(" · ")}</small>` : ""}</div><div style="text-align:right;white-space:nowrap">paid ${money(it.paid)}<br>net <b>${money(net)}</b><br><span class="${p >= 0 ? "pos" : "neg"}">${p >= 0 ? "+" : ""}${money(p)}</span></div></div>`;
  }

  function callAuctionLot(it, { label, cash, rent, finalNight, nextLabel }, onClose) {
    const demand = market(it.catKey);
    const event = evMod("auction", 1);
    const value = trueValue(it);
    const multiplier = (has("contacts") ? 1.12 : 1) * event * demand;
    const hammer = round10(it.fake ? value : value * rand(0.85, 1.15) * multiplier);
    const net = (amount) => Math.round(amount * (1 - AUCTION_FEE));
    const standing = net(hammer);
    const reserve = net(Math.max(hammer + 5, round10(hammer * 1.30)));
    const documented = it.found.loupe && it.found.weight;
    const odds = Math.round(Math.max(25, Math.min(85, 55 + (demand - 1) * 32 +
      (event - 1) * 45 + (documented ? 15 : 0))));
    const demandText = demand > 1 ? "In demand" : demand < 1 ? "Slow market" : "Steady market";
    const title = it.knowsMaker || it.found.loupe ? it.maker.name : "Maker unidentified";
    const bidder = `${pick(FIRST)} ${pick(LAST)}`;
    const shortfall = Math.max(0, rent - cash);
    const cashNote = shortfall ? `${money(shortfall)} still needed for rent` : "Tonight’s rent is covered";
    const stage = `<div class="rostrum-stage"><div class="rostrum-art">${Art.drawItem({ ...it, id: "rostrum" + it.id }, { thumb: true })}</div>
      <div class="rostrum-plaque">Claimed ${esc(it.claimedEra.name)}</div></div>`;
    let resolved = false;
    function frame(heading, body) {
      showModal(`<section class="rostrum" aria-label="Auction room">
        <header><small>${label}</small><h2 tabindex="-1">${heading}</h2></header>
        <div class="rostrum-grid">${stage}<div class="rostrum-desk">${body}</div></div></section>`);
      $("modalCard").querySelector("h2").focus();
    }
    function finish(tryReserve) {
      if (resolved) return;
      resolved = true;
      const proceeds = tryReserve ? (chance(odds / 100) ? reserve : 0) : standing;
      if (proceeds) sfx.gavel(); else sfx.tick();
      const profit = proceeds - it.paid;
      const detail = proceeds
        ? `${tryReserve ? "A paddle rises in the back row." : esc(bidder) + " takes the lot."} After the house fee, you receive <strong>${money(proceeds)}</strong>.`
        : "The last paddle goes down. Your piece returns to the shelf for another day.";
      frame(proceeds ? "Sold under the hammer" : "Reserve unmet", `
        <div class="rostrum-stamp ${proceeds ? "sold" : "held"}">${proceeds ? "Sold" : "Passed"}</div>
        <h3>${esc(it.cat.label)}</h3><p>${detail}</p>
        <p class="rostrum-meta">${proceeds ? `Paid ${money(it.paid)} · ${money(Math.abs(profit))} ${profit < 0 ? "loss" : "profit"}` : "Auction proceeds $0"}</p>
        <button class="primary" id="mNext">${nextLabel}</button>`);
      $("mNext").addEventListener("click", () => onClose(proceeds), { once: true });
    }
    frame("Evening auction", `<h3>${esc(title)} · ${esc(it.cat.label)}</h3>
      <p class="rostrum-meta">Paid ${money(it.paid)} · ${cashNote}</p>
      <div class="rostrum-bid"><small>Standing bid · after fees</small><strong>${money(standing)}</strong>
        <span>${esc(bidder)} holds the paddle.</span></div>
      <button class="primary" id="takeBid">Sell for ${money(standing)}</button>
      ${finalNight ? '<p class="rostrum-meta">Closing night. Every lot sells tonight.</p>' : `
      <div class="rostrum-reserve"><button id="setReserve">Set a ${money(reserve)} net reserve</button>
        <p><b>${odds}% chance of sale.</b> ${demandText}.${documented ? " Mark and weight documented." : ""} If bidding falls short, keep the piece and collect $0.</p></div>`}`);
    $("takeBid").onclick = () => finish(false);
    if (!finalNight) $("setReserve").onclick = () => finish(true);
  }

  function runAuction(lots) {
    const rent = rentFor(S.day);
    const finalNight = !S.endless && S.day >= DAYS;
    const rows = [];
    let total = 0, goodLots = 0;
    function nextLot() {
      const i = rows.length;
      if (i === lots.length) return settle();
      const it = lots[i];
      callAuctionLot(it, { label: `Day ${S.day} · Lot ${i + 1} of ${lots.length}`, cash: S.cash + total,
        rent, finalNight, nextLabel: i + 1 < lots.length ? "Next lot" : "Settle up" }, (proceeds) => {
        if (proceeds) {
          total += proceeds;
          S.stash = S.stash.filter((item) => item !== it);
          recordFind(it);
          if (!it.fake && proceeds - it.paid >= 200) goodLots++;
          rows.push(auctionReceipt(it, proceeds));
        } else {
          rows.push(`<div class="row"><span>${esc(it.cat.label)} · reserve unmet</span><b>Kept</b></div>`);
        }
        nextLot();
      });
    }
    function settle() {
      if (total) sfx.coin();
      if (goodLots) addRep(goodLots, goodLots > 1 ? `${goodLots} great lots` : "A great lot");
      S.cash += total - rent;
      renderTop();
      renderStash();
      const summary = `<h2>Evening settlement · Day ${S.day}</h2>
        ${rows.length ? rows.join("") : "<p class='muted'>Nothing went to auction tonight.</p>"}
        <div class="row"><span>Auction proceeds (after fees)</span><span class="pos">+${money(total)}</span></div>
        <div class="row"><span>Rent</span><span class="neg">-${money(rent)}</span></div>
        <div class="row"><b>Cash</b><b>${money(S.cash)}</b></div>
        ${S.stash.length ? `<p class="muted">Kept on the shelf · ${S.stash.length}</p>` : ""}`;
      if (S.cash < 0) return gameOver(false, summary);
      if (finalNight) return gameOver(true, summary);
      showModal(summary + `<div class="btnrow"><button class="primary" id="mShop">Visit the supplier</button></div>`);
      $("mShop").onclick = () => shop("tools");
    }
    nextLot();
  }

  function shop(tab) {
    const row = (name, desc, cost, owned, key, lockedWhy) => `<div class="upg"><b>${name}</b>
      <button ${owned || S.cash < cost || lockedWhy ? "disabled" : ""} class="${!owned && !lockedWhy && S.cash >= cost ? "primary" : ""}" data-k="${key}">${owned ? "Owned ✓" : lockedWhy || money(cost)}</button>
      <div class="desc">${desc}</div></div>`;
    let body = "";
    if (tab === "tools") {
      const extra = { uv: "Shine it over the item: repairs glow, and you learn its true condition.", acid: "Put a drop on a metal item (rings, coins, watches, teapots, sabres): plated fakes fizz red.", dating: "Take a sample to learn the item's true age and expose reproductions.", xray: "Sweep it over the item to spot modern staples in fakes and find hidden treasures." };
      body = Object.entries(TOOLS).filter(([, t]) => t.cost).map(([id, t]) => row(`${t.icon} ${t.name}`, `${extra[id]} Each use costs a lab test.`, t.cost, S.tools[id], `tool:${id}`)).join("");
    } else if (tab === "guides") {
      body = Object.entries(GUIDES).map(([id, g]) => {
        const soon = g.cats.filter((k) => !availableCats(S.day + 1).includes(k));
        return row(`📚 ${g.name}`, `The catalog covers ${g.cats.map((k) => CATS[k].icon + " " + plural(CATS[k].label.toLowerCase())).join(" and ")}: genuine marks, weights and prices.${soon.length ? " <i>Not seen in town yet.</i>" : ""}`, g.cost, S.guides[id], `guide:${id}`);
      }).join("");
    } else {
      body = UPGRADES.map((u) => row(u.name, u.desc, u.cost, has(u.id), `up:${u.id}`, u.needs && !has(u.needs) ? "Locked" : "")).join("");
    }
    showModal(`<h2>🧰 The Supplier</h2><p class="muted">Cash: <b>${money(S.cash)}</b> · Tomorrow's rent: <b>${money(rentFor(S.day + 1))}</b></p>
      <div class="tabs">${[["tools", "Tools"], ["guides", "Guides"], ["upgrades", "Upgrades"]].map(([k, l]) => `<button class="small ${k === tab ? "active" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>
      ${body}
      <div class="btnrow"><button class="primary" id="mDay">Sleep. On to day ${S.day + 1} →</button></div>`);
    $("modalCard").querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => shop(b.dataset.tab)));
    $("modalCard").querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
      const [kind, id] = b.dataset.k.split(":");
      const cost = kind === "tool" ? TOOLS[id].cost : kind === "guide" ? GUIDES[id].cost : UPGRADES.find((u) => u.id === id).cost;
      if (S.cash < cost) return;
      S.cash -= cost;
      if (kind === "tool") S.tools[id] = true;
      else if (kind === "guide") S.guides[id] = true;
      else S.upgrades[id] = true;
      sfx.coin();
      renderTop();
      renderTools();
      shop(tab);
    }));
    $("mDay").onclick = () => { hideModal(); startDay(S.day + 1); };
  }

  function startDay(day, resume = false) {
    S.day = day;
    S.cust = 0;
    S.evening = false;
    if (!resume || !S.paper) S.paper = makePaper();
    if (!resume) S.paper.letters = refreshCommissions();
    S.hints = 3;
    saveGame();
    renderLetters();
    $("backdrop").innerHTML = Art.drawBackdrop("xMaxYMax");
    setClock();
    renderTop();
    renderStash();
    showPaper(nextCustomer);
  }

  function gameOver(won, summary) {
    const best = store.get("appraiser.best", 0);
    const score = Math.max(0, Math.round(S.cash));
    const isBest = won && score > best;
    if (isBest) store.set("appraiser.best", score);
    store.set("appraiser.save", null);
    renderTop();
    const owned = Object.keys(S.tools).length - 3 + Object.keys(S.guides).length - 2 + Object.keys(S.upgrades).length;
    if (S.endless) store.set("appraiser.bestDay", Math.max(store.get("appraiser.bestDay", 0), S.day - 1));
    showModal(summary + (won
      ? `<h2 style="margin-top:16px">🏆 Ten days in the trade</h2><p>You made it through all ${DAYS} days with <b>${money(score)}</b> in the till.</p>`
      : S.endless
      ? `<h2 style="margin-top:16px">📦 The endless run is over</h2><p>You kept the shop open until day ${S.day}. Your longest run: ${store.get("appraiser.bestDay", 0)} days.</p>`
      : `<h2 style="margin-top:16px">📦 Shop closed</h2><p>You couldn't make rent on day ${S.day}. The landlord changes the locks.</p>`)
      + `<p>Your shop finished as a <b>${RANKS[rankIndex()].name}</b> (${S.rep}★).</p><p class="muted">Items bought: ${S.stats.bought} · sold to buyers: ${S.stats.sold} · tools, guides and upgrades bought: ${owned}</p>
      <p class="muted">${isBest ? "🎉 New personal best!" : `Personal best: ${money(best)}`}</p>
      ${ledgerHTML()}
      <div class="btnrow">${won ? `<button id="mEndless">Keep the shop open (endless)</button>` : ""}<button class="primary" id="mAgain">Play again</button></div>`);
    $("mAgain").onclick = () => { hideModal(); start(); };
    if (won) $("mEndless").onclick = () => { S.endless = true; toast("Endless mode: the rent keeps rising 15% a day. How long can you last?", 4000); shop("tools"); };
  }

  function intro() {
    const best = store.get("appraiser.best", 0);
    const saved = store.get("appraiser.save", null);
    const watch = { id: "titlewatch", catKey: "watch", variant: 0, seed: 0.62, palette: Art.palette((colors) => colors[0]) };
    showModal(`<header class="shop-sign"><div><h2>Appraiser’s Desk</h2>
      <p>A loupe, ${money(800)} and ten days to make rent. What’s the piece in front of you really worth?</p></div>
      <div class="sign-watch" aria-hidden="true">${Art.drawItem(watch, { thumb: true })}</div></header>
      <details class="title-help"><summary>How to play the campaign</summary><ul class="howto">
        <li><b>Hand tools are free.</b> 🔎 Sweep the <b>loupe</b> over the item to find and read its tiny maker's mark. ⚖️ Drag the item onto the <b>scale</b>. 📖 Check both against the <b>catalog</b>.</li>
        <li><b>Spot forgeries.</b> Fake marks differ by a letter (<i>l</i> for <i>I</i>, <i>0</i> for <i>O</i>, a missing accent), and fakes weigh too much or too little.</li>
        <li><b>Lab tools</b> from the supplier use up a lab test: shine the 🔦 UV lamp to find repairs, drop 🧪 acid on metal, sample with the ⏳ dating kit, or sweep the 🦴 X-ray to look inside.</li>
        <li><b>Point out what you find.</b> Repairs, wear and reproductions drive the price down. Call out a fake and it drops to scrap, but a wrong accusation insults the seller.</li>
        <li><b>Sell</b> to buyers or at the evening auction, and fill <b>commission letters</b> from collectors. Good business earns reputation, and a better rank brings more and better customers.</li>
      </ul></details>
      ${best ? `<p class="muted">Personal best: ${money(best)}</p>` : ""}
      ${Object.keys(ledger()).length ? ledgerHTML() : ""}
      <div class="btnrow"><button id="mPractice">Try a practice auction</button>${saved ? `<button id="mNew">New game</button><button class="primary" id="mCont">Continue: day ${saved.day}, ${money(saved.cash)}</button>` : `<button class="primary" id="mStart">Open the shop</button>`}</div>
      <div class="museum-invite"><div><b>The museum case</b><p>Three pieces, two impostors. A new mystery every day.</p></div>
      <button id="mMuseum">Inspect today’s case</button></div>`);
    $("mMuseum").onclick = () => window.Museum.open({ cats: CATS, store, fmtWeight, showModal, back: intro, sfx, esc });
    $("mPractice").onclick = () => {
      const sample = makeItem("watch", "heir", { makerIndex: 1, genuine: true });
      sample.knowsMaker = true;
      sample.paid = 450;
      callAuctionLot(sample, { label: "Practice · Lot 1 of 1", cash: 100, rent: 150,
        finalNight: false, nextLabel: "Back to title" }, () => { intro(); $("mPractice").focus(); });
    };
    const begin = () => { hideModal(); if (!store.get("appraiser.tutDone", false)) S.tut = 0; startDay(1); };
    if (saved) {
      $("mNew").onclick = () => { store.set("appraiser.save", null); begin(); };
      $("mCont").onclick = () => { if (loadGame()) { hideModal(); renderTop(); renderStash(); renderTools(); startDay(S.day, true); } else begin(); };
    } else $("mStart").onclick = begin;
  }

  function start() {
    newGame();
    $("backdrop").innerHTML = Art.drawBackdrop("xMaxYMax");
    $("counter").innerHTML = Art.drawCounter();
    $("person").innerHTML = "";
    $("person").classList.add("out");
    $("speech").textContent = "Welcome! The shop opens soon…";
    $("itemBase").innerHTML = "";
    lastPersonKey = ""; lastBenchKey = "";
    clearInterval(tutTimer); tutTimer = null; $("coach").classList.add("hidden");
    resetScale();
    renderTop();
    renderStash();
    renderTools();
    renderNotes([{ cls: "", html: "What you learn about each item goes here." }]);
    intro();
  }

  // ================= wiring =================
  $("scaleArt").innerHTML = Art.drawScale();
  $("benchMain").addEventListener("pointermove", onBenchMove);
  $("benchMain").addEventListener("pointerdown", onBenchMove);
  $("benchMain").addEventListener("pointerleave", onBenchLeave);
  $("itemBox").addEventListener("pointerdown", onItemDown);
  $("itemBox").addEventListener("pointermove", onItemMove);
  $("itemBox").addEventListener("pointerup", onItemUp);
  $("itemBox").addEventListener("pointercancel", onItemUp);
  $("scale").addEventListener("click", () => { if (sellerItem() && !ui.drag) weigh(); });
  setInterval(() => { if (ui.tool === "loupe" && ui.lastP && sellerItem()) checkLoupe(sellerItem(), ui.lastP); }, 120);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && ui.tool) { setTool(null); return; }
    if (e.target.tagName === "INPUT" || !$("modal").classList.contains("hidden")) return;
    const id = Object.keys(TOOLS)[Number(e.key) - 1];
    if (!id) return;
    const btn = document.querySelector(`[data-tool="${id}"]`);
    if (btn && !btn.disabled) btn.click();
  });

  function primary() {
    const c = S.customer;
    if (!c || S.busy) return;
    const v = Math.round(Number($("offer").value));
    if (!Number.isFinite(v) || v <= 0) { toast("Enter an amount first."); return; }
    if (c.kind === "seller") sellerOffer(v); else buyerCounter(v);
  }
  $("bOffer").onclick = primary;
  $("offer").addEventListener("keydown", (e) => { if (e.key === "Enter") primary(); });
  $("offer").addEventListener("input", syncOfferLabel);
  $("sMinus").onclick = () => nudge(-1);
  $("sPlus").onclick = () => nudge(1);
  $("hintBtn").onclick = hint;
  $("bAccept").onclick = () => {
    const c = S.customer;
    if (!c || S.busy) return;
    if (c.kind === "seller") return buy(c.ask);
    const it = S.stash.find((i) => i.id === c.selected);
    if (it && buyerQuote(c, it).max) sell(it, buyerQuote(c, it).offer);
  };
  $("bPass").onclick = () => {
    if (!S.customer || S.busy) return;
    leave(S.customer.kind === "seller" ? pick(["Suit yourself.", "Your loss!", "Fine, fine. Good day."]) : pick(["Maybe next time, then.", "Shame. Good day!"]));
  };
  $("paperBtn").onclick = () => { if (S.paper && $("modal").classList.contains("hidden")) showPaper(null); };
  const syncSound = () => {
    $("soundBtn").textContent = muted ? "🔇" : "🔊";
    $("musicBtn").classList.toggle("off", !music.on || muted);
  };
  $("soundBtn").onclick = () => { muted = !muted; store.set("appraiser.muted", muted); if (muted) stopMusic(); else startMusic(); syncSound(); };
  $("musicBtn").onclick = () => { music.on = !music.on; store.set("appraiser.music", music.on); if (music.on) startMusic(); else stopMusic(); syncSound(); };
  document.addEventListener("pointerdown", () => { if (music.on && !music.timer) startMusic(); }, { once: true });
  syncSound();

  start();
})();
