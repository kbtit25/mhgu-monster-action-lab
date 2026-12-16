    const mgr=read32(0x1882da0);
    if(read32(mgr)!==0x174b46c)throw Error('对象池管理器不匹配');
    if(!read32(mgr+0x24)){
     const baseSlot=0xeff00010;
     if(e.trace_poke32(baseSlot-16,128)||e.trace_poke32(baseSlot-12,128))throw Error('对象池头写入失败');
     for(let j=0;j<128;j++){
      await nativeCall(0x317e38,baseSlot+j*128);
      previous=null;
     }
     if(e.trace_poke32(mgr+0x24,baseSlot))throw Error('对象池登记失败');
    }
    // v0 rHagi resource body. Only the read-only item data is used in this scene.
    const items=__HAGI__;
    for(let j=0;j<5;j++){
     if(read32(actor+0x7634+4*j))continue;
     const bytes=atob(items[j]),p=0xeff05000+j*512;
     if(bytes.length!==346||e.trace_poke32(p,0x174c6d0)||e.trace_poke32(p+0x68,0x174bf6c))throw Error('掉落资源布局不匹配');
     for(let i=0;i<bytes.length;i++)if(e.trace_poke8(p+(i<4?100:104)+i,bytes.charCodeAt(i)))throw Error('掉落资源写入失败');
     if(e.trace_poke32(actor+0x7634+4*j,p))throw Error('掉落资源登记失败');
    }
