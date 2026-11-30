# Appraiser's Desk

A small browser game about running an antiques counter. Sellers bring in items. You inspect them, haggle, and sell what you bought at the evening auction. Survive 7 days of rising rent and finish with as much cash as you can.

## Play

Open `index.html` in a browser. There's no build step and no dependencies.

## How it works

- **Inspect.** Each customer gives you 3 inspection actions:
  - 🔎 **Loupe** reads the maker's mark.
  - 🔦 **UV lamp** reveals the true condition grade and hidden restorations, which glow under UV.
  - 📖 **Catalog** shows the genuine mark and the price range for that maker and era. Lookups go into your notebook (saved in the browser), so repeat lookups are free.
- **Spot forgeries.** Fakes carry slightly wrong marks: `l` for `I`, `0` for `O`, a missing accent, swapped or doubled letters. Compare the mark with the catalog.
- **Haggle.** Every lowball costs patience, and insulting offers cost double. Sellers come down part of the way each round.
  - *Attic clearers* often don't know what they have.
  - *Heirs* price fairly.
  - *Fast talkers* ask high and bring the most fakes and restorations.
- **Auction.** Every night your buys sell for roughly their true value. Forgeries sell for almost nothing.
- **Upgrades.** Between days, the supplier sells:
  - a 10× loupe that flags forged marks
  - an extra inspection action
  - *Silver tongue* (cheaper sellers, more patience)
  - auction contacts (+10% at auction)

## Files

- `index.html`: layout
- `style.css`: styles
- `game.js`: game logic and procedurally drawn SVG items
