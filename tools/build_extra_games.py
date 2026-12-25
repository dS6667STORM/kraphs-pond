#!/usr/bin/env python3
"""Builds hub/games-extra.json (the big CDN/HTML game catalog) from all_games.csv.

Usage: python3 tools/build_extra_games.py path/to/all_games.csv [hub/games-extra.json]
Columns expected: name,url,source,kind,genre,thumb
Kept: http(s) games, de-duplicated by URL. Dropped: cloud-streaming portals (kind=cloud) and
non-http entries. Output is columnar-ish JSON: {v, sources:[label], rows:[[name,url,srcIdx,thumb,kind]]}.
"""
import csv, json, sys, re
src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else 'hub/games-extra.json'
csv.field_size_limit(10**8)
sources, sidx, rows, seen = [], {}, [], set()
dropped = {'cloud': 0, 'nonhttp': 0, 'dup': 0, 'noname': 0, 'ads': 0}
with open(src, encoding='utf-8', newline='') as f:
    for r in csv.DictReader(f):
        name = re.sub(r'\s+', ' ', (r.get('name') or '')).strip()
        url = (r.get('url') or '').strip()
        kind = (r.get('kind') or 'arcade').strip()
        if not name: dropped['noname'] += 1; continue
        if not re.match(r'^https?://', url): dropped['nonhttp'] += 1; continue
        if kind == 'cloud': dropped['cloud'] += 1; continue
        if re.search('gamemonetize|gamedistribution', url, re.I): dropped['ads'] += 1; continue
        if re.search('gamemonetize|gamedistribution', r.get('thumb') or '', re.I): r['thumb'] = ''
        if url in seen: dropped['dup'] += 1; continue
        seen.add(url)
        label = (r.get('source') or 'Other').strip() or 'Other'
        if label not in sidx: sidx[label] = len(sources); sources.append(label)
        thumb = (r.get('thumb') or '').strip()
        row = [name, url, sidx[label], thumb]
        if kind != 'arcade': row.append(kind)
        rows.append(row)
with open(out, 'w', encoding='utf-8') as f:
    json.dump({'v': 1, 'sources': sources, 'rows': rows}, f, ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'games,', len(sources), 'sources, dropped', dropped)
