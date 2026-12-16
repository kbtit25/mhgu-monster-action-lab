 // No pickup data in the arena. Use the guest's pool-full path (31af20).
 const mgr=read32(0x1882da0),slots=0xeff00010;
 if(read32(mgr)!==0x174b46c)throw Error('对象池管理器不匹配');
 if(!read32(mgr+0x24)){
   for(let j=0;j<128;j++)if(e.trace_poke8(slots+j*128+0x70,1))throw Error('对象池初始化失败');
   if(e.trace_poke32(mgr+0x24,slots))throw Error('对象池登记失败');
 }
