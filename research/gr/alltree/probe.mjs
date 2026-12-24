import fs from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {load} from '../compact_loader.mjs'
const slug=process.argv[2]+'/action'
const dir=process.env.SITE||'/root/showhtml/monster-lab'
const html=await fs.readFile(dir+'/'+slug+'/index.html','utf8')
const config=JSON.parse(html.split('await compactLoad(')[1].split(').catch')[0])
global.fetch=async url=>new Response(await fs.readFile(dir+'/assets/'+url.pathname.split('/').at(-1)))
const a=await load(config)
const raw=k=>gunzipSync(Buffer.from(a[k],'base64'))
let engine=raw('engine').toString()
const {createEngine}=await import('data:text/javascript;base64,'+Buffer.from(engine).toString('base64'))
const sideProvider=async page=>{
 const stem='side_'+page.toString(16)
 if(!a[stem+'.json']){
 throw Error(stem)

 }
 const info=JSON.parse(raw(stem+'.json'))
 return {bytes:raw(stem+'.wasm'),sourceSha256:info.sha256,validSha256:info.valid_sha256}
}
const e=await createEngine({metadata:JSON.parse(raw('metadata')),wasmBytes:raw('aiwasm'),snapshotGzip:a.snapshot,sideProvider,experimentalUnitManager:true,researchOnly:true})
const cat=JSON.parse(gunzipSync(await fs.readFile(dir+'/assets/'+html.split("await getCatalog('")[1].split("'")[0]+'.bin')))
const seen=new Set()
const priority=t=>seen.has(t.request)?1:(seen.add(t.request),0)
const done=new Set(process.argv[3]?(await fs.readFile(process.argv[3],"utf8")).trim().split("\n").filter(Boolean).map(l=>JSON.parse(l).id):[])
const cases=cat.map(t=>[priority(t),t]).sort((a,b)=>a[0]-b[0])
for(const [,t] of cases){
if(t.boundary||done.has(t.id)) continue
try{
e.resetResearch();let [x,y,z]=e.snapshot().monster_position;await e.advance([x,y,z+800])
let r=await e.advance(undefined,false,{scriptOffset:t.offset}),lmt=[],stages=[],last=t.request,count=0
for(;count<900;count++){
 const q=e.researchRuntime()
 if(count&&q.vmEntries&&(q.script<t.start||q.script>=t.end))break
 const f=r.frame,k=f.action.slice(0,2).join(':')
 if(k!==last){last=k;stages.push(k)}
 if(f.motion_index!==lmt.at(-1))lmt.push(f.motion_index)
 r=await e.advance()
}
console.log(JSON.stringify({id:t.id,request:t.request,stages,lmt,frames:count,boundary:count<900?'left-script':'limit',chain:'chain:'+ [t.request,...stages].join('>')}))
}catch(err){console.log(JSON.stringify({id:t.id,error:String(err)}))}
}
