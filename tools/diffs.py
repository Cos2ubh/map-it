"""Usage: python -I diffs.py prefix n [labels...]  -> frame i vs frame 0 (black ref), stacked image"""
import sys, cv2, numpy as np
p, n = sys.argv[1], int(sys.argv[2]); labels = sys.argv[3:]
b = cv2.imread(f'.run/{p}_0.png').astype(int); rows = []
for i in range(1, n):
    f = cv2.imread(f'.run/{p}_{i}.png').astype(int); d = np.clip(f - b, 0, 255).astype(np.uint8)
    g = cv2.cvtColor(d, cv2.COLOR_BGR2GRAY)
    print(labels[i] if i < len(labels) else i, 'p99.9', np.percentile(g, 99.9), 'px>25', int((g > 25).sum()))
    rows.append(np.hstack([cv2.resize(f.astype(np.uint8), (640, 360)), cv2.resize(cv2.convertScaleAbs(d, alpha=2.5), (640, 360))]))
cv2.imwrite(f'.run/{p}_sheet.png', np.vstack(rows))
