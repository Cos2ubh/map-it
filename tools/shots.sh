#!/bin/sh
# Usage: shots.sh prefix t1 t2 ...   -> seek to each time, one-shot photo .run/<prefix>_<i>.png
cd "$(dirname "$0")/.."
p=$1; shift; i=0
for t in "$@"; do
  .venv/Scripts/python.exe control.py seek "$t" >/dev/null && .venv/Scripts/python.exe control.py photo "${p}_$i" --wait 1500 >/dev/null || echo "fail at $t"
  i=$((i+1))
done
