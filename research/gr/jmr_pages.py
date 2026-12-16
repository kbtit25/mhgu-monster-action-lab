"""Use the shared compiler mount on both battle URLs and refresh offline side pages."""
from deploy_preview import static_provider,web,write
from pathlib import Path
import gzip,json,base64,hashlib,struct
def bundle(s):
 assets,end=json.JSONDecoder().raw_decode(s,s.index('const ASSETS=')+len('const ASSETS='))
 snap=gzip.decompress(base64.b64decode(assets['snapshot']))
 i=5;pages={}
 while snap[i]!=69:
  if snap[i]==90:i+=9;continue
  assert snap[i]==68
  pages[struct.unpack_from('<I',snap,i+1)[0]]=i+5;i+=4613
 extra={}
 for file in sorted((Path(__file__).resolve().parent.parent/'wasm_ai').glob('side_*.wasm')):
  if file.name in assets:continue
  info=file.with_suffix('.json')
  meta=json.loads(info.read_text())
  i=pages.get(meta['address'])
  if not i or hashlib.sha256(snap[i:i+4096]).hexdigest()!=meta['sha256'] or hashlib.sha256(snap[i+4096:i+4608]).hexdigest()!=meta['valid_sha256']:continue
  for f in (file,info):extra[f.name]=base64.b64encode(gzip.compress(f.read_bytes(),mtime=0)).decode()
 print('extra pages',len(extra)//2)
 return s[:end-1]+','+json.dumps(extra,separators=(',',':'))[1:]+s[end:] if extra else s
if __name__=='__main__':
 for rel in ['jmr/index.html','codexjmr/index.html','kbtit25/jmr.html']:
  path=web/rel
  if not path.exists():continue
  s=path.read_text()
  if rel.startswith('kbtit25/'):
   s=bundle(s)
   assert 'fetch(' not in s
  else:
   s=static_provider(s,False)
   assert "fetch('/codexjmr/compiler/page/'" in s
  write(path,s)
  print(rel)
