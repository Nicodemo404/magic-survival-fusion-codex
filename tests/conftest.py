"""Shared fixtures: a local server for the app folder and the installed Google Chrome via Playwright."""
import pytest
from playwright.sync_api import sync_playwright

from style_snapshot import CODE_DIR, serve


@pytest.fixture(scope="session")
def base_url():
    with serve(CODE_DIR) as url:
        yield url


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True)
        yield b
        b.close()


class App:
    """One fresh app page (no service worker, no stored build) with everything it logged."""

    def __init__(self, browser, base_url, width, height, hash_="", service_workers="block"):
        self.base = base_url
        self.ctx = browser.new_context(viewport={"width": width, "height": height}, service_workers=service_workers)
        self.page = self.ctx.new_page()
        self.errors, self.external = [], []
        self.page.on("console", lambda m: self.errors.append(m.text) if m.type == "error" else None)
        self.page.on("pageerror", lambda e: self.errors.append(f"pageerror: {e}"))
        self.page.on("requestfailed", lambda r: self.errors.append(f"failed: {r.url}"))
        self.page.on("request", lambda r: None if r.url.startswith(base_url) else self.external.append(r.url))
        self.page.goto(base_url + "index.html" + hash_, wait_until="networkidle")
        self.page.wait_for_selector(".combo-card")

    def click(self, selector):
        self.page.locator(selector).first.click()
        self.page.wait_for_timeout(250)

    def last_toast(self):
        texts = self.page.locator(".toast").all_inner_texts()
        return texts[-1] if texts else ""

    def js(self, code, arg=None):
        return self.page.evaluate(code, arg)

    def close(self):
        self.ctx.close()


@pytest.fixture
def app(browser, base_url):
    made = []

    def make(hash_="", width=360, height=780, **kw):
        a = App(browser, base_url, width, height, hash_, **kw)
        made.append(a)
        return a

    yield make
    for a in made:
        a.close()
