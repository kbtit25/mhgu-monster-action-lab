 // Nakarkos, part 1. c34ca0 copies a temporary record via c185fc.
 {
  const page=0x50ff000,mask=e.trace_valid_page(page);
  if(!mask)throw Error('受击栈页缺失');
  for(let j=0x480;j<0x4e0;j++){
   if(!(memory[mask+(j>>3)]&(1<<(j&7)))&&e.trace_poke8(page+j,0))throw Error('受击栈初始化失败');
  }
 }
