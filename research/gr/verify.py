from pathlib import Path
import json,collections
web=Path('/root/showhtml/ct')
rows=json.load(open(web/'catalog.json'))
ready=[r for r in rows if r.get('url')]
print(len(ready),collections.Counter(r['type'] for r in ready))
print('missing', [r['name'] for r in rows if not r.get('url')])
for r in ready:
 p=web.parent/r['url'].strip('/')
 for f in (p/'index.html',p/'action/index.html'):assert f.is_file() and f.stat().st_size>10000,f
 if p.parent!=web:continue
 a=json.load(open(p/'record.json'))
 for x in [*a['chain'],*a['refs'].values()]:assert (web/'data'/x).stat().st_size>0
 if a['requests']<2 or not a['stats']['chains'] or a['stats']['entries']<=2:print('limited',r['slug'],a['requests'],a['stats']['entries'],a['stats']['chains'])
 assert a['quest']==r['quest']
print('warnings',collections.Counter(r['note'] for r in ready))
