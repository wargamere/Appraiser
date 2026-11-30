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

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  };

  // ================= sound =================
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
    gavel: () => beep(140, 0.12, "square", 0.06),
    find: () => { [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => beep(f, 0.09, "triangle"), i * 80)); },
  };

  // ================= content =================
  // Makers run from most to least prestigious. The top two can be forged.
  const CATS = {
    ring: {
      label: "Gem ring", icon: "💍", metal: true, metalKind: "gold", markSpot: [150, 210],
      makers: [
        { name: "Lavergne", mark: "LAVERGNE PARIS 18K", base: 3600 },
        { name: "Orsini", mark: "ORSINI 14K", base: 900 },
        { name: "Sterling", mark: "STERLING 925", base: 85 },
      ],
    },
    coin: {
      label: "Old coin", icon: "🪙", metal: true, metalKind: "gold", markSpot: [150, 232],
      makers: [
        { name: "Imperial Mint", mark: "IMPERIAL MINT · ONE SOVEREIGN", base: 1900 },
        { name: "Royal Crown Mint", mark: "ROYAL CROWN · FIVE SHILLINGS", base: 620 },
        { name: "Common issue", mark: "ONE PENNY", base: 18 },
      ],
    },
    vase: {
      label: "Porcelain vase", icon: "🏺", metal: false, markSpot: [150, 262],
      makers: [
        { name: "Kiyomori Kiln", mark: "KIYOMORI KILN · EST. 1781", base: 3400 },
        { name: "Delmont Pottery", mark: "DELMONT · HAND PAINTED", base: 850 },
        { name: "Rowe Ceramics", mark: "ROWE CERAMICS", base: 160 },
        { name: "Unmarked", mark: "(no maker's mark)", base: 40 },
      ],
    },
    teapot: {
      label: "Silver teapot", icon: "🫖", metal: true, metalKind: "silver", markSpot: [150, 238],
      makers: [
        { name: "Ashcombe", mark: "ASHCOMBE · STERLING · LION", base: 1900 },
        { name: "Blythe & Rowe", mark: "BLYTHE & ROWE · SHEFFIELD", base: 460 },
        { name: "Unmarked plate", mark: "(no maker's mark)", base: 30 },
      ],
    },
    watch: {
      label: "Pocket watch", icon: "⌚", metal: true, metalKind: "gold", markSpot: [150, 190],
      makers: [
        { name: "Brevik", mark: "BREVIK ✦ GENÈVE", base: 4200 },
        { name: "Hartwell & Sons", mark: "HARTWELL & SONS · LONDON", base: 1300 },
        { name: "Calloway", mark: "CALLOWAY WATCH CO.", base: 320 },
        { name: "Unbranded", mark: "(no maker's mark)", base: 60 },
      ],
    },
    painting: {
      label: "Oil painting", icon: "🖼️", metal: false, markSpot: [222, 212],
      makers: [
        { name: "A. Verhoeven", mark: "A. Verhoeven", base: 7800 },
        { name: "M. Castellane", mark: "M. Castellane", base: 2400 },
        { name: "J. Pike", mark: "J. Pike", base: 300 },
        { name: "Unknown artist", mark: "(unsigned)", base: 70 },
      ],
    },
    book: {
      label: "Antique book", icon: "📕", metal: false, markSpot: [96, 238],
      makers: [
        { name: "Hollis & Grey", mark: "HOLLIS & GREY · FIRST EDITION", base: 2300 },
        { name: "Penwright Press", mark: "PENWRIGHT PRESS", base: 420 },
        { name: "Book club edition", mark: "BOOK CLUB EDITION", base: 22 },
      ],
    },
    camera: {
      label: "Film camera", icon: "📷", metal: false, markSpot: [100, 98],
      makers: [
        { name: "Zeissler", mark: "ZEISSLER OPTIK · JENA", base: 2600 },
        { name: "Kodiak", mark: "KODIAK CAMERA CO.", base: 500 },
        { name: "Brownline", mark: "BROWNLINE SNAPPY", base: 60 },
      ],
    },
    violin: {
      label: "Violin", icon: "🎻", metal: false, markSpot: [170, 176],
      makers: [
        { name: "P. Guarnelli", mark: "Pietro Guarnelli · Cremona", base: 9000 },
        { name: "J.T. Marsh", mark: "J.T. MARSH · BRISTOL", base: 1800 },
        { name: "Student model", mark: "STUDENT MODEL 4/4", base: 120 },
      ],
    },
    musicbox: {
      label: "Music box", icon: "🎶", metal: false, markSpot: [150, 198],
      makers: [
        { name: "Montclair Frères", mark: "MONTCLAIR FRÈRES · STE-CROIX", base: 2700 },
        { name: "Albrecht Werke", mark: "ALBRECHT WERKE", base: 650 },
        { name: "Souvenir box", mark: "SOUVENIR", base: 35 },
      ],
    },
    sabre: {
      label: "Cavalry sabre", icon: "⚔️", metal: true, metalKind: "steel", markSpot: [122, 196],
      makers: [
        { name: "Kastell", mark: "KASTELL · SOLINGHEIM", base: 2800 },
        { name: "Fenwick Arms", mark: "FENWICK ARMS · PATTERN 1896", base: 700 },
        { name: "Theatre prop", mark: "(no maker's mark)", base: 40 },
      ],
    },
    globe: {
      label: "Desk globe", icon: "🌐", metal: false, markSpot: [150, 258],
      makers: [
        { name: "Halvard & Vane", mark: "HALVARD & VANE · CARTOGRAPHERS", base: 3200 },
        { name: "Pelling Maps", mark: "PELLING MAPS LTD.", base: 600 },
        { name: "Schoolroom globe", mark: "SCHOOL SUPPLY CO.", base: 50 },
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

  const TOOLS = {
    loupe: { icon: "🔎", name: "Loupe", desc: "Maker's mark & engravings", cost: 0 },
    catalog: { icon: "📖", name: "Catalog", desc: "Genuine mark & price range", cost: 0 },
    uv: { icon: "🔦", name: "UV lamp", desc: "Condition & hidden repairs", cost: 450 },
    acid: { icon: "🧪", name: "Acid test kit", desc: "Metal purity: exposes plated fakes", cost: 650 },
    dating: { icon: "⏳", name: "Dating kit", desc: "True age: exposes reproductions", cost: 800 },
    xray: { icon: "🦴", name: "X-ray scanner", desc: "Inner build & hidden contents", cost: 1200 },
  };

  const UPGRADES = [
    { id: "hotsheet", name: "Police hot-sheet", desc: "The paper lists full details of stolen goods, and your loupe flags matches.", cost: 300 },
    { id: "display", name: "Display cabinet", desc: "Stash holds 8 items instead of 4.", cost: 500 },
    { id: "time1", name: "Steady hands", desc: "+1 inspection action per customer.", cost: 600 },
    { id: "tongue", name: "Silver tongue", desc: "Sellers accept ~8% less, buyers pay ~8% more, +1 patience all round.", cost: 800 },
    { id: "loupe10", name: "Jeweler's loupe 10×", desc: "The loupe flags marks that look forged.", cost: 900 },
    { id: "contacts", name: "Auction contacts", desc: "Better bidders: +12% on auction prices.", cost: 1000 },
    { id: "time2", name: "Workshop assistant", desc: "Another +1 inspection action per customer.", cost: 1500, needs: "time1" },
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
  const FACES = ["👵", "👴", "🧔", "👩‍🦰", "🧑‍🦳", "👨‍🦲", "👩", "🧑", "🧕", "👱‍♀️", "🧑‍🎨", "🤠"];
  const BUYER_FACES = ["🧐", "🤵", "💁", "🧑‍💼", "👒", "🎩"];
  const STREETS = ["Elm Street", "Larkspur Lane", "Harbor Road", "Old Mill Row", "Kingsgate", "Willow Crescent"];
  const LETTERS = "ABCDEFGHJKLMNPRSTW";
  const initials = () => `${pick(LETTERS)}.${pick(LETTERS)}.`;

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
  const PER_DAY = 6;
  const AUCTION_FEE = 0.1;
  const STOLEN_FINE = 200;

  const TIPS = [
    "Forgers slip on single letters. Compare marks with the catalog character by character.",
    "Fast talkers carry the most fakes and reproductions. Attic clearers carry the bargains.",
    "Buyers usually pay more than the auction house, but they might spot your fakes.",
    "An unknown maker? Read the mark with the loupe, then look it up in the catalog.",
    "The X-ray scanner sometimes finds things hidden inside furniture, books and instruments.",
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
      tools: { loupe: true, catalog: true },
      guides: { jewelry: true, silver: true },
      upgrades: {}, notebook: {},
      stash: [], customer: null, uvOn: false, paper: null, busy: false,
      stats: { bought: 0, sold: 0 },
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
    if (it.treasure && it.found.xray) v += it.treasure.value;
    return v;
  }
  const market = (catKey) => (S.paper && S.paper.market[catKey]) || 1;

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
      stolen = { catKey, makerIndex: randi(0, 1), engraving: `To ${initials()}`, street: pick(STREETS), arrives: chance(0.7) ? randi(0, PER_DAY - 1) : -1 };
    }
    return { market: m, stolen, newCats, tip: pick(TIPS) };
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
      ? `<p class="news-new">🆕 Word is spreading! Owners of <b>${p.newCats.map((k) => CATS[k].label.toLowerCase() + "s").join("</b> and <b>")}</b> will start visiting your shop.${p.newCats.some((k) => !S.guides[guideFor(k)]) ? " A matching guide at the supplier helps you value them." : ""}</p>`
      : "";
    showModal(`<div class="paper"><div class="masthead">The Daily Gavel</div><div class="dateline">Day ${S.day} of ${DAYS} · Rent tonight ${money(RENT[S.day - 1])}</div>
      ${arrivals}
      <h4>Market watch</h4>${mk}
      <h4>Police blotter</h4>${crime}
      <h4>Dealer's tip</h4><p>${esc(p.tip)}</p></div>
      <div class="btnrow"><button class="primary" id="mPaper">${onClose ? "Open the shop" : "Close"}</button></div>`);
    $("mPaper").onclick = () => { hideModal(); if (onClose) onClose(); };
  }

  // ================= customers =================
  function weightedType() {
    let r = Math.random();
    for (const [k, t] of Object.entries(TYPES)) { r -= t.w; if (r < 0) return k; }
    return "heir";
  }

  function makeItem(catKey, type, opts = {}) {
    const cat = CATS[catKey], T = TYPES[type];
    let mi;
    if (opts.makerIndex != null) mi = opts.makerIndex;
    else {
      const w = type === "shark" ? [0.45, 0.35, 0.15, 0.05] : [0.15, 0.28, 0.35, 0.22];
      let r = Math.random(); mi = 0;
      for (; mi < cat.makers.length - 1; mi++) { r -= w[mi]; if (r < 0) break; }
    }
    const maker = cat.makers[mi];
    const fake = !opts.genuine && mi <= 1 && chance(T.fake);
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
      palette: makePalette(), seed: Math.random(),
      found: {}, paid: 0,
      buyerNotices: chance(0.6),
    };
    it.mark = fake ? forgeMark(maker.mark) : maker.mark;
    it.fakeValue = claimedValue(it) * rand(0.02, 0.06);
    it.restorePatches = it.restored ? Array.from({ length: randi(1, 3) }, () => ({ x: rand(100, 200), y: rand(100, 200), r: rand(14, 26) })) : [];
    it.scratches = Array.from({ length: Math.round((1 - cond) * 14) }, () => {
      const x = rand(90, 210), y = rand(80, 220), a = rand(0, Math.PI), l = rand(10, 34);
      return [x, y, x + Math.cos(a) * l, y + Math.sin(a) * l];
    });
    return it;
  }

  function makeSeller() {
    const p = S.paper;
    const stolenNow = p.stolen && p.stolen.arrives === S.cust;
    const type = stolenNow ? "nervous" : weightedType();
    const T = TYPES[type];
    const it = stolenNow
      ? makeItem(p.stolen.catKey, type, { makerIndex: p.stolen.makerIndex, engraving: p.stolen.engraving, stolen: true, genuine: true })
      : makeItem(pick(availableCats(S.day)), type);
    it.knowsMaker = type === "shark" || (type === "heir" ? chance(0.85) : chance(0.3));
    const lowTier = it.makerIndex === it.cat.makers.length - 1;
    const label = it.cat.label.toLowerCase();
    let claim;
    if (!it.knowsMaker) claim = `${it.claimedEra.name} maybe? That's all I know.`;
    else if (lowTier) claim = `${label} from the ${it.claimedEra.name}.`;
    else claim = `${it.maker.name} ${label}, ${it.claimedEra.name}.`;

    const tongue = has("tongue") ? 0.92 : 1;
    const believed = it.knowsMaker && type !== "nervous" ? claimedValue(it) : claimedValue(it) * rand(0.25, 0.6);
    const ask = round10(believed * rand(...T.askMul));
    return {
      kind: "seller", type, T,
      name: `${pick(FIRST)} ${pick(LAST)}`, face: type === "nervous" ? pick(["🫣", "😬", "🧢", "🕶️"]) : pick(FACES),
      speech: pick(T.lines).replace("{claim}", claim),
      patience: T.patience + (has("tongue") ? 1 : 0),
      ask, min: round10(ask * rand(...T.minMul) * tongue), lastOffer: 0,
      item: it, time: maxTime(),
    };
  }

  function makeBuyer() {
    const stashCats = [...new Set(S.stash.map((i) => i.catKey))];
    const r = Math.random();
    let want = null;
    if (r < 0.65 && stashCats.length) want = pick(stashCats);
    else if (r < 0.85) want = pick(availableCats(S.day));
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    const speech = want
      ? pick([`I collect ${CATS[want].label.toLowerCase()}s. Got anything good?`, `Looking for a nice ${CATS[want].label.toLowerCase()}. What do you have?`, `My partner's birthday is coming. Any ${CATS[want].label.toLowerCase()}s?`])
      : pick(["I'm furnishing a new place. Show me your best piece!", "Just browsing… anything special today?"]);
    return {
      kind: "buyer", name, face: pick(BUYER_FACES), want, speech,
      patience: 3 + (has("tongue") ? 1 : 0), quotes: {}, selected: null,
    };
  }

  function buyerQuote(c, it) {
    if (c.quotes[it.id]) return c.quotes[it.id];
    const tongue = has("tongue") ? 1.08 : 1;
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

  // ================= art =================
  function makePalette() {
    return {
      metal: pick([["#d9b25b", "#9c7a2c"], ["#c9ccd1", "#8a8f98"], ["#c98b5b", "#8b5a35"]]),
      silver: pick([["#d7dbe0", "#8d949e"], ["#e4e1d8", "#9a958a"]]),
      glaze: pick([["#3d6fb5", "#e8eef7"], ["#2f8a6d", "#f1efe4"], ["#b2453a", "#f3e9d8"], ["#6d4aa8", "#efe8f5"]]),
      gem: pick(["#d0263c", "#1f8fd6", "#22a35c", "#f2f2f2", "#7b3fbf"]),
      cover: pick(["#6b1f24", "#1f3b5a", "#2b4a2b", "#4a3424", "#2a2a2a"]),
      sky: pick([["#f4c58a", "#c96f4a"], ["#9cc3e6", "#4d7fb0"], ["#cfd8c4", "#7a9a6b"], ["#e8b3a8", "#7d4f6d"]]),
      hill: pick(["#4c6b3a", "#5b4a33", "#3c5a5a", "#6b5a3a"]),
      wood: pick([["#a0522d", "#6b3418"], ["#8b4513", "#5a2d0c"], ["#b5651d", "#7a4010"], ["#7a3e1d", "#4a220d"]]),
      sea: pick([["#cdbb8c", "#a28d5a"], ["#8fb8c9", "#5f8ea3"], ["#d8c9a0", "#b3a06c"]]),
      leather: pick(["#1f1f1f", "#3a2a1f", "#2b2f3a"]),
    };
  }

  function drawArt(it) {
    const p = it.palette, s = it.seed;
    switch (it.catKey) {
      case "watch":
        return `
          <path d="M150 52 a14 14 0 1 1 0.1 0" fill="none" stroke="${p.metal[0]}" stroke-width="7"/>
          <rect x="140" y="62" width="20" height="18" rx="4" fill="${p.metal[1]}"/>
          <circle cx="150" cy="160" r="86" fill="${p.metal[0]}" stroke="${p.metal[1]}" stroke-width="6"/>
          <circle cx="150" cy="160" r="70" fill="#fbf6ea" stroke="${p.metal[1]}" stroke-width="2"/>
          ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; const r1 = i % 3 ? 62 : 56; return `<line x1="${150 + Math.cos(a) * r1}" y1="${160 + Math.sin(a) * r1}" x2="${150 + Math.cos(a) * 67}" y2="${160 + Math.sin(a) * 67}" stroke="#333" stroke-width="${i % 3 ? 1.5 : 3}"/>`; }).join("")}
          <line x1="150" y1="160" x2="${150 + 35 * Math.cos(s * 6.28)}" y2="${160 + 35 * Math.sin(s * 6.28)}" stroke="#222" stroke-width="4" stroke-linecap="round"/>
          <line x1="150" y1="160" x2="${150 + 52 * Math.cos(s * 40)}" y2="${160 + 52 * Math.sin(s * 40)}" stroke="#222" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="150" cy="160" r="4" fill="#222"/>
          <rect x="128" y="186" width="44" height="8" rx="2" fill="#e9e0cc"/>`;
      case "vase":
        return `
          <path d="M120 50 h60 v14 q-4 10 -6 24 q44 40 40 100 q-4 58 -42 78 h-44 q-38 -20 -42 -78 q-4 -60 40 -100 q-2 -14 -6 -24 z" fill="${p.glaze[1]}" stroke="#00000033" stroke-width="2"/>
          <path d="M94 150 q56 18 112 0" stroke="${p.glaze[0]}" stroke-width="10" fill="none"/>
          <path d="M96 190 q54 18 108 0" stroke="${p.glaze[0]}" stroke-width="4" fill="none"/>
          ${Array.from({ length: 5 }, (_, i) => `<circle cx="${110 + i * 20}" cy="${172 + (i % 2) * 4}" r="5" fill="${p.glaze[0]}"/>`).join("")}
          <path d="M128 112 q22 -14 44 0 q-22 24 -44 0z" fill="${p.glaze[0]}" opacity=".8"/>
          <ellipse cx="150" cy="56" rx="30" ry="6" fill="#00000022"/>
          <rect x="128" y="258" width="44" height="8" rx="2" fill="#00000022"/>`;
      case "painting":
        return `
          <rect x="52" y="62" width="196" height="176" fill="#8a6a2e" stroke="#5c4519" stroke-width="4"/>
          <rect x="66" y="76" width="168" height="148" fill="url(#sky${it.id})"/>
          <circle cx="${110 + s * 80}" cy="118" r="16" fill="#fff4c9" opacity=".85"/>
          <path d="M66 190 q40 -40 84 -10 q40 -34 84 0 v44 h-168z" fill="${p.hill}"/>
          <path d="M66 205 q60 -20 168 4 v15 h-168z" fill="#00000033"/>
          <path d="M${90 + s * 60} 192 v-24 m-8 8 l8 -8 8 8" stroke="#2a2a1a" stroke-width="3" fill="none"/>`;
      case "coin":
        return `
          <circle cx="150" cy="150" r="96" fill="${p.metal[0]}" stroke="${p.metal[1]}" stroke-width="8"/>
          <circle cx="150" cy="150" r="80" fill="none" stroke="${p.metal[1]}" stroke-width="2" stroke-dasharray="3 4"/>
          <path d="M128 182 q-4 -46 18 -70 q22 -14 34 4 q6 10 0 18 l8 10 -10 4 q4 14 -8 22 q-10 8 -14 18z" fill="${p.metal[1]}" opacity=".75"/>
          <rect x="120" y="226" width="60" height="10" rx="2" fill="${p.metal[1]}" opacity=".5"/>`;
      case "ring":
        return `
          <ellipse cx="150" cy="180" rx="78" ry="62" fill="none" stroke="${p.metal[0]}" stroke-width="16"/>
          <ellipse cx="150" cy="180" rx="78" ry="62" fill="none" stroke="${p.metal[1]}" stroke-width="2"/>
          <path d="M126 124 l24 -16 24 16 -8 14 h-32z" fill="${p.metal[1]}"/>
          <path d="M150 64 l30 26 -30 34 -30 -34z" fill="${p.gem}" stroke="#ffffff88" stroke-width="2"/>
          <path d="M150 64 l-12 26 h24z M120 90 h60" stroke="#ffffffaa" stroke-width="1.5" fill="none"/>
          <rect x="128" y="206" width="44" height="7" rx="2" fill="${p.metal[1]}" opacity=".6"/>`;
      case "book":
        return `
          <rect x="78" y="58" width="150" height="196" rx="4" fill="${p.cover}" stroke="#00000055" stroke-width="3"/>
          <rect x="70" y="58" width="22" height="196" rx="3" fill="${p.cover}" stroke="#00000066" stroke-width="2"/>
          <rect x="70" y="58" width="22" height="196" rx="3" fill="#00000033"/>
          <rect x="74" y="80" width="14" height="4" fill="#d9b25b"/><rect x="74" y="226" width="14" height="4" fill="#d9b25b"/>
          <rect x="108" y="92" width="96" height="58" fill="none" stroke="#d9b25b" stroke-width="2"/>
          <rect x="120" y="108" width="72" height="6" fill="#d9b25b"/><rect x="128" y="124" width="56" height="4" fill="#d9b25b"/>
          <path d="M228 64 v186" stroke="#efe6d0" stroke-width="5"/>
          <rect x="84" y="234" width="24" height="10" fill="#00000033"/>`;
      case "camera":
        return `
          <rect x="125" y="66" width="50" height="26" rx="4" fill="${p.silver[1]}"/>
          <rect x="60" y="84" width="180" height="28" rx="8" fill="${p.silver[0]}" stroke="${p.silver[1]}" stroke-width="2"/>
          <rect x="60" y="104" width="180" height="110" rx="8" fill="${p.leather}"/>
          ${Array.from({ length: 9 }, (_, i) => `<line x1="64" y1="${112 + i * 11}" x2="236" y2="${112 + i * 11}" stroke="#ffffff10" stroke-width="3"/>`).join("")}
          <circle cx="212" cy="78" r="7" fill="${p.silver[1]}"/>
          <circle cx="150" cy="160" r="50" fill="${p.silver[0]}" stroke="${p.silver[1]}" stroke-width="3"/>
          <circle cx="150" cy="160" r="38" fill="#141414"/>
          <circle cx="150" cy="160" r="24" fill="#22344f"/>
          <circle cx="140" cy="150" r="7" fill="#ffffff55"/>
          <rect x="80" y="92" width="40" height="11" rx="2" fill="${p.silver[1]}" opacity=".6"/>`;
      case "violin":
        return `
          <rect x="146" y="36" width="8" height="96" fill="#1e140c"/>
          <circle cx="150" cy="36" r="9" fill="${p.wood[1]}"/><circle cx="150" cy="36" r="4" fill="${p.wood[0]}"/>
          <path d="M150 112 C112 104 96 132 114 154 C96 170 88 222 150 246 C212 222 204 170 186 154 C204 132 188 104 150 112 Z" fill="${p.wood[0]}" stroke="${p.wood[1]}" stroke-width="4"/>
          <path d="M150 112 C125 108 112 130 126 150" fill="none" stroke="#ffffff22" stroke-width="6"/>
          <path d="M128 162 q-6 14 4 30 M172 162 q6 14 -4 30" stroke="#1a0f08" stroke-width="4" fill="none" stroke-linecap="round"/>
          <rect x="144" y="132" width="12" height="70" fill="#1e140c"/>
          <rect x="132" y="198" width="36" height="5" fill="#e9d8b0"/>
          <path d="M142 214 h16 l-3 26 h-10z" fill="#1e140c"/>
          ${[145, 148.5, 151.5, 155].map((x) => `<line x1="${x}" y1="40" x2="${x}" y2="216" stroke="#ddd" stroke-width=".8"/>`).join("")}`;
      case "musicbox":
        return `
          <path d="M70 130 L88 64 L248 64 L230 130 Z" fill="${p.wood[1]}" stroke="#00000055" stroke-width="2"/>
          <path d="M98 74 L232 74 L220 122 L84 122 Z" fill="#c9b9a0" opacity=".35"/>
          <rect x="64" y="128" width="172" height="104" rx="6" fill="${p.wood[0]}" stroke="${p.wood[1]}" stroke-width="3"/>
          <rect x="76" y="140" width="148" height="80" rx="4" fill="none" stroke="#e3b45a" stroke-width="2" stroke-dasharray="6 3"/>
          <path d="M150 150 l10 14 -10 14 -10 -14z" fill="#e3b45a"/>
          <rect x="124" y="190" width="52" height="16" rx="3" fill="#d9b25b" stroke="#9c7a2c"/>
          <line x1="236" y1="180" x2="258" y2="180" stroke="#9c7a2c" stroke-width="4"/>
          <path d="M258 180 v-18 h10" stroke="#9c7a2c" stroke-width="4" fill="none"/>
          <path d="M${120 + s * 60} 100 q4 -16 0 -20 M${126 + s * 60} 96 q6 -10 2 -18" stroke="#e3b45a" stroke-width="2" fill="none"/>`;
      case "teapot":
        return `
          <path d="M78 150 q-44 6 -32 50 q8 26 34 18" stroke="${p.silver[1]}" stroke-width="11" fill="none" stroke-linecap="round"/>
          <path d="M218 176 q34 -8 42 -58 l10 4 q-4 58 -46 74z" fill="${p.silver[0]}" stroke="${p.silver[1]}" stroke-width="2"/>
          <ellipse cx="150" cy="178" rx="76" ry="60" fill="${p.silver[0]}" stroke="${p.silver[1]}" stroke-width="3"/>
          <path d="M96 158 q20 -40 70 -36" stroke="#ffffff99" stroke-width="7" fill="none" stroke-linecap="round"/>
          <ellipse cx="150" cy="124" rx="42" ry="12" fill="${p.silver[1]}"/>
          <circle cx="150" cy="106" r="9" fill="${p.silver[0]}" stroke="${p.silver[1]}" stroke-width="2"/>
          <path d="M100 200 q50 22 100 0" stroke="${p.silver[1]}" stroke-width="2" fill="none"/>
          <ellipse cx="150" cy="238" rx="50" ry="9" fill="${p.silver[1]}"/>`;
      case "globe":
        return `
          <rect x="146" y="222" width="8" height="30" fill="${p.wood[1]}"/>
          <ellipse cx="150" cy="258" rx="54" ry="11" fill="${p.wood[0]}" stroke="${p.wood[1]}" stroke-width="3"/>
          <circle cx="150" cy="138" r="82" fill="${p.sea[0]}" stroke="${p.sea[1]}" stroke-width="2"/>
          <path d="M104 92 q22 -12 34 6 q4 20 -14 26 q-8 18 -26 6 q-12 -20 6 -38z" fill="${p.sea[1]}"/>
          <path d="M162 110 q30 -8 40 14 q8 26 -12 40 q-6 30 -26 20 q-10 -24 0 -40 q-14 -18 -2 -34z" fill="${p.sea[1]}"/>
          <path d="M110 176 q18 -6 24 10 q-6 18 -20 10z" fill="${p.sea[1]}"/>
          <ellipse cx="150" cy="138" rx="82" ry="26" fill="none" stroke="#00000022"/>
          <ellipse cx="150" cy="138" rx="34" ry="82" fill="none" stroke="#00000022"/>
          <path d="M66 138 a84 84 0 0 1 168 0" fill="none" stroke="#c9a14a" stroke-width="6" transform="rotate(-18 150 138)"/>`;
      case "sabre":
        return `
          <path d="M108 206 Q196 160 256 48 Q212 150 116 216 Z" fill="#dfe3e8" stroke="#8a8f98" stroke-width="2"/>
          <path d="M112 210 Q196 166 250 58" stroke="#ffffff" stroke-width="1.5" fill="none" opacity=".8"/>
          <path d="M92 198 q28 -10 30 20 q-24 22 -40 4" fill="none" stroke="${p.metal[0]}" stroke-width="6"/>
          <ellipse cx="106" cy="212" rx="18" ry="7" transform="rotate(-40 106 212)" fill="${p.metal[0]}" stroke="${p.metal[1]}" stroke-width="2"/>
          <line x1="98" y1="220" x2="62" y2="256" stroke="${p.leather}" stroke-width="13" stroke-linecap="round"/>
          ${[0, 1, 2, 3].map((i) => `<line x1="${92 - i * 8}" y1="${220 + i * 8}" x2="${100 - i * 8}" y2="${228 + i * 8}" stroke="${p.metal[0]}" stroke-width="2"/>`).join("")}
          <circle cx="58" cy="260" r="8" fill="${p.metal[0]}" stroke="${p.metal[1]}" stroke-width="2"/>`;
    }
    return "";
  }

  function drawItem(it) {
    const p = it.palette;
    const scratches = it.scratches.map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.2"/>`).join("");
    const uv = it.restorePatches.map((r) => `<circle class="uvspot" cx="${r.x}" cy="${r.y}" r="${r.r}" fill="#c6ff5e" filter="url(#glow)"/>`).join("");
    const [mx, my] = it.cat.markSpot;
    const xr = it.found.xray && it.treasure ? `<g><circle cx="150" cy="150" r="20" fill="none" stroke="#7ef0ff" stroke-width="3" stroke-dasharray="4 3"/><text x="150" y="157" text-anchor="middle" font-size="20">✨</text></g>` : "";
    const art = drawArt(it);
    return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(it.cat.label)}">
      <defs>
        <linearGradient id="sky${it.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient>
        <filter id="glow"><feGaussianBlur stdDeviation="5"/></filter>
        <filter id="white${it.id}"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
        <mask id="shape${it.id}"><g filter="url(#white${it.id})">${art}</g></mask>
        <filter id="uvf"><feColorMatrix type="matrix" values="0.08 0.08 0.08 0 0  0.03 0.03 0.03 0 0.01  0.25 0.25 0.25 0 0.12  0 0 0 1 0"/></filter>
      </defs>
      <ellipse cx="150" cy="275" rx="100" ry="12" fill="#00000055"/>
      <g class="item-art">${art}${scratches}</g>
      <g mask="url(#shape${it.id})">${uv}</g>${xr}
      <circle class="markring" cx="${mx}" cy="${my}" r="22" fill="none" stroke="#ffe28a" stroke-width="3" stroke-dasharray="5 4"/>
    </svg>`;
  }

  // ================= notes / knowledge =================
  const refKey = (it) => `${it.catKey}:${it.maker.name}`;
  const hasGuide = (catKey) => !!S.guides[guideFor(catKey)];
  const makerKnown = (it) => it.knowsMaker || it.found.loupe;

  function itemNotes(it, { forSale = false } = {}) {
    const out = [];
    const wear = it.scratches.length;
    if (!forSale) out.push({ cls: "", html: `<b>First look:</b> ${wear > 8 ? "Heavily worn." : wear > 3 ? "Some visible wear." : "Looks clean."}` });
    if (it.found.loupe) {
      out.push({ cls: "", html: `<b>Mark reads:</b><br><span class="mark">${esc(it.mark)}</span>${it.engraving ? `<br><b>Engraved:</b> <i>“${esc(it.engraving)}”</i>` : ""}` });
      if (has("loupe10") && it.fake) out.push({ cls: "bad", html: "⚠️ The 10× loupe shows uneven engraving. This mark looks <b>forged</b>." });
      else if (has("loupe10") && it.makerIndex <= 1) out.push({ cls: "good", html: "✔️ The engraving is crisp and consistent." });
      const st = S.paper && S.paper.stolen;
      if (has("hotsheet") && st && it.engraving === st.engraving && it.catKey === st.catKey) out.push({ cls: "bad", html: "🚨 <b>Matches the police hot-sheet!</b> This item is stolen." });
    }
    if (it.found.uv) out.push({ cls: it.restored ? "bad" : "good", html: `<b>Condition:</b> ${grade(it.cond)}<br>${it.restored ? "⚠️ Glowing patches under UV mean it's been <b>restored</b>. Collectors pay less." : "No restoration under UV."}` });
    if (it.found.acid) {
      const kind = it.cat.metalKind;
      const ok = { gold: "Solid gold. It passes the acid test.", silver: "Solid sterling silver. It passes.", steel: "Period carbon steel with a fold pattern. Passes." }[kind];
      const lowOk = { gold: "Base alloy, as expected for this piece.", silver: "Silver plate over copper, as expected.", steel: "Modern stamped steel, as expected." }[kind];
      if (it.fake) out.push({ cls: "bad", html: "🧪 <b>Plated base metal!</b> The acid eats straight through. This is a <b>fake</b>." });
      else out.push({ cls: "good", html: `🧪 ${it.makerIndex <= 1 ? ok : lowOk}` });
    }
    if (it.found.dating) {
      out.push(it.repro
        ? { cls: "bad", html: `⏳ Materials date to the <b>${it.trueEra.name}</b>, not the ${it.claimedEra.name}. It's a <b>reproduction</b>.` }
        : { cls: "good", html: `⏳ Materials date to the ${it.trueEra.name}, as claimed.` });
    }
    if (it.found.xray) {
      if (it.fake) out.push({ cls: "bad", html: "🦴 <b>Modern staples and glue inside.</b> The build is all wrong. This is a <b>fake</b>." });
      else out.push({ cls: "good", html: "🦴 The internal construction is consistent with the period." });
      if (it.treasure) out.push({ cls: "good", html: `✨ <b>Hidden inside:</b> ${esc(it.treasure.name)} (worth about ${money(it.treasure.value)})!` });
    }
    const key = refKey(it);
    if ((it.found.catalog || S.notebook[key]) && makerKnown(it) && hasGuide(it.catKey)) {
      const em = it.claimedEra.mult;
      const lo = round10(it.maker.base * em * 0.48), hi = round10(it.maker.base * em);
      const note = S.notebook[key] && !it.found.catalog ? " <small>(from your notebook)</small>" : "";
      out.push({ cls: "", html: `<b>Catalog: ${esc(it.maker.name)}, ${it.claimedEra.name}</b>${note}<br>Genuine mark:<br><span class="mark">${esc(it.maker.mark)}</span><br>Value if genuine: <b>${money(lo)} – ${money(hi)}</b> <small>(poor → mint)</small>` });
    }
    if (forSale && !out.length) out.push({ cls: "", html: "You never inspected this one closely." });
    const m = market(it.catKey);
    if (m !== 1) out.push({ cls: m > 1 ? "good" : "bad", html: `📰 ${esc(it.cat.label)}s are ${m > 1 ? "hot" : "cold"} today (×${m.toFixed(2)}).` });
    return out;
  }

  function knownFlags(it) {
    const f = [];
    if ((it.found.acid || it.found.xray) && it.fake) f.push("❌ fake");
    else if (has("loupe10") && it.found.loupe && it.fake) f.push("⚠️ forged?");
    if (it.found.uv && it.restored) f.push("🛠 restored");
    if (it.found.dating && it.repro) f.push("⏳ repro");
    if (it.found.xray && it.treasure) f.push("✨ treasure");
    return f;
  }

  // ================= tool use =================
  function toolState(id) {
    const c = S.customer;
    if (!S.tools[id]) return { ok: false, why: `🔒 Supplier: ${money(TOOLS[id].cost)}` };
    if (!c || c.kind !== "seller") return { ok: false, why: TOOLS[id].desc };
    const it = c.item;
    if (it.found[id]) return { ok: false, why: "Done" };
    if (id === "acid" && !it.cat.metal) return { ok: false, why: "Metal items only" };
    if (id === "xray" && it.cat.metal) return { ok: false, why: "Non-metal items only" };
    if (id === "catalog") {
      if (!hasGuide(it.catKey)) return { ok: false, why: `Needs the “${GUIDES[guideFor(it.catKey)].name}” guide` };
      if (!makerKnown(it)) return { ok: false, why: "Unknown maker: use the loupe first" };
      if (S.notebook[refKey(it)]) return { ok: true, why: "In notebook (free)", free: true };
    }
    if (c.time <= 0) return { ok: false, why: "Out of time" };
    return { ok: true, why: TOOLS[id].desc };
  }

  function useTool(id) {
    const c = S.customer;
    const st = toolState(id);
    if (!st.ok || S.busy) return;
    const it = c.item;
    if (!st.free) c.time--;
    it.found[id] = true;
    if (id === "catalog") S.notebook[refKey(it)] = true;
    if (id === "uv") S.uvOn = true;
    render();
    if (id === "loupe") {
      const stg = $("stage"); stg.classList.remove("loupe-anim"); void stg.offsetWidth; stg.classList.add("loupe-anim");
    }
    if (id === "xray" && it.treasure) { sfx.find(); toast(`X-ray: something is hidden inside! (${it.treasure.name})`); }
    else sfx.tool();
  }

  // ================= rendering =================
  function renderTop() {
    $("day").textContent = `${S.day}/${DAYS}`;
    $("cust").textContent = `${Math.min(S.cust + 1, PER_DAY)}/${PER_DAY}`;
    $("cash").textContent = money(S.cash);
    $("rent").textContent = money(RENT[S.day - 1]);
  }

  function renderStash() {
    const c = S.customer;
    const buyerMode = c && c.kind === "buyer";
    $("stashCount").textContent = `${S.stash.length}/${stashCap()}${buyerMode ? " · click an item to show the buyer" : ""}`;
    if (!S.stash.length) { $("inv").innerHTML = `<span class="muted">Nothing yet. Buy items, then sell them to buyers or at the evening auction.</span>`; return; }
    $("inv").innerHTML = S.stash.map((it) => {
      const flags = knownFlags(it);
      const sel = buyerMode && c.selected === it.id ? " selected" : "";
      const wanted = buyerMode && (!c.want || c.want === it.catKey) ? " wanted" : "";
      return `<button class="chip${sel}${wanted}" data-id="${it.id}" ${buyerMode && !S.busy ? "" : "disabled"}>${it.cat.icon} ${esc(it.cat.label)} <small>${esc(it.claimedEra.name)}</small> · paid <b>${money(it.paid)}</b>${flags.length ? `<br><small>${flags.join(" ")}</small>` : ""}</button>`;
    }).join("");
    $("inv").querySelectorAll(".chip").forEach((b) => (b.onclick = () => selectForBuyer(Number(b.dataset.id))));
  }

  function renderTools() {
    const c = S.customer;
    const seller = c && c.kind === "seller";
    $("timePips").textContent = seller ? "●".repeat(Math.max(0, c.time)) + "○".repeat(Math.max(0, maxTime() - c.time)) : "";
    $("toolList").innerHTML = Object.entries(TOOLS).map(([id, t]) => {
      const st = toolState(id);
      return `<button class="tool${S.tools[id] ? "" : " locked"}" data-tool="${id}" ${st.ok && !S.busy ? "" : "disabled"}><span>${t.icon}</span>${t.name}<small>${esc(st.why)}</small></button>`;
    }).join("");
    $("toolList").querySelectorAll("[data-tool]").forEach((b) => (b.onclick = () => useTool(b.dataset.tool)));
  }

  function renderNotes(list) {
    $("notes").innerHTML = list.map((n) => `<li class="${n.cls}">${n.html}</li>`).join("");
  }

  function setQuick(defs) {
    $("quick").innerHTML = defs.map(([label, val]) => `<button class="small" data-v="${val}">${label}</button>`).join("");
    $("quick").querySelectorAll("button").forEach((b) => (b.onclick = () => { $("offer").value = b.dataset.v; }));
  }

  function render() {
    renderTop();
    const c = S.customer;
    if (c) {
      $("avatar").textContent = c.face;
      $("sellerName").textContent = c.name;
      $("patience").textContent = c.patience > 0 ? "😊".repeat(c.patience) : "😤";
      const stage = $("stage");
      if (c.kind === "seller") {
        const it = c.item;
        $("sellerType").textContent = c.T.label;
        $("askLabel").textContent = "Asking";
        $("ask").textContent = money(c.ask);
        $("itemTitle").textContent = `${it.cat.icon} ${it.cat.label} · ${it.claimedEra.name}`;
        stage.innerHTML = drawItem(it);
        stage.classList.toggle("uv", S.uvOn);
        stage.classList.toggle("marked", !!it.found.loupe);
        $("uvView").classList.remove("hidden");
        $("uvView").disabled = !it.found.uv;
        $("uvView").textContent = S.uvOn ? "Turn UV view off" : "Turn UV view on";
        const notes = itemNotes(it);
        if (S.stash.length >= stashCap()) notes.unshift({ cls: "bad", html: `📦 <b>Your stash is full</b> (${stashCap()} items). Sell to a buyer, auction tonight, or buy a display cabinet.` });
        renderNotes(notes);
        $("offerLabel").textContent = "Your offer";
        $("bOffer").textContent = "Make offer";
        $("bAccept").textContent = "Pay asking price";
        $("bPass").textContent = "No thanks";
        setQuick([["40%", round10(c.ask * 0.4)], ["60%", round10(c.ask * 0.6)], ["80%", round10(c.ask * 0.8)]]);
      } else {
        $("sellerType").textContent = c.want ? `Buyer · wants a ${CATS[c.want].label.toLowerCase()}` : "Buyer · anything nice";
        $("askLabel").textContent = "Their offer";
        const it = S.stash.find((i) => i.id === c.selected);
        stage.classList.remove("uv", "marked");
        $("uvView").classList.add("hidden");
        $("offerLabel").textContent = "Your price";
        $("bOffer").textContent = "Name my price";
        $("bAccept").textContent = "Take their offer";
        $("bPass").textContent = "Not today";
        if (it) {
          const q = buyerQuote(c, it);
          $("ask").textContent = q.max ? money(q.offer) : "—";
          $("itemTitle").textContent = `Showing: ${it.cat.icon} ${it.cat.label} · ${it.claimedEra.name}`;
          stage.innerHTML = drawItem(it);
          stage.classList.toggle("marked", !!it.found.loupe);
          renderNotes([{ cls: "", html: `You paid <b>${money(it.paid)}</b> for this.` }, ...itemNotes(it, { forSale: true })]);
          setQuick(q.max ? [["+20%", round10(q.offer * 1.2)], ["+40%", round10(q.offer * 1.4)], ["+70%", round10(q.offer * 1.7)]] : []);
        } else {
          $("ask").textContent = "—";
          $("itemTitle").textContent = "Pick something from your stash to show";
          stage.innerHTML = `<div class="stage-hint">👇 Click an item in your stash</div>`;
          renderNotes([{ cls: "", html: "Buyers pay based on an item's <b>real</b> value and today's market. Some will spot a fake." }]);
          setQuick([]);
        }
      }
    }
    renderTools();
    renderStash();
    syncButtons();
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
    $("offer").disabled = off;
    $("quick").querySelectorAll("button").forEach((b) => (b.disabled = off));
  }

  function say(text, shake) {
    $("speech").textContent = text;
    if (shake) { const el = $("speech"); el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
  }

  let toastT;
  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.add("hidden"), 2600);
  }

  // ================= flow =================
  function nextCustomer() {
    if (S.cust >= PER_DAY) return endDay();
    S.uvOn = false;
    S.busy = false;
    const firstEver = S.day === 1 && S.cust === 0;
    S.customer = !firstEver && S.stash.length && chance(0.38) ? makeBuyer() : makeSeller();
    const c = S.customer;
    if (c.kind === "seller") $("offer").value = round10(c.ask * 0.6);
    else $("offer").value = "";
    render();
    say(c.speech);
    if (c.kind === "buyer") {
      const match = S.stash.find((i) => !c.want || i.catKey === c.want);
      if (match) selectForBuyer(match.id);
      else leave(c.speech + " …Nothing? Well, I'll check back another day.");
    }
  }

  function leave(msg) {
    S.busy = true;
    render();
    if (msg) say(msg);
    S.cust++;
    setTimeout(nextCustomer, 1500);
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
    leave(pick(["Pleasure doing business!", "Deal. Take good care of it.", "Sold! Thank you kindly.", "Done. Cash is cash."]));
  }

  function sellerOffer(offer) {
    const c = S.customer;
    if (offer > S.cash) { toast("You don't have that much cash."); sfx.bad(); return; }
    if (offer >= c.ask) return buy(c.ask);
    if (offer >= c.min) return buy(offer);
    if (offer <= c.lastOffer) {
      c.patience -= 1;
      say("You already offered that. Are you even listening?", true);
    } else {
      const insult = offer < c.min * 0.5;
      c.patience -= insult ? 2 : 1;
      const newAsk = round10(Math.max(c.min, c.ask - (c.ask - offer) * rand(0.25, 0.45)));
      if (c.patience > 0) {
        say(insult
          ? pick([`${money(offer)}?! That's insulting. ${money(newAsk)}, and that's generous.`, `Ha! No. I could do ${money(newAsk)}.`])
          : pick([`Hmm… meet me at ${money(newAsk)}?`, `I can't go that low. How about ${money(newAsk)}?`, `Tempting, but ${money(newAsk)}.`]), insult);
        c.ask = newAsk;
      }
      c.lastOffer = offer;
    }
    sfx.bad();
    if (c.patience <= 0) return leave(pick(["Forget it. I'll take it somewhere else.", "You're wasting my time. Goodbye!", "Unbelievable. I'm leaving."]));
    const keep = $("speech").textContent;
    render();
    $("speech").textContent = keep;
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
    $("offer").value = q.max ? round10(q.offer * 1.3) : "";
    render();
    if (!q.max) {
      if (!c.caught) { c.caught = true; c.patience -= 2; }
      sfx.bad();
      if (c.patience <= 0) return leave("A fake? You're trying to sell me a FAKE? I'm telling my friends about this shop!");
      render();
      say(pick(["Hold on, this is a fake. Nice try. Show me something real.", "This mark is wrong. It's a forgery! What else have you got?"]), true);
      return;
    }
    say(pick([`Oh, lovely. I'd give you ${money(q.offer)} for it.`, `Hmm, not bad. ${money(q.offer)}?`, `I could do ${money(q.offer)}.`]));
  }

  function sell(it, price) {
    S.stash = S.stash.filter((i) => i !== it);
    S.cash += price;
    S.stats.sold++;
    sfx.coin();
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
    render();
    say(greedy ? `${money(price)}?! Don't be absurd. ${money(q.offer)}.` : pick([`Too steep. I'll go to ${money(q.offer)}.`, `How about ${money(q.offer)}?`, `Meet me at ${money(q.offer)}?`]), greedy);
  }

  // ================= end of day =================
  function showModal(html) { $("modalCard").innerHTML = html; $("modal").classList.remove("hidden"); $("modalCard").scrollTop = 0; }
  function hideModal() { $("modal").classList.add("hidden"); }

  function endDay() {
    S.busy = true;
    S.customer = null;
    render();
    const stolen = S.stash.filter((i) => i.stolen);
    if (stolen.length) {
      S.stash = S.stash.filter((i) => !i.stolen);
      const fine = STOLEN_FINE * stolen.length;
      S.cash -= fine;
      sfx.bad();
      showModal(`<h2>🚓 A detective drops by</h2>
        <p>“Evening. We've traced stolen goods to this shop.”</p>
        ${stolen.map((i) => `<div class="row"><span>${i.cat.icon} ${esc(i.cat.label)} engraved “${esc(i.engraving)}”</span><span class="neg">confiscated (you paid ${money(i.paid)})</span></div>`).join("")}
        <div class="row"><span>Fine</span><span class="neg">-${money(fine)}</span></div>
        <div class="btnrow"><button class="primary" id="mGo">Ugh. Fine.</button></div>`);
      $("mGo").onclick = chooseAuction;
    } else chooseAuction();
  }

  function chooseAuction() {
    const last = S.day >= DAYS;
    if (!S.stash.length) return runAuction([]);
    showModal(`<h2>🔨 Evening auction</h2>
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

  function runAuction(lots) {
    const bonus = has("contacts") ? 1.12 : 1;
    let total = 0;
    const rows = lots.map((it) => {
      const tv = trueValue(it);
      const sold = it.fake ? round10(tv) : round10(tv * rand(0.85, 1.15) * bonus * market(it.catKey));
      const net = round10(sold * (1 - AUCTION_FEE));
      total += net;
      const p = net - it.paid;
      const tags = [];
      if (it.fake) tags.push(`<span class="neg">Forgery: the mark read “${esc(it.mark)}”</span>`);
      if (it.repro && !it.fake) tags.push(`Reproduction from the ${it.trueEra.name}`);
      if (it.restored && !it.fake) tags.push("Restored, so bidders discounted it");
      if (it.treasure && it.found.xray) tags.push(`<span class="pos">Includes ${esc(it.treasure.name)}</span>`);
      if (it.treasure && !it.found.xray) tags.push(`<span class="muted">The winning bidder found ${esc(it.treasure.name)} inside. Too bad!</span>`);
      if (!it.fake && p > it.paid * 1.5 && p > 300) tags.push(`<span class="pos">A real find!</span>`);
      return `<div class="row"><div>${it.cat.icon} ${esc(it.cat.label)}: <b>${esc(it.maker.name)}</b>, ${it.trueEra.name}, ${grade(it.cond)}${tags.length ? `<br><small>${tags.join(" · ")}</small>` : ""}</div><div style="text-align:right;white-space:nowrap">paid ${money(it.paid)}<br>net <b>${money(net)}</b> <span class="${p >= 0 ? "pos" : "neg"}">${p >= 0 ? "+" : ""}${money(p)}</span></div></div>`;
    });
    S.stash = S.stash.filter((i) => !lots.includes(i));
    const rent = RENT[S.day - 1];
    const header = `<h2>🔨 Evening auction: Day ${S.day}</h2>`;
    let i = 0;
    const step = () => {
      if (i < rows.length) {
        sfx.gavel();
        i++;
        showModal(header + rows.slice(0, i).join("") + `<div class="btnrow"><button class="primary" id="mNext">${i < rows.length ? "Next lot" : "Settle up"}</button></div>`);
        $("modalCard").scrollTop = 1e6;
        $("mNext").onclick = step;
        return;
      }
      S.cash += total;
      if (total > 0) sfx.coin();
      const after = S.cash - rent;
      const summary = `${header}${rows.length ? rows.join("") : "<p class='muted'>Nothing went to auction tonight.</p>"}
        <div class="row"><span>Auction proceeds (after fees)</span><span class="pos">+${money(total)}</span></div>
        <div class="row"><span>Rent</span><span class="neg">-${money(rent)}</span></div>
        <div class="row"><span><b>Cash</b></span><span><b>${money(after)}</b></span></div>
        ${S.stash.length ? `<p class="muted">You kept ${S.stash.length} item(s) in your stash.</p>` : ""}`;
      S.cash = after;
      if (after < 0) return gameOver(false, summary);
      if (S.day >= DAYS) return gameOver(true, summary);
      showModal(summary + `<div class="btnrow"><button class="primary" id="mShop">Visit the supplier</button></div>`);
      $("mShop").onclick = () => shop("tools");
    };
    step();
  }

  function shop(tab) {
    const row = (name, desc, cost, owned, key, lockedWhy) => `<div class="upg"><b>${name}</b>
      <button ${owned || S.cash < cost || lockedWhy ? "disabled" : ""} data-k="${key}">${owned ? "Owned" : lockedWhy || money(cost)}</button>
      <div class="desc">${desc}</div></div>`;
    let body = "";
    if (tab === "tools") {
      body = Object.entries(TOOLS).filter(([, t]) => t.cost).map(([id, t]) => row(`${t.icon} ${t.name}`, t.desc + (id === "acid" ? ". Works on rings, coins, watches, teapots and sabres." : id === "xray" ? ". Works on non-metal items and can find hidden treasures." : "."), t.cost, S.tools[id], `tool:${id}`)).join("");
    } else if (tab === "guides") {
      body = Object.entries(GUIDES).map(([id, g]) => {
        const soon = g.cats.filter((k) => !availableCats(S.day + 1).includes(k));
        return row(`📚 ${g.name}`, `The catalog covers ${g.cats.map((k) => CATS[k].icon + " " + CATS[k].label.toLowerCase() + "s").join(" and ")}.${soon.length ? " <i>Not seen in town yet.</i>" : ""}`, g.cost, S.guides[id], `guide:${id}`);
      }).join("");
    } else {
      body = UPGRADES.map((u) => row(u.name, u.desc, u.cost, has(u.id), `up:${u.id}`, u.needs && !has(u.needs) ? "Locked" : "")).join("");
    }
    showModal(`<h2>🧰 Supplier</h2><p class="muted">Cash: <b>${money(S.cash)}</b> · Tomorrow's rent: <b>${money(RENT[S.day])}</b></p>
      <div class="tabs">${[["tools", "Tools"], ["guides", "Guides"], ["upgrades", "Upgrades"]].map(([k, l]) => `<button class="small ${k === tab ? "active" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>
      ${body}
      <div class="btnrow"><button class="primary" id="mDay">Sleep. On to day ${S.day + 1}</button></div>`);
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
      shop(tab);
    }));
    $("mDay").onclick = () => { hideModal(); startDay(S.day + 1); };
  }

  function startDay(day) {
    S.day = day;
    S.cust = 0;
    S.paper = makePaper();
    renderTop();
    renderStash();
    showPaper(nextCustomer);
  }

  function gameOver(won, summary) {
    const best = store.get("appraiser.best", 0);
    const score = Math.max(0, Math.round(S.cash));
    const isBest = won && score > best;
    if (isBest) store.set("appraiser.best", score);
    renderTop();
    const owned = Object.keys(S.tools).length - 2 + Object.keys(S.guides).length - 2 + Object.keys(S.upgrades).length;
    showModal(summary + (won
      ? `<h2 style="margin-top:16px">🏆 Ten days in the trade</h2><p>You made it through all ${DAYS} days with <b>${money(score)}</b> in the till.</p>`
      : `<h2 style="margin-top:16px">📦 Shop closed</h2><p>You couldn't make rent on day ${S.day}. The landlord changes the locks.</p>`)
      + `<p class="muted">Items bought: ${S.stats.bought} · sold to buyers: ${S.stats.sold} · tools, guides and upgrades bought: ${owned}</p>
      <p class="muted">${isBest ? "🎉 New personal best!" : `Personal best: ${money(best)}`}</p>
      <div class="btnrow"><button class="primary" id="mAgain">Play again</button></div>`);
    $("mAgain").onclick = () => { hideModal(); start(); };
  }

  function intro() {
    const best = store.get("appraiser.best", 0);
    showModal(`<h2>🔍 Appraiser's Desk</h2>
      <p>You've just opened a tiny antiques counter with ${money(800)}, a loupe and a dog-eared catalog. Survive ${DAYS} days of rising rent.</p>
      <ul class="howto">
        <li><b>Inspect</b> what sellers bring. Each tool use costs one action. You start with the 🔎 loupe and 📖 catalog. The 🔦 UV lamp, 🧪 acid kit, ⏳ dating kit and 🦴 X-ray are sold at the supplier.</li>
        <li><b>Spot forgeries</b> by comparing the mark letter by letter with the catalog (<i>l</i> for <i>I</i>, <i>0</i> for <i>O</i>, missing accents…). Better tools make it certain.</li>
        <li><b>Guides:</b> the catalog only covers categories you own a guide for, and new kinds of items come to town as the days go on.</li>
        <li><b>Sell</b> to buyers who walk in (they often pay more) or at the evening auction.</li>
        <li><b>Read the paper</b> each morning for hot markets and stolen goods. If you buy stolen goods, they're confiscated and you're fined.</li>
      </ul>
      ${best ? `<p class="muted">Personal best: ${money(best)}</p>` : ""}
      <div class="btnrow"><button class="primary" id="mStart">Open the shop</button></div>`);
    $("mStart").onclick = () => { hideModal(); startDay(1); };
  }

  function start() {
    newGame();
    renderTop();
    renderStash();
    renderTools();
    intro();
  }

  // ================= wiring =================
  $("uvView").onclick = () => { S.uvOn = !S.uvOn; render(); };
  function primary() {
    const c = S.customer;
    if (!c || S.busy) return;
    const v = Math.round(Number($("offer").value));
    if (!Number.isFinite(v) || v <= 0) { toast("Enter an amount first."); return; }
    if (c.kind === "seller") sellerOffer(v); else buyerCounter(v);
  }
  $("bOffer").onclick = primary;
  $("offer").addEventListener("keydown", (e) => { if (e.key === "Enter") primary(); });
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

  start();
})();
