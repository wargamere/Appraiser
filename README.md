# Appraiser's Desk

A small browser game about running an antiques counter. Sellers bring in curiosities. You inspect them, haggle, and decide whether to sell each item to a walk-in buyer or at the evening auction. Survive 10 days of rising rent and build up your shop along the way.

## Play

Open `index.html` in a browser. There's no build step and no dependencies.

Choose **Try a practice auction** to take a pocket watch to the rostrum. In the campaign, each evening lot has a guaranteed standing bid and a higher reserve. Both amounts show what reaches your till after the house fee. A missed reserve returns the item to your shelf and brings in no cash that night. Hot markets, auction fever, and recording both the mark and weight improve your odds. On the final campaign night, every consigned lot sells.

Choose **Inspect today’s case** on the title screen for a short museum challenge. Three pieces claim the same maker. Compare their stamps and weights with the catalog, then file the one piece you would acquire. The curator reveals the evidence for every lot. Everyone gets the same shipment each UTC day. Your inspections and first verdict are saved in this browser, separately from the shop campaign.

## The loop

1. **Morning paper.** *The Daily Gavel* lists hot and cold markets, police reports of stolen goods, and new kinds of items arriving in town.
2. **Six customers a day.**
   - **Sellers** bring an item. Inspect it, then haggle. Every lowball costs patience.
   - **Buyers** want something from your stash. Show them an item and negotiate a price. Some buyers spot fakes.
3. **Evening.** Deliver any commissions, then choose which stash items go to auction (the house keeps 10%). Anything you hold back waits for tomorrow's buyers. Then pay rent.
4. **Supplier.** Spend profits on tools, guides and upgrades.

## Easy to play

- **Deal panel:** the asking price and your wallet side by side, a price slider with − and + buttons, one big green **Offer** button, plus **Pay** and **Decline**.
- **Findings:** each clue is a one-line fact (mark, weight, condition, UV, acid, age, X-ray). Flaws have a **Point out** button that pushes the price down.
- **Catalog:** tabs for every category in town, a badge on the type that's on your desk, genuine marks and weights, and a price table by condition (Mint to Poor) for the item's era. It also has a *Spotting fakes* guide.
- **Hints:** three a day. Each one nudges you towards the next useful check, or estimates a fair price once everything checks out.
- **Condition:** sweep the loupe over most of the item to judge its condition for free.

## Variety and replay

- **Item variants:** each item type has several looks:
  - vases: three shapes
  - paintings: landscape, portrait, still life or seascape
  - coins: bust, shield or eagle
  - rings: solitaire, halo or signet
  - watches: cream, black or blue dials
  - teapots and coffee pots
  - rangefinder and twin-lens cameras
  - books with clasps
  - sabres with a basket or cross guard
- **Daily events** in the paper: an estate sale (lots of attic clearers), a forgery ring (more fakes), a collectors' convention (more buyers, who pay 15% more), an auction slump or auction fever, and celebrity collectors who pay double for a genuine piece in their category.
- **Endless mode:** after you finish the ten days you can keep the shop open, with rent rising 15% a day. Your longest run is recorded.
- **Collector's ledger:** a record, kept across games, of every genuine maker you've owned (39 in all). It's shown on the title screen and at game over.
- **Music:** a soft procedural music-box tune with its own 🎵 toggle.

## Haggling with evidence

Everything you discover can be used against the asking price. Once you've found a flaw, a **Point out…** button appears in the deal panel:

- 🛠 **Restoration** (found with UV): about 22% off.
- 🩹 **Poor condition** (graded by UV): about 13% off.
- ⏳ **Reproduction** (found with the dating kit): about 45% off.
- ❌ **"I think it's a fake"**: if you're right, the price collapses to scrap and you gain reputation. If you're wrong, the seller is insulted and you lose reputation. With lab proof (acid or X-ray), the accusation always lands.

## Commissions and reputation

Collectors send **commission letters**, such as *"A genuine Brevik pocket watch"* or *"Any genuine vase made in the 1910s or earlier"*, with a reward and a deadline. You deliver them in the evening before the auction. Collectors check everything: a fake, the wrong maker or a piece that's too young comes back to you and costs reputation.

**Reputation (★)** comes from happy buyers, great auction lots, caught forgeries and filled commissions. You lose it for false accusations, being caught trying to sell fakes, and stolen goods. Your shop rank rises from *Junk Peddler* through *Curio Shop*, *Antiques Dealer* and *Fine Arts House* to *Grand Curator*. Each rank brings perks: more customers a day, better pieces, buyers who pay more, and more commission slots.

## Also

- **Tutorial:** the first customer of a new game walks you through the loupe, catalog, scale and offer. You can skip it.
- **Save and continue:** the game saves at the start of every day, and the title screen offers *Continue*.
- **Shortcuts:** keys 1–7 pick up the tools, and Esc puts the current one down.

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

## Tools

Every tool is hands-on, and the item sits large on a velvet tray in the middle of the bench.

**Hand tools** are free to use:

- 🔎 **Loupe:** move a magnifying lens over the item. Maker's marks and engravings are printed too small to read with the naked eye. Hold the lens over one to read it.
- ⚖️ **Scale:** drag the item onto the brass postal scale, or click the scale. Fakes weigh too much or too little.
- 📖 **Catalog:** a reference book listing every maker's genuine mark, weight range and value. It needs the guide for that category.

**Lab tools** come from the supplier, and each use costs one of the customer's lab tests:

| Tool | Cost | How you use it | Reveals |
|---|---|---|---|
| 🔦 UV lamp | $450 | Sweep the beam over the item | Repairs glow green, plus the true condition grade |
| 🧪 Acid kit | $650 | Click a metal item to put a drop on it | Plated fakes fizz red |
| ⏳ Dating kit | $800 | Click the item to take a sample | Reproductions |
| 🦴 X-ray | $1,200 | Sweep the beam over the item | Modern staples in fakes, and hidden treasures |

## Progression

**Guides** expand the catalog's coverage. You start with *Jewelry & Coins* and *Ceramics & Silverware*. The others cost $450–$650.

**Upgrades:**

- Police hot-sheet
- Display cabinet (stash of 8)
- Steady hands and a workshop assistant (extra lab tests)
- Silver tongue (better haggling)
- 10× loupe (flags forged marks as you read them)
- Auction contacts (+12% at auction)

## Seller types

- **Attic clearers** often don't know what they have. This is where the bargains are.
- **Heirs** usually know the maker and price fairly.
- **Fast talkers** ask high and carry the most fakes, reproductions and restorations.
- **Nervous sellers** want quick cash, and they're the usual source of stolen goods.

## Look and feel

All art is drawn in code as SVG. There are no image files.

- **The shop.** An illustrated room with a damask wall, shelves of wares, a ship painting, a pendulum clock and a hanging lamp. The window's sky moves from morning to dusk as customers come and go, and the weather changes each day.
- **Customers.** Generated portraits (skin tone, hair, outfit, hats, glasses, jewellery) whose faces react as they lose patience. They blink, talk, and walk in and out.
- **Layout.** The customer's portrait and speech are on the left, the inspection bench with its big velvet tray and brass scale is in the middle, and your offer and notebook are on the right.
- **Items.** Shaded metal, glaze, wood, leather and gems, with scratches, tiny printed marks, hidden repairs and inner construction.
- **Tool effects.** A real magnifying lens follows the pointer. The UV and X-ray beams darken the bench and show a different view of the item inside the beam. Acid fizzes, the hourglass spins, the scale's needle swings, and coins fly to your cash.
- **Screens.** The menus are parchment, notes go into a lined notebook, the stash is a shelf of thumbnails, and the auction lots are revealed one at a time with a gavel.

## Files

- `index.html`: layout
- `style.css`: styles and animations
- `art.js`: procedural SVG art for items (normal, lens, UV and X-ray views), customers, the shop backdrop, the counter and the scale
- `game.js`: game logic, flow and rendering
- `museum.js`: daily museum cases, inspections and verdicts

Fonts come from Google Fonts (Playfair Display, Inter and Caveat), with system fonts as a fallback when offline.
