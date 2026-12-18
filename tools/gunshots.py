"""Find gunshot-like events: sudden, very loud, broadband transients with strong high-frequency
content, much louder than the local drum level. Usage: python -I gunshots.py <pcm.f32> <out.json> <sheet.png>"""
import sys, json
import numpy as np, cv2

x = np.fromfile(sys.argv[1], np.float32)
sr, n, hop = 11025, 512, 128
win = np.hanning(n).astype(np.float32)
frames = 1 + (len(x) - n) // hop
idx = np.arange(n)[None, :] + hop * np.arange(frames)[:, None]
S = np.abs(np.fft.rfft(x[idx] * win, axis=1))
f = np.fft.rfftfreq(n, 1 / sr)
fr = sr / hop
hf = S[:, f > 2500].sum(1)
mf = S[:, (f > 400) & (f < 2500)].sum(1)
tot = S.sum(1)

def med(a, k):  # running median-ish (percentile filter) over k frames
    pad = np.pad(a, k // 2, mode='edge')
    from numpy.lib.stride_tricks import sliding_window_view
    return np.percentile(sliding_window_view(pad, k), 50, axis=1)[:len(a)]

k = int(fr * 1.5) | 1
ref_hf, ref_tot = med(hf, k), med(tot, k)
jump_hf = hf / (ref_hf + 1e-6)
jump_tot = tot / (ref_tot + 1e-6)
attack = np.r_[0, np.maximum(tot[1:] / (tot[:-1] + 1e-6), 0)]
broad = hf / (mf + 1e-6)
score = jump_hf * np.sqrt(jump_tot) * np.minimum(attack, 6)
cand = []
for i in range(2, frames - 2):
    if score[i] == score[i - 2:i + 3].max() and jump_hf[i] > 3.5 and jump_tot[i] > 2.2 and attack[i] > 1.8:
        cand.append((i / fr, float(score[i]), float(jump_hf[i]), float(broad[i])))
# keep the strongest, at least 0.12 s apart
cand.sort(key=lambda c: -c[1])
shots = []
for c in cand:
    if all(abs(c[0] - s[0]) > .12 for s in shots): shots.append(c)
shots.sort()
json.dump([[round(t, 3), round(sc, 1)] for t, sc, _, _ in shots], open(sys.argv[2], 'w'))
print(len(shots), 'candidates')
for t, sc, jh, br in shots[:60]: print(f'{t:8.2f}s score {sc:7.1f} hfJump {jh:5.1f} hf/mid {br:4.2f}')

# spectrogram sheet of the 12 strongest candidates (±0.5 s) for a visual check
top = sorted(shots, key=lambda c: -c[1])[:12]
tiles = []
L = np.log1p(S * 30)
L = (L / np.percentile(L, 99.5) * 255).clip(0, 255).astype(np.uint8)
for t, sc, _, _ in sorted(top):
    c0 = int(t * fr); a, b = max(c0 - int(fr * .5), 0), c0 + int(fr * .5)
    tile = cv2.resize(np.flipud(L[a:b].T), (260, 160), interpolation=cv2.INTER_NEAREST)
    tile = cv2.applyColorMap(tile, cv2.COLORMAP_INFERNO)
    cv2.line(tile, (130, 0), (130, 160), (0, 255, 0), 1)
    cv2.putText(tile, f'{t:.2f}s', (4, 14), 0, .45, (255, 255, 255), 1)
    tiles.append(tile)
while len(tiles) % 4: tiles.append(np.zeros_like(tiles[0]))
cv2.imwrite(sys.argv[3], np.vstack([np.hstack(tiles[i:i + 4]) for i in range(0, len(tiles), 4)]))
