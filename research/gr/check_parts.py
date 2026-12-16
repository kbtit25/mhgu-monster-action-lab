"""Audit the page hooks and optionally summarize HIT_PARTS reports."""
from all_parts import rows,root,ct,words
import mmap,sys,json
from pathlib import Path
def check(path,atlas=None):
 with path.open('rb') as f,mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as s:
  for token in [b'id="lab-lang"',b'id="languages"']:
   assert s.find(token)>=0,path
  if atlas is None:return
  assert s.find(b'<button type="button" id="partChoice"')>=0,path
  assert s.find(b'id="partList"')>=0,path
  assert (s.find(b'id="partName"')>=0)==atlas,path
  assert (s.find(b'id="partHit"')>=0)!=atlas,path
  assert s.find(b'window.jlgParts.init(')>=0,path
check(ct/'index.html')
for r in rows:
 assert r['name'].removeprefix('狞猛化') in words()
 for atlas in (True,False):
  check(root/r['url'].strip('/')/('action' if atlas else '')/'index.html',atlas)
print(len(rows),'battle and atlas pairs')
for folder in ('codexjmr','codexjmr/action','kbtit25/jmr.html'):
 f=root/folder
 if f.exists():check(f/'index.html' if f.is_dir() else f,folder.endswith('/action'))
if len(sys.argv)>1:
 hits=0;misses={}
 for r in rows:
  key=('ex-' if r['type']=='超特' else '')+r['slug']
  d=json.loads((Path(sys.argv[1])/(key+'.json')).read_text())
  assert not d.get('error') and d['hits'] and d['slots']==[h[0] for h in d['hits']],key
  hits+=len(d['hits'])
  missing=[i for i,b,h,m,a in d['hits'] if not m&(1<<i)]
  if missing:misses[r['url']]=missing
 print(hits,'inputs,',hits-sum(map(len,misses.values())),'depletion flags')
 print(misses)
