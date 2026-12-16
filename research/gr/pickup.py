from pathlib import Path
import json,re,struct,base64,zlib,gzip
here=Path(__file__).resolve().parent
def items(name):
 b=(here.parents[1]/'extract/romfs/nativeNX/arc/enemy'/(name+'.arc')).read_bytes()
 rows={}
 for i in range(struct.unpack_from('<H',b,6)[0]):
  key,t,sz,f,o=struct.unpack_from('<64sIIII',b,12+i*80)
  if t!=0x33a84e14:continue
  j=int(re.search(rb'hagi_s([0-4])_',key)[1]);d=b[o:o+sz]
  if f&0x40000000:d=zlib.decompress(d)
  assert len(d)==346 and d[:4]==bytes.fromhex('03011214') and j not in rows
  rows[j]=base64.b64encode(d).decode()
 return [rows[i] for i in range(5)]
def patch(s,name):
 if 'const items=[' in s:return s
 init=(here/'pickup.js').read_text().replace('__HAGI__',json.dumps(items(name)))
 if '0xeff00010' in s:
  s=s.replace('0xeff00000,5','0xeff00000,6')
  s=s[:s.index('if(!read32(actor+0x7634)&&')]+init+s[s.index('}'+chr(10)+'   if(',s.index('const mgr=read32(0x1882da0),slots')):]
 else:
  assert s.count('if(loaded!==')==1
  s=s.replace('if(loaded!==',"if(e.trace_add_zero_range(0xeff00000,6))throw Error('场地对象池映射失败');\n if(loaded!==")
  old=(here/'no_pickups.js').read_text().strip()
  if old in s:s=s.replace(old,init)
  else:s=s.replace('let groundHit=null;', 'let groundHit=null;if(!previous){'+init+'}')
 assert '0x5d54,0' not in s and 'const items=[' in s
 return s
