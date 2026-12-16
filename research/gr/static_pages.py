"""Build a shared static side-module cache from the operator's local compiler output."""
from pathlib import Path
import json,struct,hashlib,gzip,os,sys
base=Path(__file__).resolve().parent
def save(path,data):
 if path.exists() and path.read_bytes()==data:return
 t=path.with_suffix('.new');t.write_bytes(data);t.replace(path)
def build(source,dest):
 dest.mkdir(exist_ok=True,parents=True)
 pages={};total=0
 for meta in sorted(source.glob('side_*.json')):
  info=json.loads(meta.read_text())
  tag=str(info['snapshot_tick'])+info.get('snapshot_tag','')
  if not tag.endswith('_flatfloor'):continue
  addr=info['address']
  assert addr%4096==0 and meta.stem==f'side_{addr:x}'
  wasm=meta.with_suffix('.wasm').read_bytes()
  assert wasm.startswith(b'\0asm\1\0\0\0')
  data=gzip.compress(wasm,6,mtime=0)
  key=hashlib.sha256(data).hexdigest()
  save(dest/(key+'.bin'),data)
  pages[tag+'/'+format(addr,'x')]=[key,info['sha256'],info['valid_sha256']]
  total+=len(data)
 if not pages:raise ValueError('No flat-floor modules found')
 save(dest/'pages.json',json.dumps(pages,separators=(',',':')).encode())
 print(len(pages),total)
if __name__=='__main__':
 build(Path(sys.argv[1]) if len(sys.argv)>1 else base.parent/'wasm_ai',Path(sys.argv[2]) if len(sys.argv)>2 else Path('/root/showhtml/ct/modules'))
