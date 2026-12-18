"""Split the projector-space scan (rect.png) into named surfaces with seeded watershed.
Usage: python -I segment.py <series dir> <out dir>"""
import sys, json, cv2, numpy as np
from pathlib import Path
series, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(exist_ok=True)
rect = cv2.imread(str(series / 'rect.png'), 0)
cov = cv2.imread(str(series / 'coverage.png'), 0)
H, W = rect.shape
# name: list of seed points (projector px), chosen by looking at rect.png
SEEDS_DEFAULT = {
  'curtain':   [(1500, 250), (1250, 150), (1800, 450), (1150, 400)],
  'sofa':      [(1500, 800), (1100, 850), (1800, 900), (1600, 620)],
  'marble':    [(130, 300), (500, 480), (790, 200), (400, 20)],
  'tv':        [(450, 250), (250, 100), (700, 380)],
  'ps':        [(720, 600), (700, 520)],
  'slats':     [(450, 620), (200, 600), (600, 640)],
  'shelf':     [(950, 200), (1000, 600), (950, 420), (1030, 30)],
  'pillar':    [(850, 300), (850, 600), (840, 100)],
  'cabinet':   [(200, 850), (150, 950), (330, 760)],
  'glass':     [(600, 850), (500, 780)],
  'bottle':    [(790, 760), (790, 900), (790, 1040)],
  'table':     [(950, 1000), (1200, 1040), (560, 1000)],
  'speaker':   [(60, 620)],
  'leftwall':  [(30, 200)],
}
SEEDS = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else SEEDS_DEFAULT
markers = np.zeros((H, W), np.int32)
names = list(SEEDS)
MULTI = {"shelf"}
for i, n in enumerate(names, 1):
    for x, y in SEEDS[n]:
        cv2.circle(markers, (x, y), 9, i, -1)
img = cv2.cvtColor(cv2.GaussianBlur(rect, (5, 5), 0), cv2.COLOR_GRAY2BGR)
cv2.watershed(img, markers)
colors = np.random.default_rng(3).integers(60, 255, (len(names) + 1, 3)).astype(np.uint8)
vis = cv2.cvtColor(rect, cv2.COLOR_GRAY2BGR)
over = vis.copy()
polys = {}
for i, n in enumerate(names, 1):
    m = (markers == i).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cnts: continue
    if MULTI and n in MULTI:
        parts = sorted([c for c in cnts if cv2.contourArea(c) > 3000], key=lambda c: cv2.boundingRect(c)[1])
        for k, c in enumerate(parts, 1):
            polys[f"{n}{k}"] = cv2.approxPolyDP(c, 4, True).reshape(-1, 2).tolist()
    c = max(cnts, key=cv2.contourArea)
    c = cv2.approxPolyDP(c, 4, True)
    polys[n] = c.reshape(-1, 2).tolist()
    over[m > 0] = colors[i]
    x, y = c.reshape(-1, 2).mean(0).astype(int)
    cv2.putText(vis, n, (x - 30, y), cv2.FONT_HERSHEY_SIMPLEX, 1.1, (0, 0, 255), 3)
vis = cv2.addWeighted(vis, 0.55, over, 0.45, 0)
for n, p in polys.items():
    cv2.polylines(vis, [np.array(p)], True, (0, 0, 255), 2)
cv2.imwrite(str(out / 'segments.png'), cv2.resize(vis, (1280, 720)))
json.dump(polys, open(out / 'polys.json', 'w'))
print({n: len(p) for n, p in polys.items()})
