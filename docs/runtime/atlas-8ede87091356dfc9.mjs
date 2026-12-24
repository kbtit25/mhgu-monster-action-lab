export async function boot(ASSETS,CATALOGUE,families,variants){
const $=id=>document.getElementById(id),status=$('status'),error=$('error'),list=$('actions'),search=$('search'),alias=$('alias'),note=$('note');
const aliasKey="ct_kl_action_aliases_v1";
 // This slug was historically shared with a Deviant. Preserve the original key.
 try{
  if(localStorage.getItem(aliasKey)===null){
   const prior=localStorage.getItem('kl_action_aliases_v1');
   if(prior)localStorage.setItem(aliasKey,prior);
  }
 }catch{}
 const legacyAliasKey="kl_action_aliases_v1",defaultAliases={};

const chainKey=seq=>'chain:'+seq.filter((x,i)=>!i||seq[i-1]!==x).join('>');
const chainText=id=>id.slice(6).split('>').join(' → ');
function normalize(raw){
 const out={};
 if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
  for(const [k,v] of Object.entries(raw)){
   if(typeof v!=='string'||v.length>100)continue;
   const id=siteMap[k]||k;
   if(/^(?:\d{1,3}:\d{1,3}|chain:\d{1,3}:\d{1,3}(?:>\d{1,3}:\d{1,3})*)$/.test(id)&&(!siteMap[k]||!(id in raw)))
    out[id]=aliasKey==='mhgu_action_aliases_v1'&&['7:101','7:239','chain:7:101>7:81>7:91','chain:7:239>7:235'].includes(id)&&v==='突进二连咬'?'二连咬':v;
  }
 }
 return out;
}
function stored(){
 const data=JSON.parse(localStorage.getItem(aliasKey)||'{}');
 if(!data||Array.isArray(data)||typeof data!=='object')throw Error('别名存储格式异常');
 return data;
}
const staticLmt=families;
const stepsOf=id=>id.slice(6).split('>');
const stepName=(raw,k)=>(raw[k]??raw['chain:'+k]??'').trim();
function joinSteps(id,raw){
 const seq=stepsOf(id);
 if(seq.length>1&&raw[id]?.trim())return raw[id];
 if(!seq.some(k=>stepName(raw,k)))return '';
 const sep=['ja','en'].includes(document.documentElement.lang)?' → ':'接';
 return seq.map(k=>stepName(raw,k)||k).join(sep)
}
const peers=new Map();
function sharedNames(){
 let saved={};try{saved=normalize(stored())}catch{}
 const direct={...defaultAliases,...saved}, signatures=new Map();
 for(const [id,seq] of Object.entries(staticLmt))signatures.set(id,new Set(seq));
 try{for(const [key,r] of Object.entries(JSON.parse(localStorage.getItem(aliasKey+'_clips_v1')||'{}'))){
  const req=siteMap[key];if(!req||r.boundary!=='left-script'||!Array.isArray(r.stages))continue;
  const id=chainKey([req,...r.stages]),ids=variants[req]??=[];
  if(!ids.includes(id))ids.push(id);
  if(!signatures.has(id))signatures.set(id,new Set());
  signatures.get(id).add(r.frames>1&&r.lmt?.length&&r.lmt.every(n=>Number.isInteger(n)&&n>=0&&n<65535)?r.lmt.join(','):'');
 }}catch{}
 for(const id of signatures.keys()){
  const req=stepsOf(id)[0],ids=variants[req]??=[];
  if(!ids.includes(id))ids.push(id)
 }
 const sets=new Map();peers.clear();
 for(const [id,sig] of signatures){
  if(sig.size!==1||sig.has(''))continue;
  const key=[...sig][0];if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(id)
 }
 for(const ids of sets.values())if(ids.length>1)for(const id of ids)peers.set(id,ids);
 for(const id of Object.keys(defaultAliases)){
  if(id.startsWith('chain:')&&!(id in saved)&&stepsOf(id).some(k=>k in saved))delete direct[id]
 }
 const result={...direct};
 for(const [req,seqs] of Object.entries(variants)){
  result[req]=stepName(direct,req);
  for(const id of seqs)for(const k of stepsOf(id))result[k]=stepName(direct,k)
 }
 function inherit(singles){
  for(const ids of sets.values()){
   if(ids.length<2)continue;
   const names=new Set(ids.filter(id=>result[id]&&!stepsOf(id).some(k=>result[id].includes(k))).map(id=>result[id]));
   if(names.size!==1)continue;
   for(const id of ids)if((!result[id]||stepsOf(id).some(k=>result[id].includes(k)))&&(!singles||stepsOf(id).length===1)){
    result[id]=[...names][0];
    if(stepsOf(id).length===1)result[id.slice(6)]=result[id]
   }
  }
 }
 for(const ids of Object.values(variants))for(const id of ids)if(stepsOf(id).length===1)result[id]=stepName(result,id);
 inherit(true);
 for(const ids of Object.values(variants))for(const id of ids)result[id]=joinSteps(id,result);
 inherit(false);
 return result
}
const siteMap=Object.fromEntries(CATALOGUE.map(r=>[r.id,r.request]));
$('fold').onclick=()=>{const v=$('panel').classList.toggle('collapsed');$('fold').textContent=v?'展开面板':'收起面板'};
let refreshPlayback=()=>{};
const clipKey=aliasKey+'_clips_v1';
function learned(){try{return JSON.parse(localStorage.getItem(clipKey)||'{}')||{}}catch{return {}}}
function record(r,data){
 Object.assign(r,data);
 r.chain=chainKey([r.request,...r.stages]);
 const ids=variants[r.request]??=[];
 if(!ids.includes(r.chain))ids.push(r.chain);
}
const known=learned();
for(const r of CATALOGUE)if(!r.boundary&&known[r.id]?.boundary==='left-script')record(r,known[r.id]);
function promote(r,frames){
 const lmt=frames.map(f=>f.motion).filter((x,i,a)=>i===0||x!==a[i-1]);
 const data={lmt,frames:r.frames,boundary:r.boundary,stages:r.stages};
 try{localStorage.setItem(clipKey,JSON.stringify({...learned(),[r.id]:data}))}catch{}
 const old=groups.get(r.chain),i=old.indexOf(r);
 if(i>=0)old.splice(i,1);
 if(!old.length)groups.delete(r.chain);
 record(r,data);
 if(!groups.has(r.chain))groups.set(r.chain,[]);
 groups.get(r.chain).push(r);
 aliases=sharedNames();fill(r.id);
}

const groups=new Map(),byId=new Map(),picked=new Map(),sites=$('sites');
for(const r of CATALOGUE){
 if(!r.boundary&&!r.unavailable)r.chain='new:'+r.request;
 if(!groups.has(r.chain))groups.set(r.chain,[]);
 groups.get(r.chain).push(r);byId.set(r.id,r);
}
const key=r=>r.id;
const current=()=>byId.get(sites.value);
let aliases=sharedNames(),visible=new Map(),dirty=false;
const display=id=>id.startsWith('new:')?id.slice(4)+' · 待播放':id.startsWith('chain:')?chainText(id):groups.get(id)[0].request+(groups.get(id)[0].unavailable?' · 未跑通':' · 达到上限')+' @'+groups.get(id)[0].scriptOffset.toString(16);
const label=r=>display(r.chain)+(aliases[r.chain]?' · '+aliases[r.chain]:'');
const tree=$('actionTree');
let baseline={},treeRoot='',folded=false;
function rawNames(){try{return normalize(stored())}catch{return {}}}
function drawTree(){
 const r=current(),raw=rawNames(),roots=new Map(),parts=document.createDocumentFragment();
 for(const [key,ids] of visible){
  const req=groups.get(ids[0])[0].request;
  if(!roots.has(req))roots.set(req,[]);
  roots.get(req).push({key,chains:ids})
 }
 let focus;
 for(const [req,items] of roots){
  const parent=document.createElement('button'),active=items.some(x=>x.key===list.value);
  parent.className='treeHead';parent.type='button';parent.dataset.req=req;
  parent.setAttribute('aria-expanded',String(active&&!folded));
  const title=document.createElement('span'),count=document.createElement('b');
  title.textContent=(active&&!folded?'▾ ':'▸ ')+req+(aliases[req]?' · '+aliases[req]:'');
  count.textContent=items.length;parent.append(title,count);parts.append(parent);
  const play=({key,chains})=>{
   list.value=key;folded=false;
   const id=groups.get(chains[0])[0].id;
   selectSite(id);refreshPlayback()
  };
  parent.onclick=()=>{
   if(active){folded=!folded;drawTree()}
   else play(items.find(x=>x.chains[0]==='chain:'+req)||items[0])
  };
  if(!active)continue;
  focus=parent;if(folded)continue;
  for(const item of items){
   const b=document.createElement('button'),id=item.chains[0],on=item.key===list.value;
   b.className='treeLeaf';b.type='button';b.setAttribute('aria-pressed',String(on));
   const name=[...new Set(item.chains.map(k=>aliases[k]).filter(Boolean))].join(' / ');
   b.textContent=item.chains.map(display).join(' / ')+(name?' · '+name:'');
   if(on)focus=b;
   b.onclick=()=>play(item);parts.append(b)
  }
 }
 tree.replaceChildren(parts);
 if(focus){
  const rect=focus.getBoundingClientRect(),box=tree.getBoundingClientRect();
  if(rect.top<box.top||rect.bottom>box.bottom)tree.scrollTop+=rect.top-box.top-38
 }
}
const fields=$('steps'),preview=$('assembled');
function readDraft(){
 return Object.fromEntries([...fields.querySelectorAll('input')].map(el=>[el.dataset.step,el.value.trim()]))
}
function previewName(){
 const r=current();if(!r?.chain.startsWith('chain:'))return;
 const raw={...baseline,...readDraft()};
 if(stepsOf(r.chain).length>1)raw[r.chain]=alias.value.trim();
 preview.textContent=(!dirty&&aliases[r.chain])||joinSteps(r.chain,raw)||display(r.chain)
}
function editName(){
 const r=current(),ok=r?.chain.startsWith('chain:');
 fields.replaceChildren();preview.textContent='';
 const multi=ok&&stepsOf(r.chain).length>1;
 alias.hidden=$('aliasLabel').hidden=!multi;
 if(!ok)return;
 baseline=rawNames();dirty=false;
 for(const k of new Set(stepsOf(r.chain))){
  const label=document.createElement('label'),input=document.createElement('input');
  label.textContent=k;input.dataset.step=k;input.maxLength=100;
  input.value=stepName(baseline,k);input.placeholder=aliases[k]||k;
  label.append(input);fields.append(label)
 }
 alias.value=multi?baseline[r.chain]||'':'';
 previewName()
}
fields.oninput=alias.oninput=()=>{dirty=true;previewName()};
function updateInfo(reset=true){
 const r=current(),ids=visible.get(list.value)||[];
 if(reset){alias.value='';dirty=false;editName()}
 $('save').disabled=alias.disabled=$('replay').disabled=!r;
 $('save').disabled=alias.disabled=!r||!r.chain.startsWith('chain:');
 $('prev').disabled=list.selectedIndex<=0;
 $('next').disabled=list.selectedIndex<0||list.selectedIndex+1>=list.length;
 $('branches').hidden=!r||sites.length<2;
 if(!r){note.textContent='没有匹配的编号';$('aliasLabel').textContent='动作别名';return}
 $('branchTitle').textContent='查看编号和入口 · '+(sites.selectedIndex+1)+' / '+sites.length;
 $('aliasLabel').textContent='整链别名（选填，优先于自动拼接）';
 const lmt=r.lmt?.map(m=>(m>>8)+':'+(m&255)).join(' → ');
 note.textContent=(r.unavailable?'该入口暂未跑通':r.boundary==='limit'?'样本达到时长上限':r.frames===1?'瞬时阶段':lmt?'LMT '+lmt:'')+
  (r.stages.length?'\n本次播放 '+[r.request,...r.stages].join(' → '):'');
}
function selectSite(id){
 const ids=visible.get(list.value)||[],all=ids.flatMap(k=>groups.get(k));
 sites.replaceChildren(...all.map(r=>new Option(label(r)+' · #'+r.script+' @'+r.scriptOffset.toString(16)+(r.unavailable?' · 未跑通':''),r.id)));
 const keep=id||picked.get(list.value);
 if(all.some(r=>r.id===keep))sites.value=keep;
 if(current())picked.set(list.value,sites.value);
 if(treeRoot!==current()?.request){treeRoot=current()?.request;folded=false}
 updateInfo();drawTree();
}
function fill(want=current()?.id){
 const term=search.value.trim().toLowerCase().replace(/\s*(?:→|->|>)\s*/g,'>'),unnamed=$('unnamed').checked;
 const seen=new Set(),opts=[];let match,chosen,total=0,named=0;
 const direct=rawNames();visible.clear();
 for(const [req] of groups){
  if(seen.has(req))continue;
  if(req.startsWith('pending:')&&(!$('pending').checked||unnamed))continue;
  const family=$('merged').checked&&peers.get(req)||[req];
  const ids=family.filter(id=>groups.has(id));
  ids.forEach(k=>seen.add(k));if(req.startsWith('chain:'))total++;
  const labelled=req.startsWith('chain:')&&ids.some(id=>aliases[id]&&!stepsOf(id).some(k=>aliases[id].includes(k)));
  if(labelled)named++;
  if(unnamed&&labelled)continue;
  const rows=ids.flatMap(k=>groups.get(k));
  const hit=term&&rows.find(r=>/^\d+:\d+$/.test(term)?r.request===term:term.includes('>')?r.chain==='chain:'+term:
     r.id===term||'0x'+r.scriptOffset.toString(16)===term||label(r).toLowerCase().includes(term));
  if(term&&!hit)continue;
  if(rows.some(r=>r.id===want))chosen=req;
  if(hit&&(!match||chosen===req))match=hit.id;
  visible.set(req,ids);
  opts.push(new Option(ids.map(display).join(' / ')+(aliases[req]?' · '+aliases[req]:''),req));
 }
 list.replaceChildren(...opts);
 if(chosen)list.value=chosen;
 selectSite(term?match:want);
 $('count').textContent='已命名 '+named+' / '+total+' · 列表 '+list.length+' 项';
}
function refresh(){
 const next=sharedNames();
 if(JSON.stringify(next)===JSON.stringify(aliases)&&JSON.stringify(rawNames())===JSON.stringify(baseline))return;
 const staged=readDraft(),draft=alias.value,id=current()?.id,editing=dirty,oldBase=baseline;
 aliases=next;fill(id);refreshPlayback();
 if(editing&&current()?.id===id){alias.value=draft;dirty=true;baseline=oldBase;for(const el of fields.querySelectorAll('input'))el.value=staged[el.dataset.step]||'';previewName()}
}
new MutationObserver(()=>{aliases=sharedNames();drawTree();previewName()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.addEventListener('storage',e=>{if(!e.key||e.key===aliasKey)refresh()});
window.addEventListener('pageshow',refresh);
window.addEventListener('focus',refresh);
function saveChanges(changes){
 localStorage.setItem(aliasKey,JSON.stringify({...stored(),...changes}));
 aliases=sharedNames();dirty=false;
}
$('save').onclick=()=>{
 const r=current();if(!r||!r.chain.startsWith('chain:'))return;
 const raw=rawNames(),patch=readDraft();
 if(stepsOf(r.chain).length>1)patch[r.chain]=alias.value.trim();
 for(const k of Object.keys(patch)){
  const val=x=>k.startsWith('chain:')?x[k]||'':stepName(x,k);
  if(val(baseline)===patch[k]){delete patch[k];continue}
  if(val(raw)!==val(baseline)){dirty=false;refresh();error.textContent='别名已在其他页面改变，请核对后保存';return}
 }
 try{saveChanges(patch)}catch(e){error.textContent='别名保存失败 '+e.message;return}
 const oldIndex=list.selectedIndex;
 fill(r.id);
 if($('unnamed').checked&&![...visible.values()].some(ids=>ids.includes(r.chain))&&list.length){list.selectedIndex=Math.min(oldIndex,list.length-1);selectSite()}
 refreshPlayback();
};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,monster:aliasKey,aliases:rawNames()},null,2)],{type:'application/json'}));a.download=aliasKey+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('import').onclick=()=>$('file').click();
$('file').onchange=async ev=>{try{
 const f=ev.target.files[0];if(!f)return;
 if(f.size>1000000)throw Error('文件过大');
 const d=JSON.parse(await f.text());
 if(d.monster&&d.monster!==aliasKey)throw Error('这是其他怪物的别名文件');
 if(!d.aliases||typeof d.aliases!=='object'||Array.isArray(d.aliases))throw Error('格式不正确');
 saveChanges(normalize(d.aliases));fill();refreshPlayback();
}catch(e){error.textContent='导入失败 '+e.message}finally{ev.target.value=''}};
function raw(k){if(k==='snapshot')return ASSETS[k].slice();return Uint8Array.from(atob(ASSETS[k]),x=>x.charCodeAt(0))}async function bytes(k){return new Uint8Array(await new Response(new Blob([raw(k)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}async function txt(k){return new TextDecoder().decode(await bytes(k))}const moduleUrl=t=>URL.createObjectURL(new Blob([t],{type:'text/javascript'}));
try{
 const core=moduleUrl(await txt('core')),three=moduleUrl((await txt('three')).replaceAll("'./three.core.js'",JSON.stringify(core))),THREE=await import(three);globalThis.__THREE=THREE;
 const controlUrl=moduleUrl((await txt('controls')).replaceAll("from 'three'",`from ${JSON.stringify(three)}`)),{OrbitControls}=await import(controlUrl);
 const monsterUrl=moduleUrl((await txt('monster')).replace("import * as THREE from 'three';",'const THREE=globalThis.__THREE;')),{Monster}=await import(monsterUrl);
 const canvas=$('world'),renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x111a20);
 const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xd8e8ef,0x4b3329,2));const sun=new THREE.DirectionalLight(0xffd5ae,2);sun.position.set(1000,2500,1700);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(48,1,1,30000),controls=new OrbitControls(camera,canvas);controls.maxPolarAngle=Math.PI/2-0.01;controls.target.set(0,300,0);camera.position.set(2100,1800,3900);controls.update();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(50000,50000),new THREE.MeshStandardMaterial({color:0x36423e,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-1;scene.add(floor);
 const monster=new Monster(scene),mesh=JSON.parse(await txt('mesh')),texture=new THREE.TextureLoader().load('data:image/png;base64,'+ASSETS.texture);monster._build(mesh,texture);
 const cache=new Map();let activeClip=null,activeKey='',generation=0,poseAt=0,lastTime=performance.now(),shown=-1,offsets=new THREE.Vector3(),scale=[1,1,1],ready=false;
 const workerSource=`
 let engine,initial,generation=0,pending=null,running=false,metadata,assets,compiler;
 function raw(k){if(k==='snapshot')return assets[k];return Uint8Array.from(atob(assets[k]),x=>x.charCodeAt(0))}
 async function bytes(k){return new Uint8Array(await new Response(new Blob([raw(k)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
 async function txt(k){return new TextDecoder().decode(await bytes(k))}
 function capture(f){return {position:f.monster_position.slice(),angle:f.angle,action:f.action.slice(0,2),motion:f.motion_index,frame:f.motion_frame,bones:engine.boneMatrices().map(b=>b.slice())}}
 async function run(){if(running||!engine)return;running=true;try{while(pending){const task=pending;pending=null;try{
 engine.resetResearch();const xyz=engine.snapshot().monster_position;await engine.advance([xyz[0],0,xyz[2]+800]);if(task.id!==generation)continue;
 let result=await engine.advance(undefined,false,{scriptOffset:task.scriptOffset});if(task.id!==generation)continue;
 const first=task.request;let count=0;
 for(;count<900;count++){if(task.id!==generation)break;const f=result.frame;if(count&&engine.researchRuntime().vmEntries){const r=engine.researchRuntime();if(r.script<task.scriptStart||r.script>=task.scriptEnd)break;}
 postMessage({type:'frame',id:task.id,key:task.key,actual:first,frame:capture(f)});
 await new Promise(resolve=>setTimeout(resolve,0));if(task.id!==generation)break;
 result=await engine.advance()}
 if(task.id===generation)postMessage({type:'done',id:task.id,key:task.key,count,capped:count>=900});
 }catch(e){if(task.id===generation)postMessage({type:'error',id:task.id,message:e.stack||String(e)})}}
 }finally{running=false;if(pending)run()}}
 onmessage=async ev=>{const d=ev.data;if(d.type==='init'){try{assets=d.assets;metadata=d.metadata;compiler=d.compiler;
 const source=await txt('engine'),url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));const {createEngine}=await import(url);URL.revokeObjectURL(url);
  // Ordinary HTTP hosting can serve local side modules. The engine still
 // verifies source bytes and their validity masks against its own snapshot.
 const sideProvider=async page=>{const stem='side_'+page.toString(16);if(assets[stem+'.wasm']){const info=JSON.parse(await txt(stem+'.json'));return {bytes:await bytes(stem+'.wasm'),sourceSha256:info.sha256,validSha256:info.valid_sha256}}throw Error('Missing local module 0x'+page.toString(16))};
 engine=await createEngine({wasmBytes:await bytes('aiwasm'),snapshotGzip:raw('snapshot'),metadata,sideProvider,experimentalUnitManager:true,researchOnly:true,onProgress:m=>postMessage({type:'progress',message:m})});initial=engine.snapshot();postMessage({type:'ready',initial,parts:engine.partState(),scale:engine.modelScale(),frame:capture(initial)});run()
 }catch(e){postMessage({type:'error',message:e.stack||String(e)})}}else if(d.type==='select'){generation=d.id;pending=d;run()}else if(d.type==='cancel'){generation=d.id;pending=null}};
 `;
 const worker=new Worker(moduleUrl(workerSource));worker.onerror=e=>{status.textContent='后台动作环境出错';error.textContent=e.message};
 function renderPose(f){monster.pos.set(...f.position).sub(offsets);monster.yaw=(f.angle&65535)*Math.PI*2/65536;monster.syncTransform();monster.root.scale.set(...scale);monster.animGroup.position.set(0,0,0);monster.animGroup.quaternion.identity();const root=new THREE.Vector3(...f.bones[0].slice(0,3)).sub(new THREE.Vector3(...f.position)).applyAxisAngle(new THREE.Vector3(0,1,0),-monster.yaw);root.set(root.x/scale[0],root.y/scale[1],root.z/scale[2]);for(let i=0;i<f.bones.length;i++){const b=monster.boneObjs[i],v=f.bones[i];if(i===0)b.position.copy(root);else b.position.set(v[4],v[5],v[6]);b.quaternion.set(v[8],v[9],v[10],v[11]).normalize();b.scale.set(v[12],v[13],v[14])}monster.root.updateMatrixWorld(true);monster.skeleton.update()}
 function selectClip(k){const clip=cache.get(k);if(!clip)return;activeClip=clip;activeKey=k;poseAt=0;shown=-1;lastTime=performance.now();status.textContent=clip.done?(clip.capped?'片段已生成（达到长度上限）':`动作 ${byId.get(k).request} · ${clip.frames.length} 帧循环`):`正在生成 ${byId.get(k).request} · ${clip.frames.length} 帧`;error.textContent=''}
 worker.onmessage=ev=>{const d=ev.data;if(d.type==='progress'){if(!ready)status.textContent=d.message;return}if(d.type==='ready'){window.jlgParts.init(d.parts);ready=true;offsets.set(...d.initial.monster_position);offsets.y=0;scale=d.scale;renderPose(d.frame);fill();choose();return}if(d.type==='error'){if(d.id===undefined||d.id===generation){status.textContent='动作生成停止';error.textContent=d.message}return}if(d.id!==generation)return;if(d.type==='frame'){let clip=cache.get(d.key);if(!clip){clip={frames:[],actual:d.actual,done:false};cache.set(d.key,clip);selectClip(d.key)}clip.frames.push(d.frame);if(clip.frames.length===1||clip.frames.length%15===0)status.textContent=`正在生成 ${byId.get(d.key).request} · ${clip.frames.length} 帧`}else if(d.type==='done'){const clip=cache.get(d.key);if(!clip){status.textContent='原程序没有生成可显示的动作';return}clip.done=true;clip.capped=d.capped;
 const r=CATALOGUE.find(x=>key(x)===d.key);if(r){r.frames=clip.frames.length;r.boundary=d.capped?'limit':'left-script';r.stages=[];let last=r.request;for(const f of clip.frames){const a=f.action.join(':');if(a!==last)r.stages.push(a);last=a}if(!d.capped&&!r.chain.startsWith('chain:'))promote(r,clip.frames);updateInfo(false);if(r.chain.startsWith('chain:')&&chainKey([r.request,...r.stages])!==r.chain){alias.disabled=$('save').disabled=true;error.textContent='本次派生与记录不符，已暂停命名'}}status.textContent=d.capped?'片段已生成（达到长度上限）':`动作 ${byId.get(d.key).request} · ${clip.frames.length} 帧循环`}};
 const workerAssets=Object.fromEntries(Object.entries(ASSETS).filter(([k])=>k==='engine'||k==='aiwasm'||k==='snapshot'||k.startsWith('side_')));worker.postMessage({type:'init',assets:workerAssets,metadata:JSON.parse(await txt('metadata')),compiler:null});
 function choose(force=false){
  if(!ready)return;
  const r=current();generation++;worker.postMessage({type:'cancel',id:generation});
  if(!r){$('meta').textContent='';activeClip=null;activeKey='';status.textContent='没有匹配项';return}
  const k=r.id;updateInfo();
  if(r.unavailable&&!force){activeClip=null;activeKey=k;$('meta').textContent='';status.textContent='这一入口暂未跑通，可切换入口或重新生成';error.textContent='';return}if(cache.get(k)?.done&&!force){selectClip(k);return}
  if(activeClip&&!activeClip.done)cache.delete(activeKey);
  while(cache.size>=10)cache.delete(cache.keys().next().value);
  cache.delete(k);activeClip=null;activeKey=k;status.textContent='正在生成 '+r.request+'…';error.textContent='';
  worker.postMessage({type:'select',id:generation,key:k,scriptOffset:r.scriptOffset,scriptStart:r.scriptStart,scriptEnd:r.scriptEnd,request:r.request})
 }
 refreshPlayback=()=>{if(sites.value!==activeKey)choose()};
 list.onchange=()=>{folded=false;selectSite();choose()};
 sites.onchange=()=>{picked.set(list.value,sites.value);folded=false;updateInfo();drawTree();choose()};
 $('pending').onchange=$('merged').onchange=search.oninput=$('unnamed').onchange=()=>{fill();refreshPlayback()};
 $('replay').onclick=()=>choose(true);
 for(const [id,step] of [['prev',-1],['next',1]])$(id).onclick=()=>{list.selectedIndex+=step;list.onchange()};
 fill();
 function draw(now){const dt=Math.min(.2,(now-lastTime)/1000);lastTime=now;if(activeClip?.frames.length){poseAt=(poseAt+dt*30)%activeClip.frames.length;const index=Math.floor(poseAt);if(index!==shown){const f=activeClip.frames[index];renderPose(f);shown=index;$('meta').textContent=`脚本请求 ${activeClip.actual} · 当前阶段 ${f.action.join(':')}\n动画 ${f.motion===65535?'无效 0xffff':'0x'+f.motion.toString(16)} · 帧 ${f.frame.toFixed(1)}\n片段 ${index+1} / ${activeClip.frames.length}`}}const w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;if(w>700)camera.setViewOffset(w,h,-Math.min(170,w*.18),0,w,h);else camera.clearViewOffset();camera.updateProjectionMatrix()}const next=monster.pos.clone().add(new THREE.Vector3(0,300,0)),delta=next.clone().sub(controls.target);camera.position.add(delta);controls.target.copy(next);controls.update();renderer.render(scene,camera);requestAnimationFrame(draw)}requestAnimationFrame(draw);
}catch(e){status.textContent='动作图鉴初始化失败';error.textContent=e.stack||String(e)}

}