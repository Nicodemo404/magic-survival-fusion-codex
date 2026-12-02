"""Smoke tests for the Fusion Codex (Playwright + installed Chrome).

Run from Code/:  python -m pytest tests -q
"""
import re

import pytest

from style_snapshot import CODE_DIR

DEM_BUILD = "#build=astrape,overmind,deus_ex_machina&dop=1"
GOC_BUILD = "#build=astrape,blaster,gate_of_creation,avatar,brandish&dop=1"
SUPPORT = ["gate_of_creation", "overmind", "deus_ex_machina", "perpetual_engine"]


def test_loads_clean_and_offline_only(app):
    a = app()
    assert a.page.locator(".combo-card").count() == 63
    a.click("#nav-planner")
    a.click("#nav-codex")
    assert a.errors == []
    assert a.external == [], "the app must not request anything outside its own folder"


@pytest.mark.parametrize("width", [360, 1280])
@pytest.mark.parametrize("build", [DEM_BUILD, GOC_BUILD])
def test_no_horizontal_scroll(app, width, build):
    a = app(build, width=width)
    for tab in ("#nav-combinator", "#nav-planner", "#planner-tab-run", "#planner-tab-gear", "#nav-codex"):
        a.click(tab)
        assert a.js("document.documentElement.scrollWidth") <= width, tab


def test_search_finds_short_names(app):
    a = app()
    for term, combo in (("dem", "Deus Ex Machina"), ("goc", "Gate of Creation"), ("overmind", "Overmind")):
        a.page.fill("#search-input", term)
        a.page.wait_for_timeout(300)
        assert combo in a.page.locator(".combo-card .card-title").all_inner_texts(), term


def test_support_sheets_explain_themselves(app):
    a = app()
    for cid in SUPPORT:
        a.click(f'.combo-card[data-id="{cid}"]')
        assert a.page.locator("#modal-content .how-item").count() >= 4, cid
        a.click(".modal-close-btn")


def test_dem_needs_overmind_first(app):
    a = app()
    a.click('.btn-pin[data-pin-id="deus_ex_machina"]')
    assert "needs Overmind" in a.last_toast()
    assert a.js("location.hash") in ("", "#")


def test_dem_closes_the_slots_after_it(app):
    a = app(DEM_BUILD)
    a.click("#nav-planner")
    assert a.page.locator("#nav-planner-badge").inner_text() == "3/3"
    assert a.page.locator("#planner-slots-grid .planner-slot-card").count() == 3
    assert "no Magic Combination is possible" in a.page.locator("#planner-notes-container").inner_text()
    # DEM itself cannot move, and nothing can move below it
    assert a.page.locator('.btn-move-slot[data-move="2"]:not([disabled])').count() == 0
    assert a.page.locator('.btn-move-slot[data-move="1"][data-dir="1"]').is_disabled()


def test_removing_overmind_removes_dem(app):
    a = app(DEM_BUILD)
    a.click("#nav-planner")
    a.click('.btn-remove-slot[data-unpin="overmind"]')
    assert "Deus Ex Machina was removed too" in a.last_toast()
    assert "deus_ex_machina" not in a.js("location.hash")


def test_gate_of_creation_slots_and_reorder(app):
    a = app(GOC_BUILD)
    a.click("#nav-planner")
    labels = a.page.locator("#planner-slots-grid .slot-level-badge").all_inner_texts()
    assert labels == ["Lv.25", "Lv.50", "Lv.75", "GoC Bonus", "GoC Bonus", "DoP Bonus"]
    # Gate of Creation (slot 3) must stay in a base slot
    assert a.page.locator('.btn-move-slot[data-move="2"][data-dir="1"]').is_disabled()
    a.click('.btn-move-slot[data-move="0"][data-dir="1"]')
    assert a.js("location.hash").startswith("#build=blaster,astrape,gate_of_creation")


def test_reddit_export_rule_row(app):
    a = app(DEM_BUILD)
    a.js("() => { window.__copied = ''; navigator.clipboard.writeText = async t => { window.__copied = t; }; }")
    a.click("#nav-planner")
    a.click("#btn-copy-reddit")
    rows = [r for r in a.js("window.__copied").split("\n") if r.startswith("| Lv")]
    assert rows[-1] == "| Lv.75 | **Deus Ex Machina** | Requires Overmind (Combination Magic) | Available only in the 3rd combination |"
    assert "Lv.0" not in a.js("window.__copied")


def test_detail_sheets_and_back(app):
    a = app(DEM_BUILD)
    a.click("#nav-planner")
    a.click("#planner-tab-gear")
    a.click('#artifact-priority-list [data-detail^="artifact:"]')
    assert a.page.locator("#detail-modal.open").count() == 1
    first = a.page.locator("#modal-content .modal-title").first.inner_text()
    a.click('#modal-content [data-detail^="magic:"], #modal-content [data-detail^="synergy:"]')
    assert a.page.locator("#modal-content .modal-title").first.inner_text() != first
    a.click("#modal-content .detail-back")
    assert a.page.locator("#modal-content .modal-title").first.inner_text() == first


def test_codex_links(app):
    a = app()
    a.click("#nav-codex")
    a.click('#magic-kind-filters .filter-chip[data-magic-kind="passive"]')
    a.click('#magic-index-list .magic-entry-name[data-detail="magic:intelligence"]')
    assert a.page.locator("#modal-content .modal-title").first.inner_text() == "Intelligence"
    a.click(".modal-close-btn")
    a.click('#stat-filters .filter-chip[data-stat="cooldown"]')
    assert a.page.locator('#stat-detail [data-detail="combo:deus_ex_machina"]').count() == 1


def precache_count():
    sw = (CODE_DIR / "sw.js").read_text(encoding="utf-8")
    return sum(len(re.findall(r"'([^']+)'", re.search(rf"const {block} = \[(.*?)\];", sw, re.S).group(1)))
               for block in ("APP_SHELL", "COMBO_ASSETS"))


def test_service_worker_precaches_everything(app):
    a = app(service_workers="allow")
    want = precache_count()
    expected = a.js("""async (want) => {
      const reg = await navigator.serviceWorker.ready;
      for (let i = 0; i < 60; i++) {
        const keys = await caches.keys();
        if (keys.length) {
          const n = (await (await caches.open(keys[0])).keys()).length;
          if (n >= want) return [keys[0], n];
        }
        await new Promise(r => setTimeout(r, 500));
      }
      return null;
    }""", want)
    assert expected is not None, "service worker did not finish precaching"
    sw = (a.page.context.request.get(a.base + "sw.js").text())
    assert f"'{expected[0]}'" in sw


# --- v19 features ---

def test_global_search_opens_sheet_and_back_keeps_query(app):
    a = app()
    a.click("#btn-global-search")
    a.page.fill("#gsearch-input", "dragon's heart")
    a.page.wait_for_timeout(200)
    a.click("#gsearch-results .gsearch-row")
    assert a.page.locator("#modal-content .modal-title").first.inner_text() == "Dragon's Heart"
    a.click("#modal-content .detail-back")
    assert a.page.locator("#gsearch-input").input_value() == "dragon's heart"
    for short, name in (("dem", "Deus Ex Machina"), ("goc", "Gate of Creation"), ("pe", "Perpetual Engine")):
        a.page.fill("#gsearch-input", short)
        a.page.wait_for_timeout(200)
        assert a.page.locator("#gsearch-results .gsearch-name").first.inner_text() == name, short
    a.page.fill("#gsearch-input", "hallucination")
    a.page.wait_for_timeout(200)
    assert "Ultimate" in a.page.locator("#gsearch-results .gsearch-row").first.inner_text()


def test_run_tracker_finds_synergies_and_persists(app):
    a = app()
    a.click("#nav-planner")
    a.click("#planner-tab-run")
    for name in ("Dragon's Magic", "Dragon's Heart", "Dragontongue"):
        a.page.fill("#tracker-input", name)
        a.page.press("#tracker-input", "Enter")
    results = a.page.locator("#tracker-results").inner_text()
    assert "ONE ARTIFACT AWAY (1)" in results.upper() and "Red Dragon" in results
    a.click("#tracker-results .tracker-add-missing")
    assert "ACTIVE SYNERGIES (1)" in a.page.locator("#tracker-results").inner_text().upper()
    a.page.reload(wait_until="networkidle")
    a.click("#nav-planner")  # the Run view is remembered
    assert a.page.locator("#tracker-owned .tracker-owned-chip").count() == 4


def test_saved_build_round_trip(app):
    a = app(DEM_BUILD)
    a.click("#nav-planner")
    a.page.fill("#build-name-input", "DEM run")
    a.click("#btn-save-build")
    a.click('.btn-remove-slot[data-unpin="astrape"]')  # also drops DEM (fixed slot)
    assert "deus_ex_machina" not in a.js("location.hash")
    a.click('[data-build-load="0"]')
    assert a.js("location.hash") == DEM_BUILD


def test_ultimate_checklist(app):
    a = app("#build=empyrean_wrath,teleport")
    a.click("#nav-planner")
    a.click("#planner-tab-run")
    assert a.page.locator("#ultimate-check-list .ult-check").count() == 2
    a.page.select_option("#run-class-select", "shaman")
    a.page.select_option("#run-subject-select", "subject_shaman")
    assert a.page.locator("#ultimate-check-list .ult-check.ready").count() == 1
    assert a.page.locator("#ultimate-check-list .ult-req.missing").inner_text().strip().endswith("Jack o' Lantern")


def test_support_calculator(app):
    a = app()
    a.click('.combo-card[data-id="deus_ex_machina"]')
    a.page.fill("#calc-levels", "100")
    a.page.dispatch_event("#calc-levels", "input")
    out = a.page.locator("#calc-results").inner_text()
    assert "×2" in out and "−37%" in out and "+150%" in out
    a.click(".modal-close-btn")
    a.click('.combo-card[data-id="gate_of_creation"]')
    assert "+80%" in a.page.locator("#calc-results").inner_text()


# --- v21 polish ---

def test_search_finds_traits_and_attributes(app):
    a = app()
    a.click("#btn-global-search")
    a.page.fill("#gsearch-input", "doppelganger")
    a.page.wait_for_timeout(200)
    rows = a.page.locator("#gsearch-results .gsearch-row").all_inner_texts()
    assert any("Trait" in r.replace("TRAIT", "Trait") and "Magic Bolt" in r for r in rows), rows
    assert any("Avatar" in r for r in rows), rows
    a.click('#gsearch-results .gsearch-row[data-trait="Doppelganger"]')
    assert a.page.locator("#modal-content .modal-title").first.inner_text() == "Magic Bolt"
    assert "Doppelganger" in a.page.locator("#modal-content .magic-trait.is-highlight").inner_text()


def test_calculator_footer_fits_the_sheet(app):
    a = app()
    a.click('.combo-card[data-id="gate_of_creation"]')
    assert "Active Magic level" not in a.page.locator("#support-calc .num-source").inner_text()
    a.click(".modal-close-btn")
    a.click('.combo-card[data-id="overmind"]')
    assert "Active Magic level" in a.page.locator("#support-calc .num-source").inner_text()


def test_tracker_count_never_exceeds_requirement(app):
    a = app()
    a.click("#nav-planner")
    a.click("#planner-tab-run")
    for aid, name in (("philosophers_stone", "Philosopher"), ("ether", "Ether"), ("abyss", "Abyss"),
                      ("singularity", "Singularity"), ("pyramid", "Pyramid"), ("dragons_magic", "Dragon's Magic"),
                      ("dragons_heart", "Dragon's Heart"), ("dragontongue", "Dragontongue"), ("dragonscale", "Dragonscale")):
        a.page.fill("#tracker-input", name)
        a.click(f'#tracker-suggest [data-track-add="{aid}"]')
    assert "Magnum Opus is active" in a.page.locator("#tracker-results").inner_text()
    for count in a.page.locator("#tracker-results .tracker-count").all_inner_texts():
        got, need = map(int, count.split("/"))
        assert got <= need, count


def test_saved_build_keeps_class_and_subject(app):
    a = app("#build=empyrean_wrath")
    a.click("#nav-planner")
    a.click("#planner-tab-run")
    a.page.select_option("#run-class-select", "shaman")
    a.page.select_option("#run-subject-select", "subject_shaman")
    a.click("#planner-tab-build")
    a.page.fill("#build-name-input", "Shaman run")
    a.click("#btn-save-build")
    assert "Shaman" in a.page.locator("#saved-builds-list .saved-build-sub").first.inner_text()
    a.click("#planner-tab-run")
    a.page.select_option("#run-class-select", "")
    a.page.select_option("#run-subject-select", "")
    a.click("#planner-tab-build")
    a.click('[data-build-load="0"]')
    a.click("#planner-tab-run")
    assert a.page.locator("#run-class-select").input_value() == "shaman"
    assert a.page.locator("#ultimate-check-list .ult-check.ready").count() == 1


# --- Design D, phase 1 (v22) ---

def test_pinned_combinations_stay_in_the_grid(app):
    a = app(DEM_BUILD)
    assert a.page.locator(".combo-card").count() == 63
    assert a.page.locator(".combo-card .btn-pin.pinned").count() == 3
    assert a.page.locator("#nav-planner-badge").inner_text() == "3/3"


def test_filters_badge_counts_magic_selects(app):
    a = app()
    a.click("#btn-filters-toggle")
    a.page.select_option("#select-magic-1", "thunderstorm")
    a.page.wait_for_timeout(200)
    assert a.page.locator("#filter-count-badge").inner_text() == "1"
    assert all("Thunderstorm" in t for t in a.page.locator(".combo-card .card-recipe").all_inner_texts())


def test_six_tiles_fit_on_a_phone(app):
    a = app(width=360, height=760)
    fit = a.js("""() => { const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
      return [...document.querySelectorAll('.combo-card')].map(x => x.getBoundingClientRect())
        .filter(r => r.top >= 0 && r.bottom <= nav.top).length; }""")
    assert fit >= 6, fit


# --- Design D, phase 3 (v23): sheets as in-game cards ---

def test_sheet_recipe_opens_the_magic_at_its_trait(app):
    a = app()
    a.click('.combo-card[data-id="empyrean_wrath"] .card-title')
    assert a.page.locator("#modal-content .modal-title").first.inner_text() == "Empyrean Wrath"
    a.click("#modal-content .sheet-recipe .rc-main")
    assert a.page.locator("#modal-content .modal-title").first.inner_text() == "Thunderstorm"
    assert "Lightning Explosion" in a.page.locator("#modal-content .magic-trait.is-highlight").inner_text()
    a.click("#modal-content .detail-back")
    assert a.page.locator("#modal-content .modal-title").first.inner_text() == "Empyrean Wrath"


def test_sheet_star_pins_the_combination(app):
    a = app()
    a.click('.combo-card[data-id="empyrean_wrath"] .card-title')
    a.click("#btn-modal-pin")
    assert a.page.locator("#btn-modal-pin.is-on").count() == 1
    assert a.page.locator('.combo-card[data-id="empyrean_wrath"] .btn-pin.pinned').count() == 1


def test_sheet_body_scrolls_inside_a_still_card(app):
    a = app(width=360, height=760)
    a.click('.combo-card[data-id="empyrean_wrath"] .card-title')
    moved = a.js("""() => { const b = document.querySelector('#detail-modal .modal-body');
      const d = document.querySelector('#detail-modal .modal-dialog'); const top = d.getBoundingClientRect().top;
      b.scrollTop = 400; return [b.scrollTop > 0, d.getBoundingClientRect().top === top, d.scrollTop]; }""")
    assert moved == [True, True, 0]
    assert not re.search("[▲▼]", a.page.locator("#modal-content").inner_text())


# --- Design D, phase 4 (v24): Planner as Build / Run / Gear ---

def test_planner_views_switch_and_are_remembered(app):
    a = app(DEM_BUILD)
    a.click("#nav-planner")
    assert a.page.locator("#planner-view-build").is_visible()
    assert not a.page.locator("#planner-view-gear").is_visible()
    a.click("#planner-tab-gear")
    assert a.page.locator("#planner-tab-gear").get_attribute("aria-selected") == "true"
    assert a.page.locator("#artifact-priority-list").is_visible()
    a.page.reload(wait_until="networkidle")
    a.click("#nav-planner")
    assert a.page.locator("#planner-view-gear").is_visible()
    assert not a.page.locator("#planner-view-build").is_visible()


def test_empty_planner_is_one_card(app):
    a = app()
    a.click("#nav-planner")
    assert a.page.locator("#planner-empty").is_visible()
    assert not a.page.locator("#planner-slots-grid").is_visible()
    assert not a.page.locator("#btn-copy-reddit").is_visible()
    a.click("#planner-tab-run")
    assert a.page.locator("#run-tracker").is_visible()  # the tracker works without a build
    assert not a.page.locator("#ultimate-check").is_visible()
    a.click("#planner-tab-build")
    a.click("#btn-browse-combos")
    assert a.page.locator("#tab-combinator.active").count() == 1


def test_slot_cards_and_ultimate_row(app):
    a = app("#build=empyrean_wrath,teleport")
    a.click("#nav-planner")
    assert a.page.locator("#planner-slot-count").inner_text() == "2 / 3 slots"
    assert a.page.locator("#planner-slots-grid .planner-slot-card:not(.empty)").count() == 2
    assert a.page.locator("#planner-ult-summary").inner_text() == "2 in this build · 0 ready"
    a.click("#planner-ult-row")
    assert a.page.locator("#ultimate-check").is_visible()
    a.click("#planner-tab-build")
    a.click('#planner-slots-grid .planner-slot-open[data-detail="combo:teleport"]')
    assert a.page.locator("#modal-content .modal-title").first.inner_text() == "Teleport"

