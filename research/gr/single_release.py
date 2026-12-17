"""Create one offline battle + atlas document per encounter from the optimized site."""
import base64,hashlib,json,re,sys,gzip,os,functools
from pathlib import Path
root=Path(os.getenv('SITE','/root/showhtml/monster-lab'))
rows=json.loads((root/'catalog.json').read_bytes())
def filename(r):return ('ex-' if r['type']=='超特' else '')+r['slug']+'.html'
def js(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'))
def enc(b):return base64.b64encode(b).decode()
def raw(k):
 b=(root/'assets'/(k+'.bin')).read_bytes()
 assert hashlib.sha256(b).hexdigest()[:32]==k
 return b
@functools.lru_cache(32)
def block(k):return json.loads(gzip.decompress(raw(k)))
def build(row):
 parts=[];refs=set();added={};pool={}
 def add(b):
  k=hashlib.sha256(b).hexdigest()[:32];added[k]=b;return k
 for atlas in (False,True):
  f=root/row['url']/('action/index.html' if atlas else 'index.html')
  s=f.read_text()
  conf=re.search(r'await compactLoad\((\{.*?\})\)\.catch',s)
  cfg=json.loads(conf[1]);a=cfg['refs']
  # Keep only the executable pages referenced by this encounter.
  codes=a['codes']
  idx=block(a['table'])
  for k in codes:pool.update(block(k))
  a['codes']=[add(gzip.compress(js({h:pool[h] for h in sorted(set(idx.values()))}).encode(),1,mtime=0))]
  s=s[:conf.start(1)]+js(cfg)+s[conf.end(1):]
  refs.update(re.findall(r'\b[a-f0-9]{32}\b',s.split('const $=')[0]))
  mod=(root/'runtime'/re.search(r"import \{boot\} from '.*?runtime/(.*?)'",s)[1]).read_text()
  mod=mod.replace("moduleUrl(await txt('engine')+","moduleUrl('\"use strict\";'+(await txt('engine')).replace('export async function createEngine','async function createEngine')+").replace(",{type:'module'})",")")
  s=re.sub(r"import \{boot\} from '[^']+';",lambda m:mod,s)
  s=re.sub(r"import \{(json as getCatalog|load as compactLoad)\} from '[^']+';",'',s)
  s=s.replace('<script type="module">','<script type="module">\nconst {json:getCatalog,load:compactLoad}=window.offlineLab;\n')
  s=re.sub('<a [^>]*href="(?:\\.\\./)+">全部 G 位</a>','',s)
  s=s.replace('href="../"' if atlas else 'href="./action/"','href="#battle" onclick="location.replace(\'#battle\');location.reload();return false"' if atlas else 'href="#atlas" onclick="location.replace(\'#atlas\');location.reload();return false"')
  assert 'href="../' not in s and 'compact_loader.mjs' not in s and 'fetch(' not in s and 'penguinlicker' not in s,f
  parts.append(enc(s.encode()))
 loader=(root/'compact_loader.mjs').read_text()
 loader=loader[loader.index('const hex='):].replace('export async','async')
 loader=loader[:loader.index(' const r=await fetch')] + """ const b=files[id];if(!b)throw Error('Missing asset '+id)
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(b):Uint8Array.from(atob(b),x=>x.charCodeAt(0))
"""+loader[loader.index(' if(!(await digest(bytes))'):]
 files={k:enc(added[k] if k in added else raw(k)) for k in sorted(refs)}
 title=row['name']+' · Monster Action Lab'
 return (f'<!doctype html><meta charset="utf-8"><title>{title}</title><script>(()=>{{const files='+js(files)+';\n'+loader+"""
 window.offlineLab={json,load}
 const pages="""+js(parts)+"""
 const page=pages[location.hash==='#atlas'?1:0]
 document.write(new TextDecoder().decode(Uint8Array.from(atob(page),c=>c.charCodeAt(0))))
})();</script>""").encode()
if __name__=='__main__':
 dest=Path(sys.argv[1]);dest.mkdir(exist_ok=True,parents=True)
 for r in rows:
  if sys.argv[2:] and r['slug'] not in sys.argv[2:]:continue
  f=dest/filename(r);b=build(r);f.write_bytes(b)
  print(f,len(b),flush=True)
