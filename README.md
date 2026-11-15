# Mommy Radar

A kid-friendly radar showing where Mommy is in the house, with a countdown timer,
heartbeat pulse, voice alerts, and a "Mommy's home!" celebration.
Plain HTML/CSS/JS. No build step, no server code, and no tracking.

## Run locally
```bash
cd Mommy2000
python -m http.server 8080
```
Open http://localhost:8080 (offline mode needs http/https, not file://).

## Host it (free options)
- **Netlify Drop:** drag the `Mommy2000` folder onto https://app.netlify.com/drop
- **GitHub Pages:** push the folder to a repo, then Settings → Pages → Deploy from branch
- **Cloudflare Pages:** create a project and upload the folder
- **Home Assistant:** copy the folder to `/config/www/Mommy2000/`, then open
  `http://homeassistant.local:8123/local/Mommy2000/index.html`

## Fully offline fonts (optional)
The digital-clock fonts load from `fonts/` first, then from the internet. To bundle them:
```bash
mkdir fonts && cd fonts
curl -LO https://cdn.jsdelivr.net/npm/dseg@0.46.0/fonts/DSEG14-Classic/DSEG14Classic-Regular.woff2
curl -LO https://cdn.jsdelivr.net/npm/dseg@0.46.0/fonts/DSEG14-Classic/DSEG14Classic-Bold.woff2
curl -LO https://cdn.jsdelivr.net/npm/dseg@0.46.0/fonts/DSEG7-Classic/DSEG7Classic-Bold.woff2
```
DSEG fonts are free under the SIL Open Font License.

## iPhone/iPad home-screen icon (optional)
Export `icons/icon.svg` as a 180×180 PNG named `icon-180.png` in `icons/`.
Without it, iOS uses a screenshot as the icon. Everything else works fine.

## Install on a tablet
- **iPad/iPhone (Safari):** Share → Add to Home Screen
- **Android (Chrome):** menu → Add to Home screen / Install app

## Kiosk tips
- Turn off auto-lock while in use (iPad: Settings → Display & Brightness → Auto-Lock → Never).
- Use Guided Access (iPad) or Screen Pinning (Android) to keep kids on this page.
- Flip the iPhone/iPad silent switch off so sounds and the voice play.
- Tap the screen once after opening. Browsers block sound until the first tap.

## Customize
All settings are at the top of `js/app.js`:
`HOME`, `VOICE`, `ALERTS`, `PULSE` (heartbeat), `FINDER` (room times),
`PLACES`, `ACTS`, and `COUNTDOWN`.
Room shapes are in the `rooms` list (pixel coordinates from the floor plan).

## Updating
After changing any file, change `CACHE` in `sw.js` (e.g. `mommy-radar-v4`)
so tablets pick up the new version.

## Privacy
Everything is stored only on the device (localStorage). Nothing is sent anywhere.