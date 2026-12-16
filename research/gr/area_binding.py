"""Recover the 0x4f8378 indexed read view of the selected quest's AreaInfo."""
from pathlib import Path
import struct,zlib,base64,json
here=Path(__file__).resolve().parent
def bind(s,quest):
 if 'const areaRows=' in s:return s.replace('manager=read32(0x1831b9c)','manager=read32(read32(0x1831b9c))')
 loc=here.parents[1]/'extract/romfs/nativeNX/loc'
 stage=(loc/f'quest/questData/questData_{quest:07d}.ext').read_bytes()[20]
 arc=(loc/f'arc/stage/map_com/m{stage:02d}.arc').read_bytes()
 entries=[struct.unpack_from('<64s4I',arc,12+80*i) for i in range(struct.unpack_from('<H',arc,6)[0])]
 [(name,k,size,flag,off)]=[x for x in entries if x[1]==0x6ff78212]
 b=arc[off:off+size]
 if flag&0x40000000:b=zlib.decompress(b)
 version,n=struct.unpack_from('<fI',b)
 assert abs(version-1.1)<.001 and len(b)==8+20*n and 0<n<128
 assert s.count('if(loaded!==')==1 and s.count('let groundHit=null;')==1
 init="""
   if(!previous){
    const areaRows=atob('__DATA__'),manager=read32(read32(0x1831b9c)),base=0xefe00000,table=base+128;
    if(!read32(manager+0x3bc)){
     if(read8(actor+0x1054)>=areaRows.length/20)throw Error('任务区域编号超出范围');
     if(e.trace_poke32(base+0x64,areaRows.length/20)||e.trace_poke32(base+0x6c,table))throw Error('任务区域表初始化失败');
     // 4f302c consumes 20 bytes per record, leaving space for the vptr.
     for(let j=0;j<areaRows.length;j++){
      if(e.trace_poke8(table+24*Math.floor(j/20)+4+j%20,areaRows.charCodeAt(j)))throw Error('区域信息写入失败');
     }
     if(e.trace_poke32(manager+0x3bc,base))throw Error('区域表绑定失败');
    }
   }
 """.replace('__DATA__',base64.b64encode(b[8:]).decode())
 return s.replace('if(loaded!==',"if(e.trace_add_zero_range(0xefe00000,1))throw Error('区域信息地址冲突');\n if(loaded!==").replace('let groundHit=null;',init+'let groundHit=null;')
