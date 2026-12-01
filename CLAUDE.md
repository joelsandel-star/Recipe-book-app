# Notes for Claude

This is the owner's recipe-book phone app. Read README.md first: it explains the connection to the Google Sheet,
the sheet calls the app depends on, the save rules, and how to update and publish.

- Never put recipes, prices, people's names, email addresses or the Apps Script exec link in this repository (it is public).
- Bump `CACHE` in `sw.js` on every change, or phones keep the old version.
- The app is built from `product-trees/phone-app/` in the project files (`make.py`); test with `e2e.js` before pushing.
- The UI is Hebrew, right-to-left, big tap targets. the owner's names and method text are never changed by the app.
