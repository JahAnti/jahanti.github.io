#!/usr/bin/env python3
"""Build JahAnti's *existing* static site with a latest-three MP4 hero carousel.

This never commits to or rewrites source files. It copies the repository to _site,
creates a small media manifest and optional posters, and adds two asset references
to the published home HTML. Existing pages and public data remain intact.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote
from shared_layout import apply_shared_layout

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "_site"
VIDEO_ROOT = ROOT / "assets" / "videos"
MAX_VIDEOS = 3


def last_changed(path: Path) -> int:
    rel = str(path.relative_to(ROOT).as_posix())
    p = subprocess.run(
        ["git", "log", "-1", "--format=%ct", "--", rel],
        cwd=ROOT, capture_output=True, text=True, check=False,
    )
    if p.returncode == 0 and p.stdout.strip().isdigit():
        return int(p.stdout.strip())
    # Used only for local ZIP previews without git history.
    return int(path.stat().st_mtime)


def readable_title(stem: str) -> str:
    value = re.sub(r"^(?:\d{4}[-_]\d{2}[-_]\d{2}[-_ ]*)", "", stem)
    value = re.sub(r"[-_]+", " ", value).strip()
    return (value or "JahAnti highlight")[:90]


def add_head_assets(page: Path) -> None:
    if not page.is_file():
        return
    html = page.read_text(encoding="utf-8")
    if "jahanti-videos.css" not in html:
        css = '<link rel="stylesheet" href="/jahanti-videos.css?v=8-caption1">'
        html, n = re.subn(r"</head\s*>", css + "</head>", html, count=1, flags=re.I)
        if n != 1:
            raise RuntimeError(f"Missing </head> in {page}")
    if "jahanti-videos.js" not in html:
        js = '<script defer src="/jahanti-videos.js?v=8-caption1"></script>'
        html, n = re.subn(r"</head\s*>", js + "</head>", html, count=1, flags=re.I)
        if n != 1:
            raise RuntimeError(f"Missing </head> in {page}")
    page.write_text(html, encoding="utf-8")


def prepare_site() -> None:
    if not (ROOT / "index.html").is_file():
        raise RuntimeError("JahAnti index.html is missing from repository root.")
    if SITE.exists():
        shutil.rmtree(SITE)
    def skip_generated(directory: str, names: list[str]) -> set[str]:
        # Preserve any existing website subfolders (including asset scripts).
        base = {"_site", ".git", ".github", "scripts"} if Path(directory).resolve() == ROOT else set()
        base |= {".DS_Store", "__pycache__", ".pytest_cache"}
        return base.intersection(names)

    shutil.copytree(ROOT, SITE, ignore=skip_generated)
    # Root source contains the existing JahAnti Pages site. Do not remove any
    # JavaScript data exports or game, player, privacy and tournament routes.
    (SITE / ".nojekyll").touch(exist_ok=True)
    print(f"Shared layout applied to {apply_shared_layout(SITE)} pages")
    add_head_assets(SITE / "index.html")
    add_head_assets(SITE / "home" / "index.html")


def fallback_poster() -> str:
    """Publish a branded preview when ffmpeg is unavailable or extraction fails."""
    relative = "assets/video-posters/jahanti-highlight-fallback.svg"
    target = SITE / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text('''<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360" role="img" aria-label="JahAnti video highlight">
<defs>
  <linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#313832"/><stop offset="1" stop-color="#101413"/></linearGradient>
  <radialGradient id="g" cx="50%" cy="42%" r="65%"><stop stop-color="#a67a37" stop-opacity=".36"/><stop offset="1" stop-color="#a67a37" stop-opacity="0"/></radialGradient>
</defs>
<rect width="640" height="360" fill="url(#b)"/><rect width="640" height="360" fill="url(#g)"/>
<path d="M0 302 L640 104 M0 338 L640 140" stroke="#d5a656" stroke-opacity=".12" stroke-width="2"/>
<g font-family="Arial,Helvetica,sans-serif" text-anchor="middle">
  <text x="320" y="168" font-size="50" font-weight="800" letter-spacing="3" fill="#f2eee4">JAHANTI</text>
  <text x="320" y="212" font-size="18" font-weight="700" letter-spacing="5" fill="#ddb064">GAMING HIGHLIGHTS</text>
</g><rect x="22" y="22" width="596" height="316" rx="18" fill="none" stroke="#d4a652" stroke-opacity=".35"/>
</svg>''', encoding="utf-8")
    return "/" + relative


def duration_seconds(video: Path) -> float:
    if not shutil.which("ffprobe"):
        return 0
    try:
        p = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(video)],
            capture_output=True, text=True, timeout=15, check=False,
        )
        length = float(p.stdout.strip())
        return length if 0 < length < 36000 else 0
    except (OSError, ValueError, subprocess.TimeoutExpired):
        return 0


def candidate_times(duration: float) -> list[float]:
    if duration <= 0:
        return [0.4, 1.0, 2.0]
    # Sample several positions, avoiding typical title cards and end slates.
    candidates = [max(0.05, min(duration - 0.05, duration * ratio))
                  for ratio in (0.18, 0.35, 0.52, 0.68, 0.82)]
    return sorted(set(round(t, 3) for t in candidates))


def poster_quality(video: Path, position: float) -> float | None:
    """Score a tiny decoded frame; avoid blank/black introductions automatically."""
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin",
           "-ss", f"{position:.3f}", "-i", str(video), "-frames:v", "1",
           "-vf", "scale=160:90:force_original_aspect_ratio=increase,crop=160:90",
           "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"]
    try:
        p = subprocess.run(cmd, capture_output=True, timeout=18, check=False)
        raw = p.stdout
        if p.returncode != 0 or len(raw) != 160 * 90 * 3:
            return None
        # No Pillow or other third-party Python packages needed on Actions.
        values = [(77 * raw[i] + 150 * raw[i+1] + 29 * raw[i+2]) >> 8
                  for i in range(0, len(raw), 3)]
        mean = sum(values) / len(values)
        variance = sum((x - mean) ** 2 for x in values) / len(values)
        contrast = variance ** 0.5
        # Reject near-black frames (and almost flat, featureless title cards).
        if mean < 23 or contrast < 10:
            return None
        # Prefer legible, detailed scenes; penalize under/overexposure.
        return contrast * 1.5 - abs(mean - 116) * 0.13
    except (OSError, subprocess.TimeoutExpired):
        return None


def make_poster(video: Path, poster_path: Path) -> bool:
    """Choose a representative video frame, then make a 16:9 blurred-edge poster."""
    if not shutil.which("ffmpeg"):
        print("WARNING: ffmpeg unavailable; branded poster will be used.")
        return False
    candidate_scores = [(score, t) for t in candidate_times(duration_seconds(video))
                        if (score := poster_quality(video, t)) is not None]
    if not candidate_scores:
        print(f"WARNING: No suitable video frame for {video.name}; using branded poster.")
        return False
    _, position = max(candidate_scores)
    poster_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        # Wide background uses the same scene blurred; the original footage
        # stays centered without awkward black bars for portrait videos.
        filter_complex = (
            "[0:v]split=2[base][foreground];"
            "[base]scale=640:360:force_original_aspect_ratio=increase,"
            "crop=640:360,boxblur=12:4[background];"
            "[foreground]scale=640:360:force_original_aspect_ratio=decrease[sharp];"
            "[background][sharp]overlay=(W-w)/2:(H-h)/2:shortest=1[out]"
        )
        cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin",
               "-ss", f"{position:.3f}", "-i", str(video),
               "-filter_complex", filter_complex, "-map", "[out]",
               "-frames:v", "1", "-q:v", "4", "-y", str(poster_path)]
        p = subprocess.run(cmd, check=False, capture_output=True, timeout=40)
        if p.returncode == 0 and poster_path.exists() and poster_path.stat().st_size > 1000:
            print(f"Auto-preview: {video.name} → frame at {position:.1f}s")
            return True
        print(f"WARNING: Poster encoding failed for {video.name}: "
              f"{p.stderr.decode('utf-8', 'replace')[-250:]}")
    except (OSError, subprocess.TimeoutExpired):
        pass
    poster_path.unlink(missing_ok=True)
    return False


def build() -> None:
    prepare_site()
    vids = sorted(
        [p for p in VIDEO_ROOT.iterdir() if p.is_file() and p.suffix.lower() == ".mp4"],
        key=lambda p: (-last_changed(p), p.name.casefold()),
    ) if VIDEO_ROOT.exists() else []
    out = []
    branded = fallback_poster()
    for i, video in enumerate(vids[:MAX_VIDEOS], 1):
        rel = video.relative_to(ROOT).as_posix()
        hash_id = hashlib.sha256(rel.encode("utf-8")).hexdigest()[:14]
        # Versioned filename avoids showing the old dark 0.5-second poster
        # after installing this update (browser/CDN image cache).
        poster_relative = f"assets/video-posters/{hash_id}-scene-v2.jpg"
        poster_exists = make_poster(video, SITE / poster_relative)
        item = {
            "id": hash_id,
            "title": readable_title(video.stem),
            "url": "/" + quote(rel, safe="/"),
            "publishedAt": dt.datetime.fromtimestamp(last_changed(video), dt.timezone.utc).isoformat(),
        }
        item["poster"] = "/" + poster_relative if poster_exists else branded
        out.append(item)
        print(f"#{i}: {video.name} ({video.stat().st_size / 1024**2:.1f} MiB)")
        if video.stat().st_size > 25 * 1024 * 1024:
            print(f"WARNING: {video.name} exceeds GitHub's 25 MiB browser upload limit.")
    manifest = {"schemaVersion": 1, "videos": out}
    target = SITE / "data" / "videos.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Built homepage carousel: {len(out)} video(s); site at _site/")


if __name__ == "__main__":
    try:
        build()
    except Exception as exc:
        print(f"JahAnti video build FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
