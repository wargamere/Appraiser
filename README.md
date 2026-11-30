# Appraiser's Desk

A small browser game about running an antiques counter. Sellers bring in curiosities. You inspect them, haggle, and decide whether to sell each item to a walk-in buyer or at the evening auction. Survive 10 days of rising rent and build up your shop along the way.

## Play

Open `index.html` in a browser. There's no build step and no dependencies.

## The loop

1. **Morning paper.** *The Daily Gavel* lists hot and cold markets, police reports of stolen goods, and new kinds of items arriving in town.
2. **Six customers a day.**
   - **Sellers** bring an item. Inspect it, then haggle. Every lowball costs patience.
   - **Buyers** want something from your stash. Show them an item and negotiate a price. Some buyers spot fakes.
3. **Evening.** Choose which stash items go to auction (the house keeps 10%). Anything you hold back waits for tomorrow's buyers. Then pay rent.
4. **Supplier.** Spend profits on tools, guides and upgrades.

## Items (12 categories)

| Arrives | Categories |
|---|---|
| Day 1 | 💍 gem ring, 🪙 coin, 🏺 vase, 🫖 silver teapot, ⌚ pocket watch, 🖼️ oil painting |
| Day 3 | 📕 antique book, 📷 film camera |
| Day 5 | 🎻 violin, 🎶 music box |
| Day 7 | ⚔️ cavalry sabre, 🌐 desk globe |

Each item has a maker, a claimed era, a condition grade, and a set of possible hidden traits:

- **Forgery:** a slightly misspelled mark.
- **Reproduction:** the item is younger than the seller claims.
- **Restoration:** earlier repairs lower its value.
- **Stolen:** it matches the police report.
- **Hidden treasure:** something tucked inside.

## Progression

**Tools** (each use costs one inspection action):

| Tool | Cost | Reveals |
|---|---|---|
| 🔎 Loupe | starter | Maker's mark and engravings |
| 📖 Catalog | starter | Genuine mark and price range. Needs the guide for that category. |
| 🔦 UV lamp | $450 | True condition and restorations |
| 🧪 Acid test kit | $650 | Plated fakes, on metal items |
| ⏳ Dating kit | $800 | Reproductions |
| 🦴 X-ray scanner | $1,200 | Fakes and hidden treasures, on non-metal items |

**Guides** expand the catalog's coverage. You start with *Jewelry & Coins* and *Ceramics & Silverware*. The others cost $450–$650.

**Upgrades:**

- Police hot-sheet
- Display cabinet (stash of 8)
- Steady hands and a workshop assistant (extra inspection actions)
- Silver tongue (better haggling)
- 10× loupe (flags forged marks)
- Auction contacts (+12% at auction)

## Seller types

- **Attic clearers** often don't know what they have. This is where the bargains are.
- **Heirs** usually know the maker and price fairly.
- **Fast talkers** ask high and carry the most fakes, reproductions and restorations.
- **Nervous sellers** want quick cash, and they're the usual source of stolen goods.

## Files

- `index.html`: layout
- `style.css`: styles
- `game.js`: game logic and procedurally drawn SVG items
