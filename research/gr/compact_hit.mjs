import fs from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {load} from './compact_loader.mjs'
const dir=process.env.SITE||'/root/showhtml/monster-lab'
const html=await fs.readFile(dir+'/jmr/index.html','utf8')
const config=JSON.parse(html.split('await compactLoad(')[1].split(').catch')[0])
global.fetch=async url=>new Response(await fs.readFile(dir+'/assets/'+url.pathname.split('/').at(-1)))
const a=await load(config)
const raw=k=>gunzipSync(Buffer.from(a[k],'base64'))
const {createEngine}=await import('data:text/javascript;base64,'+raw('engine').toString('base64'))
const sideProvider=async page=>{
 const stem='side_'+page.toString(16)
 if(!a[stem+'.json'])throw Error(stem)
 const info=JSON.parse(raw(stem+'.json'))
 return {bytes:raw(stem+'.wasm'),sourceSha256:info.sha256,validSha256:info.valid_sha256}
}
const e=await createEngine({metadata:JSON.parse(raw('metadata')),wasmBytes:raw('aiwasm'),snapshotGzip:a.snapshot,sideProvider,experimentalUnitManager:true})
e.setFlatSeed(1337);e.setDown(false);e.listenRange(true,true)
let pos=e.snapshot().monster_position
const ground=pos[1]
for(let i=0;i<810;i++){
 const {frame:f}=await e.advance(i%100===0?[pos[0],ground,pos[2]+850]:undefined,i===620?{part:6}:i>=200&&i<240&&i%5===0)
 pos=f.monster_position
 if(i===620){
  const b=e.partState()
  const result=[b.mask,b.parts[6].hp,...f.action.slice(0,2),e.materialState().state]
  console.log(result);assert.deepEqual(result,[64,1100,10,20,4])
 }
 e.takeDecision()
}
assert.equal(e.materialState().state,0)
console.log('810 updates complete')
