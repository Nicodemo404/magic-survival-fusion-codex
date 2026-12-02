# Magic Survival - Fusion Codex (v0.9941)

An offline-first Progressive Web App (PWA) and interactive reference tool for Magic Survival v0.9941, built for the community on r/magic_survival. Covers all 63 verified combinations, including the 3 Magic Circle support combinations and Deus Ex Machina (Overmind + 3rd combination only).

Hosted on GitHub Pages with zero external runtime dependencies, self-contained assets, and installable on Android and iOS.

---

## Features

- Dual-Slot Smart Combinator: Instant lookup between base magics, Lv.4 / Lv.7 trait selectors, elemental filters, and 14 functional scaling categories.
- Build Planner: Dedicated slots for Lv.25, Lv.50, and Lv.75 combination magics (plus 2 GoC Bonus slots while Gate of Creation is pinned and 1 DoP Bonus slot with the Domain of Power artifact, max 6) with automatic conflict detection, real artifact names per Main Magic (Mastery synergy sets marked), Combination Magic boosters, the class and test subject tied to each Main Magic, and an in-run leveling checklist.
- Verified Game Data: 182 artifacts, 63 synergies, 24 classes and 25 test subjects transcribed from the v0.9941 in-game Encyclopedia, class-select and Test Subject screens, with a searchable Artifact & Synergy Index in the Codex tab.
- In-Game Icons: 349 icons (55 magics, 182 artifacts, 63 synergies, 24 classes, 25 test subjects) cropped from the game, packed into 5 sprite sheets and shown next to every magic, artifact, synergy, class and test subject.
- Damage Numbers: every combination shows its Main Magic's Encyclopedia base damage, the card's fusion multiplier, the resulting fusion base damage, the trait multiplier (separate tag) and, for ultimates, the ultimate value checked against the community-published numbers (17/17 match). Combinations sharing a Main Magic are compared side by side (base damage per hit only, not DPS).
- Magic Index: all 21 active magics (base stats, Lv.4 / Lv.7 traits, per-level upgrades and Enchant), 34 passives / special passives and 22 talents.
- Ultimates: all 24 ultimates with their required class (or test subject), multiplier and computed base damage, checked against community-reported values (20 match; the rest are not a flat multiplier).
- Stat Sources & Stacking: every source of 17 stats (ATK, Amplify, All Magic Damage, Crit, Cooldown, Size, HP, ...) and how each stat stacks, from the community "MS Stat Breakdown" sheet by DolgerMS.
- Community sources: level-ups, talents and ultimate classes come from the Magic Survival Calculator data-mine by SunlessDriedTomatoes, cross-checked against the in-game capture (base stats and traits match 100%).
- Share and Export: Share builds via URL hash (#build=...) and copy formatted Markdown tables ready for r/magic_survival.
- Offline PWA: Pre-cached app shell and assets via Service Worker with isolated storage scope. Code and data are network-first (always the latest version online, cached copy offline); images stay cache-first.
- Design D "Encyclopedia": black cut-paper cards with a chalk edge on the game's graphite backdrop, art-first combination tiles, the in-game text colours (green main, pink material) and handwritten Patrick Hand titles; detail sheets laid out like the in-game card; the Build Planner split into Build / Run / Gear (spec: design/DESIGN_D.md).
- In-Game Card Inspector: Mechanics, buff stats, penalty stats, artifact scaling guidance, and full-resolution screenshot viewer.
- Global Search: one search (header button or the / key) over every combination, ultimate, magic, artifact, synergy, class and test subject; each result opens its own sheet, and Back returns to the results.
- Run Tracker: add the artifacts you hold during a run to see every active synergy and the ones a single artifact away (Magnum Opus lowers each requirement by one).
- Saved Builds: name and keep several builds on the device; load them back into the planner.
- Ultimate Checklist: pick the run's class and test subject to see which pinned combinations meet their ultimate's class / subject requirement.
- Support Calculator: Overmind, Deus Ex Machina, Gate of Creation and Perpetual Engine sheets compute their bonuses from the card numbers (unconfirmed rules show both readings).

---

## Maintenance Scripts

```text
python scripts/prepare_assets.py --only <id>[,<id>]   # screenshots in ../Lvl -> assets/thumbs + assets/cards (.webp)
python scripts/build_sw.py --cache ms-codex-v09941-vN  # resync sw.js precache list + bump cache key in sw.js & js/state.js
python scripts/build_game_data.py                      # ../research/ingame_*.{json,md} + icons -> data/artifacts, classes_subjects, magics + assets/icons sprites
python scripts/build_stats_data.py                     # community stat sheet -> data/stats_v09941.json
python scripts/make_og_banner.py                       # assets/og-banner.png link preview (counts read from data)
python scripts/verify_app.py                           # data, asset, precache, cache-key and CSP integrity checks
python -m pytest tests -q                              # Playwright smoke tests in the installed Chrome (python -m pip install playwright pytest)
python tests/style_snapshot.py --save base.json        # computed-style snapshot of 30 UI states; --compare base.json after a CSS change
```

---

## Directory Structure

```text
Code/
|-- index.html
|-- styles.css
|-- js/      (ES modules: main.js entry, state, build, combinator, planner, inspector, details, codex, search, tracker, builds, calc)
|-- manifest.json
|-- sw.js
|-- data/
|   |-- combinations_v09941.json
|   |-- filter_taxonomy_v09941.json
|   |-- classes_subjects_v09941.json
|   |-- artifacts_v09941.json
|   |-- magics_v09941.json
|   `-- stats_v09941.json
|-- assets/
|   |-- icon-192.png
|   |-- icon-512.png
|   |-- icon-maskable-512.png
|   |-- og-banner.png
|   |-- icons/   (icons.css + magic/artifact/synergy/class/subject .webp sprites)
|   |-- fonts/   (fonts.css + latin woff2: Inter, Patrick Hand; SIL OFL 1.1, see LICENSE.md)
|   |-- ui/      (chalk-edge SVG frames of Design D: chalk-lg, chalk-sm, chalk-top)
|   |-- thumbs/
|   `-- cards/
|-- tests/   (test_app.py smoke tests, style_snapshot.py, conftest.py)
`-- scripts/
    |-- prepare_assets.py
    |-- build_sw.py
    |-- build_game_data.py
    |-- build_stats_data.py
    |-- make_og_banner.py
    `-- verify_app.py
```

---

## Disclaimer

Unofficial fan-made tool. Magic Survival and all in-game assets belong to LEME.
