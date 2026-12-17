"""Generates the film's soundtrack from the timeline cues: python src/audio.py square|vertical

Every sound is synthesised here with numpy (no samples, no libraries beyond numpy): see AUDIO_SOURCES.md.
- Music: 133.33 BPM (one bar = 1.8 s = one beat of the film): kick, snare, hats, bass, Karplus-Strong pluck.
  Drums are out on the dark switches and while the ball is airborne; they slam back on the kinetic type and the logo
  (the "music" and "drums" cues).
- Effects, each placed on its cue time (src/cues-<format>.json, read from the GSAP timeline labels):
  pen (length-matched scribble), pop, tap (ball bounce; pitch follows impact speed), whoosh (peaks on the cut),
  roll, key (typing tick), sub (logo hit).
Writes assets/audio/mix-<format>.wav (48 kHz, 16-bit stereo, peak-limited; mastered after the render).
"""
import json, sys, wave, os
import numpy as np

FMT = sys.argv[1] if len(sys.argv) > 1 else "square"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
DUR = 15.0
N = int(SR * DUR)
data = json.load(open(os.path.join(ROOT, "src", f"cues-{FMT}.json"), encoding="utf-8"))
CUES = data["cues"]
rng = np.random.default_rng(20261216)  # seeded: the same soundtrack every time

# Three buses: drums and tonal (bass, pluck) make the music bus, which is compressed and ducked under the hits;
# the effects bus (sfx) is left as it is.
BUS = {k: [np.zeros(N), np.zeros(N)] for k in ("drums", "tonal", "sfx")}


def add(sig, t, gain=1.0, pan=0.0, bus="sfx"):
    """Mix a mono signal into a bus at time t (seconds); pan -1..1."""
    i = int(round(t * SR))
    if i >= N:
        return
    s = sig[: max(0, N - i)] * gain
    if i < 0:
        s = s[-i:]
        i = 0
    lg, rg = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    BUS[bus][0][i : i + len(s)] += s * lg * 1.4142
    BUS[bus][1][i : i + len(s)] += s * rg * 1.4142


def env_exp(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))


def bandnoise(n, lo, hi):
    """White noise band-passed in the frequency domain."""
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n)
    return y / (np.max(np.abs(y)) + 1e-9)


def onepole_lp(x, fc):
    """One-pole low-pass with a per-sample cutoff (array) or a constant."""
    y = np.zeros_like(x)
    fc = np.broadcast_to(fc, x.shape)
    a = 1 - np.exp(-2 * np.pi * fc / SR)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


# ---------------- drums ----------------
def kick(strong=False):
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    f = 46 + 95 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * env_exp(n, 0.16 if strong else 0.12)
    click = bandnoise(n, 1500, 6000) * env_exp(n, 0.004) * 0.25
    return np.tanh((s + click) * (1.6 if strong else 1.3))


def snare():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 185 * t) * env_exp(n, 0.05) * 0.6
    noise = bandnoise(n, 1200, 9000) * env_exp(n, 0.07)
    return (body + noise) * 0.8


def hat(open_=False):
    n = int((0.18 if open_ else 0.06) * SR)
    return bandnoise(n, 7000, 16000) * env_exp(n, 0.05 if open_ else 0.014) * 0.5


def crash():
    n = int(1.4 * SR)
    return bandnoise(n, 3500, 15000) * env_exp(n, 0.45) * 0.55


# ---------------- tonal parts ----------------
BEAT = 60 / (400 / 3)  # 0.45 s
NOTE = {"A1": 55.0, "F1": 43.65, "C2": 65.41, "G1": 49.0}
CHORDS = [("A1", [220.0, 261.63, 329.63]), ("F1", [174.61, 220.0, 261.63]), ("C2", [196.0, 261.63, 329.63]), ("G1", [196.0, 246.94, 293.66])]


def bass_note(f, n):
    t = np.arange(n) / SR
    s = 0.7 * np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3 * f * t)
    a = np.minimum(1, t / 0.008) * np.exp(-t / 0.22)
    return s * a


def pluck(f, n):
    """Karplus-Strong string."""
    p = int(SR / f)
    buf = rng.uniform(-1, 1, p)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.994
    return out * np.exp(-np.arange(n) / (0.5 * SR))


# ---------------- effects ----------------
def pen(dur, marker=False):
    n = max(int(0.05 * SR), int(dur * SR))
    lo, hi = (900, 4500) if marker else (1800, 7500)
    x = bandnoise(n, lo, hi)
    t = np.arange(n) / SR
    # the nib's skips: a seeded wobble of 18–30 Hz over a soft attack and release
    wob = 0.55 + 0.45 * np.sin(2 * np.pi * rng.uniform(18, 30) * t + rng.uniform(0, 6.28)) * np.sin(2 * np.pi * rng.uniform(5, 9) * t + 1)
    edge = np.minimum(1, t / 0.012) * np.minimum(1, (dur - t + 0.02) / 0.03).clip(0, 1)
    return x * wob * edge


def pop(gain=1.0):
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    f = 320 + 700 * np.exp(-t / 0.012)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.03)
    return (s + bandnoise(n, 2000, 8000) * env_exp(n, 0.003) * 0.3) * gain


def tap(speed):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    f0 = 150 + speed * 0.11  # smaller bounces hit softer and lower
    s = np.sin(2 * np.pi * f0 * t) * env_exp(n, 0.035) + 0.4 * np.sin(2 * np.pi * f0 * 2.7 * t) * env_exp(n, 0.012)
    return s * min(1.0, 0.35 + speed / 2600)


def whoosh(soft=False):
    """Noise through a rising-then-falling low-pass; its loudest point is at index `peak`."""
    pre, post = 0.26, 0.18
    n = int((pre + post) * SR)
    t = np.arange(n) / SR
    shape = np.where(t < pre, (t / pre) ** 2.2, np.exp(-(t - pre) / 0.06))
    fc = 300 + 5200 * shape
    x = onepole_lp(rng.standard_normal(n), fc) * shape
    x /= np.max(np.abs(x)) + 1e-9
    return x * (0.45 if soft else 0.8), pre


def roll(dur):
    n = int(dur * SR)
    x = onepole_lp(rng.standard_normal(n), 260.0)
    x /= np.max(np.abs(x)) + 1e-9
    t = np.arange(n) / SR
    return x * np.minimum(1, t / 0.05) * np.exp(-t / (dur * 0.7)) * 0.9


def key():
    n = int(0.03 * SR)
    return bandnoise(n, 2500, 7000) * env_exp(n, 0.004) * 0.7


def sub():
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    f = 34 + 30 * np.exp(-t / 0.08)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.55)
    return np.tanh(s * 1.5 + bandnoise(n, 60, 400) * np.exp(-t / 0.03) * 0.5)


# ---------------- arrangement ----------------
def cue_times(kind, **match):
    return [c for c in CUES if c["type"] == kind and all(c.get(k) == v for k, v in match.items())]


# drum state: off until the first slam, then follows the cues (music: dark/air -> off; drums: on)
events = sorted([(c["t"], False) for c in cue_times("music") if c.get("section") in ("dark", "air")] +
                [(c["t"], True) for c in cue_times("drums")])  # light switches don't bring the drums: only the slams do
final = [c["t"] for c in cue_times("drums") if c.get("final")][0]


def drums_on(t):
    on = False
    for et, v in events:
        if et <= t + 1e-6:
            on = v
    return on


# the slams: a strong kick + crash exactly on the cue
for c in cue_times("drums"):
    add(kick(True), c["t"], 0.8, bus="drums")
    add(crash(), c["t"], 0.3 if not c.get("final") else 0.35, 0.15, bus="drums")

# the groove on the beat grid (beat k at round(k * BEAT * SR)), only while drums are on and before the logo tail
k = 0
while True:
    t = k * BEAT
    if t >= DUR:
        break
    eighth = t + BEAT / 2
    if drums_on(t) and t < final - 0.01:
        if not any(abs(t - c["t"]) < 0.12 for c in cue_times("drums")):
            add(kick(), t, 0.8, bus="drums")
        if k % 2 == 1:
            add(snare(), t, 0.5, -0.1, bus="drums")
        add(hat(), t, 0.18, 0.3, bus="drums")
    if drums_on(eighth) and eighth < final - 0.01:
        add(hat(k % 4 == 3), eighth, 0.15, 0.3, bus="drums")
    k += 1

# bass (8th notes) and pluck arpeggio, every bar; softer in the dark bars; they stop on the logo and ring out
for bar in range(9):
    t0 = bar * 4 * BEAT
    root, tones = CHORDS[bar % 4]
    dark = not drums_on(t0 + 0.01) and t0 > 0
    for e in range(8):
        te = t0 + e * BEAT / 2
        if te >= final:
            break
        add(bass_note(NOTE[root], int(0.3 * SR)), te, 0.36 if not dark else 0.28, bus="tonal")
        f = tones[(e * 2) % 3] * (2 if e % 4 == 3 else 1)
        add(pluck(f, int(0.6 * SR)), te, 0.14 if not dark else 0.19, -0.35 + 0.7 * ((e % 3) / 2), bus="tonal")
# the logo chord: one held stab under the sub hit
for f in CHORDS[0][1]:
    add(pluck(f, int(1.2 * SR)), final, 0.2, 0.0, bus="tonal")
add(bass_note(55.0, int(1.0 * SR)), final, 0.42, bus="tonal")

# effects on their cues
pens = cue_times("pen")
for i, c in enumerate(pens):
    add(pen(c.get("dur", 0.1), c.get("marker", False)), c["t"], 0.22 if c.get("marker") else 0.15, -0.2 + 0.4 * ((i % 5) / 4))
for c in cue_times("pop"):
    add(pop(c.get("gain", 0.7)), c["t"], 0.45, 0.1)
for c in cue_times("tap"):
    add(tap(c.get("speed", 800)), c["t"], 0.5)
for c in cue_times("whoosh"):
    w, peak = whoosh(c.get("soft", False))
    add(w, c["t"] - peak, 0.75)
for c in cue_times("roll"):
    add(roll(c["dur"]), c["t"], 0.6)
for c in cue_times("key"):
    add(key(), c["t"], 0.5, 0.2)
for c in cue_times("sub"):
    add(sub(), c["t"], 0.6)

# ---------------- music bus: duck the bass / pluck under every hit, then a gentle compressor on the whole music bus ----------------
def smooth_env(target, att, rel):
    """One-pole envelope follower (seconds): fast attack, slow release."""
    a_att, a_rel = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))
    out = np.empty_like(target)
    acc = target[0]
    for i in range(len(target)):
        c = a_att if target[i] > acc else a_rel
        acc = target[i] + (acc - target[i]) * c
        out[i] = acc
    return out


# ducking: 4 dB down on the tonal bus from 10 ms before each hit to 120 ms after, so the bass and pluck never mask it
duck = np.zeros(N)
for c in CUES:
    if c["type"] in ("pop", "tap", "sub", "whoosh", "key"):
        i0, i1 = int((c["t"] - 0.01) * SR), int((c["t"] + 0.12) * SR)
        duck[max(0, i0) : min(N, i1)] = 1.0
duck_db = -4.0 * smooth_env(duck, 0.004, 0.09)
duck_g = 10 ** (duck_db / 20)
tonal = np.stack(BUS["tonal"]) * duck_g
music = np.stack(BUS["drums"]) + tonal

# compressor: RMS detector (10 ms), 3:1 above -20 dBFS (music peak set to -6 dBFS first), 8 ms attack / 140 ms release
music *= 10 ** (-6 / 20) / (np.max(np.abs(music)) + 1e-9)
rms = np.sqrt(np.convolve(np.mean(music ** 2, axis=0), np.ones(480) / 480, mode="same") + 1e-12)
lvl = 20 * np.log10(rms)
over = np.maximum(0, lvl - (-20.0))
gr_db = -over * (1 - 1 / 3.0)
gr_db = -smooth_env(-gr_db, 0.008, 0.14)
music *= 10 ** (gr_db / 20)
COMP_MAX_GR = float(-gr_db.min())

sfx = np.stack(BUS["sfx"])
fade = np.ones(N)
fn = int(0.35 * SR)
fade[-fn:] = np.linspace(1, 0, fn) ** 1.5
# balance: effects 3-6 dB over the bed (the sound guide), both scaled from their own peaks
pre = (music * 0.75 / (np.max(np.abs(music)) + 1e-9) + sfx * 0.6 / (np.max(np.abs(sfx)) + 1e-9)) * fade


# ---------------- final bus: true-peak limiter (4x oversampled detection), drive chosen so linear loudnorm fits ----------------
def true_peak_env(x):
    """Per-sample peak of the 4x-oversampled signal (max over channels)."""
    peaks = np.zeros(N)
    for ch in x:
        X = np.fft.rfft(ch)
        up = np.fft.irfft(X, 4 * N) * 4
        peaks = np.maximum(peaks, np.abs(up).reshape(N, 4).max(axis=1))
    return peaks


def limit(x, drive_db, ceiling=0.84):
    y = x * 10 ** (drive_db / 20)
    need = np.minimum(1.0, ceiling / (true_peak_env(y) + 1e-9))
    look = int(0.003 * SR)
    pad = np.concatenate([need, np.ones(look)])
    win = np.lib.stride_tricks.sliding_window_view(pad, look + 1).min(axis=1)[:N]
    g = np.empty(N)
    acc = 1.0
    rel = np.exp(-1 / (0.06 * SR))
    for i in range(N):
        acc = win[i] if win[i] < acc else win[i] + (acc - win[i]) * rel
        g[i] = acc
    return y * g, float(-20 * np.log10(g.min()))


def write(path, x):
    pcm = (np.clip(x, -1, 1).T * 32767).astype("<i2")
    w = wave.open(path, "wb")
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
    w.close()


def measure(path):
    """Integrated LUFS and true peak (dBTP) with ffmpeg ebur128."""
    import subprocess, re
    r = subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    t = r.stderr[r.stderr.rfind("Summary:"):]
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", t).group(1)), float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", t).group(1))


out = os.path.join(ROOT, "assets", "audio", f"mix-{FMT}.wav")
# A linear gain to -14 LUFS keeps the peak-to-loudness gap: true peak - LUFS must stay <= -2.5 - (-14) = 11.5 dB
# (0.5 dB kept for the AAC encode). Raise the drive into the limiter until the gap is 11.0 dB or less.
CREST_MAX = 11.0
for drive in np.arange(0.0, 12.01, 0.75):
    mix, limit_gr = limit(pre, drive)
    write(out, mix)
    I, TP = measure(out)
    if TP - I <= CREST_MAX:
        break
print(f"premaster: drive {drive:.2f} dB, limiter max GR {limit_gr:.1f} dB, music comp max GR {COMP_MAX_GR:.1f} dB, "
      f"I {I:.1f} LUFS, TP {TP:.1f} dBTP, gap {TP - I:.1f} dB")
json.dump({"drive_db": round(float(drive), 2), "limiter_max_gr_db": round(limit_gr, 1), "music_comp_max_gr_db": round(COMP_MAX_GR, 1),
           "duck_db": -4.0, "premaster_I": I, "premaster_TP": TP, "gap_db": round(TP - I, 1)},
          open(os.path.join(ROOT, "src", f"premaster-{FMT}.json"), "w"), indent=1)
print("wrote", os.path.relpath(out, ROOT), f"{N / SR:.2f}s", "pens", len(pens), "drum events", events, "final", final)
