import fs from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {load} from './compact_loader.mjs'
const dir=process.env.OUT||'/tmp/lab-static'
const read=async path=>JSON.parse(await fs.readFile(dir+'/'+path,'utf8'))
const snaps=await read('snapshots.json'),refs=await read('chunks.json')
global.fetch=async url=>new Response(await fs.readFile(dir+'/assets/'+fileURLToPath(url).split('/').at(-1)))
let total=0
for(const [path,snap] of Object.entries(snaps)){
 const a=await load({snap,refs:refs[path.slice(1)+'index.html']})
 if(!a.aiwasm||!a.engine||!a.snapshot||!a.texture)throw Error(path)
 total+=a.snapshot.length
 console.log(path,total)
}
