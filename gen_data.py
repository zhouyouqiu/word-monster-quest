#!/usr/bin/env python3
"""从 初中英语1600词汇_文字版.txt 第一部分生成 data.js（LEVELS 数组）。"""
import json
import re

SRC = "/Users/zhouyouqiu/Downloads/初中英语1600词汇_文字版.txt"
OUT = "/Users/zhouyouqiu/Downloads/每日默写游戏/data.js"

levels = {}
cur = None
in_part1 = False
for raw in open(SRC, encoding="utf-8"):
    line = raw.rstrip("\n")
    if cur is not None and "第二部分" in line:
        break
    if "第一部分" in line:
        in_part1 = True
        continue
    m = re.match(r"【第(\d+)关】", line)
    if m:
        cur = int(m.group(1))
        levels[cur] = []
        continue
    if not in_part1 or cur is None or not line.strip():
        continue
    parts = line.split("\t", 1)
    w = parts[0].strip()
    meaning = parts[1].strip() if len(parts) > 1 else ""
    if w:
        levels[cur].append([w, meaning])

ordered = [levels[k] for k in sorted(levels)]
assert len(ordered) == 113, f"expected 113 levels, got {len(ordered)}"
total = sum(len(v) for v in ordered)
assert total == 1580, f"expected 1580 words, got {total}"
assert all(m for v in ordered for _, m in v), "empty meaning found"

with open(OUT, "w", encoding="utf-8") as f:
    f.write("// 由 gen_data.py 从 初中英语1600词汇_文字版.txt 生成，请勿手改\n")
    f.write("const LEVELS = ")
    f.write(json.dumps(ordered, ensure_ascii=False, separators=(",", ":")))
    f.write(";\n")

print(f"levels: {len(ordered)}, words: {total}, last level: {len(ordered[-1])} words")
