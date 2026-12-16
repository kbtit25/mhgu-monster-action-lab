 // Ground hit copies at c32bb8 include unsaved stack storage.
 {
  const page=0x50ff000,mask=e.trace_valid_page(page);
  if(!mask)throw Error('地面查询栈页缺失');
  for(const off of [0x1d0,0x430])for(let j=off;j<off+96;j++){
   if(!(memory[mask+(j>>3)]&(1<<(j&7)))&&e.trace_poke8(page+j,0))throw Error('地面查询栈初始化失败');
  }
 }
