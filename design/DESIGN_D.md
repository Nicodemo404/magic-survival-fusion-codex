# Design D · "Encyclopedia" — Fusion Codex redesign spec

Status: chosen direction (2026-11-30), preview only. Nothing in the app uses it yet.
Preview: `design/preview.html` (built by `design/make_preview.py`, styles in `design/preview.css`, section "D").
Screenshots: `research/design_review_2026-11-30/` (`preview_D.png`, `preview_desk_D.png`, `D_before_after_360.png`).

## 1. Idea

The app should look like a page of the game's own Encyclopedia, not like a generic dark "fantasy" template.
Every rule below comes from the in-game cards (colours sampled from the pixels of the Empyrean Wrath card and
the Deus Ex Machina screenshot):

1. **Black cut-paper cards on graphite.** The game puts content on pure black cards with a rough, hand-torn edge,
   over a mid-grey backdrop (#414141). The combination art is drawn on pure black, so on a black card it blends
   with no tricks (no blend modes, no frames), and dark art such as Deus Ex Machina stays visible.
2. **Art first.** Players recognise combinations by their art. Tiles are centred like a miniature in-game card:
   art, name, recipe. No text-only list rows on the main screen.
3. **The game's own text colour code, for text only.** Green = Main magic, pink = Material, blue = buffs,
   red = penalties, yellow = numbers, purple = the DEM rule. Players already read this code in the game.
   Chrome (buttons, frames, tabs, chips) has no colour at all: cream on black or on graphite.
4. **Handwritten face for titles only** (the game titles are handwritten); Inter for everything else.
5. **The game's grey star** pins a combination (yellow when pinned).

What it removes from v21: pure-black page background, gold glow and gradients, the gold ring around every icon,
dotted underlines under links, the coloured category rail on cards, Philosopher and JetBrains Mono, teal / amber
category colours, multi-line helper subtitles under every panel.

## 2. Tokens

| Token | Value | Use | Source |
|---|---|---|---|
| `--g-bg` | `#3a3a3a` | page backdrop | game backdrop is `#414141`, a little darker for long reading |
| `--paper` | `#000000` | cards, sheets, tab bar, inputs | game card |
| `--cream` | `#f2f0e4` | primary text, active states | game title `#f8f8e8`, toned down against halation |
| `--cream-2` | `#b3b1a6` | secondary text; any small text on graphite | |
| `--cream-3` | `#7f7d74` | tertiary text, on black only | |
| `--main` | `#a8e098` | Main magic name | game card |
| `--mat` | `#d09898` | Material magic name | game card |
| `--buff` | `#98c0d0` | buff lines | game card |
| `--pen` | `#e06868` | penalty lines (black only) | game DEM card |
| `--num` | `#e8e0a8` | numbers, pinned star, switch on, Ult mark | game DEM card |
| `--rule-c` | `#d898e8` | rule-combination recipe (DEM) | game DEM card |
| `--star` | `#595959` | unpinned star | game star |
| `--hair` | `#262626` | dividers inside black cards | |

Contrast (WCAG): cream on black 18.4, cream-2 on black 9.8 / on graphite 5.3, cream-3 on black 5.1 but on graphite
only 2.8 (so never use cream-3 on graphite), green 13.8, pink 8.6, blue 10.8, red 6.3, yellow 15.7, purple 9.6 on
black; star grey 3.0 on black (icon, not text). Black card vs graphite 1.8, so cards separate clearly with no border.

## 3. Type

- Inter (local variable font, 400–700, `tabular-nums` for numbers) for all UI text: 15.5–14 body, 13 secondary,
  11.5–11 captions. Sentence case everywhere; no uppercase micro-labels.
- Handwritten display face: **Patrick Hand** (one weight, latin woff2, 23 KB, OFL) for the wordmark (23),
  sheet title (28), tile names (15.5), section headings (22) and slot names (13).
  History (2026-11-30 to 12-02, `design/preview.html`, section "Title font"): six faces were compared on real
  tiles. The user liked the light pen look of Windows' Ink Free, which cannot ship (Windows-only, Microsoft
  license); its closest open match, Shadows Into Light Two, was tried in the full design and judged hard to read.
  Patrick Hand is the most legible handwritten face at tile size and still matches the in-game lettering.
  Not chosen: Nanum Pen Script (wide, heavy), Caveat (italic, 73 KB), Coming Soon (no character), Gaegu (wide
  spacing, childish bold), Shadows Into Light Two (too thin to read at 15 px).

## 4. Components (phone, 360–412 px)

- **App bar** (56): wordmark left; search and settings icons right, on graphite. Settings opens a small black
  sheet with the offline status, cache count, Refresh and the install guide (they leave the Codex).
- **Search row**: black search field (42 high) + black square Filters button. Magic 1 / Magic 2, elements and
  scaling filters move into the Filters sheet.
- **Category row**: plain words All · AoE · Nuke · Support on graphite (active = cream semibold), count on the right.
- **Tile** (2 columns, gap 8): black chalk card, padding 10/8/10, art 66 % of the tile (max 124 px), name 15.5
  handwritten (max 2 lines), recipe 11.5 in green + pink (max 2 lines), "Ult" corner mark top-left when the
  combination has an ultimate, grey star top-right (40 px hit area). The DEM tile shows the short rule
  "Overmind + 3rd slot only"; the full rule stays in the sheet. Measured: 163 × 156 px at 360 wide,
  6 tiles fully visible on 360 × 760, 393 × 820 and 412 × 860 (the first version was 223 px tall, 4 per screen).
- **Combination sheet**: black chalk card over a dimmed graphite page, centred like the in-game card: art,
  handwritten title, coloured recipe "Main (trait) + Material (trait)", short divider, card text (buffs blue,
  penalties red), then left-aligned "Damage numbers" rows with yellow values, the ultimate line, the big star
  (pin) and "Find compatible" as a text button.
- **Build Planner**: text tabs Build / Run / Gear; "Your build" with slot cards in rows of 3 (Lv label, art,
  name, a small ✕ top-right, ‹ › at the bottom; arrows that would break a slot rule are disabled, DEM never
  moves). 5–6 slot builds wrap to a second row of 3. Then one black panel with rows (Domain of Power switch,
  Saved builds, Ultimate) and two black action buttons.
- **Tab bar** (64): black strip, icons + labels, active = cream; the Planner tab carries the build count badge
  ("3/3", yellow) so no Your Build strip is needed above the grid.
- **Chalk edge**: a static 9-slice `border-image` on a `::before` layer (`fill`, so it is also the black
  background): `chalk-lg.svg` about 3 px of roughness for cards, tiles, sheets and panels; `chalk-sm.svg`
  about 1.5 px for the search field and small buttons; `chalk-top.svg` for the tab bar (only the top edge is
  rough, it sits flush on the screen bottom). Generated by `design/make_chalk_svg.py`; the wobble repeats every
  36 px so `round` tiles it with no seam. No live SVG filter anywhere.

## 5. Desktop (1024 px and up)

Top bar with wordmark, centred text tabs, search field. Three columns: filters card (230) · art grid
(4 columns at 1280) · detail card (420) that stays open beside the grid. Phone styles stay the base;
desktop is added with `min-width` queries.

## 6. Decisions after Gemini's review (2026-11-30)

Each point was judged on its own; not every suggestion was taken.

| Point | Decision | Why |
|---|---|---|
| Live SVG filter on 63 tiles | **Changed** to static 9-slice SVGs (lg / sm / top-only) | Same roughness at every size, no repaint cost while scrolling, works the same in Safari |
| Graphite `#3a3a3a` vs `#414141` | **Kept** `#3a3a3a` | cream-2 stays at 5.3:1 on it; calmer for long night reading |
| Recipe colours on tiles | **Kept** green + pink on every tile | The Main / Material read in one glance is the most useful fact on a tile |
| Fade tile recipe colours (`opacity: .88`) | **Rejected** | Only lowers contrast; the cream handwritten name already leads by size and face |
| DEM tile text | **Taken**: "Overmind + 3rd slot only" | Keeps the DEM tile at two text lines like the others |
| Compact list view | **Not now** | 6 tiles per screen is enough; global search and filters cover scanning |
| Your Build strip above the grid | **Rejected**: count badge on the Planner tab instead | Measured: the strip pushed the grid down from 6 to 4 tiles per screen |
| Settings ⚙ next to search | **Taken** | Offline status and install guide are app chores, not Codex content |
| Slot ✕ and ‹ › | **Taken**, rule-aware (DEM fixed, GoC stays in a base slot) | The v17 reorder rules must stay visible in the new layout |
| Classes & Subjects as an art-tile grid | **Rejected**: list rows in one black panel, 40 px icons | Their icons are small sprites, not big art; tiles would look empty |
| Text screens as one black panel with hairline rows | **Taken** | Fewer edges, calmer pages |
| Toast with a `#262626` border | **Changed**: small black `chalk-sm` card above the tab bar, no border | Borders are what this design removes |
| Title font | **Patrick Hand**, after a six-face comparison on real tiles | Most legible at tile size; the Ink Free look-alike (Shadows Into Light Two) was too thin to read |

## 7. Screens not mocked yet (rules for the rollout)

- **Planner · Run**: one black panel per tool (Run Tracker, Leveling Checklist, Ultimate Checklist). Rows with
  hairlines; met requirements in `--main`, missing ones in `--pen`; active synergies titled in `--num`;
  "+ Add" for a one-away artifact as a small cream text button.
- **Planner · Gear**: Class & Subject per Main Magic and Artifact Priority as black panels; artifact rarity as a
  small text label (no coloured chip borders).
- **Codex**: text tabs on graphite (Magics · Classes · Artifacts · Stats · Rules); each list is one black panel
  with hairline rows; detail opens the same sheet.
- **Filters sheet / search sheet**: black chalk sheet over dimmed graphite; chips are cream words, active = cream
  semibold with a black fill; one hint line "Green = Main · Pink = Material" at the bottom of the Filters sheet.
- **Empty Planner**: one centred black card: handwritten "No build yet", one sentence, a "Browse combinations"
  button. No stack of empty panels.
- **Desktop Planner**: left column (about 420) Build, right column Run / Gear. **Desktop Codex**: the
  Combinator's three columns (tabs + filters · list · open detail).

## 8. Open points

1. Title font: decided (Patrick Hand).
2. Check the static chalk edge and the grid scroll on a real low-end Android phone.
3. Mock Run, Gear and Codex once the font is chosen.

## 9. Rollout plan (after approval)

1. Tokens + type + black-card component in `styles.css` (old visual layers removed).
2. Combinator: search row, Filters sheet, art grid, Planner tab count badge.
3. Combination and detail sheets in the in-game card layout.
4. Planner: Build / Run / Gear tabs. 5. Codex. 6. Desktop layout.

Progress: steps 1-2 shipped in v22, step 3 in v23 (sheets, incl. the floating desktop sheet), step 4 in v24
(Planner: Build / Run / Gear; Run is ordered by the run itself: class and subject for the ultimates, then
leveling, then the artifact tracker; the empty build is one card plus the panels that work without a build).
Each step: the 24 Playwright tests stay green, screenshots at 360 / 412 / 1280 are compared, nothing offline or
CSP-related changes (the handwritten font is self-hosted like Inter).
