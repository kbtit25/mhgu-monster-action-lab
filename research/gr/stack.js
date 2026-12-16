 memory.fill(0,scratch,scratch+4608);
 for(let page=0x50f0000;page<0x5100000;page+=4096){
  if(!e.trace_page(page)&&e.trace_add_page_packed(page))throw Error('栈页映射失败');
 }
