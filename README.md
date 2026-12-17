# Accent – trainee web developer portfolio

A one-page portfolio for a trainee web developer (demo trainee: **Simran Kaur**, Sangrur, Punjab).
Light and dark themes, one accent colour that every shade is worked out from, a "PIXELS & CODE" motion
identity (everything feels assembled from tiny squares and typed in a terminal), an interactive particle
headline and a few small live features. All the content is edited in **one file: `js/data.js`**.

The design is based on Colorlib's **"Accent"** template, rebuilt and extended (see *Credits and licences*).

---

## Features

**Layout and content**
- Hero with a photo slideshow, the name on two lines, a terminal-style typing line ("> I'm a …█") and Hire Me / Download CV
- About Me with segmented skill bars and a stats row (projects built, certificates, hours of coding)
- Education & Training cards, "What I Can Do for You" skill cards, a **terminal** that types a short script
- My Projects with sticky details, tech tags, optional "View live" / "Code on GitHub" links
- Optional **Latest on GitHub** block (the 3 most recently updated public repos)
- Feedback quotes, a contact form that opens WhatsApp (or email), and a footer with contact details
- Side drawer menu, back-to-top and a floating WhatsApp button
- **Intro film** in the "Watch my intro video" pop-up: a 15-second motion-graphics explainer (music, no speech),
  a native `<video>` that starts with sound (or muted with a "Tap for sound" button if the browser blocks it), with a
  "Read the text" toggle and a screen-reader description of its on-screen words
- Dark mode (follows the system until the visitor picks one; no flash on load)
- **Demo colour picker** (bottom-left) – *delete it before going live* (see the checklist)

**Motion – "PIXELS & CODE" (GSAP 3 + ScrollTrigger + ScrambleText, `js/animations.js`; `js/particles.js`)**
- **Particle headline** (desktop with a mouse): the hero name is drawn from ~4,000–8,000 tiny squares that are pushed away
  from the pointer and ease back home. First visit of a session: they fly in from all over the hero (1.6s) – this is
  the intro; later visits assemble in 0.5s. Settings in `js/data.js` (`particles`); try them live in
  `demo/particle-headline.html`
- Hero photos **cross-fade** into the next one every 6s; a square per photo + PAUSE / PLAY bottom-right (pauses the
  slideshow, typing and particles); a dot grid that brightens around the mouse; scrolling past the hero fades the text
- Section headings **decode** from scrambled characters; section labels **type in** with a block cursor
- Photos (about, training, education, projects, the intro film card) fade in; skill-card icons scale and fade in, then the
  card text decodes; feedback cards fade up
- **Segmented skill bars** light up square by square; stats **roll like an odometer**
- **Terminal** section types `whoami`, `cat skills.txt`, `ls projects/` (links to the projects) and `echo $STATUS`
- Desktop with a mouse: **pixel cursor** (accent square + fading trail, `[ ]` over links, `[ open ]` over project images)
- **Text scramble** on hover / keyboard focus (nav and drawer links, buttons, "View …" links)
- **Pixel rail** (992px and wider): one square per section at the right edge; click to jump, name on hover / focus
- Skill cards trace a 1px accent outline on hover; "[ open project ↗ ]" tag on project images; burst of squares when
  the contact form is sent ("Message sent ✓"); WhatsApp "Say hi"; circular dark-mode reveal from the toggle
- Changing the demo accent colour fades the particles, cursor, rail and skill squares to it in 0.3s

**Dynamic features (`js/features.js`)**
- Availability badge (hero + footer), local time in the contact intro ("It's 10:05 AM in Sangrur right now")
- Copy-email button with a "Copied!" message, saved contact-form draft, Reason select, "Prefer email?" link
- Project tech tags and links, Latest on GitHub, floating WhatsApp button

**Accessibility and performance**
- Skip link, keyboard-friendly controls with a visible accent focus ring, dialogs keep focus inside
- Pause controls for everything that moves for more than 5 seconds (hero, terminal); nothing flashes
- The real `<h1>` is always in the page: on touch devices, phones, with reduced motion, without canvas support or
  if the font is late, it shows instead of the particles (the canvas is `aria-hidden`)
- Decoded / typed / scrambled text keeps its real wording for screen readers; nothing shifts the layout
- `prefers-reduced-motion`: no particles, scramble, decode, photo fades, typing, terminal typing, odometer,
  bursts or autoplay – everything shows in its final state (the terminal as plain text)
- Works without JavaScript (content readable, terminal transcript shown) and if GSAP fails to load
- Every canvas is created when needed, caps the pixel ratio at 2 and does no work while idle or off screen
- Phones: no particles, cursor, dot-grid spotlight or rail; scroll animations set up in small chunks
- Content already on screen at load, or reached through a link, shows in its final state at once (nothing half-animated)
- Hero photo squares and pixel-rail squares have 24×24px hit areas, 24px apart (WCAG 2.5.8)
- Self-hosted Roboto and JetBrains Mono (WOFF2), responsive images, slides 2–3 load after the page

---

## Folder structure

```
accent/
├─ index.html                 the page (+ the no-JavaScript copy of every section)
├─ css/style.css              all styles (tokens and themes at the top, motion at the end)
├─ js/data.js                 ALL editable content (editing guide at the top)
├─ js/particles.js            particle headline engine + hero mount (no library)
├─ js/main.js                 core behaviour (content from data.js, menu, form, dark mode, …)
├─ js/features.js             dynamic tools (availability, local time, copy email, GitHub, WhatsApp, pixel rail)
├─ js/animations.js           motion (GSAP)
├─ js/vendor/                 GSAP 3.15.1: gsap, ScrollTrigger, ScrambleTextPlugin
├─ demo/particle-headline.html  standalone particle headline demo (one file, fonts embedded, live sliders)
├─ film/                      the intro film: simran-explainer-1080x1080.mp4 (+ -poster.jpg), 1080x1920 version (+ poster)
├─ film/explainer/            the HyperFrames project that makes the film (NOT uploaded; see "The intro film")
├─ fonts/web/                 Roboto WOFF2 (latin, symbols, math), JetBrains Mono WOFF2 (400, 700)
├─ fonts/OFL-Roboto.txt, fonts/OFL-JetBrainsMono.txt
├─ images/icons/apple-touch-icon.png
├─ images/                    your photos go here (see below)
├─ files/                     CV and certificates go here (see below)
├─ robots.txt, sitemap.xml
└─ README.md
```

Scripts load in this order (all `defer`): GSAP + ScrollTrigger + ScrambleText → `data.js` → `particles.js` → `main.js`
→ `features.js` → `animations.js`.

---

## How to edit the content

Open **`js/data.js`** – the guide at the top explains every block. In short:

| What | Where in data.js |
|---|---|
| Name, typing words, location, email, phone, WhatsApp, CV link | `profile` |
| Availability badge (on / off + text) | `profile.availability` |
| Social links | `profile.socials` (`'#'` = not set yet) |
| Latest on GitHub | `profile.githubUsername` (`''` = off) |
| Live web address | `profile.siteUrl` (also update the copies listed below) |
| Hero photos, seconds per photo, fade time, paragraph | `hero` |
| Particle headline (scatter radius, return speed, square size, gap, accent share) | `particles` |
| Terminal title and script (commands + output; `{projects}`, `{status}` tokens) | `terminal` |
| Skill bars, stats, training cards, skill cards | `skills`, `stats`, `training`, `services` |
| Projects (images, tech tags, links, quote, terminal folder name) | `projects` |
| Feedback | `testimonials` |
| Intro film (file, poster, vertical version) | `videoSrc`, `videoPoster`, `videoVertical` |

`{name}`, `{firstName}` and `{location}` inside `hero.intro` and `footerAbout` are filled in automatically.

**Also update by hand** (these copies live outside data.js): the `<head>` of index.html (description,
Open Graph title/description, canonical/og addresses, theme-color hex, favicon letter + colour, the JSON-LD
block), `robots.txt`, `sitemap.xml`, the apple-touch-icon, and the no-JavaScript copy of each section in
index.html. The full list is at the end of the guide in data.js.

**Accent colour:** change `--accent` at the top of `css/style.css` (and the theme-color / favicon hex in
index.html). Every shade, the dark-mode text colour and the hero typing colour are worked out from it.
Pick a colour with at least 4.5:1 contrast against white (check at webaim.org/resources/contrastchecker).

---

## Images and files to add

Until a local file exists, an Unsplash **stand-in** photo is shown, at a size that suits the screen.

| File | Shown | Export at |
|---|---|---|
| `images/hero-1.jpg`, `hero-2.jpg`, `hero-3.jpg` | hero slideshow | 1920 px wide |
| `images/about.jpg` | About Me | 900 px wide |
| `images/training.jpg`, `education.jpg` | Education & Training | 900 × 900 |
| `images/project-1a.jpg` … `project-3b.jpg` | project screenshots | 1100 px wide |
| `images/trainer.jpg`, `feedback-2.jpg` … `feedback-4.jpg` | avatars | 160 × 160 |
| `images/og-image.jpg` | link previews (WhatsApp, Facebook, X) | 1200 × 630 |
| `files/simran-kaur-cv.pdf`, `files/training-certificate.pdf`, `files/degree.pdf` | buttons and links | – |

Export photos at about **2× the size they are shown**, as **WebP** (or a well-compressed JPG), each **under 200 KB**.
When `images/hero-1.jpg` exists, re-enable the commented-out `<link rel="preload" … hero-1.jpg>` in index.html.

---

## Deployment

Upload these (everything is relative, so it works in any folder):

```
index.html  css/  js/ (incl. js/vendor/: gsap, ScrollTrigger, ScrambleTextPlugin)  fonts/web/  fonts/OFL-Roboto.txt  fonts/OFL-JetBrainsMono.txt
images/  files/  robots.txt  sitemap.xml        (demo/ is optional: it is a showcase, not part of the site)
film/*.mp4  film/*.jpg                          (only the film files and their posters: never film/explainer/)
```

---

## The intro film

`film/simran-explainer-1080x1080.mp4` (15.00 s, 1080×1080, 30 fps, H.264 + AAC 192 kbps, −14 LUFS) plays in the
"Watch my intro video" pop-up; `film/simran-explainer-1080x1920.mp4` is the same film laid out for Instagram Reels /
WhatsApp Status. Eight beats on hard light/dark switches: a handwritten "need a website built?", MEET SIMRAN., what she
learned (HTML, CSS Grid, JavaScript), RESPONSIVE folding into a phone, her three training projects, clean code / Git /
Google, AVAILABLE FOR INTERNSHIPS & JUNIOR ROLES., and the wordmark "Simran." whose accent full stop is the ball that
bounces through the whole film. No voice, no footage, no figures.

**Re-render** (in `film/explainer/`, Git Bash; needs Node.js, Python with numpy, FFmpeg on PATH and Chrome):

```
bash src/render.sh
```

It builds each format from `src/template.html`, reads the sound cues from the animation's timeline, synthesises the
soundtrack (`src/audio.py`), renders with HyperFrames, masters the sound (two-pass loudnorm to −14 LUFS / −2 dBTP,
re-measured on the encoded file) and writes `out/` (MP4s, posters, loudness reports) and `frames-check/`. Then copy
`out/simran-explainer-*.mp4` and the posters into `film/` (posters as `simran-explainer-<size>-poster.jpg`).
Change the film's words in `src/template.html`, and the same words under the video in index.html (`#videoText`,
`#videoDesc`). Every sound is generated in code: see `film/explainer/AUDIO_SOURCES.md`. Notes on the film's creative calls
and checks: `film/explainer/REVIEW.md`.

On the server, turn on gzip or brotli and set cache headers for css, js, fonts and images.

---

## Go-live checklist

- [ ] Real details in `js/data.js` → `profile` (email, phone, WhatsApp, location, socials, CV link)
- [ ] Real skills, **stats (DEMO NUMBERS)**, training, skill cards, projects and feedback in `js/data.js`
- [ ] Real photos and PDFs in `images/` and `files/` (see the table above); `images/og-image.jpg` (1200 × 630)
- [ ] Re-enable the hero-1.jpg preload in index.html once the photo exists
- [ ] Replace `https://example.com/simran/` with the live address: `profile.siteUrl`, index.html `<head>`
      (canonical, og:url, og:image, JSON-LD), `robots.txt`, `sitemap.xml`
- [ ] Update the `<head>` texts, theme-color hex and favicon letter/colour; regenerate the apple-touch-icon if the letter or colour changes
- [ ] Add the social profile links to the JSON-LD `sameAs` list
- [ ] Set `profile.githubUsername` if the trainee wants the Latest on GitHub block
- [ ] Set each project's `liveUrl` / `repoUrl` (and the "View Project" link)
- [ ] Re-render the intro film if any of its words change (`film/explainer/`, `bash src/render.sh`), and upload `film/*.mp4` + posters
- [ ] **Delete the demo colour picker** – four places marked "DEMO COLOR PICKER – delete this block before
      going live": the lines in the `<head>` script, the HTML block before the video pop-up, the CSS block in
      `css/style.css` and the code block in `js/main.js`
- [ ] Remove or replace the "Website by" credit in the footer if needed

---

## Credits and licences

- **Intro film:** made with HyperFrames (HeyGen) and GSAP; its handwriting uses the HyperFrames registry block
  `hw-write-title` (baked Caveat pen strokes). Fonts in the film: Roboto, JetBrains Mono, Anton and Caveat, all SIL OFL 1.1
  (licences in `film/explainer/assets/fonts/`). All sounds are generated in code (no third-party audio).

- **Design:** based on Colorlib's **"Accent"** template. Colorlib's free templates are usually released under
  CC BY 3.0, which asks you to keep their credit link unless you buy a licence that removes it. This project
  contains no Colorlib code or credit; check Colorlib's terms for this template before publishing, and keep or
  add their credit if it applies.
- **GSAP 3.15.1** (GreenSock): gsap, ScrollTrigger and ScrambleTextPlugin, under the GSAP **Standard "no charge"
  licence** (https://gsap.com/standard-license) – free to use, including on commercial sites. The licence
  headers in `js/vendor/` must stay.
- **Roboto** (Google Fonts): SIL Open Font License 1.1 – see `fonts/OFL-Roboto.txt`.
- **JetBrains Mono** (JetBrains): SIL Open Font License 1.1 – see `fonts/OFL-JetBrainsMono.txt`. The WOFF2 files are
  subsets (Latin-1 + a few symbols, code ligatures off); the OFL allows subsetting. `demo/particle-headline.html`
  embeds small subsets of Roboto 900 and JetBrains Mono 400 under the same licence.
- **Photos:** Unsplash stand-ins (Unsplash License: free to use, no attribution required). They are
  placeholders only – replace them with the trainee's own photos and project screenshots before going live.
- **Icons:** inline SVG drawn for this site; the WhatsApp mark is WhatsApp's trademark.
