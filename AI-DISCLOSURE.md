# AI disclosure

This project was built with AI assistance. Here is what the AI did and what the human did.

**AI tools used:** Instinct, an AI assistant (an AI agent working for Nitish P), for the concept, text and all code; and ChatGPT, used by Nitish P to generate the three images. No other AI tool is claimed.

**What the AI did**
- Proposed the idea (a broken URL becomes a dead radio frequency) after reading the hack404 brief.
- Wrote the code: `404.html`, `style.css`, `app.js`, `index.html`, `weather/moon/index.html`, `kit/index.html`, `serve.py`, `test.sh`, `test.ps1`.
- Wrote the on-page text, including the twelve "night operator" fragments, and the draft Tamil and Hindi lines, including the footer, link labels and the text for the toolbox and memory line (back link, memory line, toolbox: report, Morse, ghost-station game, read-aloud).
- Ran local tests with a headless browser (status codes, nested URL, keyboard, reduced motion, 360 px width) and took the screenshots.
- Wrote this README and this disclosure.

**What the human did**
- Chose the theme and concept direction.
- Generated the three images with ChatGPT, using image prompts he wrote himself (the AI did not write them).
- Pushed the repository to GitHub, deployed it on Vercel, and ran the live tests (status 404 on the live broken URL).

**Not human-checked**
- The Tamil and Hindi strings are an AI draft and have not been reviewed by a native reader.

**AI-generated images (3), in `assets/`:**
- `assets/grain.jpg`: dark paper and bakelite texture.
- `assets/desk.webp`: the night operator's empty desk.
- `assets/dial.webp`: the worn tuning scale (88 to 108 MHz).
The image prompts were written by Nitish P himself, and he generated the images with ChatGPT. The images were then cropped, resized and compressed with a script. In the dial image the fixed red needle was painted out so the page's own needle can move. No other images, audio files or third-party code are used. Two fonts are self-hosted under the SIL Open Font License (Bebas Neue, IBM Plex Mono), chosen and subset by the AI assistant; licences are in `assets/fonts/`. Sound and Morse are synthesized in the browser with the Web Audio API. Read-aloud uses the browser's built-in speech synthesis (on some browsers the voice may run through the browser vendor's own service; the page sends nothing itself).

**Timing:** all design and code in this repository was created after the hack404 problem statement was released (29 Nov 2026, 17:17 IST). Nothing was reused from earlier projects.

Also: the auto-tune, print styles and no-JS fallback were also written with AI assistance and tested by script, not on real devices.
