// v0 ARM 0x7c910c, then 0x7c9234. The flat battle fixture begins after six draws.
function flatSeedState(seed){
 let a=0x075bcd15,b=0x159a55e5,c=0x1f123bb5,d=0x05491333,x=seed^0xac9365;
 function draw(head){
  const t=head^(head<<15);
  a=b;b=c;c=d;d=(t^(t>>>4)^d^(d>>>21))>>>0;
 }
 for(let i=0;i<100;i++){
  const y=x^(0x65ac9365>>>(x&3));
  x=y^(y>>>3)^(y>>>4)^(y<<3)^(y<<4);
  draw(x);
 }
 draw(a);draw(a);
 const secondary=d&65535;
 for(let i=0;i<4;i++)draw(a);
 return {words:[a,b,c,d],secondary,action:d&65535};
}
/* Browser-side execution of the original ARM update from a captured fixture.
 * Unknown instructions/memory fail closed. No original game logic is guessed. */
export async function createEngine({wasmBytes,snapshotGzip,metadata,sideProvider,onProgress=()=>{},experimentalMonsterBones=false,experimentalMaterials=false,experimentalUnitManager=false,researchOnly=false}){
 const {instance}=await WebAssembly.instantiate(wasmBytes,{}),e=instance.exports,memory=new Uint8Array(e.memory.buffer),scratch=e.trace_scratch(),ctx=e.trace_context();
 if(Object.keys(metadata.snapshot.register_unknown_masks).length)throw Error('initial register knownness is incomplete');
 onProgress('正在解压原程序环境');
 const packed=new Uint8Array(await new Response(new Blob([snapshotGzip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 if(Array.from(packed.subarray(0,5),x=>x.toString(16).padStart(2,'0')).join('')!=='4d48475301')throw Error('invalid snapshot signature');
 const dv=new DataView(packed.buffer,packed.byteOffset,packed.byteLength),aliases=metadata.snapshot.aliases,canonical=new Map();
 function key(addr){for(const [dst,src,n] of aliases)if(addr>=dst&&addr<dst+n)return src+(addr-dst);return addr}
 function restoreSnapshot(){canonical.clear();let at=5,loaded=0;
 while(at<packed.length){const type=String.fromCharCode(packed[at++]);if(type==='E')break;
  if(type==='Z'){const base=dv.getUint32(at,true),n=dv.getUint32(at+4,true);at+=8;if(e.trace_add_zero_range(base,n))throw Error('invalid zero range at 0x'+base.toString(16));loaded+=n;continue}
  if(type!=='D')throw Error('invalid snapshot record');const addr=dv.getUint32(at,true);at+=4;if(at+4608>packed.length)throw Error('truncated snapshot');memory.set(packed.subarray(at,at+4608),scratch);at+=4608;
  const c=key(addr),old=canonical.get(c);if(old!==undefined){if(e.trace_alias_page(addr,old)||e.trace_merge_page_packed(addr))throw Error('snapshot alias conflict 0x'+addr.toString(16))}else{if(e.trace_add_page_packed(addr))throw Error('snapshot page failure 0x'+addr.toString(16));canonical.set(c,addr)}loaded++;
 }
 if(loaded!==metadata.snapshot.page_count)throw Error('snapshot page count mismatch');
 for(const [lo,hi] of metadata.executableRanges)if(e.trace_protect_code(lo,hi))throw Error('无法保护原程序代码');
 }
 restoreSnapshot();
 onProgress('正在初始化怪物实例');
 const start=metadata.start,actor=metadata.actor,hunter=metadata.hunter,base=metadata.emcBase,cache=new Map();let previous=null,tick=metadata.startTick-1,busy=false,failed=null,variant='seed0';
 function leb(bytes,pos){let n=0,shift=0,b;do{if(pos.i>=bytes.length)throw Error('invalid side module');b=bytes[pos.i++];n+=(b&127)*2**shift;shift+=7}while(b&128);return n}
 function hasData(bytes){let p={i:8};while(p.i<bytes.length){const id=bytes[p.i++],n=leb(bytes,p),end=p.i+n;if(end>bytes.length)throw Error('invalid side section');if(id===11&&leb(bytes,p))return true;p.i=end}return false}
 function hex(bytes){return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')}
 async function getSide(pc){
  const page=pc&0xfffff000,key=(page>>>0).toString(16);if(cache.has(key))return cache.get(key);
  if(!sideProvider)throw Error('缺少原程序代码页 0x'+key);const ptr=e.trace_page(page>>>0);if(!ptr)throw Error('代码页未映射 0x'+key);
  const validPtr=e.trace_valid_page(page>>>0);if(!validPtr)throw Error('代码页有效位缺失 0x'+key);
  const current=memory.slice(ptr,ptr+4096),valid=memory.slice(validPtr,validPtr+512),digest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',current))),validDigest=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',valid)));
  onProgress('正在准备原程序代码页 0x'+key);const result=await sideProvider(page>>>0);if(!result||result.sourceSha256!==digest||result.validSha256!==validDigest)throw Error('原程序代码页校验失败 0x'+key);
  const bytes=result.bytes instanceof Uint8Array?result.bytes:new Uint8Array(result.bytes);if(hasData(bytes)||e.trace_heap_base()>=198000000)throw Error('代码模块内存布局不安全');
  const mod=await WebAssembly.compile(bytes),env={...e,fmaf:e.trace_fmaf};for(const x of WebAssembly.Module.imports(mod))if(x.module!=='env'||!(x.name in env))throw Error('未实现代码模块依赖 '+x.name);
  const side=await WebAssembly.instantiate(mod,{env});cache.set(key,side);return side;
 }
 async function run(end,limit,resume=false){let code=resume?e.trace_resume(end,limit):e.trace_execute(end,limit);
  while(code===6){const pc=e.trace_fault_address()>>>0,side=cache.get((pc>>>0&0xfffff000).toString(16))||await getSide(pc);if(e.trace_begin_side())throw Error('原程序状态无法继续');const before=e.trace_steps(),bad=side.exports.side_run(ctx,end,limit);if(bad)throw Error('代码页不支持指令 0x'+pc.toString(16));if(replay&&e.trace_fault()===11)throw sample;if(e.trace_fault())throw Error(`原程序故障 ${e.trace_fault()} 地址 0x${e.trace_fault_address().toString(16)}`);if(e.trace_steps()===before)throw Error('代码模块没有执行指令');code=e.trace_resume(end,limit)}
  if(replay&&code===11)throw sample;
  if(code)throw Error(`原程序故障 ${code} 地址 0x${e.trace_fault_address().toString(16)}`)
 }
 function read32(addr){const x=e.trace_peek32(addr)>>>0;if(e.trace_fault())throw Error('读取了未知数据 0x'+e.trace_fault_address().toString(16));return x}
 function read8(addr){const x=e.trace_peek8(addr);if(e.trace_fault())throw Error('读取了未知数据 0x'+e.trace_fault_address().toString(16));return x}
 const floatView=new DataView(new ArrayBuffer(4));function f32(addr){const v=floatView;v.setUint32(0,read32(addr),true);return v.getFloat32(0,true)}
 const ai=read32(actor+0x1428),manager=metadata.managerEnabled?read32(0x1850710):0,playerManager=metadata.hideHunterDuringHitManager?read32(0x187ea38):0,playerSystem=metadata.hidePlayerSystemDuringHitManager?read32(0x187e348):0;if(metadata.managerEnabled&&!manager)throw Error('原攻击管理器未构造');if(metadata.hideHunterDuringHitManager&&(!playerManager||read32(playerManager+0x1c)!==hunter))throw Error('猎人槽不符合初始环境');if(metadata.hidePlayerSystemDuringHitManager&&(!metadata.hideHunterDuringHitManager||!playerSystem||read32(playerSystem+0x1c)!==hunter))throw Error('原玩家系统猎人槽不符合初始环境');
 function snapshot(){const state={monster_position:[f32(actor+0x40),f32(actor+0x44),f32(actor+0x48)],hunter_position:[f32(hunter+0x40),f32(hunter+0x44),f32(hunter+0x48)],distance:f32(ai+0x2e8),masks:[read8(ai+0x24c),read8(ai+0x24d)],meters_29c:Array.from({length:4},(_,i)=>read32(ai+0x29c+4*i)|0),state:read8(ai+0x2c0),group:read8(actor+0x72fc),script:'0x'+((read32(actor+0x72f8)-base)>>>0).toString(16),angle:read32(ai+0x54),desired_angle:read32(ai+0x200),action:Array.from({length:5},(_,i)=>read8(actor+0x73e0+i)),motion_index:read8(actor+0x4b4)+(read8(actor+0x4b5)<<8),motion_frame:f32(actor+0x4fc)};if(metadata.managerEnabled)state.hit_slots=Array.from({length:2},(_,i)=>({active:read8(ai+0x998+i*0xb8+5),window:[f32(ai+0x998+i*0xb8+0x5c),f32(ai+0x998+i*0xb8+0x60)]}));return state}
 const dirty=new Set();
 let lightweight=false,lastPath=[],listening=false,lastDecision=null,replay=false;
 function collect(){
  for(const addr of new Uint32Array(memory.buffer,e.trace_write_pages(),e.trace_write_page_count()))dirty.add(key(addr));
 }
 function decisionBefore(now=false){
  const count=e.range_count();
  if(count>512)throw Error('本帧写入过多');
  const before=new Map();
  for(let i=0;!now&&i<count;i++){
   const ptr=e.range_pages()+i*4616;
   const addr=new DataView(memory.buffer).getUint32(ptr,true);
   before.set(key(addr),ptr+8);
  }
  const pages=new Uint8Array(dirty.size*4612),v=new DataView(pages.buffer);
  let at=0;
  for(const addr of dirty){
   const ptr=(!now&&before.get(addr)),data=ptr||e.trace_page(addr),mask=ptr?ptr+4096:e.trace_valid_page(addr);
   if(!data||!mask)throw Error('未映射的回放页');
   v.setUint32(at,addr,true);
   pages.set(memory.subarray(data,data+4096),at+4);
   pages.set(memory.subarray(mask,mask+512),at+4100);at+=4612;
  }
  return pages;
 }
 function request(){
  const r=e.range_request();
  return r?((r>>8)&255)+':'+(r&255):null;
 }
 function route(){
  const a=new Uint32Array(memory.buffer,e.range_path(),2048);
  return Array.from(a.slice(0,a[2047]),v=>(v-base).toString(16));
 }
 function loadDecision(d){
  if(!researchOnly||busy)throw Error('回放环境无效');
  replay=true;
  const v=new DataView(d.pages.buffer);
  for(let at=0;at<d.pages.length;at+=4612){
   const addr=v.getUint32(at,true);
   if(!e.trace_page(addr)||e.trace_poke8(addr,0))throw Error('回放页无效');
   memory.set(d.pages.subarray(at+4,at+4100),e.trace_page(addr));
   memory.set(d.pages.subarray(at+4100,at+4612),e.trace_valid_page(addr));
  }
  e.trace_clear_writes();previous=d.previous;tick=d.tick-1;failed=null;
 }
 let held=false,rollPtr;
 function releaseRoll(){
  if(held){held=false;if(e.range_restore())throw Error('抽签现场恢复失败')}
 }
 async function sample(d,pos,skip=0,roll=null,batch=false){
  if(!researchOnly||!replay)throw Error('回放未初始化');
  if(!batch)releaseRoll();
  const resume=held&&e.forecast_rewind();
  if(!resume){
   releaseRoll();e.range_begin(roll===null?2:3);
   if(batch)e.forecast_arm();
  }
  let complete=false;
  if(roll!==null){const draws=new Uint32Array(memory.buffer,resume?rollPtr:(rollPtr=e.forecast_roll(999)),8);draws.fill(999);draws.set(Array.isArray(roll)?roll:[roll])}
  try{
   if(skip){
    const rng=read32(0x18858a8)+0x20;
    let [a,b,c,h]=[0,4,8,12].map(off=>read32(rng+off));
    // 0x7c9234..0x7c9264, advance the original four-word stream.
    for(let n=0;n<skip;n++){let x=a^(a<<15);[a,b,c,h]=[b,c,h,x^(x>>>4)^h^(h>>>21)]}
    ;[a,b,c,h].forEach((val,i)=>{if(e.trace_poke32(rng+i*4,val))throw Error('随机状态不可写')});
   }
   try{if(resume)await run(metadata.endPc,500000,true);else await advance(pos,d.damage)}catch(err){if(err!==sample)throw err}
   complete=batch&&!!request();
   if(!batch)lastPath=route();
   if(roll!==null){
    const log=new Uint32Array(memory.buffer,e.forecast_log(),8194);
    const raw=new Uint32Array(memory.buffer,e.range_path(),2048);
    if(log[0]>2048||raw[2047]>=2047)throw Error('条件过多');
    const tests=Array.from({length:log[0]},(_,i)=>Array.from(log.slice(1+4*i,5+4*i)));
    return {key:request(),tests,path:Array.from(raw.subarray(0,raw[2047]),x=>(x-base)>>>0),origin:[0,4,8].map(i=>f32(ai+0x40+i)),target:[0,4,8].map(i=>f32(ai+0x1d0+i)),angle:read32(ai+0x54)&65535};
   }
   return request();
  }finally{
   previous=d.previous;tick=d.tick-1;failed=null;
   held=complete;if(!held&&e.range_restore())throw Error('回放恢复失败');
  }
 }
 async function advance(position,damage=false,actionRequest,suppressThinking=false){
  if(failed)throw failed;if(busy)throw Error('上一次更新尚未完成');busy=true;const begin=performance.now();
  const watch=!replay&&listening&&previous,prior=watch&&!lightweight?{previous,damage,down:posture()[1]===0x40,frame:snapshot(),enraged:combatState().enraged}:null;
  if(!replay&&e.range_begin){collect();e.trace_clear_writes();e.range_begin(watch?(lightweight?4:1):0);lastDecision=null}
  try{
   if(metadata.frameStepFixture!==undefined){if(metadata.frameStepFixture!==2)throw Error('未知帧步长');const system=read32(read32(0x1831cb0));if(!system||e.trace_poke32(system+0x68,0x40000000)||e.trace_poke32(actor+0x1c,0x40000000))throw Error('帧步长写入失败')}
   async function nativeCall(entry,arg,second=0,third, fourth){
    const v=new DataView(e.memory.buffer,scratch,336),regs=previous?previous.r.slice():start.r.slice();
    if(previous||entry!==start.r[15]||arg!==actor){regs[0]=arg;regs[1]=second;regs[13]=start.r[13];regs[14]=start.r[14];regs[15]=entry}
    if(third!==undefined)regs[2]=third;
    if(fourth!==undefined)regs[3]=fourth;
    const flags=previous?previous.cpsr:start.cpsr,fpscr=previous?previous.fpscr:start.fpscr,d=previous?previous.d:start.d.map(BigInt),ro=previous?previous.tlsro:start.tpidruro,rw=previous?previous.tlsrw:start.tpidrurw;
    regs.forEach((x,i)=>v.setUint32(i*4,x,true));v.setUint32(64,flags,true);v.setUint32(68,fpscr,true);d.forEach((x,i)=>v.setBigUint64(72+i*8,x,true));v.setUint32(328,ro,true);v.setUint32(332,rw,true);
    await run(metadata.endPc,500000);const c=new DataView(e.memory.buffer,ctx,368),r=Array.from({length:16},(_,i)=>c.getUint32(i*4,true)),ds=Array.from({length:32},(_,i)=>c.getBigUint64(96+i*8,true));
    const flag=([31,30,29,28,27].reduce((n,bit,i)=>n|((c.getUint32(64+4*i,true)&1)<<bit),0)|((c.getUint32(84,true)&15)<<16))>>>0;
    previous={r,d:ds,cpsr:((start.cpsr&~0xf80f0000)|(flag&0xf80f0000))>>>0,fpscr:c.getUint32(92,true),tlsro:c.getUint32(356,true),tlsrw:c.getUint32(360,true)};
   }
   let groundHit=null;
   if(position!==undefined){
    if(!Array.isArray(position)||position.length!==3||position.some(x=>!Number.isFinite(x)||Math.abs(x)>100000))throw Error('猎人坐标无效');
    const bits=new DataView(new ArrayBuffer(8));
    const writeFloat=(address,value)=>{bits.setFloat32(0,value,true);if(e.trace_poke32(address,bits.getUint32(0,true)))throw Error('猎人坐标写入失败')};
    for(let i=0;i<3;i++)writeFloat(hunter+0x40+4*i,position[i]);
    if(metadata.snapshotTag?.endsWith('_terrain')){
     const sp=start.r[13],saved=Array.from({length:5},(_,i)=>read32(sp+4*i)),savedOut=read32(sp+0x100),savedCpu=previous;
     try{
      for(const [offset,value] of [[0,read8(hunter+0x1054)],[4,sp+0x100],[8,0],[12,0],[16,0],[0x100,0]])if(e.trace_poke32(sp+offset,value))throw Error('地形查询参数写入失败');
      await nativeCall(0x180f50,read32(read32(0x183224c)),actor,hunter+0x40,hunter+0x40);
      groundHit=read8(sp+0x100)!==0;
      if(groundHit){bits.setBigUint64(0,previous.d[0],true);const y=bits.getFloat32(0,true);if(!Number.isFinite(y))throw Error('地形高度无效');writeFloat(hunter+0x44,y)}
     }finally{
      for(let i=0;i<5;i++)if(e.trace_poke32(sp+4*i,saved[i]))throw Error('地形查询栈恢复失败');
      if(e.trace_poke32(sp+0x100,savedOut))throw Error('地形查询结果区恢复失败');previous=savedCpu;
     }
    }
   }
   async function maskedCall(entry,arg){
    if(!metadata.hideHunterDuringHitManager)return nativeCall(entry,arg);
    if(read32(playerManager+0x1c)!==hunter)throw Error('猎人槽意外变化');
    if(playerSystem&&read32(playerSystem+0x1c)!==hunter)throw Error('原玩家系统猎人槽意外变化');
    if(e.trace_poke32(playerManager+0x1c,0))throw Error('无法隔离猎人碰撞');
    if(playerSystem&&e.trace_poke32(playerSystem+0x1c,0))throw Error('无法隔离玩家系统中的猎人');
    try{return await nativeCall(entry,arg)}finally{if(e.trace_poke32(playerManager+0x1c,hunter))throw Error('无法恢复猎人槽');if(playerSystem&&e.trace_poke32(playerSystem+0x1c,hunter))throw Error('无法恢复玩家系统中的猎人')}
   }
   if(actionRequest&& !Array.isArray(actionRequest) && Number.isInteger(actionRequest.scriptOffset)){
    if(!researchOnly||!previous||actionRequest.scriptOffset<0||actionRequest.scriptOffset>=0x10000||read8(base+actionRequest.scriptOffset)!==0)throw Error('无效的 EMC 动作请求入口');
    if(e.trace_poke32(actor+0x72f8,base+actionRequest.scriptOffset)||e.trace_poke8(actor+0x72fc,12)||e.trace_poke8(actor+0x72fd,0)||e.trace_poke8(actor+0x72f0,1))throw Error('脚本研究入口设置失败');actionRequest=undefined;
   }
   if(actionRequest!==undefined){
    if(!researchOnly||!previous||!Array.isArray(actionRequest)||actionRequest.length!==2||actionRequest.some(x=>!Number.isInteger(x)||x<0||x>255))throw Error('动作请求无效');
    // Original action setter; triggering it is an explicit laboratory input.
    await nativeCall(0x754b8,actor,actionRequest[0],actionRequest[1],0);
   }
   if(suppressThinking){if(!researchOnly||!previous)throw Error('动作图鉴环境无效');await nativeCall(0x82468,actor,0)}
   if(damage){
    if(!metadata.battleFrame||!previous)throw Error('战斗尚未开始');
    const maxHp=read32(ai+0x374),hp=read32(ai+0x370);
    if(!hp||!maxHp||maxHp>3276700)throw Error('怪物体力状态无法处理伤害');
    const amount=Math.max(1,Math.floor(maxHp/100));
    // Part 1 is a research candidate; its head mapping is not yet verified.
    await nativeCall(0x9d63c,actor,1,amount,0);
    const stack=start.r[13],saved=read32(stack);
    if(e.trace_poke32(stack,0))throw Error('仇恨参数写入失败');
    try{await nativeCall(0x9dc84,actor,0,0,amount)}finally{if(e.trace_poke32(stack,saved))throw Error('仇恨参数恢复失败')}
   }
   const managerCall=entry=>maskedCall(entry,manager),battle=metadata.battleFrame?read32(0x18858a8):0;
   if(metadata.battleFrame&&(!battle||!metadata.managerEnabled||!metadata.phase2cBefore28||metadata.hitWrapper||metadata.monsterManagerPost))throw Error('战斗帧配置冲突');
   if(!e.range_begin)e.trace_clear_writes();if(researchOnly&&e.trace_vm_clear)e.trace_vm_clear();if(metadata.managerEnabled&&previous){if(battle)await nativeCall(0x3f7414,battle);else await managerCall(0x16a664)}
   if(experimentalUnitManager){
    if(metadata.actorPhase28!==0xc9e7c||metadata.actorPhase2c!==0xae2ac||experimentalMaterials)throw Error('单位管理器阶段配置冲突');
    const unit=read32(0x211ff48),group=4;if(!unit||read32(unit+0x28+group*24)!==actor)throw Error('怪物单位组不匹配');
    await nativeCall(0xc044c4,unit,group);
    if(metadata.phase2cBefore28){await nativeCall(0xc04848,unit,group);if(battle)await nativeCall(0x3f7480,battle);await nativeCall(0xc04728,unit,group)}else{await nativeCall(0xc04728,unit,group);await nativeCall(0xc04848,unit,group)}
   }else{
    await nativeCall(start.r[15],actor);
    if(metadata.actorPhase2c&&metadata.phase2cBefore28){if(metadata.actorPhase2c!==0xae2ac||!metadata.actorPhase28)throw Error('怪物阶段配置冲突');await nativeCall(metadata.actorPhase2c,actor)}
    if(battle)await nativeCall(0x3f7480,battle);
    if(metadata.actorPhase28){if(metadata.actorPhase28!==0xc9e7c||experimentalMaterials)throw Error('怪物阶段配置冲突');await nativeCall(metadata.actorPhase28,actor)}
    if(metadata.actorPhase2c&&!metadata.phase2cBefore28){if(metadata.actorPhase2c!==0xae2ac||!metadata.actorPhase28)throw Error('怪物阶段配置冲突');await nativeCall(metadata.actorPhase2c,actor)}
   }
   if(experimentalMonsterBones){await nativeCall(0x94b25c,actor);await nativeCall(0x94b288,actor)}
   if(experimentalMaterials)await nativeCall(0x88c494,actor);
   if(metadata.monsterManagerPost){const m=read32(0x184afe0);if(!m||read32(read32(m)+0x54)!==0x5b024)throw Error('怪物管理器后处理不可用');await nativeCall(0x5b024,m)}
   if(battle)await maskedCall(0x3f74b4,battle);else if(metadata.managerEnabled){if(metadata.hitWrapper)await managerCall(0x16a6ac);else{await managerCall(0x16a740);await managerCall(0x16acf0)}}
   tick++;
   if(watch&&request()&&lightweight){
    lastDecision={tick,request:request(),pos:[f32(hunter+0x40),f32(hunter+0x44),f32(hunter+0x48)]};
   }else if(watch&&request()){
    collect();
    try{lastDecision={...prior,tick,request:request(),path:route(),pos:snapshot().hunter_position,pages:decisionBefore()}}
    catch(err){lastDecision={error:String(err)}}
   }
   return {status:'ready',tick,frame:snapshot(),groundHit,tick_seconds:(performance.now()-begin)/1000,boundary:'original update in a constructed fixture; unverified states fail closed'};
  }catch(ex){failed=ex;throw ex}finally{busy=false}
 }
 function boneMatrices(){const count=read32(actor+0x490),ptr=read32(actor+0x494);if(count>256||!ptr)throw Error('怪物骨骼数组不可用');return Array.from({length:count},(_,i)=>Array.from({length:16},(_,j)=>f32(ptr+i*0xa0+0x40+j*4)))}
 function modelScale(){return [f32(actor+0x60),f32(actor+0x64),f32(actor+0x68)]}
 function materialState(){const tail=read32(actor+0xcb84);if(!tail)throw Error('尾部材质对象不可用');return {state:read32(actor+0xcaf8),threshold:f32(actor+0xcafc),tailClip:read32(tail+0x50),tailProgress:f32(tail+0x54)}}
 function combatState(){return {hp:read32(ai+0x370),maxHp:read32(ai+0x374),enraged:read8(ai+0x518)===1,rageTimer:f32(ai+0x514)}}
 function selectFixtureVariant(data,next){
  if(tick!==metadata.startTick-1||busy||previous)throw Error('随机状态只能在开始前选择');
  if(data.startTick!==metadata.startTick||!data.variants.includes(next)||!data.variants.includes(variant))throw Error('随机状态样本不匹配');
  const changes=[];for(const patch of data.patches){const before=patch[variant],after=patch[next];if(typeof before!=='string'||typeof after!=='string'||before.length!==after.length||before.length%2)throw Error('随机状态样本格式错误');
   for(let i=0;i<before.length;i+=2){const addr=patch.address+i/2,old=parseInt(before.slice(i,i+2),16),value=parseInt(after.slice(i,i+2),16);if(!Number.isInteger(old)||!Number.isInteger(value)||read8(addr)!==old)throw Error('随机状态样本校验失败');changes.push([addr,value])}}
  for(const [addr,value] of changes)if(e.trace_poke8(addr,value))throw Error('随机状态写入失败');variant=next;
 }
 function setFlatSeed(seed){
  if(previous||busy||tick!==metadata.startTick-1||metadata.startTick!==2||!metadata.snapshotTag.endsWith('_flatfloor'))throw Error('只能在平地战斗开始前设置种子');
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('无效种子');
  const rng=read32(0x18858a8)+0x20,elapsed=read32(read32(0x1831cb0))+0x20;
  function bytes(n){
   const {words,secondary,action}=flatSeedState(n),out=[];
   function put(addr,x,size){for(let i=0;i<size;i++)out.push([addr+i,(x>>>(8*i))&255])}
   put(elapsed,n,4);words.forEach((x,i)=>put(rng+4*i,x,4));
   put(actor+0x73e8,action,2);put(actor+0x73ee,action,2);put(actor+0x7414,secondary,2);
   return out;
  }
  for(const [a,x] of bytes(Number(variant.slice(4))))if(read8(a)!==x)throw Error('开局随机状态与快照不符');
  for(const [a,x] of bytes(seed))if(e.trace_poke8(a,x))throw Error('写入开局种子失败');
  variant='seed'+seed;
 }
 function rngState(){const rng=read32(0x18858a8)+0x20;return Array.from({length:16},(_,i)=>read8(rng+i).toString(16).padStart(2,'0')).join('')}
 function researchSetHealth(hp){if(!researchOnly||tick!==metadata.startTick-1||busy||previous)throw Error('研究体力只能在独立测试启动前设置');const max=read32(ai+0x374);if(!Number.isInteger(hp)||hp<1||hp>max)throw Error('研究体力无效');if(e.trace_poke32(ai+0x370,hp))throw Error('研究体力写入失败')}
 function resetResearch(){if(!researchOnly||busy||!e.trace_reset)throw Error('无法重置动作图鉴环境');e.trace_reset();restoreSnapshot();previous=null;tick=metadata.startTick-1;failed=null;variant='seed0'}
 function researchRuntime(){if(!researchOnly)throw Error("仅研究用途");return {sizeMultiplier:f32(ai+0x1b0),modelScale:modelScale(),vmEntries:e.trace_vm_entries?e.trace_vm_entries():0,think:read32(actor+0x72f0),script:((read32(actor+0x72f8)-base)>>>0),group:read8(actor+0x72fc)}}
 function forecastSeed(){
  if(busy||!previous)return null;
  collect();return {previous,tick:tick+1,pages:decisionBefore(true),frame:snapshot(),enraged:combatState().enraged};
 }
 function startForecast(d){
  if(!researchOnly)throw Error('需要独立实例');
  resetResearch();dirty.clear();loadDecision(d);
  const pages=new Uint32Array(d.pages.buffer);for(let i=0;i<pages.length;i+=1153)dirty.add(pages[i]);
  replay=false;listening=true;lastDecision=null;
 }
 function posture(){return [read8(hunter+0x1052),read32(hunter+0x2506)&65535,read32(hunter+0x250a)&65535]}
 // 0x88068 rejects the fixture's type 2. Expose the local type 0 check.
 // 0x40:4 is one member of the 0x2f523c hit group, not a timed fall.
 function setDown(down){
  if(busy)return false;
  if(e.trace_poke8(hunter+0x1052,0))throw Error("猎人类型输入失败");
  for(const [off,val] of [[0x2506,down?64:1],[0x250a,down?4:0]]){
   if(e.trace_poke8(hunter+off,val)||e.trace_poke8(hunter+off+1,0))throw Error('猎人状态输入失败');
  }
  return true;
 }
 return {setFlatSeed,releaseRoll,posture,setDown,forecastSeed,startForecast,listenRange(on,light=false){lightweight=light;listening=on;lastDecision=null},takeDecision(){const d=lastDecision;lastDecision=null;return d},loadDecision,sample,get lastPath(){return lastPath},route,researchRuntime,resetResearch,advance,snapshot,boneMatrices,modelScale,materialState,combatState,selectFixtureVariant,rngState,researchSetHealth,missingMotion(){return e.trace_missing_motion?e.trace_missing_motion()>>>0:0xffffffff},get tick(){return tick},get cachedPages(){return cache.size},get variant(){return variant}};
}
