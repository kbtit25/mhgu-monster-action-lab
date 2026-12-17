import fs from 'node:fs';import {gunzipSync as uz,gzipSync as gz} from 'node:zlib'
const [m,N='510',seed='1337']=process.argv.slice(2),root=(process.env.SHOWHTML||'/root/showhtml')+'/ct/',ex=m.startsWith('../'),html=fs.readFileSync(process.env.BATTLE_HTML||root+m+'/index.html','utf8'),assets=ex?JSON.parse(html.match(/const ASSETS=(.*?);<\/script>/)[1]):null,{chain,refs}=ex?{}:JSON.parse(html.match(/RESOURCE_MAP=(.*?);<\/script>/)[1]),file=f=>fs.readFileSync(root+'data/'+f),get=k=>uz(ex?Buffer.from(assets[k],"base64"):file(refs[k])),metadata=JSON.parse(get('metadata')),pages=ex?assets:{...JSON.parse(get('pages')),...JSON.parse(get('more'))}
let s=ex?Buffer.from(assets.snapshot,"base64"):uz(file(chain[0]))
for(const p of ex?[]:chain.slice(1)){
 const b=uz(file(p)),o=Buffer.alloc(b.readUInt32LE());let j=0
 for(let i=4;i<b.length;){const n=b.readUInt32LE(i),a=b.readUInt32LE(i+4);i+=8;b.copy(o,j,i,i+n);i+=n;j+=n;if(a){const at=a&0x7fffffff;(a>>>31?o:s).copy(o,j,at,at+4608);j+=4608}}
 s=o
}
const localModule=process.env.STATIC_ONLY?new Function('metadata','fetch',fs.readFileSync(new URL('./static_provider.js',import.meta.url),'utf8')+';return localModule')(metadata,async url=>{
 const path=new URL(url).pathname
 if(!/^\/ct\/modules\/(pages\.json|[a-f0-9]{64}\.bin)$/.test(path))throw Error(path)
 return new Response(fs.readFileSync(root+'modules/'+path.split('/').pop()))
}):null
const sideProvider=async page=>{const stem='side_'+page.toString(16),read=x=>uz(Buffer.from(pages[stem+x],'base64'));if(!pages[stem+'.wasm']){trace.pages.push(page.toString(16));if(localModule){
 const mod=await localModule(page,'http://localhost/')
 if(!mod)throw Error('No local module '+stem)
 return mod
}const r=await fetch('http://127.0.0.1:18105/page/'+metadata.startTick+(metadata.snapshotTag||'')+'/'+page.toString(16));if(!r.ok)throw Error(stem+' HTTP '+r.status);return {bytes:await r.arrayBuffer(),sourceSha256:r.headers.get('X-Source-SHA256'),validSha256:r.headers.get('X-Valid-SHA256')}}const info=JSON.parse(read('.json'));return {bytes:read('.wasm'),sourceSha256:info.sha256,validSha256:info.valid_sha256}}
let src=get('engine').toString()
if(process.env.PART_DIR)src=uz(fs.readFileSync(process.env.PART_DIR+'/'+(ex?m.slice(3):'ct-'+m)+'.gz')).toString()
if(process.env.STACK_BYTE){
 const code=fs.readFileSync(new URL('./collision_stack.js',import.meta.url),'utf8').replace('page+j,0','page+j,'+Number(process.env.STACK_BYTE))
 src=src.replace('if(loaded!==',code+'if(loaded!==')
}
const trace={m,seed:+seed,ticks:0,pages:[],actions:{},decisions:0,longest:0,offFloor:0}
try{
 const {createEngine}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
 const e=await createEngine({metadata,wasmBytes:get('aiwasm'),snapshotGzip:new Uint8Array(s),sideProvider,researchOnly:!!process.env.SCAN_AT,experimentalUnitManager:true})
 e.setFlatSeed(+seed);e.setDown(false);e.listenRange(true,true)
 let pos=e.snapshot().monster_position,ground=html.includes('offsets=[initial.monster_position[0],0,')?0:pos[1],last='',n=0,air=0
 if(process.env.SCAN_AT){
  const {scan}=await import('./reaction_scan.mjs')
  await scan(e,+seed,ground,Number(process.env.SCAN_AT),trace)
 }else{
 const heatTest=process.env.HEAT_SLOT!==undefined
 const slots=process.env.HIT_PARTS||heatTest?e.partState().parts.filter(x=>x.hp>0):null
 if(slots&&process.env.ONLY_SLOT)slots.splice(0,slots.length,...slots.filter(p=>p.id===+process.env.ONLY_SLOT))
 if(slots){trace.slots=slots.map(x=>x.id);trace.hits=[]}
 for(let i=0;i<+N;i++){
  if(heatTest&&[619,620,780].includes(i))console.log(i,e.materialState(),e.combatState().enraged,trace.last)
  const slot=heatTest?(i===620&&+process.env.HEAT_SLOT>=0?{id:+process.env.HEAT_SLOT}:null):slots&&i%4===2?slots[(i-2)/4]:null
  const before=slot&&e.partState()
  const {frame:f}=await e.advance(i%100===0?[pos[0],ground,pos[2]+850]:undefined,slot?{part:slot.id}:heatTest?i>=200&&i<240&&i%5===0:i>=350&&i<390&&i%5===0)
  if(slot){const state=e.partState();trace.hits.push([slot.id,before.parts[slot.id].hp,state.parts[slot.id].hp,state.mask,state.reaction])}
  pos=f.monster_position
  if(!pos.every(Number.isFinite))throw Error('nonfinite position')
  const a=f.action.slice(0,2).join(':')
  if(a!==last){n=0;trace.actions[a]=(trace.actions[a]||0)+1;last=a}
  trace.last=a;trace.ticks++;trace.longest=Math.max(trace.longest,++n)
  air=Math.abs(pos[1]-ground)>1?air+1:0;trace.offFloor=Math.max(trace.offFloor,air)
  if(e.takeDecision())trace.decisions++
 }
 }
}catch(e){trace.error=String(e).slice(0,220)}
console.log(JSON.stringify(trace))
