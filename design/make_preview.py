"""Build design/preview.html: the current app next to three redesign palettes (A, B, C) on real game data.

Static markup (no data fetch), so it also opens from the file system. Not linked from the app and not in sw.js.
Usage: python design/make_preview.py
"""
import html
import json
from pathlib import Path

CODE = Path(__file__).resolve().parent.parent
OUT = CODE / "design" / "preview.html"
esc = html.escape


def load(name):
    return json.loads((CODE / "data" / name).read_text(encoding="utf-8"))


db, mg, cs = load("combinations_v09941.json"), load("magics_v09941.json"), load("classes_subjects_v09941.json")
COMBO = {c["id"]: c for c in db["combinations"]}
MAGIC = {m["id"]: m for m in mg["magics"]}
ULT = {u["combination_id"]: u for u in mg["ultimates"]}
CLASS = {c["id"]: c for c in cs["classes"]}
NUMS = mg["combination_numbers"]
CATEGORY = {"aoe": "AoE", "nuke": "Nuke", "support": "Support"}

THEMES = [
    ("a", "A · Charcoal & Chalk", "Balanced charcoal with one muted ochre accent."),
    ("b", "B · Ink & Slate", "Monochrome, no gold: the accent is a misty silver."),
    ("c", "C · Umber & Ash", "Warmer sketchbook tones with a warm sand accent."),
]

ICON = {
    "mark": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" opacity=".55"/><path d="M12 2.5l4.12 18.06L4.57 6.08l16.69 8.03H2.74l16.69-8.03L7.88 20.56z"/></svg>',
    "search": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    "filter": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
    "star": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',
    "combinator": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity=".55"/><path d="M12 3.5l3.4 14.9L5.9 6.6l13.7 6.6H4.4l13.7-6.6-9.5 11.8z"/></svg>',
    "planner": '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
    "codex": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v16H6.5A1.5 1.5 0 0 0 5 20.5z"/><path d="M5 20.5A1.5 1.5 0 0 0 6.5 22H19"/></svg>',
    "chev": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    "close": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    "gear": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    "left": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    "right": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
}


def magic_name(mid):
    return MAGIC[mid]["name"] if mid in MAGIC else COMBO.get(mid, {}).get("name", mid)


def ico(mid, cls="ico-s"):
    if mid in MAGIC:
        return f'<span class="ico ico-magic ico-magic-{esc(mid)} {cls}" aria-hidden="true"></span>'
    if mid in COMBO:
        return f'<img class="thumb-mini {cls}" src="../assets/thumbs/{esc(mid)}.webp" alt="">'
    return ""


def recipe_rows(c):
    main = f'<div class="rline main"><span class="dot"></span>{ico(c["main"]["magic_id"])}<span class="rname">{esc(magic_name(c["main"]["magic_id"]))}</span><span class="rattr">{esc(c["main"]["attribute"])}</span></div>'
    if c.get("recipe"):
        mat = f'<div class="rline rule"><span class="dot"></span><span class="rattr">{esc(c["material"]["attribute"])}</span></div>'
    else:
        mat = f'<div class="rline mat"><span class="dot"></span>{ico(c["material"]["magic_id"])}<span class="rname">{esc(magic_name(c["material"]["magic_id"]))}</span><span class="rattr">{esc(c["material"]["attribute"])}</span></div>'
    return main + mat


def card(cid, pinned=False):
    c = COMBO[cid]
    u = ULT.get(cid)
    meta = esc(CATEGORY[c["category"]]) + (f' <span class="sep">·</span> <span class="ult">{esc(u["ultimate"])} ult</span>' if u else "")
    return f'''
      <article class="card{' is-pinned' if pinned else ''}">
        <img class="thumb" src="../assets/thumbs/{esc(cid)}.webp" alt="">
        <div class="card-body">
          <div class="card-top"><h3 class="card-title">{esc(c["name"])}</h3><button type="button" class="pin" aria-label="Pin">{ICON["star"]}</button></div>
          <div class="card-meta">{meta}</div>
          <div class="recipe">{recipe_rows(c)}</div>
        </div>
      </article>'''


def appbar():
    return f'''
      <header class="appbar">
        <div class="brand"><span class="brand-mark">{ICON["mark"]}</span><span class="brand-text"><strong>Magic Survival</strong><span>Fusion Codex · v0.9941</span></span></div>
        <button type="button" class="icon-btn" aria-label="Search">{ICON["search"]}</button>
      </header>'''


def tabbar(active):
    tabs = [("combinator", "Combinator"), ("planner", "Planner"), ("codex", "Codex")]
    return '<nav class="tabbar">' + "".join(
        f'<span class="tab{" on" if k == active else ""}">{ICON[k]}<span>{label}</span></span>' for k, label in tabs) + "</nav>"


def combinator_screen():
    cards = "".join(card(cid, pinned=(cid == "empyrean_wrath")) for cid in ["empyrean_wrath", "telekinetic_sword", "overmind", "snowflake_blossom", "blaster"])
    return f'''
      <div class="screen">
        <div class="searchrow"><div class="search">{ICON["search"]}<span>Search combinations</span></div><button type="button" class="btn-soft">{ICON["filter"]}<span>Filters</span></button></div>
        <div class="chips"><span class="chip on">All</span><span class="chip">AoE</span><span class="chip">Nuke</span><span class="chip">Support</span></div>
        <div class="count">63 combinations</div>
        {cards}
      </div>'''


def sheet_body(cid="empyrean_wrath"):
    c, u, n = COMBO[cid], ULT[cid], NUMS[cid]
    cls = CLASS[u["required_class_id"]]
    main_name = magic_name(c["main"]["magic_id"])
    rows = [
        (f'{esc(main_name)} base damage', f'{n["main_base_damage"]:g}', ""),
        (f'{esc(main_name)} cooldown', esc(n["main_cooldown"]), ""),
        ("Fusion multiplier (card)", f'×{n["fusion_multiplier"]:g}', ""),
        ("Fusion base damage", f'{n["fusion_base_damage"]:g}', "hi"),
        (f'{esc(u["ultimate"])} ultimate ×{u["multiplier"]:g}', f'{u["computed_base_damage"]:g}', "hi"),
    ]
    numbers = "".join(f'<div class="nrow"><span>{a}</span><span class="nval {k}">{b}</span></div>' for a, b, k in rows)
    text = "".join(f"<p>{esc(t)}</p>" for t in c["mechanics"] + c["buffs"])
    return f'''
        <img class="hero" src="../assets/thumbs/{esc(cid)}.webp" alt="">
        <div class="sheet-head">
          <div class="eyebrow">{esc(CATEGORY[c["category"]])} · Lightning</div>
          <h2 class="sheet-title">{esc(c["name"])}</h2>
          <div class="sheet-sub"><span class="ult">{esc(u["ultimate"])} ult</span> needs <span class="link">{esc(cls["name"])}</span></div>
        </div>
        <section class="block"><h4>Recipe</h4>
          <div class="recipe big">{recipe_rows(c)}</div>
          <div class="legend"><span class="dot main"></span>Main, scales with its artifacts <span class="dot mat"></span>Material, consumed</div>
        </section>
        <section class="block"><h4>Damage numbers</h4>{numbers}</section>
        <section class="block"><h4>Card text</h4><div class="cardtext">{text}</div></section>
        <div class="actions"><button type="button" class="btn-primary">Pin to build</button><button type="button" class="btn-soft">Find compatible</button></div>'''


def sheet_screen():
    return f'''
      <div class="sheet-backdrop"></div>
      <div class="sheet">
        <button type="button" class="icon-btn sheet-close" aria-label="Close">{ICON["close"]}</button>
        <div class="sheet-scroll">{sheet_body()}</div>
      </div>'''


def planner_screen():
    slots = [("Lv.25", "empyrean_wrath"), ("Lv.50", "overmind"), ("Lv.75", "deus_ex_machina")]
    rows = "".join(f'''
          <div class="slot"><span class="slot-lv">{lv}</span><img class="slot-thumb" src="../assets/thumbs/{cid}.webp" alt=""><div class="slot-body"><div class="slot-name">{esc(COMBO[cid]["name"])}</div><div class="slot-sub">{esc(magic_name(COMBO[cid]["main"]["magic_id"]))} + {esc(COMBO[cid]["material"]["attribute"] if COMBO[cid].get("recipe") else magic_name(COMBO[cid]["material"]["magic_id"]))}</div></div><span class="chev">{ICON["chev"]}</span></div>''' for lv, cid in slots)
    return f'''
      <div class="screen">
        <div class="seg"><span class="on">Build</span><span>Run</span><span>Gear</span></div>
        <div class="row-between"><h2 class="screen-title">Your build</h2><span class="count">3 / 3 slots</span></div>
        <div class="slots">{rows}</div>
        <div class="toggle-row"><div><div class="slot-name">Domain of Power</div><div class="slot-sub">Its extra slot stays closed after Deus Ex Machina</div></div><span class="switch on"><span></span></span></div>
        <div class="actions"><button type="button" class="btn-soft">Copy Reddit table</button><button type="button" class="btn-soft">Share link</button></div>
        <div class="list-row"><span>Saved builds</span><span class="muted">2 saved</span><span class="chev">{ICON["chev"]}</span></div>
        <div class="list-row"><span>Ultimates for this build</span><span class="muted">Stormbringer</span><span class="chev">{ICON["chev"]}</span></div>
      </div>'''


def phone(theme, label, inner, active):
    return f'''
    <figure class="phone-wrap">
      <figcaption>{label}</figcaption>
      <div class="phone theme-{theme}">{appbar()}{inner}{tabbar(active)}</div>
    </figure>'''


def desktop(theme):
    grid = "".join(card(cid, pinned=(cid == "empyrean_wrath")) for cid in
                   ["empyrean_wrath", "telekinetic_sword", "overmind", "snowflake_blossom", "blaster", "astrape"])
    chips = lambda items: "".join(f'<span class="chip{" on" if i == 0 else ""}">{esc(x)}</span>' for i, x in enumerate(items))
    return f'''
    <div class="desk theme-{theme}" id="desk">
      <header class="desk-bar">
        <div class="brand"><span class="brand-mark">{ICON["mark"]}</span><span class="brand-text"><strong>Magic Survival</strong><span>Fusion Codex · v0.9941</span></span></div>
        <nav class="desk-tabs"><span class="on">Combinator</span><span>Build Planner</span><span>Codex</span></nav>
        <div class="search desk-search">{ICON["search"]}<span>Search everything</span><kbd>/</kbd></div>
      </header>
      <div class="desk-body">
        <aside class="desk-side">
          <h4>Magics</h4>
          <div class="select">Any magic</div><div class="select">Any magic</div>
          <h4>Category</h4><div class="chips wrap">{chips(["All", "AoE", "Nuke", "Support"])}</div>
          <h4>Element</h4><div class="chips wrap">{chips(["All", "Fire", "Ice", "Lightning", "Arcane", "Storm"])}</div>
          <h4>Scaling</h4><div class="checks"><span>Cooldown</span><span>Size</span><span>Duration</span><span>Projectiles</span></div>
        </aside>
        <main class="desk-main"><div class="count">63 combinations</div><div class="desk-grid">{grid}</div></main>
        <aside class="desk-detail">{sheet_body()}</aside>
      </div>
    </div>'''


# ---------- D · Encyclopedia (Claude's own direction: built from the game's own card language) ----------
# Black cut-paper cards with a rough chalk edge on the game's graphite backdrop, art-first centred tiles,
# the in-game text colour code (green main, pink material, blue buffs, red penalties, yellow numbers),
# a handwritten title face and the game's grey star for pinning.

def d_recipe(c, long=False):
    if c.get("recipe"):
        rule = c["material"]["attribute"] if long else f'{c["recipe"]["slot"]}rd slot only'
        return f'<span class="d-rule">{esc(magic_name(c["main"]["magic_id"]))} + {esc(rule)}</span>'
    main, mat = magic_name(c["main"]["magic_id"]), magic_name(c["material"]["magic_id"])
    if long:
        return (f'<span class="d-main">{esc(main)} ({esc(c["main"]["attribute"])})</span> + '
                f'<span class="d-mat">{esc(mat)} ({esc(c["material"]["attribute"])})</span>')
    return f'<span class="d-main">{esc(main)}</span> + <span class="d-mat">{esc(mat)}</span>'


def d_tile(cid, pinned=False):
    c = COMBO[cid]
    u = ULT.get(cid)
    # the ultimate is a corner mark (its name is in the sheet), so a tile never grows a line for it
    ult = f'<span class="d-ult" title="Ultimate: {esc(u["ultimate"])}">Ult</span>' if u else ""
    return f"""
        <article class="d-tile d-paper{' is-pinned' if pinned else ''}">
          {ult}
          <button type="button" class="d-star" aria-label="Pin">{ICON["star"]}</button>
          <img class="d-art" src="../assets/thumbs/{esc(cid)}.webp" alt="">
          <h3 class="d-name">{esc(c["name"])}</h3>
          <div class="d-recipe">{d_recipe(c)}</div>
        </article>"""


def d_appbar():
    return f"""
      <header class="d-appbar">
        <span class="d-wordmark">Magic Survival</span>
        <span class="d-appbar-actions"><button type="button" class="d-icon" aria-label="Search">{ICON["search"]}</button><button type="button" class="d-icon" aria-label="Offline and install">{ICON["gear"]}</button></span>
      </header>"""


def d_tabbar(active):
    tabs = [("combinator", "Combinator"), ("planner", "Planner"), ("codex", "Codex")]
    return '<nav class="d-tabbar d-paper">' + "".join(
        f'<span class="d-tab{" on" if k == active else ""}">{ICON[k]}<span>{label}</span>{'<b class="d-badge">3/3</b>' if k == "planner" else ""}</span>' for k, label in tabs) + "</nav>"


def d_combinator():
    tiles = "".join(d_tile(cid, pinned=(cid == "empyrean_wrath")) for cid in
                    ["empyrean_wrath", "telekinetic_sword", "overmind", "snowflake_blossom", "deus_ex_machina", "blaster"])
    return f"""
      <div class="d-screen">
        <div class="d-searchrow"><div class="d-search d-paper sm">{ICON["search"]}<span>Search combinations</span></div><button type="button" class="d-btn d-paper sm" aria-label="Filters">{ICON["filter"]}</button></div>
        <div class="d-chips"><span class="on">All</span><span>AoE</span><span>Nuke</span><span>Support</span><span class="d-count">63</span></div>
        <div class="d-grid">{tiles}</div>
      </div>"""


def d_sheet_body(cid="empyrean_wrath"):
    c, u, n = COMBO[cid], ULT[cid], NUMS[cid]
    cls = CLASS[u["required_class_id"]]
    lines = "".join(f"<p>{esc(x)}</p>" for x in c["mechanics"]) \
        + "".join(f'<p class="d-buff">{esc(x)}</p>' for x in c["buffs"]) \
        + "".join(f'<p class="d-pen">{esc(x)}</p>' for x in c["penalties"])
    main_name = magic_name(c["main"]["magic_id"])
    nums = [
        (f"{main_name} base damage", f'{n["main_base_damage"]:g}'),
        (f"{main_name} cooldown", n["main_cooldown"]),
        ("Fusion multiplier", f'×{n["fusion_multiplier"]:g}'),
        ("Fusion base damage", f'{n["fusion_base_damage"]:g}'),
        (f'{u["ultimate"]} ultimate ×{u["multiplier"]:g}', f'{u["computed_base_damage"]:g}'),
    ]
    rows = "".join(f'<div class="d-nrow"><span>{esc(a)}</span><span class="d-num">{esc(b)}</span></div>' for a, b in nums)
    return f"""
        <img class="d-hero" src="../assets/thumbs/{esc(cid)}.webp" alt="">
        <h2 class="d-title">{esc(c["name"])}</h2>
        <div class="d-recipe d-long">{d_recipe(c, long=True)}</div>
        <hr class="d-rule-line">
        <div class="d-text">{lines}</div>
        <div class="d-section">Damage numbers</div>
        <div class="d-numbers">{rows}</div>
        <div class="d-ultline">Ultimate <span class="d-num">{esc(u["ultimate"])}</span> needs the <span class="d-link">{esc(cls["name"])}</span> class</div>
        <div class="d-sheet-actions"><button type="button" class="d-star big is-on" aria-label="Pinned">{ICON["star"]}</button><button type="button" class="d-textbtn">Find compatible</button></div>"""


def d_sheet():
    return f"""
      <div class="d-dim"></div>
      <div class="d-sheet d-paper">
        <button type="button" class="d-icon d-close" aria-label="Close">{ICON["close"]}</button>
        <div class="d-sheet-scroll">{d_sheet_body()}</div>
      </div>"""


def d_planner():
    slots = [("Lv.25", "empyrean_wrath"), ("Lv.50", "overmind"), ("Lv.75", "deus_ex_machina")]
    cards = "".join(f"""
          <div class="d-slot d-paper"><button type="button" class="d-slot-x" aria-label="Remove">{ICON["close"]}</button><span class="d-lv">{lv}</span><img class="d-slot-art" src="../assets/thumbs/{cid}.webp" alt=""><span class="d-slot-name">{esc(COMBO[cid]["name"])}</span><span class="d-slot-move"><button type="button" aria-label="Move left"{" disabled" if i == 0 or COMBO[cid].get("recipe") else ""}>{ICON["left"]}</button><button type="button" aria-label="Move right"{" disabled" if i >= 1 else ""}>{ICON["right"]}</button></span></div>""" for i, (lv, cid) in enumerate(slots))
    return f"""
      <div class="d-screen">
        <div class="d-seg"><span class="on">Build</span><span>Run</span><span>Gear</span></div>
        <h2 class="d-heading">Your build</h2>
        <div class="d-slots">{cards}</div>
        <div class="d-panel d-paper">
          <div class="d-row"><div><div class="d-row-title">Domain of Power</div><div class="d-row-sub">Extra slot closed after Deus Ex Machina</div></div><span class="d-switch on"><span></span></span></div>
          <hr class="d-rule-line">
          <div class="d-row"><div class="d-row-title">Saved builds</div><span class="d-row-sub">2 saved {ICON["chev"]}</span></div>
          <hr class="d-rule-line">
          <div class="d-row"><div class="d-row-title">Ultimate</div><span class="d-row-sub"><span class="d-num">Stormbringer</span> · Shaman {ICON["chev"]}</span></div>
        </div>
        <div class="d-actions"><button type="button" class="d-btn d-paper sm wide">Copy Reddit table</button><button type="button" class="d-btn d-paper sm wide">Share link</button></div>
      </div>"""


def d_phone(label, inner, active):
    return f"""
    <figure class="phone-wrap">
      <figcaption>{label}</figcaption>
      <div class="phone theme-d">{d_appbar()}{inner}{d_tabbar(active)}</div>
    </figure>"""


def d_desktop():
    tiles = "".join(d_tile(cid, pinned=(cid == "empyrean_wrath")) for cid in
                    ["empyrean_wrath", "telekinetic_sword", "overmind", "snowflake_blossom", "deus_ex_machina", "blaster", "astrape", "avatar"])
    chips = lambda items: "".join(f'<span class="{"on" if i == 0 else ""}">{esc(x)}</span>' for i, x in enumerate(items))
    return f"""
    <div class="desk theme-d" id="desk-d">
      <header class="d-deskbar">
        <span class="d-wordmark">Magic Survival</span>
        <nav class="d-desktabs"><span class="on">Combinator</span><span>Build Planner</span><span>Codex</span></nav>
        <div class="d-search d-paper desk">{ICON["search"]}<span>Search everything</span></div>
      </header>
      <div class="d-deskbody">
        <aside class="d-side d-paper">
          <div class="d-section">Magics</div><div class="d-select">Any magic</div><div class="d-select">Any magic</div>
          <div class="d-section">Category</div><div class="d-chips col">{chips(["All", "AoE", "Nuke", "Support"])}</div>
          <div class="d-section">Element</div><div class="d-chips col">{chips(["All", "Fire", "Ice", "Lightning", "Arcane"])}</div>
        </aside>
        <main class="d-deskmain"><div class="d-grid four">{tiles}</div></main>
        <aside class="d-deskdetail d-paper">{d_sheet_body()}</aside>
      </div>
    </div>"""


def page():
    rows = []
    for key, title, note in THEMES:
        rows.append(f'''
  <section class="variant">
    <h2>{esc(title)}</h2><p>{esc(note)}</p>
    <div class="phones">
      {phone(key, "Combinator", combinator_screen(), "combinator")}
      {phone(key, "Combination sheet", sheet_screen(), "combinator")}
      {phone(key, "Build Planner · Build", planner_screen(), "planner")}
    </div>
  </section>''')
    theme_buttons = '<button type="button" class="seg-btn on" data-theme="d">D</button>' + "".join(
        f'<button type="button" class="seg-btn" data-theme="{k}">{esc(t.split(" · ")[0])}</button>' for k, t, _ in THEMES)
    d_section = f"""
  <section class="variant own">
    <h2>D · Encyclopedia (Claude's own direction)</h2>
    <p>Built from the game's own card: black cut-paper cards with a chalk edge on the game's graphite backdrop, art-first tiles, the in-game text colours (green main, pink material, blue buffs, yellow numbers), the handwritten title face Patrick Hand and the game's grey star.</p>
    <div class="phones">
      {d_phone("Combinator", d_combinator(), "combinator")}
      {d_phone("Combination sheet", d_sheet(), "combinator")}
      {d_phone("Build Planner · Build", d_planner(), "planner")}
    </div>
  </section>"""
    font_tiles = "".join(d_tile(cid, pinned=(cid == "empyrean_wrath")) for cid in
                         ["empyrean_wrath", "telekinetic_sword", "snowflake_blossom", "neutron_generation", "heart_of_lightning", "deus_ex_machina"])
    font_head = ('<div class="font-head"><span class="d-wordmark">Magic Survival</span>'
                 '<h2 class="d-title">Deus Ex Machina</h2><h2 class="d-heading">Your build</h2></div>')
    fonts = [("font-ink", "Ink Free (Windows only, reference)"), ("font-ph", "Patrick Hand"),
             ("font-nanum", "Nanum Pen Script"), ("font-shadows", "Shadows Into Light Two"),
             ("font-caveat", "Caveat"), ("font-coming", "Coming Soon")]
    font_cols = "".join(
        f'<figure class="phone-wrap"><figcaption>{esc(label)}</figcaption><div class="phone short theme-d {cls}">'
        f'<div class="d-screen flat">{font_head}<div class="d-grid">{font_tiles}</div></div></div></figure>'
        for cls, label in fonts)
    font_section = f"""
  <section class="variant own fonts">
    <h2>Title font for D: six handwritten faces</h2>
    <p>Same wordmark, sheet title, heading and six tiles; only the handwritten face changes. Sizes are tuned per
    face so names look equally large. Ink Free is only a reference: it exists on Windows only and cannot ship.</p>
    <div class="phones">
      {font_cols}
    </div>
  </section>"""
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self'; style-src 'self'; font-src 'self'; script-src 'self'; frame-src 'self';">
<title>Fusion Codex · Redesign preview</title>
<link rel="icon" href="../assets/icon-192.png">
<link rel="stylesheet" href="../assets/fonts/fonts.css">
<link rel="stylesheet" href="../assets/icons/icons.css">
<link rel="stylesheet" href="preview.css">
<script src="preview.js" defer></script>
</head>
<body>
<header class="page-head">
  <div>
    <h1>Fusion Codex · redesign preview</h1>
    <p>Real cards, icons and numbers from the v0.9941 data. Nothing here changes the app. Pick a palette, then the structure (search + filter sheet, Build / Run / Gear, desktop grid) goes into the real app step by step.</p>
  </div>
  <div class="switches">
    <div class="view-switch"><button type="button" class="seg-btn on" data-view="phone">Phone 360</button><button type="button" class="seg-btn" data-view="desktop">Desktop 1280</button></div>
    <div class="view-switch"><button type="button" class="seg-btn on" data-art="framed">Framed art</button><button type="button" class="seg-btn" data-art="blend">Blended art</button></div>
  </div>
</header>
<main id="phone-view">
  <section class="variant current">
    <h2>Current app (v21, live and interactive)</h2><p>The real app in a 360 px frame. Scroll and tap it to compare.</p>
    <div class="phones"><figure class="phone-wrap"><figcaption>Current</figcaption><iframe class="phone-frame" src="../index.html" title="Current app"></iframe></figure></div>
  </section>
  {d_section}
  {font_section}
  {"".join(rows)}
</main>
<main id="desktop-view" hidden>
  <div class="desk-toolbar"><span>Palette</span>{theme_buttons}</div>
  <div class="desk-stage" id="desk-stage">{d_desktop()}{desktop("a")}</div>
</main>
</body>
</html>
'''


OUT.write_text(page(), encoding="utf-8")
print(f"{OUT.relative_to(CODE)}: {OUT.stat().st_size // 1024} KB")
