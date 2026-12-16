 // c3ca84 -> 13b094c copies two records from stack. Supply only missing bytes.
 {
  const page=0x50ff000,mask=e.trace_valid_page(page);
  if(!mask)throw Error('碰撞临时栈页缺失');
  for(const off of [0x160,0x1d0])for(let j=off;j<off+96;j++){
   if(!(memory[mask+(j>>3)]&(1<<(j&7)))&&e.trace_poke8(page+j,0))throw Error('碰撞临时记录初始化失败');
  }
 }
