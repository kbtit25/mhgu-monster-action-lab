"""Build a separate static site from the operator's deployed assets."""
from pathlib import Path
from collections import Counter,defaultdict
import base64,json,hashlib,gzip,struct,os,sys,re,zlib
web=Path(os.getenv('SHOWHTML','/root/showhtml'))
ct=web/'ct'
out=Path(os.getenv('OUT','/tmp/lab-static'))
data=out/'assets'
rows=json.loads((ct/'catalog.json').read_text())
def read(p):return json.loads(p.read_bytes())
def js(o):return json.dumps(o,separators=(',',':'),ensure_ascii=False)
def signature(b):return hashlib.sha256(b).hexdigest()
def save(b):
 k=signature(b)[:32]
 f=data/(k+'.bin')
 if not f.exists():f.write_bytes(b)
 return k
def unpatch(buf,base):
 b=gzip.decompress(buf);i=4;o=bytearray()
 while i<len(b):
  n,at=struct.unpack_from('<II',b,i);i+=8;o.extend(b[i:i+n]);i+=n
  if at:
   src=o if at>>31 else base;at&=0x7fffffff
   o.extend(src[at:at+4608])
 assert len(o)==struct.unpack_from('<I',b)[0]
 return bytes(o)
def inline(f):
 b=f.read_bytes();a=b.index(b'const ASSETS={')+13
 return json.loads(b[a:b.index(b'}',a)+1])
def snap(row,base):
 folder=web/row['url'].strip('/')
 if folder.parent!=ct:return gzip.decompress(base64.b64decode(inline(folder/'index.html')['snapshot']))
 chain=read(folder/'record.json')['chain']
 assert chain[0]==basekey
 s=base
 for k in chain[1:]:s=unpatch((ct/'data'/k).read_bytes(),s)
 return s
def split(s):
 assert s[:5]==b'MHGS\x01'
 i=5
 while s[i]!=69:
  if s[i]==90:i+=9;continue
  assert s[i]==68
  yield i+5,s[i+5:i+4613]
  i+=4613
basekey=read(ct/'js/record.json')['chain'][0]
if __name__=='__main__' and '--survey' in sys.argv:
 base=gzip.decompress((ct/'data'/basekey).read_bytes())
 seen=set();t=0;stats={}
 for r in rows:
  s=snap(r,base)
  diff=bytearray();ids=[]
  for pos,b in split(s):
   k=hashlib.sha1(b).hexdigest();ids.append(k)
   if k not in seen:diff.extend(b);seen.add(k)
  n=len(zlib.compress(diff,2));t+=n
  stats[r['url']]=ids
  print(r['url'],len(ids),len(diff),n,t,flush=True)
 Path('/tmp/lab-pages.json').write_text(js(stats))
def compress(b):return gzip.compress(b,6,mtime=0)
def snapshots():
 stats=read(Path('/tmp/lab-pages.json'))
 memberships={}
 for i,r in enumerate(rows):
  for h in set(stats[r['url']]):memberships[h]=memberships.get(h,0)|(1<<i)
 sizes=Counter(memberships.values())
 # Small groups use one shared block. No transitive chain of monster downloads.
 groups={h:(mask if sizes[mask]>=16 else 0) for h,mask in memberships.items()}
 base=gzip.decompress((ct/'data'/basekey).read_bytes())
 blocks=defaultdict(bytearray);files={};offsets={};manifest={};total=0
 for r in rows:
  key=r['url'];s=snap(r,base);ids=stats[key]
  # Header / zero entries remain literal. D records have a 4-byte packed page reference.
  control=bytearray(struct.pack('<I',len(s)));used={};prev=0
  for (at,b),h in zip(split(s),ids,strict=True):
   assert hashlib.sha1(b).hexdigest()==h
   group=groups[h];slot=used.setdefault(group,len(used))
   if h not in offsets:
    buf=blocks[group];offsets[h]=len(buf)//4608;buf.extend(b)
   off=offsets[h]
   assert slot<256 and off<1<<24
   control.extend(s[prev:at]);control.extend(struct.pack('<I',slot<<24|off));prev=at+4608
  control.extend(s[prev:])
  for g in used:
   if g and g not in files:
    buf=blocks.pop(g);assert len(buf)==4608*sizes[g]
    packed=compress(buf);files[g]=save(packed);total+=len(packed)
  manifest[key]=dict(index=save(compress(control)),hash=signature(s),groups=list(used))
  print(key,len(used),total,flush=True)
 files[0]=save(compress(blocks[0]))
 for obj in manifest.values():obj['groups']=[files[g] for g in obj['groups']]
 (out/'snapshots.json').write_text(js(manifest))
 print('snapshot bytes',sum(f.stat().st_size for f in data.iterdir()))
if __name__=='__main__' and '--snapshots' in sys.argv:
 data.mkdir(parents=True,exist_ok=True)
 snapshots()
def resources():
 pool={};records={};indexes={};fallback={}
 def side(a):
  entries={}
  for k,v in a.items():
   if k.startswith('side_') and k.endswith('.wasm'):
    stem=k[:-5];info=a[stem+'.json']
    digest=signature((v+':'+info).encode())[:32]
    pool[digest]=[v,info];entries[stem]=digest
  return entries
 def encode(a):
  obj={};misc={}
  for k,v in a.items():
   if k=='snapshot' or k.startswith('side_'):continue
   if k.startswith('em'):misc[k]=v;continue
   b=base64.b64decode(v)
   if k=='engine':
    text=gzip.decompress(b).decode()
    text=re.sub(r"const packed=new Uint8Array\(await new Response\(new Blob\(\[snapshotGzip\]\).*?arrayBuffer\(\)\);","const packed=snapshotGzip;",text)
    assert 'const packed=snapshotGzip;' in text
    b=compress(text.encode())
   obj[k]=save(b)
  if misc:obj['clips']=save(compress(js(misc).encode()))
  return obj
 old={}
 for row in rows:
  folder=web/row['url'].strip('/')
  for sub in ('index.html','action/index.html'):
   rel=row['url'].strip('/')+'/'+sub
   if folder.parent!=ct:
    a=inline(folder/sub)
    if sub=='index.html':snap0=a['snapshot']
    else:assert gzip.decompress(base64.b64decode(a['snapshot']))==gzip.decompress(base64.b64decode(snap0)),rel
    records[rel]=encode(a);indexes[rel]=side(a)
   elif sub=='index.html':
    rec=json.JSONDecoder().raw_decode((folder/sub).read_text().split('const RESOURCE_MAP=',1)[1])[0];refs=rec['refs'];a={};idx={}
    for k,f in refs.items():
     if k in ('more','pages'):
      if f not in old:old[f]=side(json.loads(gzip.decompress((ct/'data'/f).read_bytes())))
      idx.update(old[f])
     else:a[k]=base64.b64encode((ct/'data'/f).read_bytes()).decode()
    for missing in rec.get('missing',[]):idx.pop(missing.rsplit('.',1)[0],None)
    records[rel]=encode(a);indexes[rel]=idx
   else:
    other=rel.replace('action/','');records[rel]=records[other];indexes[rel]=indexes[other]
  print(row['url'],len(pool),flush=True)
 for key,(sha,source,valid) in read(ct/'modules/pages.json').items():
  addr=key.split('/')[-1];stem='side_'+addr
  b=(ct/'modules'/(sha+'.bin')).read_bytes();assert signature(b)==sha
  fallback.update(side({stem+'.wasm':base64.b64encode(b).decode(),stem+'.json':base64.b64encode(compress(js(dict(sha256=source,valid_sha256=valid)).encode())).decode()}))
 common=Counter(v for rec in indexes.values() for v in rec.values())
 shared={k:v for k,v in pool.items() if common[k]>=4 or k in fallback.values()}
 sharedkey=save(compress(js(shared).encode()))
 for rel,idx in indexes.items():
  mapping={**fallback,**idx}
  private={h:pool[h] for h in mapping.values() if h not in shared}
  records[rel]={**records[rel],'bundle':save(compress(js([mapping,private]).encode())),'shared':sharedkey}
 (out/'resources.json').write_text(js(records))
 print(len(pool),'pages',len(shared),'shared',flush=True)
if __name__=='__main__' and '--resources' in sys.argv:resources()
