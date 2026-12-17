const base=new URL('./assets/',import.meta.url)
const hex=buf=>Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('')
async function digest(bytes){return hex(await crypto.subtle.digest('SHA-256',bytes))}
async function get(id){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid asset ID')
 const r=await fetch(new URL(id+'.bin',base))
 if(!r.ok)throw Error('HTTP '+r.status+' '+id)
 const bytes=new Uint8Array(await r.arrayBuffer())
 if(!(await digest(bytes)).startsWith(id))throw Error('Asset checksum '+id)
 return bytes
}
async function inflate(id){
 const raw=await get(id)
 return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
export async function json(id){return JSON.parse(new TextDecoder().decode(await inflate(id)))}
async function snapshot({index,hash,groups}){
 const [control,...pages]=await Promise.all([index,...groups].map(inflate))
 const v=new DataView(control.buffer),out=new Uint8Array(v.getUint32(0,true))
 let i=4,j=0
 function copy(n){out.set(control.subarray(i,i+n),j);i+=n;j+=n}
 copy(5)
 while(i<control.length){
  const t=control[i]
  if(t===69){copy(control.length-i);break}
  if(t===90){copy(9);continue}
  if(t!==68)throw Error('Invalid snapshot record')
  copy(5)
  const ref=v.getUint32(i,true),p=pages[ref>>>24],off=(ref&0xffffff)*4608;i+=4
  if(!p||off+4608>p.length)throw Error('Invalid snapshot reference')
  out.set(p.subarray(off,off+4608),j);j+=4608
 }
 if(j!==out.length||await digest(out)!==hash)throw Error('Snapshot checksum')
 return out
}
const b64=b=>b.toBase64?b.toBase64():btoa(Array.from({length:Math.ceil(b.length/16384)},(_,i)=>String.fromCharCode(...b.subarray(i*16384,(i+1)*16384))).join(''))
export async function load({snap,refs}){
 const {codes,table,clips,...files}=refs
 const assets={}
 const [full,blocks,index,extra]=await Promise.all([snapshot(snap),Promise.all(codes.map(json)),json(table),clips?json(clips):null,
  ...Object.entries(files).map(async([k,v])=>{assets[k]=b64(await get(v))})])
 const common=Object.assign({},...blocks)
 Object.assign(assets,extra)
 for(const [name,key] of Object.entries(index)){
  const [wasm,info]=common[key]
  assets[name+'.wasm']=wasm;assets[name+'.json']=info
 }
 assets.snapshot=full
 return assets
}
