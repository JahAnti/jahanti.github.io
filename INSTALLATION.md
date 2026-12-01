# JahAnti — Refinement 8: Automatic Video Highlights Carousel

**Status: ready to install; not deployed.** This package is additive. It does NOT replace the current `index.html`, `styles.css`, `players.js`, `rankings.js`, tournament files, Google Sheets, or Apps Script.

## What it does

- Play up to **3 newest uploaded MP4** videos in the homepage hero's right-hand column.
- Upload a new video to `assets/videos/` on GitHub: it automatically takes the first slot; the fourth-oldest falls off the visible carousel.
- The first frame is generated automatically as a thumbnail when ffmpeg is available on the GitHub runner. If that fails, playback still works without a thumbnail.
- A video plays **in JahAnti** only when the visitor clicks Play. Carousel moves every 8 seconds only before someone starts watching, and respects reduced-motion settings. The viewer can use arrows, dots or mobile swipes.
- No separate social-media/API/developer approvals, Google Sheets changes or access tokens.
- Older videos remain in the GitHub repository (and Git history). You can delete files later to save published-site space; Git history still retains the previous bytes.

## One-time installation

1. **Back up your current `JahAnti/jahanti.github.io` repository first.** Do not upload an old complete homepage ZIP to overwrite the live one.
2. In your existing repository using **GitHub Desktop** (easiest for nested files), extract/copy the contents of this ZIP into the **repository root**, preserving folder paths:

   - `.github/workflows/jahanti-pages.yml`
   - `scripts/build-video-site.py`
   - `jahanti-videos.js`
   - `jahanti-videos.css`
   - `assets/videos/.gitkeep`

   `INSTALLATION.md` is optional. No preexisting site files should be replaced. Commit and push to `main`.
3. In repository **Settings → Pages → Build and deployment**, set **Source: GitHub Actions**. This is a one-time change. The workflow publishes a full copy of your current website, including the existing data, clean URL folders and the custom domain `CNAME` file (when present).
4. Open repository **Actions → Publish JahAnti with automatic video highlights → Run workflow → main**. Check the workflow completes and the site remains working.
5. Upload an MP4 to `assets/videos/` in GitHub (**Code → assets → videos → Add file → Upload files → Commit changes**). Wait for the workflow to finish. The newest MP4 appears in the hero carousel.

## Regular operation: just upload

Every additional uniquely named MP4 added to `assets/videos/` automatically updates the carousel. Newest is determined by the file's most recent Git commit, not unreliable filesystem timestamps. For easy captions, use readable filenames, e.g. `EA-FC-Final-Highlights.mp4`.

**Upload limits:** GitHub's website uploader permits **25 MiB per file**. Aim for 5–15 MiB per video (MP4/H.264 + AAC, ideally 720p or 1080p). Large videos increase the Pages website size and bandwidth use. GitHub Pages has site/repository size and bandwidth limitations; this setup is intended for short clips, not a large streaming library.

## Important compatibility notes

- The workflow uses `actions/checkout@v4`, Python 3, Git history, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3` and `actions/deploy-pages@v4`. No third-party service or secret is introduced.
- **Do not install this workflow alongside a different GitHub Actions Pages deployment workflow** without first consolidating them, or the two deployments could conflict. If your repository already uses a custom Pages workflow, integrate the Python build step into the existing workflow instead.
- The source repository remains unchanged by the build. `index.html` and `/home/index.html` are modified **only in the temporary deployed copy**, where the new CSS/JS are linked. The original hero text, player cards, game pages, rankings, privacy and tournament logic remain intact.
- Your existing Google Apps Script public sync may continue pushing commits. This workflow deploys on each `main` push so its published data continues updating. Separate close-together pushes may queue deployments.
- If there are **zero videos**, the script does not add a visible carousel and the hero layout remains unchanged.
- We could not inspect the current live GitHub repository through this chat; the implementation is based on your earlier consolidated JahAnti source structure (`#home .hero-grid`). If your live site has since changed the home markup or already has a GitHub Actions deployment workflow, review integration before switching Pages source.

## Local smoke test (optional)

Run `python3 scripts/build-video-site.py` in the repository root. Check `_site/data/videos.json`, `_site/index.html`, `_site/home/index.html` (if present). The build uses a fallback file modification time if not in a Git repository; GitHub Actions uses real Git commit history.

The source files in this ZIP are plain text and can be reviewed or edited before deployment.
