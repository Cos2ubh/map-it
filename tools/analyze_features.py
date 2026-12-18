"""Turn the YouTube analysis pass (tools/yt.mjs analyze: ~100 Hz frames of [t, rms, 32 log-band dB])
into the show's song.json (same shape as tools/analyze.py: rate 20, energy, 24 bands, flux, beats,
tempo, accents, sections) plus drums.json (kicks / snares / hats) and a vocal-activity curve.
Usage: python -I analyze_features.py <features.json> <song.json> <drums.json> <plot.png>"""
import sys, json
import numpy as np, cv2
from numpy.lib.stride_tricks import sliding_window_view

src = json.load(open(sys.argv[1]))
F = np.array(src['frames'], np.float64)
dur = float(src['duration'])
edges = np.array(src['edges'])
centres = np.sqrt(edges[:-1] * edges[1:])
# uniform 100 Hz grid (frames carry the video's own clock; drop repeats)
t = F[:, 0]
keep = np.r_[True, np.diff(t) > 1e-4]
F, t = F[keep], t[keep]
fr = 100.
T = np.arange(0, dur, 1 / fr)
rms = np.interp(T, t, F[:, 1])
B = np.stack([np.interp(T, t, F[:, 2 + i]) for i in range(32)], 1)        # dB
B = np.maximum(B, -110)
n = len(T)
print('frames', len(F), 'grid', n, 'mean dt', round(float(np.median(np.diff(t))) * 1000, 1), 'ms')

def roll(a, k, q):
    k = int(k) | 1
    pad = np.pad(a, k // 2, mode='edge')
    return np.percentile(sliding_window_view(pad, k), q, axis=-1)[:len(a)]

def onsets(env, k_mad, gap_s, win_s=2.0):
    k = int(fr * win_s) | 1
    pad = np.pad(env, k // 2, mode='edge'); w = sliding_window_view(pad, k)[:len(env)]
    med = np.median(w, 1); mad = np.median(np.abs(w - med[:, None]), 1) + 1e-6
    g = int(gap_s * fr); out = []
    for i in range(2, len(env) - 2):
        if env[i] > med[i] + k_mad * mad[i] and env[i] == env[max(0, i - g):i + g + 1].max():
            out.append((i / fr, float((env[i] - med[i]) / mad[i])))
    return out

def band_flux(lo, hi):
    m = (centres >= lo) & (centres < hi)
    e = B[:, m]
    d = np.maximum(e[1:] - e[:-1], 0).mean(1)
    return np.r_[0, d]

# ---- onset envelope, tempo, beats (Ellis DP) ----
flux = np.maximum(B[1:] - B[:-1], 0).mean(1); flux = np.r_[0, flux]
oe = flux - roll(flux, fr * .5, 50); oe = np.maximum(oe, 0)
oe = np.convolve(oe, np.hanning(5) / np.hanning(5).sum(), 'same')
ac = np.correlate(oe - oe.mean(), oe - oe.mean(), 'full')[n - 1:]
lags = np.arange(len(ac)) / fr
bpm = 60 / np.maximum(lags, 1e-6)
w = np.exp(-.5 * (np.log2(bpm / 110) / .9) ** 2)                          # prefer ~110 BPM
valid = (bpm >= 60) & (bpm <= 180)
L = np.argmax(np.where(valid, ac * w, -1e9))
tempo = 60 / (L / fr)
period = L
score = oe.copy(); back = np.full(n, -1)
for i in range(n):
    lo, hi = i - int(period * 2), i - int(period * .5)
    if lo < 0: continue
    seg = np.arange(lo, hi)
    cost = score[seg] - 100 * (np.log((i - seg) / period)) ** 2 * oe.std()
    j = np.argmax(cost); score[i] = oe[i] + cost[j]; back[i] = seg[j]
i = int(np.argmax(score[-int(period * 2):])) + n - int(period * 2)
beats = []
while i >= 0: beats.append(i / fr); i = back[i]
beats = sorted(b for b in beats if b > .2)

# ---- drums ----
kick = band_flux(35, 150); snare = np.maximum(band_flux(1200, 5000) * .6 + band_flux(180, 450) * .4 - .4 * kick, 0)
hat = band_flux(6000, 11000)
def norm(ev):
    if not ev: return []
    v = np.array([s for _, s in ev]); hi = np.percentile(v, 95)
    return [[round(a, 3), round(float(min(1., s / hi)), 2)] for a, s in ev]
drums = {'kicks': norm(onsets(kick, 4., .16)), 'snares': norm(onsets(snare, 4.5, .14)), 'hats': norm(onsets(hat, 3.5, .07))}

# ---- 20 Hz curves for the show ----
step = 5
lin = 10 ** (B / 10)
E = np.sqrt(np.convolve(rms ** 2, np.ones(step) / step, 'same'))[::step]
energy = np.clip(E / np.percentile(E, 99), 0, 1)
# 24 bands 40-5000 Hz (log), normalised 5..99 percentile
e24 = np.geomspace(40, 5000, 25)
b24 = np.stack([B[:, (centres >= e24[k]) & (centres < e24[k + 1])].mean(1) if ((centres >= e24[k]) & (centres < e24[k + 1])).any()
                else np.interp(np.sqrt(e24[k] * e24[k + 1]), centres, np.arange(32)) * 0 + B[:, np.argmin(abs(centres - np.sqrt(e24[k] * e24[k + 1])))]
                for k in range(24)], 1)[::step]
b24 = (b24 - np.percentile(b24, 5, 0)) / (np.percentile(b24, 99, 0) - np.percentile(b24, 5, 0) + 1e-6)
b24 = np.clip(b24, 0, 1)
fl20 = np.convolve(oe, np.ones(step) / step, 'same')[::step]; fl20 = np.clip(fl20 / np.percentile(fl20, 99), 0, 1)
# vocal activity: 300-3400 Hz share relative to the rest, smoothed, minus its rolling floor
vm = (centres >= 300) & (centres < 3400)
voc = 10 * np.log10(lin[:, vm].mean(1) + 1e-12) - 10 * np.log10(lin[:, ~vm].mean(1) + 1e-12)
voc = np.convolve(voc, np.ones(30) / 30, 'same')[::step]
voc = voc - roll(voc, 20 * 8, 10); voc = np.clip(voc / (np.percentile(voc, 95) + 1e-6), 0, 1)
# accents: strongest onsets
acc = onsets(oe, 6., .25)
accents = [[round(a, 3), round(min(1.5, s / 12), 2)] for a, s in acc]
# sections: novelty on smoothed band profile (8 s checkerboard)
prof = b24.copy()
prof = np.stack([np.convolve(prof[:, k], np.ones(20) / 20, 'same') for k in range(24)], 1)
K = 80
nov = np.zeros(len(prof))
for i in range(K, len(prof) - K):
    nov[i] = np.linalg.norm(prof[i:i + K].mean(0) - prof[i - K:i].mean(0)) + abs(energy[i:i + K].mean() - energy[i - K:i].mean()) * 2
cand = [i for i in range(1, len(nov) - 1) if nov[i] == nov[max(0, i - 60):i + 61].max() and nov[i] > np.percentile(nov, 75)]
sections = [round(i / 20, 2) for i in cand]

song = {'duration': round(dur, 3), 'tempo': round(float(tempo), 2), 'beats': [round(b, 3) for b in beats], 'accents': accents,
        'sections': sections, 'rate': 20, 'energy': [round(float(x), 3) for x in energy],
        'flux': [round(float(x), 3) for x in fl20], 'bands': [[round(float(x), 3) for x in r] for r in b24],
        'vocal': [round(float(x), 3) for x in voc]}
json.dump(song, open(sys.argv[2], 'w'))
json.dump(drums, open(sys.argv[3], 'w'))
print('tempo', round(float(tempo), 1), 'beats', len(beats), 'sections', sections)
print({k: len(v) for k, v in drums.items()}, 'accents', len(accents))

# ---- overview plot ----
W, H = 1800, 520
img = np.zeros((H, W, 3), np.uint8)
spec = np.flipud(((B - np.percentile(B, 5)) / (np.percentile(B, 99.5) - np.percentile(B, 5)) * 255).clip(0, 255).astype(np.uint8).T)
img[:200] = cv2.applyColorMap(cv2.resize(spec, (W, 200)), cv2.COLORMAP_INFERNO)
xs = lambda tt: int(tt / dur * (W - 1))
def curve(arr, y0, h, col, rate=20):
    pts = [(xs(i / rate), int(y0 + h - v * h)) for i, v in enumerate(arr)]
    cv2.polylines(img, [np.array(pts, np.int32)], False, col, 1)
curve(energy, 210, 90, (0, 255, 255)); curve(voc, 310, 90, (255, 120, 255)); curve(fl20, 410, 60, (120, 255, 120))
for b in beats[::4]: cv2.line(img, (xs(b), 200), (xs(b), 206), (255, 255, 255), 1)
for s in sections: cv2.line(img, (xs(s), 0), (xs(s), H), (0, 200, 255), 1); cv2.putText(img, f'{s:.0f}', (xs(s) + 2, 490), 0, .4, (0, 200, 255), 1)
for k in range(0, int(dur), 10): cv2.putText(img, str(k), (xs(k), 515), 0, .33, (160, 160, 160), 1)
cv2.putText(img, 'energy', (4, 222), 0, .4, (0, 255, 255), 1); cv2.putText(img, 'vocal', (4, 322), 0, .4, (255, 120, 255), 1); cv2.putText(img, 'onsets', (4, 422), 0, .4, (120, 255, 120), 1)
cv2.imwrite(sys.argv[4], img)
