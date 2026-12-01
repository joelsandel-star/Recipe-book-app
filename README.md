# ספר מתכונים – phone app

An installable, offline-capable phone app for a recipe book kept in a Google Sheet.

This repository holds only the app's screens and code. It contains no recipes and no data:
the app talks to the owner's own Google Apps Script web app (link entered on the phone, kept in the browser),
through a hidden frame that accepts requests only from this site, and only for a signed-in owner.

- `index.html` – the app (Hebrew, RTL)
- `sw.js` – keeps the app's files on the phone so it opens offline
- `manifest.webmanifest`, `icon-*.png` – install as an app
