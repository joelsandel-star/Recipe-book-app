# ספר מתכונים – phone app

The phone app for the owner's recipe book. It installs as an app, opens in its own window, keeps every
recipe on the phone so it works with no signal, and writes changes back to the recipe Google Sheet.

**This repository holds only the app's screens and code. It never holds recipes, prices, names or links.**
The app talks to the sheet through the owner's own Google sign-in.

## What the app does

- Search recipes by name, R number or Priority מק"ט, with a category filter.
- Open a recipe to see its lines, net, method, notes, cost and Priority state.
- Change amounts, units and cut per line, add or remove lines (items only from חומרי גלם). Edit the method and notes. Save.
- "כמה להכין" (top): one row of three linked boxes: multiplier ×, units of the recipe (gastronome etc.) with − / +, and a main item (tap its name to pick; default = heaviest kg/L line, not water). Any box moves the whole recipe live; the kitchen sheet is made from the screen. Saving at ×≠1 asks: make it the new recipe, save at ×1, or cancel.
- Kitchen sheet: optional checkbox "להוסיף לדף פחת בישול (לתווית)" (off by default, remembered on the phone). Adds raw-in kg, ready-out kg and loss % (same math as the book box; marked as estimate until weighed). Needs book code v44.9+ online; offline the phone page counts liters as kg (≈).
- Units (Joel 07/12, firm): under 1 ק"ג / ליטר shows in גרם / מ"ל, 1000 גרם / מ"ל and up shows in ק"ג / ליטר, also after multiplying. Same rule in the book code (bigAmount, v44.10+). Grams / ml after multiplying are rounded to 0.1 at most (Joel 07/12).
- "סה״כ ברוטו" under the lines: the total of what goes in (kg, liters, and how many lines are in other units).
- "כמה יצא מוכן בפועל" (bottom): the recipe's net. Changing it does NOT move the lines; the Priority tree per 1 is recalculated on save.
- Set the status with two buttons: מאושר / לא מאושר (saved at once; לא מאושר saves 'עדיין בתהליך, מחכה לאישור', and leaves בבדיקה / לא בשימוש from the sheet as they are).
- Make the kitchen work sheet for any amount (in the recipe's unit, or kg when the recipe knows kg per unit).
  Online it is a PDF from the sheet that can be shared (WhatsApp). Offline it is a printable page on the phone.
- Offline: everything is read from the copy on the phone. Saves and status changes wait in a queue and are sent when
  the phone is connected again. If the recipe changed in the sheet in the meantime, the app asks what to do instead
  of overwriting.

Not in the app (done in the sheet): new recipes, renames, category, container, מק"ט, tree unit, English name,
new raw materials.

## How it is built

```
phone (this app, GitHub Pages)  ──POST + key──>  Apps Script web app  <exec link> (doPost)
                                                        │  (runs as the sheet owner, "Only myself")
                                                        ▼
                                              the recipe book's code (loaded from Drive)
                                                        ▼
                                              Google Sheet ספר מתכונים ועצי מוצר
```

- `index.html` – the whole app (Hebrew, RTL). Built from the Google-page version of the app (`app.html`) by
  `make.py`, which is kept in the project files (`product-trees/phone-app/pwa/`), not here.
- `sw.js` – service worker: keeps the app's own files on the phone (cache `recipe-app-vN`). The page itself is fetched fresh when there is signal (the phone copy when not); other files are refreshed in
  the background and used from the next open. **Bump `CACHE` in `sw.js` on every change.**
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png` – what makes it installable.
- The data lives in the browser's `localStorage` on the phone: `exec` (the sheet link), `key` (the private key),
  `db` (all recipes), `queue` (changes waiting), `conflicts`, `syncAt`.
- The sheet link and the key are never in this repository. The install link carries them once in the address
  (`…/Recipe-book-app/?c=<id of the exec link>.<key>`, plain characters so it copies whole; the older `#exec=<link>&k=<key>` also works); the app stores them on the phone and removes them from the address.
  Without them the app shows a box to paste the install link.

### The connection to the sheet

The app sends each request straight to the Apps Script web app: `fetch(<exec link>, POST, body {k, fn, args})`,
handled by `doPost` in the book's code, which answers JSON `{ ok, res | err, denied? }`. The web app is deployed as
"Execute as: me, Who has access: Anyone", so no Google sign-in is needed on the phone; instead every request must carry
the private key (`APP_KEY` in the book's code, which lives only in the owner's private Drive). A wrong or missing key
gets `{ denied: true }` and the app says the sheet doesn't know this phone. `appPing` is the connection check.

History: the first version (v44.5) used a hidden frame with Google sign-in; Chrome on the phone blocks the Google
sign-in inside a frame, so it never connected. Replaced by the key in v44.7.

The Google-page version of the app (`<exec link>?k=<key>`) still works and calls through
`google.script.run.autoExport({ appCall, args, k })`, because `google.script.run` only knows functions written in the
Apps Script editor (the loader's `setup`, `selfUpdate`, `onOpen`, `autoExport`), not the code loaded from Drive. The
first line of the book's `autoExport(e)` hands these calls to `appDispatch`, which checks the key and allows only:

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
   Every later version of the book's code must keep the app block (`doPost`, `APP_KEY`, `appDispatch`) and the first
   line of `autoExport`.
5. After a push, check that GitHub Pages actually published it (repository Actions / deployments). If it didn't, the
   owner opens Settings → Pages and presses Save again.

The owner never needs to touch GitHub after the first setup.

## History

- 01/12/2026 – first version (sheet code v44.5). Earlier the same day: the Google-page version of the app (v44–v44.4).
- 01/12/2026 – v44.7: direct calls with a private key instead of the hidden frame (Google sign-in was blocked there).
