    // No collectible items in this arena. ac09c..ac0b0 checks the remaining
    // quota before accessing the absent item manager and actor drop table.
    if(!read32(read32(0x1882da0)+0x24)&&!read32(actor+0x7634)){
     if(e.trace_poke8(ai+0x5d54,0))throw Error('场地掉落次数初始化失败');
    }
