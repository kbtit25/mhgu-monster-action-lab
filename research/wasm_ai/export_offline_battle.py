"""Single-file export of the deployed battle only, without compiler fallback."""
import base64,gzip,json,re,sys,hashlib,struct
from pathlib import Path
p=Path(__file__).resolve().parent
s=Path('/root/showhtml/codexjmr/index.html').read_text()
assets,end=json.JSONDecoder().raw_decode(s,s.index('const ASSETS=')+len('const ASSETS='))
def unpack(k):return gzip.decompress(base64.b64decode(assets[k]))
snap=unpack('snapshot')
i=5;pages={}
while snap[i]!=69:
 if snap[i]==90:i+=9;continue
 assert snap[i]==68
 pages[struct.unpack_from('<I',snap,i+1)[0]]=i+5;i+=4613
extra={}
for file in sorted(p.glob('side_*.wasm')):
 if file.name in assets:continue
 info=file.with_suffix('.json')
 meta=json.loads(info.read_text())
 i=pages.get(meta['address'])
 if not i or hashlib.sha256(snap[i:i+4096]).hexdigest()!=meta['sha256'] or hashlib.sha256(snap[i+4096:i+4608]).hexdigest()!=meta['valid_sha256']:continue
 for f in (file,info):extra[f.name]=base64.b64encode(gzip.compress(f.read_bytes(),mtime=0)).decode()
print(list(extra),flush=True)
if extra:s=s[:end-1]+','+json.dumps(extra,separators=(',',':'))[1:]+s[end:]
if 'async function localModule(' in s:
 s=s[:s.index('let moduleIndex;')]+s[s.index('const sideProvider=async page=>'):]
a=s.index("const local=await localModule(") if "const local=await localModule(" in s else s.index("const response=await fetch(")
b=s.index('};\n const engine=',a)
s=s[:a]+"throw Error('离线包缺少代码页 0x'+page.toString(16)+'，请使用在线版')"+s[b:]
s=re.sub('<a href="./action/".*?</a>','',s,count=1)
# Local file origins can block module workers. Workers have no imports.
s=s.replace("moduleUrl(await txt('engine')+", "moduleUrl('\"use strict\";'+(await txt('engine')).replace('export async function createEngine','async function createEngine')+").replace(",{type:'module'})",")")
assert 'fetch(' not in s
Path(sys.argv[1]).write_text(s)
