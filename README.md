# Dead Air

A custom 404 for the haX.baby 404 Hackathon. Theme: **The Last Transmission**.

Every address that does not exist on this site is a frequency on a radio station that went off the air. The page is the receiver. **The address you typed becomes part of the broadcast.**

- Live site: `https://dead-air-404.vercel.app`
- A broken link that lands on the 404: `https://dead-air-404.vercel.app/this-does-not-exist`
- Nested example: `https://dead-air-404.vercel.app/a/b/c/nowhere`
- Repo: https://github.com/NITISH-027/dead-air-404
- Status: VERIFIED on 29 Nov 2026 by the author (curl.exe on the live broken URL): status 404, 6,967 bytes (same size as the local 404.html), and the body contains our title "Page not found | Station 404 FM, off the air" and the noscript line. Not yet checked on a real phone or with a screen reader. The malformed-encoding case below is still unverified.

## What it does

- Returns a **real HTTP 404** for any path that is not a real page, flat or nested. Real pages: `/`, `/weather/moon` and `/kit`.
- Hashes the path you typed to a frequency between 88.0 and 108.0 MHz. Same address, same transmission. A different address, a different frequency and a different message from the night operator, with your own words inside it.
- Drag or use the arrow keys on the dial. Letters rise out of the static as you get closer to the signal. A **Skip to the message** button shows everything at once.
- The way home is always on the page: a large link, **Back to the station (home)**. Tune to 104.3 and the station comes in clean and the link lights up.
- "Did you mean" offers a real route when your address looks like one.
- The dial wears smooth at frequencies you were already lost on (localStorage, nothing leaves your browser).
- **Save transmission slip** makes a PNG of your frequency and message to share.
- A hidden channel for people who poke the dial.
- Language toggle for the plain sentence and controls: English, Tamil, Hindi.
- **Calm layout.** The first view is the title, the plain sentence, the home button, the dial and the message. Under the message is one small line that remembers you (this exact frequency again, or how many frequencies you have been lost on at 3 or more, or the same hour as last time, then a time-of-day line). Stored in localStorage only. The main transmission for an address never changes.
- **Back to <site>.** If the browser tells the page where you came from, one small link appears under the home button. Browsers often send only the site name, and send nothing when you typed the URL or came from https to http.
- **Toolbox** (one row of small buttons; only one panel is open at a time, Escape closes it):
  - **Broken-link report** panel: plain text (broken URL, referring page if known, time) with a copy button. It stays in your browser until you paste it somewhere yourself.
  - **Morse code** panel: the first 8 letters and digits of your address as text, and a button to hear them beeped. Audio only, on click, nothing blinks.
  - **Find the ghost station** panel: a small game on the same dial. A hidden frequency is derived from the broken address (same address, same ghost). Press Start, tune with the arrow keys (or drag), watch the cold-to-hot meter, and lock with the button, Enter or Space. You get 20 seconds, shown as plain text; with reduced motion there is no timer. Progress words are announced politely, at most about once every 1.5 seconds. If the Sound button is already on when you start, a quiet tone rises as you get closer. Skip shows where the ghost was. It does not change the 404 or the main transmission.
  - **Read it to me**: reads the transmission aloud with your browser's built-in English voice. Shown only if the browser has an English voice. The spoken text is always English.
  - **Use Dead Air on your site**: a link to `/kit`.
- `/kit`: a real page that explains how to copy Dead Air to another static site and check its 404.
- Sound is **off by default**, starts only when you press the button, and the button always shows its state.

## Run it locally

```
python3 serve.py 8080
```

Open `http://localhost:8080/anything-you-like`. `serve.py` is a small standard-library server that acts like a static host with a custom 404.

## Test that the 404 is real

```
./test.sh http://127.0.0.1:8080
./test.sh https://dead-air-404.vercel.app
```

Windows PowerShell:

```
.\test.ps1 https://dead-air-404.vercel.app
```

By hand:

```
curl.exe -I https://dead-air-404.vercel.app/this-does-not-exist
curl.exe -I https://dead-air-404.vercel.app/a/b/c/nope
```

Both should start with `HTTP/2 404`. In a browser: DevTools, Network, reload an invented URL, and read the Status of the first (document) row.

## Hosting

Plain static files, no build step. On Vercel, a `404.html` in the project root is served with status 404 for every path that does not match a file. Vercel docs: https://vercel.com/docs/routing/custom-404-pages

Why the files use root-absolute URLs (`/style.css`): the 404 page is served at the URL the visitor typed, so relative URLs break at `/a/b/c`.

## Accessibility and performance

- Page title and `h1` say "Page not found". The first sentence is plain: "This address could not be found."
- Tab order: skip link, language, home link, dial, buttons. Visible focus ring. The dial is a native range input, so arrow, Home, End and PageUp/PageDown work. No keyboard trap.
- The full message is always in the page for screen readers. Signal changes are announced politely.
- **Reduced motion:** no moving static, no scrambling, message shown at once.
- No flashing. The static is small, low contrast and updates about four times a second, and stops once the message is recovered.
- Contrast (computed): body text 15.7:1, dim text 7.4:1, red ink 6.0:1. The scrambled characters are decoration and hidden from screen readers.
- No external requests: no CDNs, scripts or trackers, and the two fonts are self-hosted. The 404 page, CSS, script, three compressed images and two font files come to about 118 KB.
- The typed path is only written to the page with `textContent`. Bad percent-encoding such as `%E0` does not throw.

## Files

```
kit/                the /kit page (a real route)
assets/             three AI-generated images (texture, desk, dial)
404.html            the receiver (served for every missing path)
index.html          the station (home)
weather/moon/       the lunar forecast, a real second route
style.css, app.js   shared styles and the receiver logic
serve.py            local server with 404 behaviour
test.sh, test.ps1   status-code checks
AI-DISCLOSURE.md    what AI did and what a human did
```

## Credits and licence

No third-party code or audio. Two self-hosted fonts, both under the SIL Open Font License 1.1, with their licence files in `assets/fonts/`: **Bebas Neue** (Dharma Type) for the page title, and **IBM Plex Mono** (IBM) for the dial, log and labels. Both are Latin subsets; Tamil and Hindi use system fonts. Three AI-generated images in `assets/` (see `AI-DISCLOSURE.md`). Text written for this project. MIT licence, see `LICENSE`.

## AI disclosure

Built with AI assistance (Instinct). See `AI-DISCLOSURE.md` for the exact split.

## Known limits

- Tamil and Hindi strings are an AI draft, not reviewed by a native reader. The spoken transmission is English only.
- Read-aloud, clipboard copy and the Morse audio were checked with scripted clicks in headless Chrome (state changes, no errors). Real voices, the real clipboard and how it sounds were not tested on a phone.
- The referrer features depend on what the browser sends. In my test the page received an http referrer; https to http sends none.
- A browser always logs the 404 response itself in the console ("Failed to load resource: 404"). That is the browser reporting the status, not a page error. There are no other console messages.
- Paths under `/api` on Vercel get the platform's default 404, not this page (from Vercel's docs).

## Added after audit
- Gentle auto-tune: after 1.2 s the dial drifts onto the signal in about 4 s. Any touch, key or click on the dial, Skip or the game stops it. Reduced motion turns it off.
- No-JS fallback: plain text with a way home. Language chips and the asked-path line only show with JS.
- Print view: black on white, one page, title, message, home link.
- Layout space is reserved so the page does not shift when JS runs (CLS 0).

## Known platform behaviour
A malformed %-encoded path such as `/bad%E0%A4%A` may get a 400 from the hosting platform before our page is reached. This is not verified as Vercel behaviour yet (only observed once by the author, not diagnosed). The tests report it as a note, not a failure.
