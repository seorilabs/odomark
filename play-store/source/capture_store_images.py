"""Capture store screenshots from the running RN Web dev server and compose the feature graphic.

Runs against `pnpm --filter @seorilabs/mobile web` (default http://localhost:8091) with the demo
garage from make_demo_backup.py. The web build is the same React Native UI the phone shows; the ad
slot is hidden so the images show the app itself.

Usage: python capture_store_images.py [--url URL] [--lang en] [--out ../] [--only phone,tablet,feature]
Writes play-store/screenshots/{phone,tablet-7,tablet-10}/NN-name.png and
play-store/assets/feature-graphic-1024x500.png.
"""
import argparse, base64, io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

here = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("--url", default="http://localhost:8091/")
ap.add_argument("--lang", default="en")
ap.add_argument("--out", default=str(here.parent))
ap.add_argument("--only", default="phone,tablet,feature")
args = ap.parse_args()
out = Path(args.out)
only = set(args.only.split(","))
backup = here / "demo-backup.json"

# Exact store sizes: viewport x scale.
TARGETS = {
    "phone": [("phone", 360, 640, 3)],  # 1080x1920
    # Play wants 9:16 for every screenshot slot.
    "tablet": [("tablet-7", 576, 1024, 2), ("tablet-10", 720, 1280, 2)],  # 1152x2048, 1440x2560
}


def tid(page, x):
    return page.locator(f'[data-testid="{x}"]').first


def open_seeded(browser, width, height, scale):
    ctx = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=scale, color_scheme="light")
    page = ctx.new_page()
    page.goto(f"{args.url}?lang={args.lang}&hideDevBanner=1", timeout=120000)
    page.wait_for_selector('[data-testid="tab-settings"]', timeout=120000)
    tid(page, "tab-settings").click()
    with page.expect_file_chooser() as fc:
        tid(page, "settings-restore").click()
    fc.value.set_files(str(backup))
    tid(page, "confirm-ok").click()
    page.wait_for_timeout(4500)  # let the "restored" toast go
    tid(page, "tab-garage").click()
    page.wait_for_timeout(400)
    return ctx, page


def save(page, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    png = page.screenshot()
    Image.open(io.BytesIO(png)).convert("RGB").save(path)
    print("wrote", path, Image.open(path).size)


def shots(page, folder):
    """Start, core action, result: garage, a fill-up being logged, stats, history, import, backup."""
    save(page, folder / "01-garage.png")
    tid(page, "log-fill-up").click()
    page.wait_for_timeout(700)
    tid(page, "fill-up-volume").fill("10.4")
    tid(page, "fill-up-total").fill("34.95")
    tid(page, "fill-up-odometer").fill(str(odometer_hint(page)))
    page.evaluate(TOP_JS)
    page.wait_for_timeout(300)
    save(page, folder / "02-log-fill-up.png")
    tid(page, "sheet-close").click()
    page.wait_for_timeout(300)
    if page.locator('[data-testid="confirm-dialog"]').count():
        tid(page, "confirm-ok").click()
    page.wait_for_timeout(500)
    tid(page, "tab-stats").click()
    page.wait_for_timeout(600)
    save(page, folder / "03-stats.png")
    tid(page, "tab-history").click()
    page.wait_for_timeout(500)
    save(page, folder / "04-history.png")
    tid(page, "tab-settings").click()
    page.wait_for_timeout(400)
    tid(page, "settings-import").click()
    page.wait_for_timeout(700)
    save(page, folder / "05-import.png")
    tid(page, "sheet-close").click()
    page.wait_for_timeout(500)
    save(page, folder / "06-settings.png")


TOP_JS = """() => {
  document.activeElement?.blur();
  for (const el of document.querySelectorAll('div')) if (el.scrollTop > 0) el.scrollTop = 0;
}"""


def odometer_hint(page):
    text = page.locator('#fill-up-odometer-message').inner_text()
    digits = "".join(ch for ch in text if ch.isdigit())
    return int(digits) + 312


def feature_graphic(browser, phone_png: Path, dest: Path):
    icon = base64.b64encode((out / "assets" / "icon-512.png").read_bytes()).decode()
    phone = base64.b64encode(phone_png.read_bytes()).decode()
    html = f"""<!doctype html><html><head><style>
      html,body {{ margin:0; width:1024px; height:500px; overflow:hidden; }}
      body {{ background:#1E5B45; font-family: system-ui, -apple-system, Roboto, sans-serif; position:relative; }}
      .copy {{ position:absolute; left:72px; top:118px; width:470px; color:#F6F4EE; }}
      .mark {{ width:112px; height:112px; border-radius:26px; display:block; box-shadow:0 0 0 2px rgba(246,244,238,.18); }}
      h1 {{ font-size:64px; line-height:1; margin:28px 0 14px; letter-spacing:-1px; font-weight:800; }}
      p {{ font-size:28px; line-height:1.3; margin:0; color:#DCE9E2; font-weight:600; }}
      .phone {{ position:absolute; right:84px; top:46px; width:300px; border-radius:34px; background:#0F2A20; padding:10px;
                box-shadow:0 24px 60px rgba(0,0,0,.35); }}
      .phone img {{ width:300px; display:block; border-radius:26px; }}
    </style></head><body>
      <div class="copy"><img class="mark" src="data:image/png;base64,{icon}"><h1>Odomark</h1><p>Service reminders and fuel log.<br>Offline. No account.</p></div>
      <div class="phone"><img src="data:image/png;base64,{phone}"></div>
    </body></html>"""
    ctx = browser.new_context(viewport={"width": 1024, "height": 500}, device_scale_factor=1)
    page = ctx.new_page()
    page.set_content(html)
    page.wait_for_timeout(300)
    save(page, dest)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for group, targets in TARGETS.items():
        if group not in only:
            continue
        for folder, w, h, scale in targets:
            ctx, page = open_seeded(browser, w, h, scale)
            shots(page, out / "screenshots" / folder)
            ctx.close()
    if "feature" in only:
        ctx, page = open_seeded(browser, 390, 844, 2)
        tmp = here / ".feature-phone.png"
        save(page, tmp)
        ctx.close()
        feature_graphic(browser, tmp, out / "assets" / "feature-graphic-1024x500.png")
        tmp.unlink()
    browser.close()
