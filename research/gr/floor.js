   if(!previous){
    const scene=read32(read32(0x183224c)),area=read8(actor+0x1054),table=read32(scene+0xc8);
    if(read32(scene+0xbc)!==2||area>=32)throw Error('平地场景不匹配');
    // Expand only the two-triangle flat SBC fixture, including its grid and BVH.
    function widen(obj){
     const header=read32(obj+0x54)+0x70,info=read32(header+0x5c),node=read32(obj+0x28);
     if(read32(header)!==0xff434253||read32(header+28)!==4||read32(info+0x54)!==0x6f637267||read32(info+0x1c0)!==0x43485642)throw Error('平地碰撞数据不匹配');
     const M=131072,v=new DataView(new ArrayBuffer(4));
     function put(p,x){v.setFloat32(0,x,true);if(e.trace_poke32(p,v.getUint32(0,true)))throw Error('平地写入失败')}
     function edge(p){const x=f32(p);if(Math.abs(x)!==10000&&Math.abs(x)!==M)throw Error('平地边界不匹配');put(p,Math.sign(x)*M)}
     for(const p of [header+48,info,info+96,info+0x110,info+0x160,info+0x1d0,node+16,read32(node+4)+16])
      for(const d of [0,8,16,24])edge(p+d);
     for(const d of [0,8]){
      put(info+128+d,2*M);put(info+144+d,1/(2*M));edge(info+160+d);
      for(let j=0;j<4;j++)edge(info+0x2d0+j*16+d);
     }
     for(const d of [0x230,0x250,0x260,0x280])for(let j=0;j<4;j++)edge(info+d+j*4);
    }
    for(let i=0;i<2;i++)widen(read32(table+i*4));
    for(let i=0;i<2;i++){
     const obj=read32(table+i*4);
     if(read8(obj+0x18)!==area){
      await nativeCall(0xc44cf8,scene,(1<<area)>>>0,i);
      previous=null;
      if(read8(obj+0x18)!==area)throw Error('平地区域登记失败');
     }
    }
   }
