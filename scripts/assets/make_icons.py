"""Odomark icon set: odometer digit window under a gauge arc, one amber "due" mark.

Renders apps/mobile/assets/{icon,adaptive-icon,splash-icon,notification-icon}.png and the 512px Play icon.
Run with the shared Playwright venv: python scripts/assets/make_icons.py <out dir>
"""
import math, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BRAND, PAPER, AMBER, INK = "#1E5B45", "#F6F4EE", "#E2A93A", "#1B1F23"
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)


def mark(light=PAPER, digit=BRAND, accent=AMBER, accent_digit=INK, digits="0428"):
    cx, cy, r = 512, 600, 290
    ticks = []
    n = 9
    for i in range(n):
        th = math.radians(160 - i * (140 / (n - 1)))
        due = i == 6
        r1, r2 = r - (70 if due else 46), r
        x1, y1 = cx + r1 * math.cos(th), cy - r1 * math.sin(th)
        x2, y2 = cx + r2 * math.cos(th), cy - r2 * math.sin(th)
        ticks.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{accent if due else light}" stroke-width="{30 if due else 22}" stroke-linecap="round"/>')
    wx, wy, ww, wh = 292, 560, 440, 180
    cw = ww / len(digits)
    cells = [f'<rect x="{wx}" y="{wy}" width="{ww}" height="{wh}" rx="34" fill="{light}"/>',
             f'<path d="M{wx + cw * 3} {wy} H{wx + ww - 34} A34 34 0 0 1 {wx + ww} {wy + 34} V{wy + wh - 34} A34 34 0 0 1 {wx + ww - 34} {wy + wh} H{wx + cw * 3} Z" fill="{accent}"/>']
    for i in range(1, len(digits)):
        if i != 3:
            cells.append(f'<line x1="{wx + cw * i:.1f}" y1="{wy + 26}" x2="{wx + cw * i:.1f}" y2="{wy + wh - 26}" stroke="{digit}" stroke-opacity="0.25" stroke-width="6"/>')
    for i, ch in enumerate(digits):
        cells.append(f'<text x="{wx + cw * i + cw / 2:.1f}" y="{wy + wh / 2 + 50}" text-anchor="middle" font-family="Helvetica Neue, Arial, sans-serif" font-weight="700" font-size="140" fill="{accent_digit if i == 3 else digit}">{ch}</text>')
    return "".join(ticks + cells)


def svg(body, size=1024, bg=None, scale=1.0):
    rect = f'<rect width="1024" height="1024" fill="{bg}"/>' if bg else ""
    g = f'<g transform="translate(512 512) scale({scale}) translate(-512 -505)">{body}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">{rect}{g}</svg>'


def notification():
    # 96px status bar icon: white silhouette only, no digits (unreadable at 24dp).
    cx, cy, r = 48, 58, 34
    parts = []
    for i in range(7):
        th = math.radians(155 - i * (130 / 6))
        r1 = r - (11 if i == 4 else 7)
        parts.append(f'<line x1="{cx + r1 * math.cos(th):.1f}" y1="{cy - r1 * math.sin(th):.1f}" x2="{cx + r * math.cos(th):.1f}" y2="{cy - r * math.sin(th):.1f}" stroke="#fff" stroke-width="{6 if i == 4 else 4.5}" stroke-linecap="round"/>')
    parts.append('<rect x="22" y="54" width="52" height="24" rx="5" fill="none" stroke="#fff" stroke-width="5"/>')
    parts.append('<rect x="61" y="54" width="13" height="24" rx="3" fill="#fff"/>')
    parts.append('<line x1="35" y1="58" x2="35" y2="74" stroke="#fff" stroke-width="3"/><line x1="48" y1="58" x2="48" y2="74" stroke="#fff" stroke-width="3"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">{"".join(parts)}</svg>'


jobs = {
    "icon.png": (svg(mark(), bg=BRAND, scale=1.5), 1024, False),
    "adaptive-icon.png": (svg(mark(), scale=0.92), 1024, True),
    "splash-icon.png": (svg(mark(), scale=1.45), 1024, True),
    "play-icon-512.png": (svg(mark(), bg=BRAND, scale=1.5), 512, False),
    "notification-icon.png": (notification(), 96, True),
}
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, (markup, size, transparent) in jobs.items():
        page = b.new_page(viewport={"width": size, "height": size}, device_scale_factor=1)
        markup = markup.replace('width="1024" height="1024"', f'width="{size}" height="{size}"', 1) if size != 1024 and name != "notification-icon.png" else markup
        page.set_content(f'<html><body style="margin:0;background:transparent">{markup}</body></html>')
        page.screenshot(path=str(out / name), omit_background=transparent, clip={"x": 0, "y": 0, "width": size, "height": size})
        page.close()
        print("wrote", name)
    b.close()
