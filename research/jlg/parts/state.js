 function partState(){
  const half=a=>(read8(a)|(read8(a+1)<<8))<<16>>16;
  const parts=[];
  for(let id=0;id<8;id++){
   const addr=ai+0x3bc+12*id;
   parts.push({id,hp:half(addr+2),count:read8(addr)});
  }
  return {parts,mask:read8(ai+0x3b0),reaction:read8(ai+0x3ae),selected:read8(ai+0x3b2),
   charged:!!read8(ai+0x5df3),charge:half(read32(actor+0xcac0)),...combatState()};
 }
