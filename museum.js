// The museum's daily authentication case. Every desk receives the same shipment.
(() => {
  "use strict";

  const labels = ["A", "B", "C"];
  const tools = ["mark", "weight"];
  const today = () => new Date().toISOString().slice(0, 10);

  function makeCase(day, cats) {
    // Mulberry32, seeded by UTC day. Campaign randomness stays independent.
    let seed = Date.parse(day) / 86400000;
    function random() {
      let n = seed += 0x6D2B79F5;
      n = Math.imul(n ^ n >>> 15, n | 1);
      n ^= n + Math.imul(n ^ n >>> 7, n | 61);
      return ((n ^ n >>> 14) >>> 0) / 4294967296;
    }
    const pick = (options) => options[Math.floor(random() * options.length)];
    const catKey = pick(Object.keys(cats)), cat = cats[catKey];
    const maker = pick(cat.makers.slice(0, 2));
    const answer = pick([0, 1, 2]);
    const wrongMark = pick([0, 1, 2].filter((i) => i !== answer));
    // Swap adjacent, distinct letters to make a readable counterfeit stamp.
    const letters = [...maker.mark];
    const swaps = letters.map((_, i) => i).filter((i) =>
      i > 0 && /\p{L}/u.test(letters[i - 1]) && /\p{L}/u.test(letters[i]) && letters[i - 1] !== letters[i]);
    const pos = pick(swaps);
    [letters[pos - 1], letters[pos]] = [letters[pos], letters[pos - 1]];
    const lots = labels.map((_, i) => {
      const offWeight = i !== answer && i !== wrongMark;
      const deviation = offWeight ? 0.09 + random() * 0.10 : random() * 0.017;
      return {
        id: "museum" + i, catKey, cat, palette: window.Art.palette(pick),
        variant: Math.floor(random() * (window.Art.VARIANTS[catKey] || 1)), seed: random(),
        mark: i === wrongMark ? letters.join("") : maker.mark,
        weight: maker.g * (1 + pick([-1, 1]) * deviation),
      };
    });
    return { maker, cat, lots, answer };
  }

  function open({ cats, store, fmtWeight, showModal, back, sfx, esc }) {
    const day = today();
    const date = new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    const key = "appraiser.museum.v1." + day;
    const { maker, cat, lots, answer } = makeCase(day, cats);
    const range = fmtWeight(maker.g * 0.97) + " – " + fmtWeight(maker.g * 1.03);
    const card = document.getElementById("modalCard");
    let state = store.get(key, null) || { checks: [[], [], []], verdict: null };
    const filed = () => state.verdict !== null;
    const count = () => state.checks.reduce((n, checks) => n + checks.length, 0);
    const reading = (i, tool) => tool === "mark" ? lots[i].mark : fmtWeight(lots[i].weight);
    function reason(i) {
      if (i === answer) return "The stamp matches and the weight falls inside the catalog range.";
      if (lots[i].mark !== maker.mark) return "The stamp has two letters reversed. The weight is within range.";
      return "The stamp matches, but the weight falls outside the catalog range.";
    }

    function render() {
      const complete = filed();
      const title = complete ? (state.verdict === answer ? "Acquisition approved" : "The curator’s correction") : "The museum case";
      const message = complete
        ? "You filed Lot " + labels[state.verdict] + ". Lot " + labels[answer] + " is genuine. You used " + count() + " of 6 inspections."
        : "Three pieces arrived with the same attribution. Read the stamps and weigh the lots. Choose the one the museum should keep.";
      const lotCards = lots.map((it, i) => {
        const checks = tools.map((tool) => {
          const seen = complete || state.checks[i].includes(tool);
          const name = tool === "mark" ? "Read stamp" : "Weigh lot";
          const control = seen
            ? `<small>${tool === "mark" ? "Stamp" : "Weight"}</small><b>${esc(reading(i, tool))}</b>`
            : `<button type="button" data-lot="${i}" data-check="${tool}" aria-label="${name}, Lot ${labels[i]}">${name}</button>`;
          return `<div class="museum-reading" data-reading="${tool}">${control}</div>`;
        }).join("");
        const choice = complete
          ? `<p class="museum-finding"><strong>${i === answer ? "Genuine" : "Impostor"}</strong> ${reason(i)}</p>`
          : `<label class="museum-choice"><input type="radio" name="accession" value="${i}"> Choose Lot ${labels[i]}</label>`;
        return `<article class="museum-lot">
          <div class="museum-tray">${window.Art.drawItem(it, { thumb: true })}</div>
          <h3>Lot ${labels[i]}</h3>${checks}${choice}
        </article>`;
      }).join("");
      const actions = complete ? "<small>Next case at 00:00 UTC</small>" :
        `<span id="museumCount">${count()}/6 inspections</span>
         <button type="button" class="primary" id="museumFile" disabled>File verdict</button>`;
      showModal(`<section class="museum">
        <header><small>Acquisitions desk · ${date} UTC</small><h2 tabindex="-1">${title}</h2><p>${message}</p></header>
        <div class="museum-reference">
          <div><small>Catalog reference</small><strong>${esc(maker.name)} · ${esc(cat.label)}</strong></div>
          <dl><dt>Genuine stamp</dt><dd class="museum-stamp">${esc(maker.mark)}</dd>
          <dt>Accepted weight</dt><dd>${range}</dd></dl>
        </div>
        <div class="museum-lots">${lotCards}</div>
        <footer><button type="button" id="museumBack">Back to title</button>${actions}</footer>
        <div class="museum-sr" role="status" id="museumStatus"></div>
      </section>`);
      card.querySelector("h2").focus();
      card.querySelector("#museumBack").onclick = () => { back(); document.getElementById("mMuseum").focus(); };
      if (complete) return;
      const file = card.querySelector("#museumFile");
      card.querySelectorAll("input[name=accession]").forEach((radio) => {
        radio.onchange = () => { file.disabled = count() === 0; };
      });
      card.querySelectorAll("[data-check]").forEach((button) => {
        button.onclick = () => {
          state = store.get(key, state) || state;
          if (filed()) return render();
          const i = Number(button.dataset.lot), tool = button.dataset.check;
          if (!state.checks[i].includes(tool)) state.checks[i].push(tool);
          store.set(key, state);
          const field = button.parentElement;
          field.innerHTML = '<small>' + (tool === "mark" ? "Stamp" : "Weight") + '</small><b></b>';
          field.querySelector("b").textContent = reading(i, tool);
          field.tabIndex = -1;
          field.focus();
          card.querySelector("#museumStatus").textContent = "Lot " + labels[i] + ", " + tool + ", " + reading(i, tool);
          card.querySelector("#museumCount").textContent = count() + "/6 inspections";
          file.disabled = !card.querySelector("input[name=accession]:checked");
          sfx.tool();
        };
      });
      file.onclick = () => {
        state = store.get(key, state) || state;
        if (filed()) return render();
        const selected = card.querySelector("input[name=accession]:checked");
        if (!selected || !count()) return;
        state.verdict = Number(selected.value);
        store.set(key, state);
        if (state.verdict === answer) sfx.find(); else sfx.bad();
        render();
      };
    }
    render();
  }

  window.Museum = { open };
})();
