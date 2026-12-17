# Audio sources – "Simran Kaur" explainer

Every sound in the film is **generated** by `src/audio.py` (Python + numpy, seeded random generator
`numpy.random.default_rng(20261216)`, so every render produces identical audio). No samples, recordings, loops or
third-party sound files are used, so there is nothing to license or credit. No CC0 files were needed.

Sync: `src/cues.mjs` reads every hit from the GSAP timeline labels (`window.__cueTimes()` in `index.html`) into
`src/cues-<format>.json`, and `audio.py` places each sound's first transient on its label time, sample-accurately.
The square and vertical films have their own cue files and mixes, because the ball's drop times follow the drop heights
of each layout. Measured after mastering and AAC encoding: every tap, pop, key and sub-hit sits within 5 ms of its cue
(one frame = 33.3 ms), and the encoded audio is offset 0.00 ms from the master.

| Sound | Where | How it is generated |
|---|---|---|
| Kick | music, slams | sine with a pitch drop 141 → 46 Hz (35 ms), 120–160 ms decay, a 4 ms band-passed noise click, tanh saturation |
| Snare | music, beats 2 and 4 | 185 Hz sine body (50 ms) + band-passed white noise 1.2–9 kHz (70 ms decay) |
| Hi-hats (closed / open) | music, eighth notes | white noise band-passed 7–16 kHz, 14 ms / 50 ms decay |
| Crash | every drum slam, the logo | white noise band-passed 3.5–15 kHz, 450 ms decay |
| Bass | music, eighth notes | sine + 2nd and 3rd harmonics on the chord root (A, F, C, G), 8 ms attack, 220 ms decay |
| Pluck | music, arpeggio | Karplus-Strong string synthesis (seeded noise burst in a delay line with an averaging filter) |
| Pen scribble | every handwriting stroke and marker line | white noise band-passed 1.8–7.5 kHz (marker: 0.9–4.5 kHz), amplitude wobble at 18–30 Hz × 5–9 Hz for the nib's skips; **length = the stroke's draw time** |
| Pop | type and card landings, hops | sine with a fast pitch drop 1020 → 320 Hz, 30 ms decay, plus a 3 ms noise click |
| Ball tap | each bounce | sine "tok" (+ an inharmonic partial at 2.7×), 35 ms decay; **pitch = 150 Hz + impact speed × 0.11**, level follows impact speed, so smaller bounces are lower and softer |
| Whoosh | each light/dark switch, the final clear | white noise through a one-pole low-pass whose cutoff rises 300 → 5500 Hz with the level; the loudest point is exactly on the cut |
| Roll | the ball rolling in (beat 6) | white noise low-passed at 260 Hz, fading as the ball slows |
| Key tick | "Simran" typing | 30 ms burst of noise band-passed 2.5–7 kHz |
| Logo sub-hit | the ball landing as the full stop | sine dropping 64 → 34 Hz with a 550 ms decay, plus a 30 ms low noise thump, tanh saturation |

**Music structure** (133.33 BPM, so one 4-beat bar = one 1.8 s beat of the film): bass and pluck play throughout;
the drums are out at the start, slam in with "MEET SIMRAN.", drop out on each dark switch and while the ball is
airborne, slam back on "RESPONSIVE", on "AVAILABLE…" and on the logo landing, then ring out under a 0.35 s fade.

**Mix and headroom** (`src/audio.py`): three buses. The music bus (drums + bass + pluck) has the bass and pluck ducked
by 4 dB from 10 ms before to 120 ms after every hit (pops, taps, whooshes, keys, the sub), so they never mask it, then a
gentle RMS compressor (3:1 above −20 dBFS, 8 ms attack, 140 ms release, at most about 5.5 dB of reduction). The effects bus
is not processed. On the final bus a true-peak limiter (4× oversampled detection, 3 ms look-ahead, 60 ms release) catches
only the stacked transients: median gain reduction 0.09 dB, more than 6 dB on 1.5 % of the film (single hits such as the
logo landing). Its drive is stepped up until true peak − integrated loudness is 11 dB or less, so a single linear gain to
−14 LUFS lands at about −3 dBTP before the AAC encode. Pre-master figures: `src/premaster-<format>.json`.

**Master** (`src/master.mjs`, FFmpeg): two-pass `loudnorm` in **linear** mode only (one fixed gain over the whole
film, no dynamic processing; the run stops with an error if FFmpeg reports anything else), AAC 192 kbps, then the
**encoded** MP4 is re-measured with `ebur128` (and `loudnorm` print). Results are in `out/loudness-square.json` and
`out/loudness-vertical.json`: both films −13.9 LUFS integrated, −2.3 dBTP true peak (loudnorm's reading −14.07 LUFS),
reached with a fixed gain of about −1.4 dB on the first pass.
