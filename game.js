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
  const sfx = {
    coin: () => { beep(880, 0.07, "triangle"); setTimeout(() => beep(1320, 0.12, "triangle"), 70); },
    bad: () => beep(180, 0.2, "sawtooth", 0.04),
    tool: () => beep(520, 0.05, "square", 0.03),
    gavel: () => { beep(140, 0.12, "square", 0.07); setTimeout(() => beep(90, 0.1, "square", 0.05), 60); },
    find: () => { [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => beep(f, 0.09, "triangle"), i * 80)); },
    bell: () => { beep(1568, 0.25, "sine", 0.04); setTimeout(() => beep(2093, 0.3, "sine", 0.025), 40); },
  };

  // ================= content =================
  // Makers run from most to least prestigious. The top two can be forged.
  const CATS = {
    ring: {
      label: "Gem ring", icon: "💍", metal: true, metalKind: "gold", markSpot: [150, 240],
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
      label: "Silver teapot", icon: "🫖", metal: true, metalKind: "silver", markSpot: [150, 240],
      makers: [
        { name: "Ashcombe", mark: "ASHCOMBE · STERLING · LION", base: 1900 },
        { name: "Blythe & Rowe", mark: "BLYTHE & ROWE · SHEFFIELD", base: 460 },
        { name: "Unmarked plate", mark: "(no maker's mark)", base: 30 },
      ],
    },
    watch: {
      label: "Pocket watch", icon: "⌚", metal: true, metalKind: "gold", markSpot: [150, 220],
      makers: [
        { name: "Brevik", mark: "BREVIK ✦ GENÈVE", base: 4200 },
        { name: "Hartwell & Sons", mark: "HARTWELL & SONS · LONDON", base: 1300 },
        { name: "Calloway", mark: "CALLOWAY WATCH CO.", base: 320 },
        { name: "Unbranded", mark: "(no maker's mark)", base: 60 },
      ],
    },
    painting: {
      label: "Oil painting", icon: "🖼️", metal: false, markSpot: [220, 212],
      makers: [
        { name: "A. Verhoeven", mark: "A. Verhoeven", base: 7800 },
        { name: "M. Castellane", mark: "M. Castellane", base: 2400 },
        { name: "J. Pike", mark: "J. Pike", base: 300 },
        { name: "Unknown artist", mark: "(unsigned)", base: 70 },
      ],
    },
    book: {
      label: "Antique book", icon: "📕", metal: false, markSpot: [76, 236],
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
      label: "Violin", icon: "🎻", metal: false, markSpot: [172, 176],
      makers: [
        { name: "P. Guarnelli", mark: "Pietro Guarnelli · Cremona", base: 9000 },
        { name: "J.T. Marsh", mark: "J.T. MARSH · BRISTOL", base: 1800 },
        { name: "Student model", mark: "STUDENT MODEL 4/4", base: 120 },
      ],
    },
    musicbox: {
      label: "Music box", icon: "🎶", metal: false, markSpot: [150, 205],
      makers: [
        { name: "Montclair Frères", mark: "MONTCLAIR FRÈRES · STE-CROIX", base: 2700 },
        { name: "Albrecht Werke", mark: "ALBRECHT WERKE", base: 650 },
        { name: "Souvenir box", mark: "SOUVENIR", base: 35 },
      ],
    },
    sabre: {
      label: "Cavalry sabre", icon: "⚔️", metal: true, metalKind: "steel", markSpot: [130, 196],
      makers: [
        { name: "Kastell", mark: "KASTELL · SOLINGHEIM", base: 2800 },
        { name: "Fenwick Arms", mark: "FENWICK ARMS · PATTERN 1896", base: 700 },
        { name: "Theatre prop", mark: "(no maker's mark)", base: 40 },
      ],
    },
    globe: {
      label: "Desk globe", icon: "🌐", metal: false, markSpot: [132, 206],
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
    acid: { icon: "🧪", name: "Acid kit", desc: "Exposes plated fakes", cost: 650 },
    dating: { icon: "⏳", name: "Dating kit", desc: "Exposes reproductions", cost: 800 },
    xray: { icon: "🦴", name: "X-ray", desc: "Inner build & hidden contents", cost: 1200 },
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
    const r = Math.random();
    const weather = r < 0.4 ? "sunny" : r < 0.7 ? "cloudy" : r < 0.9 || S.day < 5 ? "rain" : "snow";
    return { market: m, stolen, newCats, tip: pick(TIPS), weather };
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
      ? `<p class="news-new">🆕 <b>Word is spreading!</b> Owners of <b>${p.newCats.map((k) => CATS[k].label.toLowerCase() + "s").join("</b> and <b>")}</b> will start visiting your shop.${p.newCats.some((k) => !S.guides[guideFor(k)]) ? " A matching guide at the supplier helps you value them." : ""}</p>`
      : "";
    showModal(`<div class="paper"><div class="masthead">The Daily Gavel</div>
      <div class="dateline"><span>Day ${S.day} of ${DAYS}</span><span>${WEATHER[p.weather]}</span><span>Rent tonight ${money(RENT[S.day - 1])}</span></div>
      ${arrivals}
      <div class="cols"><div><h4>Market watch</h4>${mk}</div>
      <div><h4>Police blotter</h4>${crime}<h4>Dealer's tip</h4><p>${esc(p.tip)}</p></div></div></div>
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
      palette: Art.palette(), seed: Math.random(),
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
    const patience = T.patience + (has("tongue") ? 1 : 0);
    return {
      uid: ++uid, kind: "seller", type, T, look: Art.makeLook(type),
      name: `${pick(FIRST)} ${pick(LAST)}`,
      speech: pick(T.lines).replace("{claim}", claim).replace(/([.!?…]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase()),
      patience, maxPatience: patience,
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
    const speech = want
      ? pick([`I collect ${CATS[want].label.toLowerCase()}s. Got anything good?`, `Looking for a nice ${CATS[want].label.toLowerCase()}. What do you have?`, `My partner's birthday is coming. Any ${CATS[want].label.toLowerCase()}s?`])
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

  // ================= notes / knowledge =================
  const refKey = (it) => `${it.catKey}:${it.maker.name}`;
  const hasGuide = (catKey) => !!S.guides[guideFor(catKey)];
  const makerKnown = (it) => it.knowsMaker || it.found.loupe;
  const isHot = (it) => { const st = S.paper && S.paper.stolen; return has("hotsheet") && st && it.engraving === st.engraving && it.catKey === st.catKey; };

  function itemNotes(it, { forSale = false } = {}) {
    const out = [];
    const wear = it.scratches.length;
    if (!forSale) out.push({ cls: "", html: `<b>First look:</b> ${wear > 8 ? "Heavily worn." : wear > 3 ? "Some visible wear." : "Looks clean."}` });
    if (it.found.loupe) {
      out.push({ cls: "", html: `<b>Mark reads:</b><br><span class="mark">${esc(it.mark)}</span>${it.engraving ? `<br><b>Engraved:</b> <i>“${esc(it.engraving)}”</i>` : ""}` });
      if (has("loupe10") && it.fake) out.push({ cls: "bad", html: "The 10× loupe shows uneven engraving. This mark looks <b>forged</b>." });
      else if (has("loupe10") && it.makerIndex <= 1) out.push({ cls: "good", html: "The engraving is crisp and consistent." });
      if (isHot(it)) out.push({ cls: "bad", html: "🚨 <b>Matches the police hot-sheet!</b> This item is stolen." });
    }
    if (it.found.uv) out.push({ cls: it.restored ? "bad" : "good", html: `<b>Condition:</b> ${grade(it.cond)}<br>${it.restored ? "Glowing patches under UV mean it's been <b>restored</b>. Collectors pay less." : "No restoration under UV."}` });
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
    if (isHot(it)) f.push("🚨 stolen");
    return f;
  }

  // ================= tool use =================
  function toolState(id) {
    const c = S.customer;
    if (!S.tools[id]) return { ok: false, why: `🔒 ${money(TOOLS[id].cost)}` };
    if (!c || c.kind !== "seller") return { ok: false, why: TOOLS[id].desc };
    const it = c.item;
    if (it.found[id]) return { ok: false, why: "Done", done: true };
    if (id === "acid" && !it.cat.metal) return { ok: false, why: "Metal items only" };
    if (id === "xray" && it.cat.metal) return { ok: false, why: "Non-metal only" };
    if (id === "catalog") {
      if (!hasGuide(it.catKey)) return { ok: false, why: `Needs “${GUIDES[guideFor(it.catKey)].name}”` };
      if (!makerKnown(it)) return { ok: false, why: "Unknown maker: loupe first" };
      if (S.notebook[refKey(it)]) return { ok: true, why: "In notebook (free)", free: true };
    }
    if (c.time <= 0) return { ok: false, why: "Out of time" };
    return { ok: true, why: TOOLS[id].desc };
  }

  function fx(cls, opts = {}) {
    const el = document.createElement("div");
    el.className = "fx " + cls;
    Object.entries(opts.style || {}).forEach(([k, v]) => el.style.setProperty(k, v));
    $("stage").appendChild(el);
    setTimeout(() => el.remove(), opts.ms || 1400);
    return el;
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
    if (id === "xray") {
      const stg = $("stage"); stg.classList.add("xraying"); fx("fx-xray");
      setTimeout(() => stg.classList.remove("xraying"), 1300);
    }
    if (id === "acid") {
      fx("fx-drop", { ms: 700 });
      setTimeout(() => {
        for (let i = 0; i < 12; i++) fx("fx-fizz", { ms: 1100, style: { background: it.fake ? "#ff6a4a" : "#9dff7a", "--dx": `${rand(-60, 60)}px`, "--dy": `${rand(-90, -20)}px`, "animation-delay": `${i * 30}ms` } });
      }, 550);
    }
    if (id === "loupe") setTimeout(() => { if (S.customer === c && !it.lensMini && !it.lensPinned) { it.lensMini = true; renderStage(it); } }, 3200);
    if (id === "dating") fx("fx-hourglass", { ms: 1200 }).textContent = "⏳";
    if (id === "catalog") fx("fx-page", { ms: 1000 }).textContent = "📖";
    if (id === "xray" && it.treasure) { setTimeout(() => { sfx.find(); toast(`X-ray: something is hidden inside! (${it.treasure.name})`); }, 900); }
    else sfx.tool();
  }

  // ================= scene rendering =================
  let lastPersonKey = "", lastStageKey = "";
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

  function lensHTML(it) {
    const [mx, my] = it.cat.markSpot;
    const below = my < 150;
    const left = Math.max(30, Math.min(70, (mx / 300) * 100));
    const top = (my / 300) * 100;
    return `<div class="lens${it.lensMini ? " mini" : ""}" id="lens" title="Click the lens to open or fold it" style="left:${left}%;top:${top}%;transform:translate(-50%, ${below ? "18%" : "-112%"})">
      <span class="lens-mark">${esc(it.mark)}${it.engraving ? `<span class="lens-eng">“${esc(it.engraving)}”</span>` : ""}</span></div>`;
  }

  function renderStage(it) {
    const stage = $("stage");
    if (!it) {
      if (lastStageKey !== "hint") { stage.innerHTML = `<div class="stage-hint">Pick something from<br>your stash below ↓</div>`; lastStageKey = "hint"; }
      stage.classList.remove("marked");
      return;
    }
    const key = `${it.id}:${Object.keys(it.found).sort().join(",")}:${it.lensMini ? 1 : 0}`;
    if (key !== lastStageKey) {
      const isNew = !lastStageKey.startsWith(it.id + ":");
      lastStageKey = key;
      stage.innerHTML = Art.drawItem(it) + (it.found.loupe ? lensHTML(it) : "");
      const lens = $("lens");
      if (lens) lens.onclick = () => { it.lensMini = !it.lensMini; it.lensPinned = !it.lensMini; renderStage(it); };
      if (isNew) { stage.classList.remove("drop"); void stage.offsetWidth; stage.classList.add("drop"); }
    }
    stage.classList.toggle("marked", !!it.found.loupe);
  }

  function setClock() {
    const f = S.customer ? S.cust / PER_DAY : S.evening ? 1.1 : S.cust / PER_DAY;
    const t = Art.setTime($("backdrop").querySelector("svg"), f, S.paper ? S.paper.weather : "sunny");
    if (t) $("clockLabel").textContent = `🕰 ${t}`;
    $("scene").style.setProperty("--dim", f > 0.8 ? Math.min(0.5, (f - 0.8) * 1.2).toFixed(2) : 0);
  }

  // ================= rendering =================
  function renderTop() {
    $("day").textContent = `${S.day}/${DAYS}`;
    $("cust").textContent = `${Math.min(S.cust + 1, PER_DAY)}/${PER_DAY}`;
    $("cash").textContent = money(S.cash);
    $("rent").textContent = money(RENT[S.day - 1]);
    const reg = document.getElementById("reg-amt");
    if (reg) reg.textContent = money(S.cash);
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
      return `<button class="tool${S.tools[id] ? "" : " locked"}${st.done ? " done" : ""}" data-tool="${id}" ${st.ok && !S.busy ? "" : "disabled"}><span class="medal"><span>${t.icon}</span></span><b>${t.name}</b><small>${esc(st.why)}</small></button>`;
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
        renderStage(it);
        $("scene").classList.toggle("uv", S.uvOn);
        $("uvView").disabled = !it.found.uv;
        $("uvView").textContent = S.uvOn ? "UV off" : "UV view";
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
        $("scene").classList.remove("uv");
        $("uvView").disabled = true;
        $("offerLabel").textContent = "Your price";
        $("bOffer").textContent = "Name my price";
        $("bAccept").textContent = "Take their offer";
        $("bPass").textContent = "Not today";
        renderStage(it);
        if (it) {
          const q = buyerQuote(c, it);
          setAsk(q.max ? money(q.offer) : "—");
          $("itemTitle").textContent = `${it.cat.icon} ${it.cat.label} · ${it.claimedEra.name}`;
          renderNotes([{ cls: "", html: `You paid <b>${money(it.paid)}</b> for this.` }, ...itemNotes(it, { forSale: true })]);
          setQuick(q.max ? [["+20%", round10(q.offer * 1.2)], ["+40%", round10(q.offer * 1.4)], ["+70%", round10(q.offer * 1.7)]] : []);
        } else {
          setAsk("—");
          $("itemTitle").textContent = "Show them something";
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
    const b = $("speech");
    b.textContent = text;
    b.classList.remove("pop", "shake", "hide"); void b.offsetWidth;
    b.classList.add(shake ? "shake" : "pop");
    const p = $("person");
    p.classList.remove("talking"); void p.offsetWidth; p.classList.add("talking");
  }

  let toastT;
  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.add("hidden"), 2600);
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
    setTimeout(() => {
      const plaque = $("cash").parentElement; plaque.classList.remove("bump"); void plaque.offsetWidth; plaque.classList.add("bump");
      const reg = $("register"); reg.classList.remove("ding"); void reg.offsetWidth; reg.classList.add("ding");
    }, 700);
  }
  const moneyTarget = () => { const r = $("register"); return r.offsetParent ? r : $("cash").parentElement; };

  // ================= flow =================
  function nextCustomer() {
    if (S.cust >= PER_DAY) return endDay();
    S.uvOn = false;
    S.busy = false;
    const firstEver = S.day === 1 && S.cust === 0;
    S.customer = !firstEver && S.stash.length && chance(0.38) ? makeBuyer() : makeSeller();
    const c = S.customer;
    lastStageKey = "";
    if (c.kind === "seller") $("offer").value = round10(c.ask * 0.6);
    else $("offer").value = "";
    setClock();
    render();
    personEnter();
    say(c.speech);
    if (c.kind === "buyer") {
      const match = S.stash.find((i) => !c.want || i.catKey === c.want);
      if (match) setTimeout(() => { if (S.customer === c && !c.selected) selectForBuyer(match.id); }, 1400);
      else leave(c.speech + " …Nothing? Well, I'll check back another day.");
    }
  }

  function leave(msg) {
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
    c.item.lensMini = true;
    S.stash.push(c.item);
    S.stats.bought++;
    sfx.coin();
    flyCoins(moneyTarget(), $("person"), 7);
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
    $("offer").value = q.max ? round10(q.offer * 1.3) : "";
    render();
    if (!q.max) {
      if (!c.caught) { c.caught = true; c.patience -= 2; }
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
    sfx.coin();
    flyCoins($("person"), moneyTarget(), 10);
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
  function hideModal() { $("modal").classList.add("hidden"); }

  function endDay() {
    S.busy = true;
    S.customer = null;
    S.evening = true;
    S.uvOn = false;
    $("scene").classList.remove("uv");
    $("person").classList.add("leaving");
    $("speech").classList.add("hide");
    $("stage").innerHTML = ""; lastStageKey = "";
    $("itemTitle").textContent = "Closed for the evening";
    $("sellerName").textContent = "Shop closed"; $("sellerType").textContent = "See you tomorrow"; $("patience").textContent = "";
    $("ask").textContent = "—";
    $("uvView").disabled = true;
    setClock();
    render();
    const stolen = S.stash.filter((i) => i.stolen);
    if (stolen.length) {
      S.stash = S.stash.filter((i) => !i.stolen);
      const fine = STOLEN_FINE * stolen.length;
      S.cash -= fine;
      sfx.bad();
      showModal(`<h2>🚓 A detective drops by</h2>
        <p>“Evening. We've traced stolen goods to this shop.”</p>
        ${stolen.map((i) => `<div class="lot"><span class="thumb">${Art.drawItem(i, { thumb: true })}</span><span>${esc(i.cat.label)} engraved “${esc(i.engraving)}”</span><span class="neg">confiscated<br><small>you paid ${money(i.paid)}</small></span></div>`).join("")}
        <div class="row"><span>Fine</span><span class="neg">-${money(fine)}</span></div>
        <div class="btnrow"><button class="primary" id="mGo">Ugh. Fine.</button></div>`);
      $("mGo").onclick = chooseAuction;
    } else chooseAuction();
  }

  function chooseAuction() {
    const last = S.day >= DAYS;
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
      if (it.treasure && !it.found.xray) tags.push(`The winning bidder found ${esc(it.treasure.name)} inside. Too bad!`);
      if (!it.fake && p > it.paid * 1.5 && p > 300) tags.push(`<span class="pos">A real find!</span>`);
      return `<div class="lot reveal"><span class="thumb">${Art.drawItem(it, { thumb: true })}</span><div><b>${esc(it.maker.name)}</b> ${esc(it.cat.label.toLowerCase())}<br><small>${it.trueEra.name} · ${grade(it.cond)}</small>${tags.length ? `<br><small>${tags.join(" · ")}</small>` : ""}</div><div style="text-align:right;white-space:nowrap">paid ${money(it.paid)}<br>net <b>${money(net)}</b><br><span class="${p >= 0 ? "pos" : "neg"}">${p >= 0 ? "+" : ""}${money(p)}</span></div></div>`;
    });
    S.stash = S.stash.filter((i) => !lots.includes(i));
    const rent = RENT[S.day - 1];
    const header = `<h2><span class="gavel" id="gavel">🔨</span> Evening auction: Day ${S.day}</h2>`;
    let i = 0;
    const step = () => {
      if (i < rows.length) {
        i++;
        showModal(header + rows.slice(0, i).map((r, k) => (k < i - 1 ? r.replace(" reveal", "") : r)).join("") + `<div class="btnrow"><button class="primary" id="mNext">${i < rows.length ? "Next lot" : "Settle up"}</button></div>`);
        $("modalCard").scrollTop = 1e6;
        $("gavel").classList.add("strike");
        sfx.gavel();
        $("mNext").onclick = step;
        return;
      }
      S.cash += total;
      if (total > 0) sfx.coin();
      const after = S.cash - rent;
      const summary = `${header}${rows.length ? rows.map((r) => r.replace(" reveal", "")).join("") : "<p class='muted'>Nothing went to auction tonight.</p>"}
        <div class="row"><span>Auction proceeds (after fees)</span><span class="pos">+${money(total)}</span></div>
        <div class="row"><span>Rent</span><span class="neg">-${money(rent)}</span></div>
        <div class="row"><span><b>Cash</b></span><span><b>${money(after)}</b></span></div>
        ${S.stash.length ? `<p class="muted">You kept ${S.stash.length} item(s) in your stash.</p>` : ""}`;
      S.cash = after;
      renderTop();
      if (after < 0) return gameOver(false, summary);
      if (S.day >= DAYS) return gameOver(true, summary);
      showModal(summary + `<div class="btnrow"><button class="primary" id="mShop">Visit the supplier</button></div>`);
      $("mShop").onclick = () => shop("tools");
    };
    step();
  }

  function shop(tab) {
    const row = (name, desc, cost, owned, key, lockedWhy) => `<div class="upg"><b>${name}</b>
      <button ${owned || S.cash < cost || lockedWhy ? "disabled" : ""} class="${!owned && !lockedWhy && S.cash >= cost ? "primary" : ""}" data-k="${key}">${owned ? "Owned ✓" : lockedWhy || money(cost)}</button>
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
    showModal(`<h2>🧰 The Supplier</h2><p class="muted">Cash: <b>${money(S.cash)}</b> · Tomorrow's rent: <b>${money(RENT[S.day])}</b></p>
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

  function startDay(day) {
    S.day = day;
    S.cust = 0;
    S.evening = false;
    S.paper = makePaper();
    $("backdrop").innerHTML = Art.drawBackdrop();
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
    showModal(`<h2>◈ Appraiser's Desk</h2>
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
    $("backdrop").innerHTML = Art.drawBackdrop();
    $("counter").innerHTML = Art.drawCounter();
    $("register").innerHTML = Art.drawRegister();
    $("person").innerHTML = "";
    $("person").classList.add("out");
    $("speech").textContent = "Welcome! The shop opens soon…";
    $("stage").innerHTML = "";
    lastPersonKey = ""; lastStageKey = "";
    renderTop();
    renderStash();
    renderTools();
    renderNotes([{ cls: "", html: "Notes about each item you inspect will appear here." }]);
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
  const syncSound = () => { $("soundBtn").textContent = muted ? "🔇" : "🔊"; };
  $("soundBtn").onclick = () => { muted = !muted; store.set("appraiser.muted", muted); syncSound(); };
  syncSound();

  start();
})();
