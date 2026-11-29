"""Computed-style snapshot of the app in fixed UI states, to prove a CSS refactor changes nothing.

Every element (plus its ::before / ::after) in every state is reduced to a hash of all its computed
properties. Run it before a CSS change (--save) and after (--compare). Differences are listed per
element; with --detail-root pointing at a copy of the old app, the changed properties are printed too.

Uses the Python Playwright package with the installed Google Chrome (no browser download).

  python tests/style_snapshot.py --save tests/.style_baseline.json
  python tests/style_snapshot.py --compare tests/.style_baseline.json [--detail-root <old app dir>]
"""
import argparse
import contextlib
import functools
import http.server
import json
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

CODE_DIR = Path(__file__).resolve().parent.parent
VIEWPORTS = {"phone": (360, 780), "desktop": (1280, 900)}

SNAPSHOT_JS = """(detail) => {
  const h = (s) => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193); } return (x >>> 0).toString(16); };
  const o = location.origin; const val = (cs, p) => cs.getPropertyValue(p).split(o).join('');  // url() values carry the random test port
  // sorted: Chrome lists custom properties (--x) in no fixed order
  const sig = (cs) => { const names = []; for (let i = 0; i < cs.length; i++) names.push(cs[i]); names.sort(); let s = ''; for (const p of names) s += p + ':' + val(cs, p) + ';'; return s; };
  const full = (cs) => { const r = {}; for (let i = 0; i < cs.length; i++) { const p = cs[i]; r[p] = val(cs, p); } return r; };
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const els = [...document.querySelectorAll('*')];
  if (detail) {
    return detail.map(i => { const el = els[i]; if (!el) return null;
      return [full(getComputedStyle(el)), full(getComputedStyle(el, '::before')), full(getComputedStyle(el, '::after'))]; });
  }
  // Elements without a layout box only record their display (their full style is checked in the states
  // where they are shown); ::before / ::after are hashed only when they render content.
  const pseudo = (el, which) => { const cs = getComputedStyle(el, which); const c = cs.content;
    return (c === 'none' || c === 'normal') ? '-' : h(sig(cs)); };
  return els.map((el, i) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\\s+/).slice(0, 3).join('.') : '';
    const path = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (cls ? '.' + cls : '');
    const cs = getComputedStyle(el);
    if (el.getClientRects().length === 0) return [path, 'nobox:' + cs.display];
    return [path, h(sig(cs)) + pseudo(el, '::before') + pseudo(el, '::after')];
  });
}"""

FREEZE_CSS = "*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }"

DEM_BUILD = "#build=astrape,overmind,deus_ex_machina&dop=1"
GOC_BUILD = "#build=astrape,blaster,gate_of_creation,avatar,brandish,phoenix&dop=1"


def click(page, selector):
    page.locator(selector).first.click()
    page.wait_for_timeout(250)


# (name, url hash, list of actions); an action is a selector to click or ("fill", selector, text)
STATES = [
    ("combinator", "", []),
    ("filters", "", ["#btn-filters-toggle"]),
    ("search+strip", DEM_BUILD, [("fill", "#search-input", "storm")]),
    ("modal-support", "", ['.combo-card[data-id="gate_of_creation"]']),
    ("modal-attack", "", ['.combo-card[data-id="astrape"]']),
    ("lightbox", "", ['.combo-card[data-id="astrape"]', "#btn-open-lightbox"]),
    ("planner-goc", GOC_BUILD, ["#nav-planner"]),
    ("planner-dem", DEM_BUILD, ["#nav-planner"]),
    ("detail-artifact", DEM_BUILD, ["#nav-planner", '#artifact-priority-list [data-detail^="artifact:"]']),
    ("detail-magic", DEM_BUILD, ["#nav-planner", '#planner-slots-grid [data-detail^="magic:"]']),
    ("dock", DEM_BUILD, [("scroll", 2400)]),
    ("conflict+partner", "#build=gate_of_creation,overmind", ["#nav-planner", "#nav-combinator", '.combo-card[data-id="astrape"]', "#btn-modal-partner"]),
    ("empty-search", "", [("fill", "#search-input", "zzzz")]),
    ("codex", "", ["#nav-codex"]),
    ("codex-passive+stat", "", ["#nav-codex", '#magic-kind-filters .filter-chip:nth-child(2)', '#stat-filters .filter-chip:nth-child(6)']),
]


@contextlib.contextmanager
def serve(root):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    class Server(http.server.ThreadingHTTPServer):
        request_queue_size = 256  # Chrome opens many connections at once; the default backlog of 5 refuses some

    handler = functools.partial(Quiet, directory=str(root))
    # threaded: Chrome opens idle preconnect sockets that would block a single-threaded server
    with Server(("127.0.0.1", 0), handler) as httpd:
        t = threading.Thread(target=httpd.serve_forever, daemon=True)
        t.start()
        try:
            yield f"http://127.0.0.1:{httpd.server_address[1]}/"
        finally:
            httpd.shutdown()


def run_state(browser, base, viewport, state, detail=None):
    name, hash_, actions = state
    ctx = browser.new_context(viewport={"width": viewport[0], "height": viewport[1]}, service_workers="block", bypass_csp=True)
    page = ctx.new_page()
    page.goto(base + "index.html" + hash_, wait_until="networkidle")
    page.wait_for_selector(".combo-card")
    page.evaluate("document.fonts.ready.then(() => true)")
    page.add_style_tag(content=FREEZE_CSS)
    page.wait_for_timeout(300)
    for a in actions:
        if isinstance(a, tuple) and a[0] == "fill":
            page.fill(a[1], a[2])
            page.wait_for_timeout(400)
        elif isinstance(a, tuple) and a[0] == "scroll":
            page.evaluate("y => window.scrollTo(0, y)", a[1])
            page.wait_for_timeout(500)
        else:
            click(page, a)
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(300)
    result = page.evaluate(SNAPSHOT_JS, detail)
    ctx.close()
    return result


def snapshot(root, only=None):
    out = {}
    with serve(root) as base, sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        for vp_name, vp in VIEWPORTS.items():
            for st in STATES:
                key = f"{vp_name}/{st[0]}"
                if only and key not in only:
                    continue
                out[key] = run_state(browser, base, vp, st)
        browser.close()
    return out


def details(root, key, indices):
    vp_name, st_name = key.split("/", 1)
    st = next(s for s in STATES if s[0] == st_name)
    with serve(root) as base, sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        res = run_state(browser, base, VIEWPORTS[vp_name], st, detail=indices)
        browser.close()
    return res


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--save")
    g.add_argument("--compare")
    ap.add_argument("--root", default=str(CODE_DIR), help="app folder to serve (default: this checkout)")
    ap.add_argument("--detail-root", help="copy of the baseline app, to print the changed properties")
    args = ap.parse_args()

    snap = snapshot(Path(args.root))
    if args.save:
        Path(args.save).write_text(json.dumps(snap), encoding="utf-8")
        print(f"saved {sum(len(v) for v in snap.values())} element signatures in {len(snap)} states -> {args.save}")
        return 0

    base = json.loads(Path(args.compare).read_text(encoding="utf-8"))
    bad = 0
    for key, rows in base.items():
        now = snap.get(key)
        if now is None or len(now) != len(rows):
            print(f"{key}: DOM changed ({len(rows)} -> {len(now) if now else 0} elements)")
            bad += 1
            continue
        diff = [i for i, (a, b) in enumerate(zip(rows, now)) if a != b]
        if not diff:
            continue
        bad += 1
        print(f"{key}: {len(diff)} element(s) differ")
        if args.detail_root:
            old = details(Path(args.detail_root), key, diff[:15])
            new = details(Path(args.root), key, diff[:15])
            for i, o, n in zip(diff, old, new):
                for part, po, pn in zip(("", "::before", "::after"), o, n):
                    changed = {k: (po.get(k), pn.get(k)) for k in set(po) | set(pn) if po.get(k) != pn.get(k)}
                    if changed:
                        print(f"  [{i}] {rows[i][0]}{part}: " + "; ".join(f"{k}: {a} -> {b}" for k, (a, b) in sorted(changed.items())[:8]))
        else:
            for i in diff[:10]:
                print(f"  [{i}] {rows[i][0]}")
    total = sum(len(v) for v in base.values())
    print("IDENTICAL" if bad == 0 else f"{bad} state(s) differ", f"({total} elements in {len(base)} states)")
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
