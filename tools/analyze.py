"""Analyse a decoded song (mono float32 @ 11025 Hz) for the show.
Usage: python -I analyze.py <pcm.f32> <duration> <out.json> <plot.png>
Outputs: tempo, beats, accents, sections, and 20 Hz frame curves (energy, 24 bands, flux)."""
import sys, json
import numpy as np, cv2

pcm_path, duration, out_json, out_png = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4]
x = np.fromfile(pcm_path, np.float32)
sr, n_fft, hop = 11025, 1024, 256
win = np.hanning(n_fft).astype(np.float32)
frames = 1 + (len(x) - n_fft) // hop
idx = np.arange(n_fft)[None, :] + hop * np.arange(frames)[:, None]
S = np.abs(np.fft.rfft(x[idx] * win, axis=1)).astype(np.float32)          # frames x bins
fr = sr / hop                                                               # ~43 frames/s
freqs = np.fft.rfftfreq(n_fft, 1 / sr)

# 24 log bands 40–5000 Hz
edges = np.geomspace(40, 5000, 25)
bands = np.stack([S[:, (freqs >= edges[i]) & (freqs < edges[i + 1])].mean(1) for i in range(24)], 1)
lb = np.log1p(bands * 20)
lb = (lb - np.percentile(lb, 5, 0)) / (np.percentile(lb, 99, 0) - np.percentile(lb, 5, 0) + 1e-6)
lb = np.clip(lb, 0, 1)

rms = np.sqrt((x[idx] ** 2).mean(1))
energy = np.clip(rms / np.percentile(rms, 99), 0, 1)

# onset strength: positive spectral flux on log magnitude
L = np.log1p(S * 10)
flux = np.maximum(L[1:] - L[:-1], 0).sum(1)
flux = np.concatenate([[0], flux])
flux = flux - np.convolve(flux, np.ones(16) / 16, 'same')
flux = np.maximum(flux, 0); flux /= np.percentile(flux, 99.5) + 1e-9

# tempo by autocorrelation (60–160 BPM), then dynamic-programming beat tracker
ac = np.correlate(flux, flux, 'full')[len(flux) - 1:]
lags = np.arange(len(ac)) / fr
bpm_axis = 60 / np.maximum(lags, 1e-9)
sel = (bpm_axis >= 60) & (bpm_axis <= 160)
weight = np.exp(-0.5 * (np.log2(bpm_axis[sel] / 100)) ** 2 / 0.6 ** 2)     # mild preference ~100
lag = np.arange(len(ac))[sel][np.argmax(ac[sel] * weight)]
period = lag
tempo = 60 * fr / period
score = flux.copy(); back = np.zeros(len(flux), int)
lo_, hi_ = int(period * .8), int(period * 1.25)
for t in range(hi_, len(flux)):
    prev = np.arange(t - hi_, t - lo_ + 1)
    pen = -100 * (np.log((t - prev) / period)) ** 2 * .01
    j = np.argmax(score[prev] + pen)
    score[t] = flux[t] + score[prev[j]] + pen[j]; back[t] = prev[j]
t = np.argmax(score[-hi_:]) + len(flux) - hi_
beats = []
while t > lo_:
    beats.append(t); t = back[t]
beats = np.array(beats[::-1]) / fr

# accents: strong onsets (peaks well above local level)
pk = (flux > np.roll(flux, 1)) & (flux >= np.roll(flux, -1)) & (flux > .55)
acc_t = np.nonzero(pk)[0] / fr
acc_v = flux[pk]

# sections: novelty on 1 s averaged band features (checkerboard kernel on self-similarity)
seg = int(fr)
nseg = len(lb) // seg
feat = np.stack([np.concatenate([lb[i * seg:(i + 1) * seg].mean(0), [energy[i * seg:(i + 1) * seg].mean() * 3]]) for i in range(nseg)])
feat = (feat - feat.mean(0)) / (feat.std(0) + 1e-6)
ssm = feat @ feat.T / feat.shape[1]
K = 8; g = np.outer(np.r_[-np.ones(K), np.ones(K)], np.r_[-np.ones(K), np.ones(K)])
nov = np.zeros(nseg)
for i in range(K, nseg - K):
    nov[i] = -(ssm[i - K:i + K, i - K:i + K] * g).sum()
nov = np.maximum(nov, 0); nov /= nov.max() + 1e-9
cand = [i for i in range(1, nseg - 1) if nov[i] >= nov[i - 1] and nov[i] >= nov[i + 1] and nov[i] > .25]
cand = sorted(cand, key=lambda i: -nov[i])
bounds = []
for i in cand:
    if all(abs(i - b) >= 12 for b in bounds): bounds.append(i)
bounds = sorted(bounds)[:9]

# 20 Hz curves for the show
step = fr / 20
take = np.arange(0, len(lb) - 1, step).astype(int)
sm = lambda a, k: np.convolve(a, np.ones(k) / k, 'same')
out = {
    'duration': duration, 'tempo': round(float(tempo), 2),
    'beats': [round(float(b), 3) for b in beats],
    'accents': [[round(float(a), 3), round(float(v), 2)] for a, v in zip(acc_t, acc_v)],
    'sections': [int(b) for b in bounds],
    'rate': 20,
    'energy': [round(float(v), 3) for v in sm(energy, 9)[take]],
    'flux': [round(float(v), 3) for v in np.clip(flux, 0, 1.5)[take]],
    'bands': [[round(float(v), 2) for v in row] for row in lb[take]],
}
json.dump(out, open(out_json, 'w'))

# plot: energy (white), novelty (red), boundaries (yellow), beats (blue ticks)
Wd, Hd = 1800, 360
img = np.zeros((Hd, Wd, 3), np.uint8)
sx = Wd / duration
e = sm(energy, 43)
for i in range(1, len(e), 4):
    cv2.line(img, (int((i - 4) / fr * sx), int(Hd - e[i - 4] * 300)), (int(i / fr * sx), int(Hd - e[i] * 300)), (255, 255, 255), 2)
for i in range(1, nseg):
    cv2.line(img, (int((i - 1) * sx), int(Hd - nov[i - 1] * 150)), (int(i * sx), int(Hd - nov[i] * 150)), (60, 60, 255), 1)
for b in bounds: cv2.line(img, (int(b * sx), 0), (int(b * sx), Hd), (0, 255, 255), 1); cv2.putText(img, f'{b}s', (int(b * sx) + 3, 20), 0, .5, (0, 255, 255), 1)
for b in beats: cv2.line(img, (int(b * sx), Hd - 8), (int(b * sx), Hd), (255, 150, 0), 1)
for s in range(0, int(duration), 15): cv2.putText(img, str(s), (int(s * sx), Hd - 12), 0, .4, (150, 150, 150), 1)
cv2.imwrite(out_png, img)
print(json.dumps({'tempo': out['tempo'], 'beats': len(beats), 'accents': len(acc_t), 'sections_s': out['sections'],
                  'mean_energy': round(float(energy.mean()), 3)}))
