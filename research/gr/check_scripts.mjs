import fs from 'node:fs'
import vm from 'node:vm'
const root=process.env.SHOWHTML||'/root/showhtml'
let checked=0,probe=0
for(const {url} of JSON.parse(fs.readFileSync(root+'/ct/catalog.json')))for(const file of ['index.html','action/index.html']){
 const html=fs.readFileSync(root+url+file)
 const src=html.subarray(html.lastIndexOf('<script type="module">')).toString().split('<script type="module">').pop().split('</script>')[0]
 try{
  if(!src.includes('function localModule('))throw Error('No static module fallback')
  new vm.SourceTextModule(src)
  checked++
  if(src.includes("const probeButton="))probe++
 }catch(e){console.error(url,file,e.message);process.exitCode=1}
}
console.log({checked,probe})
