   if(damage && typeof damage==='object'){
    const id=damage.part;
    if(!previous||!metadata.battleFrame||!Number.isInteger(id)||id<0||id>=8)throw Error('硬直输入无效');
    const before=partState();
    if(before.hp>0 && before.parts[id].hp>0){
     // 98398 requires positive damage for attribution. Leave one point for the native hit.
     const addr=ai+0x3be+12*id;
     if(e.trace_poke8(addr,1)||e.trace_poke8(addr+1,0)||e.trace_poke8(ai+0x444,1))throw Error('部位受击记录写入失败');
     await nativeCall(0x9d63c,actor,id,1,0);
    }
   }else if(damage){
