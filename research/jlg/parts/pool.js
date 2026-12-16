 // Reserve five guest pages for 128 unavailable pickup slots plus header.
 if(e.trace_add_zero_range(0xeff00000,5))throw Error('对象池地址冲突');
