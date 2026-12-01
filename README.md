# ספר מתכונים – phone app

The phone app for the owner's recipe book. It installs as an app, opens in its own window, keeps every
recipe on the phone so it works with no signal, and writes changes back to the recipe Google Sheet.

**This repository holds only the app's screens and code. It never holds recipes, prices, names or links.**
The app talks to the sheet through the owner's own Google sign-in.

## What the app does

- Search recipes by name, R number or Priority מק"ט, with a category filter.
- Open a recipe to see its lines, net, method, notes, cost and Priority state.
- Change amounts, units and cut per line, add or remove lines (items only from חומרי גלם), and change the net,
  which rescales every line like the book does. Edit the method and notes. Save.
- Set the status: מאושר / בבדיקה / בתהליך / לא בשימוש (saved at once).
- Make the kitchen work sheet for any amount (in the recipe's unit, or kg when the recipe knows kg per unit).
  Online it is a PDF from the sheet that can be shared (WhatsApp). Offline it is a printable page on the phone.
- Offline: everything is read from the copy on the phone. Saves and status changes wait in a queue and are sent when
  the phone is connected again. If the recipe changed in the sheet in the meantime, the app asks what to do instead
  of overwriting.

Not in the app (done in the sheet): new recipes, renames, category, container, מק"ט, tree unit, English name,
new raw materials.

## How it is built

```
phone (this app, GitHub Pages)  ──hidden frame──>  Apps Script web app  <exec link>?bridge=1
                                                        │  (runs as the sheet owner, "Only myself")
                                                        ▼
                                              the recipe book's code (loaded from Drive)
                                                        ▼
                                              Google Sheet ספר מתכונים ועצי מוצר
```

- `index.html` – the whole app (Hebrew, RTL). Built from the Google-page version of the app (`app.html`) by
  `make.py`, which is kept in the project files (`product-trees/phone-app/pwa/`), not here.
- `sw.js` – service worker: keeps the app's own files on the phone (cache `recipe-app-vN`). A new version is fetched in
  the background and used from the next open. **Bump `CACHE` in `sw.js` on every change.**
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png` – what makes it installable.
- The data lives in the browser's `localStorage` on the phone: `exec` (the sheet link), `db` (all recipes),
  `queue` (changes waiting), `conflicts`, `syncAt`.
- The sheet link is never in this repository. The install link carries it once in the address
  (`…/recipe-book-app/#exec=<link>`); the app stores it on the phone and removes it from the address.
  Without it the app shows a box to paste the link.

### The connection to the sheet (the bridge)

The app loads `<exec link>?bridge=1` in a hidden frame. That page (served by `doGet` in the book's code) accepts
messages **only from `https://joelsandel-star.github.io`**, and passes each request to the book code through
`google.script.run.autoExport({ appCall, args })`. It answers with `{ id, ok, res | err }`.

Why `autoExport`: the book's code is not in the Apps Script editor. It is loaded from a Drive folder by a small
loader, and `google.script.run` only knows functions that are written in the editor (the loader's `setup`,
`selfUpdate`, `onOpen`, `autoExport`). So the first line of the book's `autoExport(e)` hands phone calls to
`appDispatch`, which allows only these:

| call | what it does |
|---|---|
| `appAll()` | everything for the phone: every recipe with its lines, raw-material names, units, categories |
| `appRecipe(id)` | one recipe, fresh, with its `token` |
| `appSave(p)` | save `{ id, token, net, instr, notes, lines: [{item, qty, unit, cut, aid}], oneUnit? }` |
| `appStatus(id, status)` | set מאושר / בבדיקה / עדיין בתהליך, מחכה לאישור / לא בשימוש |
| `appKitchenPdf(p)` | kitchen sheet PDF; returns `{ url, name, b64 }` and keeps it in Drive "דפי מטבח מהטלפון" |
| `appInit()` | the recipe list only (the Google-page version) |

`token` is a fingerprint of the recipe and its lines. `appSave` refuses a save whose token is old (`{ stale: true }`),
so a phone change never overwrites a newer change made in the sheet. `appSave` can also answer `{ ask }` (the
"was that kg, not gastronomes?" check); the app asks and sends again with `oneUnit: true/false`.

## Rules a save must keep (they live in the sheet's code, the app relies on them)

- Lines go to רכיבים (A id, C:D item, F:G amount and unit, K, AC "not in recipe", AD cut); מתכונים F net,
  K date, L method, M notes, AH "אפליקציה בטלפון".
- Items only from חומרי גלם; amount 0 or ✕ removes a line; 1000 גרם or more is saved as ק"ג (1000 מ"ל as ליטר).
- Every change is written to the hidden tab יומן שינויים with "אפליקציה בטלפון".
- Costs, half-product prices and the Priority "שונה" mark update by themselves.
- Any book tab showing the same recipe is reloaded, so an old screen can't save over the phone's change.
- the owner's method text is kept word for word. Nothing is renamed by the app.

## How to update the app (for Claude)

1. Change `app.html` / `make.py` in the project files (`product-trees/phone-app/`), run `python3 make.py`.
2. Test: `node e2e.js` (uses `fake/exec`, a pretend sheet), and look at the screenshots.
3. Copy `index.html` (and any changed file) here, **bump `CACHE` in `sw.js`**, commit and push to `main`.
   GitHub Pages publishes in about a minute; the phone picks it up on the next open.
4. If the app needs something new from the sheet, add it to the book's code (`app-server.js`, built by `build.py`
   into `recipe-script-vNN.gs`, uploaded to the Drive code folder) and add the name to `APP_CALLS`.
   Every later version of the book's code must keep the app block and the first line of `autoExport`.

The owner never needs to touch GitHub after the first setup.

## History

- 01/12/2026 – first version (sheet code v44.5). Earlier the same day: the Google-page version of the app (v44–v44.4).
