"""Build data/stats_v09941.json: every stat's sources and stacking rule.

Source: "MS Stat Breakdown" community spreadsheet by DolgerMS (OneDrive, updated 2026-09-29), transcribed
2026-11-28. Values are the max value of each source; totals are the sheet's theoretical maximum (not
reachable in one run). Sources the sheet itself marks as unrealistic / estimate keep that flag.

Usage: python scripts/build_stats_data.py
"""
import json
from pathlib import Path

CODE_DIR = Path(__file__).resolve().parent.parent
OUT = CODE_DIR / "data" / "stats_v09941.json"

# (id, name, unit, base, rule, special multipliers, [(source, value, flag)], sheet total)
U, E = "unrealistic", "estimate"
STATS = [
    ("atk", "ATK", "%", "100", "Base 100 + every source added together.",
     ["Titan's Power: x1.5 on the total"],
     [("Subject (Arcanist)", 2), ("Class (Arcanist)", 5), ("Research (Intelligence)", 30), ("Research (Growth)", 25),
      ("Green Passive", 50), ("Yellow Passive", 27), ("Arcana", 15), ("War Magic", 8), ("Adrenaline", 5),
      ("Juggernaut", 10), ("Ruby", 12), ("Magic Scroll", 10), ("Spell Cape", 18), ("Bomb", 8), ("Diamond", 10),
      ("Mana Ore", 25), ("Wizard's Hat", 45, U), ("Starlight", 7), ("ASI", 30), ("Cyborg", 50), ("Abyss", 91),
      ("Uranium", 100), ("Cube", 10), ("Dragon's Magic", 40), ("Gaia", 265.5), ("Red Dragon", 40), ("Oracle", 15),
      ("Nuclear", 81.7, U), ("Monarch", 137, U), ("AGI", 100.8, U), ("War Machine", 20), ("Titan's Power", 546.5)],
     1940),
    ("amplify", "Amplify ATK", "%", "0", "Every source adds up (separate multiplier tag from ATK).",
     ["Dragon's Heart: x1.3 on the total"],
     [("Active Class (Arcanist)", 10), ("Blood Magic", 10), ("Meisner Effect", 25), ("Overmind", 181.5, U),
      ("Mana Circuit", 200, E), ("Pyramid", 189, "all synergies"), ("War Flag", 20),
      ("Magic Fountain", 100, "no cap; 20,000 orbs assumed"), ("Starlight", 7), ("Merlin's Cape", 25),
      ("Necronomicon", 50), ("Hunter", 25), ("Jet Engine", 20), ("Plasma", 40), ("Akashic Record", 59, "at Lv.118"),
      ("DNA", 53.3, "at minute 175"), ("Sacrosanct", 75), ("Dragon's Magic", 40), ("Crown", 231, U), ("Countess", 30),
      ("Red Dragon", 40), ("Zero to Hundred", 40), ("Chronos", 30, U), ("Architect", 100), ("AGI", 100.8, U),
      ("Dragon's Heart", 510.5)],
     2212),
    ("all_magic_damage", "All Magic Damage", "%", "0", "Every source adds up.",
     ["Arbiter: x1.25 on the total"],
     [("Scholar", 118), ("Mana Flame", 15), ("Starlight", 7), ("Halo", 30), ("Matrix", 100.8, U), ("Creation", 50),
      ("Transcendence", 255), ("Red Dragon", 40), ("The Fifth Element", 50), ("Nymph", 100), ("Arbiter", 191.5)],
     957),
    ("crit_rate", "Critical Strike Rate", "%", "3", "Base 3% + every source added together.", [],
     [("Subject (Magician)", 1), ("Class (Magician)", 3), ("Research", 6), ("Green Passive", 15),
      ("Yellow Passive", 9), ("Adrenaline", 5), ("Target", 6), ("Crow", 3), ("Radar", 9), ("Masked Ball", 5),
      ("Oculus", 20), ("Carnival", 16), ("Werewolf", 3), ("Cube", 5), ("Widowmaker", 10), ("Oracle", 5), ("Trickster", 7)],
     131),
    ("crit_damage", "Critical Strike Multiplier", "%", "200", "Base 200% + every source added together.",
     ["Heartbreaker: x1.25 on the total"],
     [("Green Passive", 45), ("Yellow Passive", 45), ("Smite", 30), ("Rainbow", 30), ("Crow", 25),
      ("Watcher's Eye", 50), ("Siege Hammer", 20), ("Assassination", 40), ("Ballista", 50), ("Executioner's Ax", 100),
      ("Cube", 15), ("Widowmaker", 130), ("Oracle", 15), ("Heartbreaker", 198.8)],
     994),
    ("cooldown", "All Magic Cooldown", "%", "0",
     "Multiplicative: remaining cooldown = (1 - a) x (1 - b) x ... for every source.", [],
     [("Research", 12), ("Subject (Archmage)", 1), ("Class (Archmage)", 3), ("Overmind", 35.4, U), ("DEM", 11.8, U),
      ("Green Passive", 15), ("Yellow Passive", 9), ("Silent Casting", 7), ("Magic Scroll", 3), ("Magic Grimoire", 5),
      ("Hourglass", 6), ("Harmony", 3), ("Diamond", 3), ("Black Cat", 9), ("AI Magic", 5),
      ("Accelerator", 44, "Frenzy Rune, no Cloaking"), ("Ouroboros", 15), ("Cube", 5), ("Oracle", 5), ("Chronos", 5)],
     90),
    ("size", "All Magic Size", "%", "0", "Every source adds up.",
     ["Amplifier: x1.28 on the total (not shown on the stat screen)"],
     [("Research", 12), ("Overmind", 60.5, U), ("Subject (Black Mage)", 2), ("Class (Black Mage)", 3),
      ("War Magic", 8), ("Green Passive", 15), ("Yellow Passive", 18), ("Gunpowder", 10), ("Bomb", 8),
      ("Uranium", 25), ("Cube", 5), ("Oracle", 5), ("Nuclear", 20), ("Amplifier", 53.6)],
     245),
    ("duration", "All Magic Duration", "%", "0", "Every source adds up.", [],
     [("Research", 20), ("Green Passive", 30), ("Yellow Passive", 27), ("Timekeeper", 12), ("Harp", 12),
      ("Harmony", 12), ("Pocket Watch", 24), ("Cube", 10), ("Oracle", 10), ("Steampunk", 12)],
     169),
    ("enemy_hp", "Enemy Max HP Reduction", "%", "0",
     "Multiplicative: enemy HP left = (1 - a) x (1 - b) x ...; Venom then raises the total reduction by x1.15. "
     "Damage multiplier = 1 / HP left.",
     ["Venom: x1.15 on the total reduction"],
     [("Priest", 3), ("Curse", 6), ("Sample", 3), ("Exorcism", 3), ("Basilisk", 10), ("Occult", 5),
      ("Genome Map", 20), ("Reaper's Scythe", 13), ("Holy Chest", 10), ("Wonderland", 9)],
     66.9),
    ("max_hp", "Max HP", "%", "100 (200 HP)", "Every source adds up; HP = 2 x total %.", [],
     [("Research (Vitality)", 70), ("Research (Growth)", 25), ("Green Passive", 100), ("Yellow Passive", 90),
      ("Guardian Angel", 30), ("Blood Pack", 30), ("Golem Core", 50), ("Diamond", 20), ("Second Heart", 50),
      ("Occult", 66.9), ("Gaia", 50), ("Cube", 20), ("DNA", 53.3, "at minute 175"), ("Oracle", 30),
      ("Archangel", 100)],
     885),
    ("hp_regen", "HP Regen / sec", "% Max HP", "0", "Every source adds up, as % of Max HP per second.", [],
     [("Research", 0.2), ("Priest", 0.3), ("Blood Pack", 0.3), ("Crucifix", 0.3), ("Holy Grail", 0.5),
      ("Rapture (Armageddon)", 0.1), ("Avalon", 0.1), ("Healing Factor", 0.5)],
     2.3),
    ("orb_recovery", "HP Orb Recovery", "%", "15% Max HP",
     "An orb heals 15% of Max HP; each source adds its % of that 15%.", [],
     [("Mandrake", 50), ("Green Passive", 50), ("Research", 35), ("Cube", 10), ("Oracle", 15), ("Elixir", 50)],
     46.5),
    ("damage_reduction", "Damage Reduction", "%", "0",
     "Multiplicative: damage taken = (1 - a) x (1 - b) x ... for every source.", [],
     [("Research", 20), ("Subject (Bishop)", 2), ("Class (Bishop)", 5), ("Juggernaut", 15), ("Crucifix", 12),
      ("Dragonscale", 30), ("Mana Shield", 50), ("Aegis", 10), ("Sacrosanct", 25), ("Paladin", 5)],
     87),
    ("evasion", "Evasion", "%", "0", "Every source adds up.", [],
     [("Research", 20), ("Subject (Jack o' Lantern)", 1), ("Shadow Cape", 10), ("Breeze", 8), ("Masked Ball", 5),
      ("Carnival", 5)],
     49),
    ("move_speed", "Movement Speed", "%", "100", "Base 100 + every source; Cloaking and Frenzy Rune are not shown on the stat screen.", [],
     [("Research", 20), ("Green Passive", 20), ("Yellow Passive", 18), ("Pioneer", 3), ("Adrenaline", 5),
      ("Broom", 10), ("Breeze", 8), ("Jet Engine", 5), ("Cube", 10), ("Oracle", 7.5), ("Cloaking", 20, "hidden"),
      ("Frenzy Rune", 25, "hidden")],
     251.5),
    ("pickup_range", "Pickup Range", "%", "0", "Every source adds up.", [],
     [("Research", 50), ("Subject (Archaeologist)", 5), ("Class (Archaeologist)", 20), ("Green Passive", 99),
      ("Yellow Passive", 90), ("Pioneer", 50), ("Spell Bag", 50), ("Lantern", 20), ("Oculus", 30),
      ("Clairvoyance", 100), ("Treasure Map", 30), ("Cube", 33), ("Oracle", 33)],
     610),
    ("mana", "Mana Acquisition", "%", "0", "Every source adds up.", [],
     [("Research", 20), ("Active Class (Archaeologist)", 10), ("Class (Scholar)", 5), ("Subject (Scholar)", 2),
      ("Sapphire", 12), ("Aurora", 15), ("Owl", 10), ("Cube", 25), ("Genius", 25), ("Genie", 10),
      ("Soul Harvest (Cloaking)", 33), ("Material Synthesis (Magic Circle)", 15)],
     182),
]

doc = {
    "meta": {
        "source": "MS Stat Breakdown (community spreadsheet by DolgerMS, updated 2026-09-29)",
        "note": "Max value of every source per stat and how the stat stacks. Totals are the sheet's theoretical "
                "maximum with every source at once, not a reachable build. Green / Yellow Passive = normal / bonus "
                "passive levels; Research = Talents; DEM = Deus Ex Machina.",
    },
    "stats": [
        {"id": i, "name": n, "unit": u, "base": b, "rule": r, "special": sp,
         "sources": [{"source": s[0], "value": s[1], **({"flag": s[2]} if len(s) > 2 else {})} for s in src],
         "sheet_total": t}
        for i, n, u, b, r, sp, src, t in STATS
    ],
}
OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False), encoding="utf-8")
print(f"stats: {len(STATS)} -> {OUT.name}")
