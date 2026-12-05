# cardsthatplay.com/india

The India client campaign tool. Everything for it is in this folder.

| File | What it holds |
|---|---|
| index.html | The screens and wording |
| india.js | The workflow: campaigns, list, video link, proof, print, mailing list |
| india.css | Look of the screens and the A6 postcard |
| qr.js | QR code library (qrcode-generator 2.0.4, MIT). Leave as is |

## Making a change

1. Fork this repository on GitHub.
2. Edit files in `india/` only.
3. Try it: from the repository root run `python3 -m http.server 8000` and open http://localhost:8000/india/
4. Open a pull request into `main`. It goes live shortly after it is merged.

## Rules

- Change nothing outside `india/`. Pull requests that do will not be merged.
- No secrets, keys or real customer data. This repository is public.
- No third-party scripts, trackers or network calls without agreeing it first. The page says lists stay in the browser.
- `/styles.css` and the logo are shared with the whole site. Override in `india.css`.
- After changing `india.js` or `india.css`, raise the `?v=` number in `index.html`.
