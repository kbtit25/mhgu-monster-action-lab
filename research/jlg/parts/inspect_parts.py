from pathlib import Path
from struct import unpack_from as get
import zlib,re,collections
root=Path(__file__).resolve().parents[3]/'extract/romfs/nativeNX'
def arc(p):
 with p.open('rb') as f:
  h=f.read(12)
  if not h.startswith(b'ARC\0'):return
  records=f.read(get('<H',h,6)[0]*80)
  for i in range(0,len(records),80):
   name,kind,n,flag,off=get('<64s4I',records,i)
   name=name.split(b'\0')[0]
   if n>2000000:continue
   f.seek(off);b=f.read(n)
   yield name,zlib.decompress(b) if flag&0x40000000 else b
files=dict((n.split(b'\\')[-1],b) for n,b in arc(root/'arc/enemy/em057_04.arc') if b[:4] in (b'MOD\0',b'BDD\0'))
m=files[b'em057_04'];d=files[b'em057_04_bodydata']
count=get('<H',m,6)[0];base=get('<I',m,36)[0];pos={};bones={}
for i in range(count):
 k,p=get('<BB',m,base+i*24)
 mat=get('<16f',m,base+count*24+i*64)
 assert all(abs(x-y)<1e-4 for x,y in zip(mat[:12],[1,0,0,0,0,1,0,0,0,0,1,0]))
 pos[i]=bones[k]=tuple(round(x+y,2) for x,y in zip(pos.get(p,(0,0,0)),mat[12:15]))
for i in range(get('<I',d,8)[0]):
 a,b,shape,hitzone,part,flags=get('<hh4H',d,16+i*44)
 print(i,hex(flags),hitzone,part,[(x,bones.get(x)) for x in (a,b) if x!=-1])
if __name__=='__main__':
 text=collections.Counter()
 def check(b):
  text.update(t.lower() for t in b.split(b'\0') if re.fullmatch(rb'(?:(?:left|right) )?(?:fore ?legs?|hind ?legs?|back|heads?|tails?|torso|front legs?|rear legs?|hindquarters|body)',t,re.I))
 for f in (root/'eng').rglob('*.gmd'):check(f.read_bytes())
 n=0
 for f in (root/'eng/arc').rglob('*.arc'):
  for name,b in arc(f):
   if b[:3]==b'GMD':n+=1;check(b)
 print(n,text)
