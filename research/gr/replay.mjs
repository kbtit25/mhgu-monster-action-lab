import fs from 'node:fs';import {gunzipSync as uz,gzipSync as gz} from 'node:zlib'
const [m,N='510',seed='1337']=process.argv.slice(2),root='/root/showhtml/ct/',ex=m.startsWith('../'),html=fs.readFileSync(root+m+'/index.html','utf8'),assets=ex?JSON.parse(html.match(/const ASSETS=(.*?);<\/script>/)[1]):null,{chain,refs}=ex?{}:JSON.parse(html.match(/RESOURCE_MAP=(.*?);<\/script>/)[1]),file=f=>fs.readFileSync(root+'data/'+f),get=k=>uz(ex?Buffer.from(assets[k],"base64"):file(refs[k])),metadata=JSON.parse(get('metadata')),pages=ex?assets:{...JSON.parse(get('pages')),...JSON.parse(get('more'))}
let s=ex?Buffer.from(assets.snapshot,"base64"):uz(file(chain[0]))
for(const p of ex?[]:chain.slice(1)){
 const b=uz(file(p)),o=Buffer.alloc(b.readUInt32LE());let j=0
 for(let i=4;i<b.length;){const n=b.readUInt32LE(i),a=b.readUInt32LE(i+4);i+=8;b.copy(o,j,i,i+n);i+=n;j+=n;if(a){const at=a&0x7fffffff;(a>>>31?o:s).copy(o,j,at,at+4608);j+=4608}}
 s=o
}
const sideProvider=async page=>{const stem='side_'+page.toString(16),read=x=>uz(Buffer.from(pages[stem+x],'base64'));if(!pages[stem+'.wasm']){const r=await fetch('http://127.0.0.1:18105/page/'+metadata.startTick+(metadata.snapshotTag||'')+'/'+page.toString(16));if(!r.ok)throw Error(stem+' HTTP '+r.status);return {bytes:await r.arrayBuffer(),sourceSha256:r.headers.get('X-Source-SHA256'),validSha256:r.headers.get('X-Valid-SHA256')}}const info=JSON.parse(read('.json'));return {bytes:read('.wasm'),sourceSha256:info.sha256,validSha256:info.valid_sha256}}
let src=get('engine').toString()
if(process.env.PATCH)src=src.replace('if(loaded!==',fs.readFileSync('stack.js','utf8')+'\n if(loaded!==')
if(process.env.HYPER)src=src.replace('function combatState()',fs.readFileSync('aura.js','utf8')+' function combatState()').replace('return {setFlatSeed,','return {hyperParts,setFlatSeed,')
const {createEngine}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
console.log(s.subarray(0,8));const args={metadata,wasmBytes:get('aiwasm'),snapshotGzip:new Uint8Array(s),sideProvider,experimentalUnitManager:true},e=await createEngine(args),w=await createEngine({...args,researchOnly:true})
const emc=Buffer.from(html.match(/emc:Uint8Array.from\(atob\('(.*?)'/)[1],'base64')
let txt=process.env.LOCAL?fs.readFileSync(process.env.DEBUG?'debugforecast.mjs':'forecast.mjs','utf8'):JSON.parse(html.match(/("\/\/ Ground partition.*")\);/)[1])
let seen=new Set();txt=txt.replace('const o=check.origin',"console.log('check',JSON.stringify([check.angle,check.origin,d.pos,check.target]));const o=check.origin")
const log=(n,q,t,box,draws)=>{let path=q.path.map(x=>emc[x].toString(16)).join('.');if(seen.has(path))return;seen.add(path);console.log('bad',JSON.stringify({n,path,tests:q.tests,t,box,draws,key:q.key,origin:q.origin,target:q.target,angle:q.angle,pc:q.path}))}
const partition=Function('emc','log',txt.split('let pending=')[0].replaceAll('bad=true;break','log(1,q,t,box,draws);bad=true;break')+';return partition')(emc,log)
if(process.env.HYPER){const mesh=JSON.parse(get('mesh'));console.log('hyper',JSON.stringify(e.hyperParts().map(p=>({...p,joints:p.joints.filter(j=>mesh.bones[mesh.remapTable[j]]?.boneId===j)}))))}
e.listenRange(true);e.setFlatSeed(+seed);e.setDown(false)
let pos=e.snapshot().monster_position,count=0
for(let i=0;i<+N;i++){
 const f=(await e.advance(i%100===0?[pos[0],html.includes("offsets=[initial.monster_position[0],0,")?0:pos[1],pos[2]+850]:undefined,i>=350&&i<390&&i%5===0)).frame
 pos=f.monster_position;const d=e.takeDecision()
 if(d){count++;console.log('decision',i,d.request);if(count===1||count===4||process.env.ALL)try{w.loadDecision(d);let map;await partition(w,d,0,t=>{if(t.done)map=t},()=>false);if(map.cells.some(c=>!c.pool)){let r;await partition(w,d,0,t=>r=t,()=>false,d.pos);console.log('POINT',i,JSON.stringify(r.pool));if(!r.pool?.some(([k])=>k===d.request)||Math.abs(r.pool.reduce((a,t)=>a+t[1],0)-100)>1e-5)throw Error('point mismatch')}console.log('partition',i,map.cells.length,map.cells.filter(c=>c.pool).length)}catch(err){console.log('ERR',String(err))}}
}
console.log('done',count)
