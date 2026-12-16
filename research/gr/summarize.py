"""Combine complete runs and targeted reruns, later directories win."""
import json,sys,os,gzip,hashlib
from pathlib import Path
ct=Path(os.getenv('SHOWHTML','/root/showhtml'))/'ct'
rows=json.loads((ct/'catalog.json').read_text())
expected={r['url'] for r in rows if r['slug'] not in ('lsl','hl4','gtl','gtlxc')}
reports={}
for folder in sys.argv[1:]:
 for f in Path(folder).glob('*.json'):
  d=json.loads(f.read_text())
  m=d['m']
  url=('/'+m[3:] if m.startswith('../') else '/ct/'+m)+'/'
  reports[url]=d
assert reports.keys()==expected,expected^reports.keys()
idx=json.loads((ct/'modules/pages.json').read_text())
pages={k.split('/')[-1] for k in idx}
for sha,_,_ in idx.values():
 b=(ct/'modules'/(sha+'.bin')).read_bytes()
 assert hashlib.sha256(b).hexdigest()==sha and gzip.decompress(b).startswith(b'\0asm')
needed=set()
results={}
for url,d in sorted(reports.items()):
 assert d['ticks']==1800 and d['seed']==1337 and not d.get('error'),(url,d)
 needed.update(d['pages'])
 results[url]={k:d[k] for k in ('decisions','longest','offFloor')}|{'distinct':len(d['actions'])}
assert needed<=pages,needed-pages
print(json.dumps(dict(seed=1337,ticks=1800,count=len(results),extraPages=len(needed),staticPages=len(idx),results=results),indent=2))
