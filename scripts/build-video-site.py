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
    add_head_assets(SITE / "index.html")
    add_head_assets(SITE / "home" / "index.html")


def make_poster(video: Path, poster_path: Path) -> bool:
    if not shutil.which("ffmpeg"):
        return False
    poster_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin",
               "-ss", "00:00:00.500", "-i", str(video), "-frames:v", "1",
               "-vf", "scale=640:-2:force_original_aspect_ratio=decrease",
               "-q:v", "5", "-y", str(poster_path)]
        p = subprocess.run(cmd, check=False, capture_output=True, timeout=30)
        if p.returncode == 0 and poster_path.exists() and poster_path.stat().st_size:
            return True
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
    for i, video in enumerate(vids[:MAX_VIDEOS], 1):
        rel = video.relative_to(ROOT).as_posix()
        hash_id = hashlib.sha256(rel.encode("utf-8")).hexdigest()[:14]
        poster_relative = f"assets/video-posters/{hash_id}.jpg"
        poster_exists = make_poster(video, SITE / poster_relative)
        item = {
            "id": hash_id,
            "title": readable_title(video.stem),
            "url": "/" + quote(rel, safe="/"),
            "publishedAt": dt.datetime.fromtimestamp(last_changed(video), dt.timezone.utc).isoformat(),
        }
        if poster_exists:
            item["poster"] = "/" + poster_relative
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
