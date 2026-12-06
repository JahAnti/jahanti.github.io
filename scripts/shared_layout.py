"""Apply the shared JahAnti shell to all website pages (standard library only)."""
from pathlib import Path
import re

TEMPLATES = Path(__file__).resolve().parent

def apply_shared_layout(site: Path) -> int:
    header = (TEMPLATES / "shared-header.html.txt").read_text(encoding="utf-8").strip()
    footer = (TEMPLATES / "shared-footer.html.txt").read_text(encoding="utf-8").strip()
    count = 0
    for page in sorted(site.rglob("*.html")):
        if any(part in {".git", ".github", "scripts", "_site"} for part in page.relative_to(site).parts):
            continue
        html = page.read_text(encoding="utf-8")
        for tag, css_class, template in [("header", "site-header", header), ("footer", "jahanti-final-footer", footer)]:
            pattern = rf'<{tag}\b(?=[^>]*\bclass=["\'][^"\']*\b{css_class}\b)[^>]*>.*?</{tag}\s*>'
            html, n = re.subn(pattern, lambda _: template, html, flags=re.I | re.S)
            if n != 1:
                raise RuntimeError(f"Expected one shared {tag} in {page}, found {n}")
        # The older legal pages omitted script.js (mobile menu and footer year).
        if not re.search(r'<script\b[^>]*\bsrc=["\'](?:/)?script\.js(?:\?[^"\']*)?["\']', html, re.I):
            html, n = re.subn(r'</head\s*>', '<script defer src="/script.js?v=12"></script></head>', html, count=1, flags=re.I)
            if n != 1:
                raise RuntimeError(f"Missing head in {page}")
        # Refinement 12 assets are absolute for every clean route, including public profiles.
        for asset in ('<script defer src="/jahanti-achievements.js?v=12.2"></script>', '<script defer src="/jahanti-badges.js?v=12"></script>', '<link rel="stylesheet" href="/jahanti-achievements.css?v=12">', '<link rel="stylesheet" href="/jahanti-footer-r13.css?v=13">'):
            url = re.search(r'(?:src|href)="([^"]+)"', asset).group(1)
            path = url.split('?')[0]
            pattern = r'((?:href|src)=["\'])' + re.escape(path) + r'(?:\?[^"\']*)?(["\'])'
            if re.search(pattern, html):
                html = re.sub(pattern, lambda m: m.group(1)+url+m.group(2), html)
            else:
                html = re.sub(r'<head\b[^>]*>', lambda m:m.group(0)+asset, html, count=1, flags=re.I)
        page.write_text(html, encoding="utf-8")
        count += 1
    return count

if __name__ == "__main__":
    import sys
    target = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else TEMPLATES.parent
    print(f"Shared layout applied to {apply_shared_layout(target)} pages")
