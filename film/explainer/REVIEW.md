# Review – "Simran Kaur" explainer (15.00 s, 1080×1080 main + 1080×1920 vertical)

## What it is
A 15-second motion-graphics explainer for the Accent portfolio: no voice, no footage. Eight beats on hard light/dark
switches; the wordmark's accent full stop is a ball that drops, bounces, hops and rolls through the film and lands as the
full stop of "Simran." at the end. On-screen words, in order:

need a website built? · MEET SIMRAN. · HTML. · CSS GRID. · JAVASCRIPT. · learned by building · RESPONSIVE ·
fits every screen · restaurant site · gym landing page · coaching institute site · CLEAN CODE. · GIT. ·
SHOWS UP ON GOOGLE. · every project reviewed by mentors · AVAILABLE FOR INTERNSHIPS & JUNIOR ROLES. · Simran. ·
say hi on WhatsApp →

Every claim comes from `js/data.js` / `index.html` (skills, the three training projects, "reviewed by experienced
developers", availability, WhatsApp). No figures, names, logos or ratings; none of the banned words.

## Creative calls
- One root timeline instead of one sub-composition per beat: the ball is one continuous physics path that crosses beat
  boundaries (it is airborne through the 3.6 s cut), so it lives on one clock. `lint` keeps 11 structure warnings
  (`nested_structure_needs_subcomposition`, `composition_file_too_large`, `timeline_track_too_dense`) for that reason.
- The two formats are one template (`src/template.html`) with a layout table per format; `src/build.mjs` writes the
  chosen one into `index.html`, because a HyperFrames project may have only one root composition. The vertical version
  keeps every word inside the Reels/TikTok/Shorts clear area (x 120–780, y 300–1240), with re-broken lines
  ("SHOWS UP / ON GOOGLE", a five-line AVAILABLE block) and a vertical card staircase.
- The ball's motion is analytic (gravity-correct arcs between contacts with one g, squash on contact with the bottom kept on
  the surface, stretch along the velocity in flight, three onion-skin ghosts when fast, a back-out roll with follow-through);
  every frame is a pure function of timeline time, so any frame seeks correctly.
- Beat 6 has no full stop after "GOOGLE" in type: the rolling ball becomes it. The storyboard's "SHOWS UP ON GOOGLE."
  reads correctly once it lands.
- Music written in code was asked for (the HyperFrames sound guide would normally skip that): it is deliberately simple,
  a four-chord loop with drums that drop and slam back as the brief describes.

## Registry blocks used
- `hw-write-title` (block): its baked Caveat pen data (`assets/baked/caveat-pen.js`: per-glyph outlines and centreline
  strokes in pen order) and its write-on technique (masks of centreline strokes, curvature-adaptive pen-velocity ease)
  were adapted into `buildNote()` / `writeNote()`; the block file itself is not mounted (`composition_unmounted` warning).
- `hw-underline`, `hw-callout-circle`, `hw-box-label` (components) were installed and read; their wobble approach is the
  model for the seeded marker strokes (`scribbleLine`, `wobblyEllipse`, `wobblyRect`), written smaller to fit the film's
  timeline. "→" is not in the baked Caveat table, so the arrow is drawn as two marker strokes.

## Measured
- `hyperframes check`: ok; 0 errors. Info findings kept: letters overlapping for a frame mid-slam (2.25 s, 11.1–11.4 s)
  and the red circle crossing "AVAILABLE" while the block leaves (12.5 s), both intended.
- Renders: H.264 High, yuv420p, 30 fps, 450 frames = 15.000 s, faststart, AAC 192 kbps 48 kHz.
- Loudness of the ENCODED files (ffmpeg ebur128): both −13.9 LUFS integrated, −2.3 dBTP true peak (loudnorm's own reading
  −14.07 LUFS, −2.25 / −2.33 dBTP). Loudnorm ran in LINEAR mode (one fixed gain of about −1.4 dB, no dynamic fallback): the mix
  now has headroom from music-bus ducking and compression and a light true-peak limiter on the final bus (see AUDIO_SOURCES.md).
- Sync: hits within 5 ms of their timeline labels in the mix; master and encoded audio offset 0.00 ms.
- Ten frames per format checked (`frames-check/`): readable, on brand, nothing clipped, no chrome.

## Not checked
- The sound was measured, not heard by a person: listen once on a phone speaker and on headphones.
- No phone-in-hand check of the vertical file inside the Instagram/WhatsApp apps (only the safe-zone numbers).

## Beat 4 (revised)
RESPONSIVE is now ten letters, each its own element: the word pops in and stretches wide while the marker phone draws itself
(5.50–5.95 s); as the outline finishes, the letters fly into the phone one after another, left to right (0.04 s apart, 0.22 s
each, accelerating, the farthest smearing along their path), squash as each lands (a soft pop per letter) and settle into a
narrow two-line "RESPON / SIVE" that fits the screen, readable from about 6.7 s until the beat's exit at 7.02 s. No fade:
the only move is the fold. "fits every screen" keeps its timing.

## Weakest moment, and what I'd change with more time
Mid-fold (about 6.2–6.4 s) the travelling letters overlap each other for a few frames before they land; a short arc per letter
would keep them apart. The vertical layout sits in the upper two thirds of
the frame because the platform UI owns the bottom; a texture or the ball could use the lower band.
