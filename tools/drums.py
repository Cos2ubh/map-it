"""Split a decoded song into kick / snare / hi-hat hits (onset times + strength).
Usage: python -I drums.py <pcm.f32 mono 11025 Hz> <out.json> <sheet.png> [sheet_start_s]"""
import sys, json
import numpy as np, cv2

x = np.fromfile(sys.argv[1], np.float32)
sr, n, hop = 11025, 1024, 128
fr = sr / hop
win = np.hanning(n).astype(np.float32)
frames = 1 + (len(x) - n) // hop
idx = np.arange(n)[None, :] + hop * np.arange(frames)[:, None]
S = np.abs(np.fft.rfft(x[idx] * win, axis=1)).astype(np.float32)
f = np.fft.rfftfreq(n, 1 / sr)
L = np.log1p(S * 20)

def band_flux(lo, hi):
    m = (f >= lo) & (f < hi)
    e = L[:, m]
    d = np.maximum(e[1:] - e[:-1], 0).mean(1)
    return np.r_[0, d]

def picks(env, k_mad, min_gap, win_s=2.0):
    from numpy.lib.stride_tricks import sliding_window_view
    k = int(fr * win_s) | 1
    pad = np.pad(env, k // 2, mode='edge')
    w = sliding_window_view(pad, k)[:len(env)]
    med = np.median(w, 1); mad = np.median(np.abs(w - med[:, None]), 1) + 1e-6
    thr = med + k_mad * mad
    out = []
    g = int(min_gap * fr)
    for i in range(2, len(env) - 2):
        if env[i] > thr[i] and env[i] == env[max(0, i - g):i + g + 1].max():
            out.append((i / fr, float((env[i] - med[i]) / mad[i])))
    return out

kick = band_flux(35, 130)
snare = band_flux(1200, 4000) * .6 + band_flux(180, 400) * .4
hat = band_flux(4200, 5500)
# a snare is broadband: suppress mid hits that are really just kicks bleeding up
snare = np.maximum(snare - .5 * kick, 0)
K = picks(kick, 4.0, .16)
Sn = picks(snare, 4.5, .14)
H = picks(hat, 3.5, .07)

def norm(ev):
    if not ev: return []
    v = np.array([s for _, s in ev]); hi = np.percentile(v, 95)
    return [[round(t, 3), round(float(min(1.0, s / hi)), 2)] for t, s in ev]

out = {'kicks': norm(K), 'snares': norm(Sn), 'hats': norm(H)}
json.dump(out, open(sys.argv[2], 'w'))
dur = len(x) / sr
print({k: len(v) for k, v in out.items()}, 'per minute:', {k: round(len(v) / dur * 60) for k, v in out.items()})

# sheet: spectrogram of 12 s with the three hit tracks marked
t0 = float(sys.argv[4]) if len(sys.argv) > 4 else 180.
a, b = int(t0 * fr), int((t0 + 12) * fr)
img = np.flipud(L[a:b].T)
img = (img / np.percentile(img, 99.5) * 255).clip(0, 255).astype(np.uint8)
img = cv2.applyColorMap(cv2.resize(img, (1440, 400)), cv2.COLORMAP_INFERNO)
for name, ev, col, y in [('kicks', out['kicks'], (0, 0, 255), 395), ('snares', out['snares'], (0, 255, 0), 380), ('hats', out['hats'], (255, 255, 0), 365)]:
    for t, s in ev:
        if t0 <= t < t0 + 12:
            xx = int((t - t0) / 12 * 1440); cv2.line(img, (xx, y), (xx, y - int(40 * s) - 6), col, 2)
cv2.imwrite(sys.argv[3], img)
