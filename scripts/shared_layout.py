"""Apply the shared JahAnti shell to all website pages (standard library only)."""
from pathlib import Path
import re

TEMPLATES = Path(__file__).resolve().parent

# Refinement 14: use the approved root favicon pack on every published page.
# Versioned absolute URLs bypass stale icon caches and work on nested routes.
FAVICON_LINKS = (
    '<link rel="icon" type="image/x-icon" href="/favicon.ico?v=14">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=14">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=14">',
    '<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png?v=14">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=14">',
)
_ICON_RELS = {"icon", "apple-touch-icon", "apple-touch-icon-precomposed", "mask-icon"}
_LINK_TAG = re.compile(r"""<link\b(?:[^>"']|"[^"]*"|'[^']*')*>\s*(?:</link\s*>)?""", re.I)
_REL_ATTR = re.compile(r"""\srel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", re.I)

def apply_favicons(html: str) -> str:
    def replace_link(match):
        rel = _REL_ATTR.search(match.group(0))
        if rel:
            tokens = (next(v for v in rel.groups() if v is not None)).lower().split()
            if _ICON_RELS.intersection(tokens):
                return ""
        return match.group(0)

    def replace_head(match):
        head = _LINK_TAG.sub(replace_link, match.group(0))
        return re.sub(r"</head\s*>", lambda end: "".join(FAVICON_LINKS) + end.group(0),
                      head, count=1, flags=re.I)

    html, count = re.subn(r"<head\b[^>]*>.*?</head\s*>", replace_head, html,
                          count=1, flags=re.I | re.S)
    if count != 1:
        raise RuntimeError("Missing HTML head for favicon links")
    return html

# R15 v1.4: keep the Community return link outside the JS rendering target,
# but inside the white profile card. Applies to generated profiles too.
_PROFILE_BODY = re.compile(r'<body\b[^>]*\bdata-page=["\']player["\']', re.I)
_PROFILE_LEGACY = re.compile(
    r'<a\s+class=["\']profile-back["\']\s+href=["\']/players/["\']>[^<]*</a>\s*'
    r'<div\s+class=["\']profile-content["\']\s+id=["\']player-profile["\']>\s*</div>', re.I)
_PROFILE_CARD = ('<div class="profile-content"><div id="player-profile"></div>'
                 '<a class="ja-profile-return" href="/players/">Back to JahAnti Community</a></div>')


def apply_profile_return(html: str) -> str:
    if not _PROFILE_BODY.search(html):
        return html
    if _PROFILE_CARD in html:
        return html
    html, count = _PROFILE_LEGACY.subn(lambda _: _PROFILE_CARD, html)
    if count != 1:
        raise RuntimeError(f"Expected one profile content/return-link template, found {count}")
    return html

# R16: local-only consent assets; the browser loads provider scripts only after opt-in.
_R16_ASSETS = (
    '<meta name="referrer" content="strict-origin">',
    '<link rel="stylesheet" href="/jahanti-consent.css?v=16.0">',
    '<script defer src="/jahanti-analytics-config.js?v=16.1"></script>',
    '<script defer src="/jahanti-analytics.js?v=20.0"></script>',
    '<script defer src="/jahanti-consent.js?v=16.0"></script>',
)


def apply_privacy_assets(html: str) -> str:
    def replace_head(match):
        head = match.group(0)
        # Remove only prior copies of these assets and the referrer policy.
        head = re.sub(r'<meta\b[^>]*name=["\']referrer["\'][^>]*>', '', head, flags=re.I)
        head = re.sub(r'<link\b[^>]*href=["\']/?jahanti-consent\.css(?:\?[^"\']*)?["\'][^>]*>', '', head, flags=re.I)
        head = re.sub(r'<script\b[^>]*src=["\']/?jahanti-(?:analytics-config|analytics|consent)\.js(?:\?[^"\']*)?["\'][^>]*>\s*</script\s*>', '', head, flags=re.I)
        # Set the policy before existing resources; defer scripts in original order.
        return re.sub(r'<head\b[^>]*>', lambda m: m.group(0) + _R16_ASSETS[0],
                      re.sub(r'</head\s*>', lambda m: ''.join(_R16_ASSETS[1:]) + m.group(0), head, count=1, flags=re.I), count=1, flags=re.I)
    html, count = re.subn(r'<head\b[^>]*>.*?</head\s*>', replace_head, html, count=1, flags=re.I | re.S)
    if count != 1:
        raise RuntimeError('Missing HTML head for privacy assets')
    return html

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
            html, n = re.subn(r'</head\s*>', '<script defer src="/script.js?v=18"></script></head>', html, count=1, flags=re.I)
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
        # R15: shared hero styling after page-specific styles, plus cache refresh for changed scripts.
        html = re.sub(r'<link\b[^>]*href=["\']/?jahanti-page-heroes\.css(?:\?[^"\']*)?["\'][^>]*>\s*(?:</link\s*>)?', '', html, flags=re.I)
        html = re.sub(r'</head\s*>', '<link rel="stylesheet" href="/jahanti-page-heroes.css?v=18"></head>', html, count=1, flags=re.I)
        for name in ('players.js', 'rankings.js', 'jahanti-achievements.js', 'jahanti-match-history.js', 'jahanti-home-r13.js', 'jahanti-scoring.js'):
            pattern = r'((?:src)=["\']/?' + re.escape(name) + r')(?:\?[^"\']*)?(["\'])'
            html = re.sub(pattern, lambda m: m.group(1) + '?v=19.0' + m.group(2), html, flags=re.I)
        html = html.replace('>← Back to JahAnti Community<', '>Back to JahAnti Community<')
        html = apply_profile_return(html)
        html = apply_favicons(html)
        html = apply_privacy_assets(html)
        html = re.sub(r'((?:href)=["\']/?jahanti-final\.css)(?:\?[^"\']*)?(["\'])', lambda m:m.group(1)+'?v=19.0'+m.group(2), html, flags=re.I)
        html = re.sub(r'((?:src)=["\']/?script\.js)(?:\?[^"\']*)?(["\'])', lambda m:m.group(1)+'?v=18'+m.group(2), html, flags=re.I)
        # R20: shared responsive headings and catalogue controls, after existing styles.
        for name in ('site-ui.js', 'players.js', 'jahanti-achievements.js', 'jahanti-analytics.js'):
            pattern = r'((?:src)=["\']/?' + re.escape(name) + r')(?:\?[^"\']*)?(["\'])'
            html = re.sub(pattern, lambda m: m.group(1) + ('?v=20.1' if name == 'jahanti-achievements.js' else '?v=20.0') + m.group(2), html, flags=re.I)
        for name in ('styles.css', 'jahanti-final.css', 'jahanti-footer-r13.css'):
            pattern = r'((?:href)=["\']/?' + re.escape(name) + r')(?:\?[^"\']*)?(["\'])'
            html = re.sub(pattern, lambda m: m.group(1) + '?v=20.0' + m.group(2), html, flags=re.I)
        html = re.sub(r'<link\b[^>]*href=["\']/?jahanti-r20\.css(?:\?[^"\']*)?["\'][^>]*>', '', html, flags=re.I)
        html = re.sub(r'<script\b[^>]*src=["\']/?jahanti-r20\.js(?:\?[^"\']*)?["\'][^>]*>\s*</script\s*>', '', html, flags=re.I)
        html = re.sub(r'</head\s*>', '<link rel="stylesheet" href="/jahanti-r20.css?v=20.0"><script defer src="/jahanti-r20.js?v=20.0"></script></head>', html, count=1, flags=re.I)
        # R17 public feature switches; no credentials or private data.
        html = re.sub(r'<script\b[^>]*src=["\']/?r17-config\.js(?:\?[^"\']*)?["\'][^>]*>\s*</script\s*>', '', html, flags=re.I)
        html = re.sub(r'</head\s*>', '<script defer src="/r17-config.js?v=17.3"></script></head>', html, count=1, flags=re.I)
        # R21 Phase 4A: projection-aware public readers. Old snapshots remain supported.
        for name in ('rankings.js', 'jahanti-home-r13.js', 'jahanti-achievements.js', 'tournaments.js', 'jahanti-domino-results.js'):
            pattern = r'((?:src)=["\']/?' + re.escape(name) + r')(?:\?[^"\']*)?(["\'])'
            html = re.sub(pattern, lambda m: m.group(1) + ('?v=21.9.2' if name == 'rankings.js' else '?v=21.6') + m.group(2), html, flags=re.I)
        # R21 candidate member navigation / session client, including generated player routes.
        html = re.sub(r'<link\b[^>]*href=["\']/?jahanti-r21\.css(?:\?[^"\']*)?["\'][^>]*>', '', html, flags=re.I)
        html = re.sub(r'<script\b[^>]*src=["\']/?(?:r21-config|jahanti-member)\.js(?:\?[^"\']*)?["\'][^>]*>\s*</script\s*>', '', html, flags=re.I)
        if not re.search(r'<script\b[^>]*src=["\']/?join/join-config\.js(?:\?[^"\']*)?["\']', html, re.I):
            html = re.sub(r'</head\s*>', '<script defer src="/join/join-config.js?v=12"></script></head>', html, count=1, flags=re.I)
        html = re.sub(r'</head\s*>', '<link rel="stylesheet" href="/jahanti-r21.css?v=21.9.1"><script defer src="/r21-config.js?v=21.8.1"></script><script defer src="/jahanti-member.js?v=21.9.2"></script></head>', html, count=1, flags=re.I)
        if page.relative_to(site).as_posix().startswith('my-jahanti/') or page.relative_to(site).as_posix() in ('sign-in/index.html','submit-result/index.html','my-submissions/index.html'):
            html = html.replace('<meta name="referrer" content="strict-origin">','<meta name="referrer" content="no-referrer">')
        # Preserve the member results client and analytics session guard version.
        html = re.sub(r'((?:src)=["\']/?(?:submit-result/results|jahanti-analytics)\.js)(?:\?[^"\']*)?(["\'])', lambda m:m.group(1)+('?v=21.9.2' if 'jahanti-analytics' in m.group(1) else '?v=21.6')+m.group(2), html, flags=re.I)
        # Monthly is the initial ranking view. Explicit URL periods are applied by rankings.js.
        html = html.replace('<option value="allTime">All-Time</option><option value="monthly">Monthly</option><option value="weekly">Weekly</option>', '<option value="monthly" selected>Monthly</option><option value="weekly">Weekly</option><option value="allTime">All-Time</option>')
        html = html.replace('<button aria-pressed="false" data-period="monthly" type="button">Monthly</button>', '<button aria-pressed="true" class="is-selected" data-period="monthly" type="button">Monthly</button>')
        html = html.replace('<button aria-pressed="true" class="is-selected" data-period="allTime" type="button">All-Time</button>', '<button aria-pressed="false" data-period="allTime" type="button">All-Time</button>')
        html = html.replace('<select id="ja21-period"><option>All-Time</option><option>Monthly</option><option>Weekly</option></select>', '<select id="ja21-period"><option selected>Monthly</option><option>Weekly</option><option>All-Time</option></select>')
        page.write_text(html, encoding="utf-8")
        count += 1
    return count

if __name__ == "__main__":
    import sys
    target = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else TEMPLATES.parent
    print(f"Shared layout applied to {apply_shared_layout(target)} pages")
