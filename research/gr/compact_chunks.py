"""Split the global code table by actual per-page dependencies, retaining exact variants."""
from compact_assets import *
def unpack(h):return json.loads(gzip.decompress((data/(h+'.bin')).read_bytes()))
def partition():
 src=read(out/'resources.json')
 common=unpack(next(iter(src.values()))['shared'])
 variants={};mask=Counter();uses={};entries={}
 for i,(rel,r) in enumerate(src.items()):
  idx,own=unpack(r['bundle'])
  entries[rel]=idx
  for h in idx.values():
   mask[h]|=1<<i
   variants[h]=own.get(h) or common[h]
 sizes=Counter(mask.values());groups=defaultdict(dict)
 for h,v in variants.items():
  g=mask[h]
  if sizes[g]<10 and g.bit_count()>2:g=0
  groups[g][h]=v
 files={g:save(compress(js(v).encode())) for g,v in groups.items()}
 for i,(rel,r) in enumerate(src.items()):
  r.pop('shared');r.pop('bundle')
  r['codes']=[h for g,h in files.items() if g==0 or g&(1<<i)]
  r['table']=save(compress(js(entries[rel]).encode()))
 (out/'chunks.json').write_text(js(src))
 print('code bundles',len(groups),'groups for',len(variants),'variants')
if __name__=='__main__':partition()
