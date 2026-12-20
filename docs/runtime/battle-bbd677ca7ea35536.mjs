export async function boot(ASSETS,emcData){
const $=s=>document.getElementById(s), err=$('error');
function raw(key){if(key==='snapshot')return ASSETS[key].slice();return Uint8Array.from(atob(ASSETS[key]),x=>x.charCodeAt(0))}
async function bytes(key){const a=raw(key);return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
async function txt(key){return new TextDecoder().decode(await bytes(key))}
function moduleUrl(text){if(text.includes('get lastPath')&&text.includes('function forecastSeed('))text=text.replace('get lastPath',"branchSkip(n){if(busy||!Number.isInteger(n)||n<0||n>=384)throw Error('invalid draw');if(!n)return;const rng=read32(0x18858a8)+32;let [a,b,c,h]=[0,4,8,12].map(i=>read32(rng+i));while(n--){const x=a^(a<<15);[a,b,c,h]=[b,c,h,x^(x>>>4)^h^(h>>>21)]} [a,b,c,h].forEach((v,i)=>{if(e.trace_poke32(rng+i*4,v))throw Error('random state')})},get lastPath");return URL.createObjectURL(new Blob([text],{type:'text/javascript'}))}
try{
 const core=moduleUrl(await txt('core'));
 const threeUrl=moduleUrl((await txt('three')).replaceAll("'./three.core.js'",JSON.stringify(core)));
 const THREE=await import(threeUrl); globalThis.__THREE=THREE;
 const controlsUrl=moduleUrl((await txt('controls')).replaceAll("from 'three'",`from ${JSON.stringify(threeUrl)}`));
 const {OrbitControls}=await import(controlsUrl);
 const monsterUrl=moduleUrl((await txt('monster')).replace("import * as THREE from 'three';",'const THREE=globalThis.__THREE;'));
 const {Monster}=await import(monsterUrl);
 const canvas=$('world'),renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x111a20);
 const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xd8e8ef,0x4b3329,2));const sun=new THREE.DirectionalLight(0xffd5ae,2);sun.position.set(1000,2500,1700);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(48,1,1,30000);camera.position.set(2700,2200,4200);const controls=new OrbitControls(camera,canvas);controls.maxPolarAngle=Math.PI/2-0.01;controls.target.set(0,350,0);controls.update();
 
 const player=new THREE.Mesh(new THREE.SphereGeometry(60,20,12),new THREE.MeshStandardMaterial({color:0x4ad5da,emissive:0x153e43}));scene.add(player);
 const monster=new Monster(scene), mesh=JSON.parse(await txt('mesh'));const texture=new THREE.TextureLoader().load('data:image/png;base64,'+ASSETS.texture);monster._build(mesh,texture);
 const {createEngine}=await import(moduleUrl(await txt('engine'))),metadata=JSON.parse(await txt('metadata')),seedVariants=JSON.parse(await txt('seed_variants'));
  // Ordinary HTTP hosting can serve local side modules. The engine still
 // verifies source bytes and their validity masks against its own snapshot.
 const sideProvider=async page=>{const stem='side_'+page.toString(16);if(ASSETS[stem+'.wasm']){const info=JSON.parse(await txt(stem+'.json'));return {bytes:await bytes(stem+'.wasm'),sourceSha256:info.sha256,validSha256:info.valid_sha256}}throw Error('Missing local module 0x'+page.toString(16))};
 const engine=await createEngine({wasmBytes:await bytes('aiwasm'),snapshotGzip:raw('snapshot'),metadata,sideProvider,experimentalUnitManager:Boolean(metadata.actorPhase2c),onProgress:message=>$('status').textContent=message});
 window.jlgParts.init(engine.partState());const initial=engine.snapshot(),offsets=initial.monster_position.slice(),hunter=[initial.monster_position[0],initial.monster_position[1],initial.monster_position[2]+1800],keys=new Set(), clipCache=new Map();let lastSend=0,lastFrame=performance.now(), state={frame:initial}, pendingMotion=null, clipKey=null, follow=true, initializedHunter=true, pointerDown=null,pendingInput=hunter.slice(),pendingHits=0,paused=true,rateStart=performance.now(),rateCount=0,rate=0;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(50000,50000),new THREE.MeshStandardMaterial({color:0x36423e,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-1;scene.add(ground);
  const joystick=$('joystick'),stick=$('stick'),joy={x:0,y:0,id:null};function joyMove(ev){const r=joystick.getBoundingClientRect(),radius=r.width*.36;let x=(ev.clientX-r.left-r.width/2)/radius,y=(ev.clientY-r.top-r.height/2)/radius;const n=Math.hypot(x,y);if(n>1){x/=n;y/=n}joy.x=x;joy.y=y;stick.style.transform=`translate(${x*radius}px,${y*radius}px)`}joystick.addEventListener('pointerdown',ev=>{ev.preventDefault();joy.id=ev.pointerId;joystick.setPointerCapture(ev.pointerId);joyMove(ev)});joystick.addEventListener('pointermove',ev=>{if(ev.pointerId===joy.id)joyMove(ev)});function joyEnd(ev){if(ev.pointerId!==joy.id)return;joy.id=null;joy.x=joy.y=0;stick.style.transform=''}joystick.addEventListener('pointerup',joyEnd);joystick.addEventListener('pointercancel',joyEnd);
 controls.target.set(hunter[0]-offsets[0],70,hunter[2]-offsets[2]);camera.position.copy(controls.target).add(new THREE.Vector3(0,300,2000));controls.update();monster.pos.set(initial.monster_position[0]-offsets[0],initial.monster_position[1]-offsets[1],initial.monster_position[2]-offsets[2]);monster.yaw=(initial.angle&65535)*Math.PI*2/65536;monster.syncTransform();
 $('status').textContent='已暂停，可先设置猎人位置和开局种子';$('recenter').textContent='重置视角';const seedChoice=$('seed');
 const randomSeed=crypto.getRandomValues(new Uint32Array(1))[0];
 seedChoice.options[0].textContent='每局随机 · '+randomSeed;
 seedChoice.value='random';
 function useSeed(){
  engine.setFlatSeed(seedChoice.value==='random'?randomSeed:0);
 }
 useSeed();
 seedChoice.onchange=()=>{try{useSeed();err.textContent=''}catch(e){seedChoice.value=engine.variant==='seed0'?'seed0':'random';err.textContent=String(e)}};
 $('toggle').onclick=()=>{if(paused&&!$('forecast-branches').hidden)$('forecast-branches').querySelector('button').click();paused=!paused;if(!paused)$('seed').disabled=true;rateStart=performance.now();rateCount=0;rate=0;$('toggle').textContent=paused?'继续':'暂停';if(paused)$('status').textContent='已暂停';};$('reset').onclick=()=>location.reload();$('damage').onclick=()=>{pendingHits++};
 function send(){hunter[1]=offsets[1];pendingInput=hunter.slice()}
 function applyOriginalPose(f){const bones=engine.boneMatrices(),scale=engine.modelScale();if(bones.length!==monster.boneObjs.length||scale.some(x=>!Number.isFinite(x)||x===0))throw Error('原模型骨骼或尺寸不匹配');monster.root.scale.set(...scale);monster.animGroup.position.set(0,0,0);monster.animGroup.quaternion.identity();const rootWorld=new THREE.Vector3(...bones[0].slice(0,3));rootWorld.sub(new THREE.Vector3(...f.monster_position)).applyAxisAngle(new THREE.Vector3(0,1,0),-monster.yaw);rootWorld.set(rootWorld.x/scale[0],rootWorld.y/scale[1],rootWorld.z/scale[2]);for(let i=0;i<bones.length;i++){const b=monster.boneObjs[i],v=bones[i];if(i===0)b.position.copy(rootWorld);else b.position.set(v[4],v[5],v[6]);b.quaternion.set(v[8],v[9],v[10],v[11]).normalize();b.scale.set(v[12],v[13],v[14])}monster.root.updateMatrixWorld(true);monster.skeleton.update()}

 function changeHunter(x,z){hunter[0]=x+offsets[0];hunter[2]=z+offsets[2];send()}
 canvas.addEventListener('pointerdown',ev=>{pointerDown=[ev.clientX,ev.clientY]});canvas.addEventListener('pointerup',ev=>{if(!pointerDown||Math.hypot(ev.clientX-pointerDown[0],ev.clientY-pointerDown[1])>6)return;pointerDown=null;const r=canvas.getBoundingClientRect(),v=new THREE.Vector2((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);const ray=new THREE.Raycaster();ray.setFromCamera(v,camera);const hit=ray.intersectObject(ground)[0];if(hit)changeHunter(hit.point.x,hit.point.z)});
 window.addEventListener('keydown',e=>{if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())){keys.add(e.key.toLowerCase());e.preventDefault()}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());$('recenter').onclick=()=>{const t=new THREE.Vector3(hunter[0]-offsets[0],70,hunter[2]-offsets[2]);controls.target.copy(t);camera.position.copy(t).add(new THREE.Vector3(0,300,2000));controls.update()};$('near').onclick=()=>{if(state?.frame){const m=state.frame.monster_position;hunter.splice(0,3,m[0]+3,m[1]+4,m[2]+12);send()}};
 async function ensureClip(id){const slot=id>>8,idx=id&255,prefix={0:'em080_00_0',2:'em080_00_2',9:'em080_04_9'}[slot];const key=prefix&&`${prefix}_${String(idx).padStart(3,'0')}.json`;if(!key||!ASSETS[key]){clipKey=null;monster.clip=null;monster._applyPose(0);return}if(key===clipKey||key===pendingMotion)return;pendingMotion=key;try{let c=clipCache.get(key);if(!c){c=JSON.parse(await txt(key));clipCache.set(key,c)}if(pendingMotion===key){monster.play(c,key);clipKey=key}}catch(e){err.textContent='动画加载失败：'+e.message}finally{if(pendingMotion===key)pendingMotion=null}}
function createRangeView(){
 const toggle=$('range-toggle'),box=$('range-box'),record=$('range-record'),level=$('range-level'),pick=$('range-pick'),more=$('range-more'),info=$('range-info'),legend=$('range-legend'),weights=$('range-weights'),point=$('range-point');
 const group=new THREE.Group();scene.add(group);
 const arrow=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(),380,0xffe5a3,95,76);group.add(arrow);
 const dots=new THREE.InstancedMesh(new THREE.SphereGeometry(33,12,8),new THREE.MeshBasicMaterial({transparent:true,opacity:.62,depthWrite:false}),216);
 dots.frustumCulled=false;dots.count=0;group.add(dots);
 function ring(radius,color){
  const o=new THREE.Mesh(new THREE.RingGeometry(radius-9,radius,48),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,depthTest:false,transparent:true,opacity:.94,depthWrite:false}));
  o.rotation.x=-Math.PI/2;o.renderOrder=10;group.add(o);return o;
 }
 const original=ring(112,0xffffff),selected=ring(90,0xffca65);
 const palette=['#68e4d2','#ff9577','#e0abff','#93c9ff','#ffe075','#9ce27f','#fa91c5','#ffa94d','#c5c6ff','#a2eeff','#e2eb93','#ff767e'];
 const labels=[],records=[],colors=new Map(),visible=[],samples=[];
 let worker=null,current=null,token=0,focus=null,picking=false,origin=null;
 group.visible=false;
 const xyz=p=>new THREE.Vector3(...p.map((n,i)=>n-offsets[i]));
 let names={};const alias=k=>names[k]||k;
 const full=k=>{const name=alias(k);return k+(name===k?'':' · '+name)};
 function color(k){if(!k)return '#929ca0';if(!colors.has(k))colors.set(k,palette[colors.size%palette.length]);return colors.get(k)}
 function label(k,p){
  const el=document.createElement('span');el.className='range-label';el.textContent=alias(k);el.style.color=color(k);document.body.append(el);
  labels.push({el,pos:xyz(p).add(new THREE.Vector3(0,88,0))});
 }
 function clearLabels(){for(const {el} of labels)el.remove();labels.length=0}
 function plot(){
  clearLabels();dots.count=0;visible.length=0;legend.replaceChildren();
  const by=new Map();
  samples.forEach(({pos,key},i)=>{
   if(level.value!=='all'&&Math.floor(i/72)!==+level.value)return;
   const v=xyz(pos);v.y=Math.max(12,v.y);
   dots.setMatrixAt(dots.count,new THREE.Matrix4().makeTranslation(v.x,v.y,v.z));
   dots.setColorAt(dots.count++,new THREE.Color(color(key)));visible.push(pos);
   if(key){if(!by.has(key))by.set(key,[]);by.get(key).push(pos)}
  });
  dots.instanceMatrix.needsUpdate=true;if(dots.instanceColor)dots.instanceColor.needsUpdate=true;
  dots.boundingSphere=null;
  for(const [k,list] of by){
   const entry=document.createElement('span');entry.style.color=color(k);entry.textContent='● '+full(k);legend.append(entry);
   const mid=list.reduce((v,p)=>v.add(xyz(p)),new THREE.Vector3()).multiplyScalar(1/list.length);
   const best=list.reduce((a,b)=>xyz(a).distanceToSquared(mid)<xyz(b).distanceToSquared(mid)?a:b);
   label(k,best);
  }
 }
 function draw(){
  if(box.hidden)return;
  const used=[];
  for(const {el,pos} of labels){
   const v=pos.clone().project(camera),x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2;
   el.hidden=Math.abs(v.z)>1||x<42||x>innerWidth-42||y<32||y>innerHeight||used.some(([a,b])=>Math.abs(x-a)<117&&Math.abs(y-b)<25);
   if(!el.hidden){used.push([x,y]);el.style.left=x+'px';el.style.top=y+'px'}
  }
 }
 function pickMode(v){picking=v;pick.textContent=v?'取消选点':'选点统计';pick.setAttribute('aria-pressed',v);canvas.style.cursor=v?'crosshair':''}
 function at(pos){
  focus=pos;selected.visible=true;selected.position.copy(xyz(pos));selected.position.y+=8;
  weights.replaceChildren();point.textContent='坐标 '+pos.map(x=>x.toFixed(0)).join(', ')+' · 统计中';more.disabled=false;
 }
 function measure(pos,n){
  if(!current||!worker)return;
  at(pos);more.disabled=n===256;
  worker.postMessage({probe:{pos,n,token:++token}});
 }
 canvas.addEventListener('pointerdown',ev=>{origin=[ev.clientX,ev.clientY]},true);
 canvas.addEventListener('pointerup',ev=>{
  if(!picking||!origin||Math.hypot(ev.clientX-origin[0],ev.clientY-origin[1])>7)return;
  pointerDown=null;
  let best=null,dist=36;
  for(const pos of visible){
   const v=xyz(pos).project(camera),r=Math.hypot((v.x+1)*innerWidth/2-ev.clientX,(1-v.y)*innerHeight/2-ev.clientY);
   if(Math.abs(v.z)<1&&r<dist){dist=r;best=pos}
  }
  if(!best){
   const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2),camera);
   const y=level.value==='1'?current.height*.5:level.value==='2'?Math.max(0,current.height-36):0;
   const v=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y),new THREE.Vector3());
   if(v&&Math.abs(v.x+offsets[0])<10000&&Math.abs(v.z+offsets[2])<10000)best=v.toArray().map((x,i)=>x+offsets[i]);
  }
  if(best){pickMode(false);info.textContent='同帧采样 '+samples.length+'/216 · '+(record.value?'已锁定':'跟随最新');measure(best,32)}else info.textContent='请点选采样点或平地内的位置';
 },true);
 pick.onclick=()=>{pickMode(!picking);if(picking)info.textContent='点击采样点或空白处 · 三层模式下空白处取地面'};
 more.onclick=()=>{if(focus)measure(focus,256)};
 level.onchange=plot;
 $('range-fold').onclick=()=>{const c=$('range-content');c.hidden=!c.hidden;$('range-fold').textContent=c.hidden?'展开':'收起'};
 function reset(){
  samples.length=0;visible.length=0;dots.count=0;colors.clear();clearLabels();pickMode(false);
  arrow.visible=original.visible=selected.visible=false;point.textContent='';weights.replaceChildren();legend.replaceChildren();focus=null;more.disabled=pick.disabled=true;
 }
 function show(d){
  if(!d||!worker)return;
  reset();current=d;
  arrow.visible=true;arrow.position.copy(xyz(d.frame.monster_position));arrow.position.y=18;arrow.setDirection(new THREE.Vector3(Math.sin(d.yaw),0,Math.cos(d.yaw)));original.visible=true;original.position.copy(xyz(d.pos));original.position.y+=5;
  $('range-now').textContent='#'+d.tick+' · '+(d.down?'摔倒':'站立')+' · '+(d.enraged?'怒':'普通')+' · '+full(d.frame.action.slice(0,2).join(':'))+' → '+full(d.request);
  info.textContent='核对脚本路径…';worker.postMessage({decision:d,token:++token});
 }
 window.addEventListener('monster-aliases',()=>{
  names=window.jmrAliases();if(box.hidden)return;
  const d=current;
  if(d){
  $('range-now').textContent='#'+d.tick+' · '+(d.down?'摔倒':'站立')+' · '+(d.enraged?'怒':'普通')+' · '+full(d.frame.action.slice(0,2).join(':'))+' → '+full(d.request);
  }
  for(const o of record.options){const r=records.find(x=>String(x.tick)===o.value);if(r)o.textContent='#'+r.tick+' '+(r.down?'摔倒 ':'站立 ')+alias(r.frame.action.slice(0,2).join(':'))+' → '+alias(r.request)}
  if(samples.length)plot();
  for(const row of weights.children)if(row.dataset.request)row.firstChild.nodeValue=full(row.dataset.request);
 });
 function accept(d){
  if(!d||box.hidden)return;
  if(d.error){info.textContent=d.error;return}
  names=window.jmrAliases?.()||{};d.height=monster.height*engine.modelScale()[1];d.ground=offsets[1];d.yaw=(d.frame.angle&65535)*Math.PI*2/65536;
  records.unshift(d);
  const old=record.value;
  if(records.length>12)records.splice(records.at(-1).tick===+old?-2:-1,1);
  record.replaceChildren(new Option('跟随最新',''),...records.map(r=>new Option('#'+r.tick+' '+(r.down?'摔倒 ':'站立 ')+alias(r.frame.action.slice(0,2).join(':'))+' → '+alias(r.request),r.tick)));
  record.value=old;if(!old)show(d);
 }
 record.onchange=()=>show(records.find(d=>d.tick===+record.value)||records[0]);
 function stop(message){
  worker?.terminate();worker=null;engine.listenRange(false);reset();current=null;
  info.textContent=message;records.length=0;record.replaceChildren(new Option('跟随最新',''));$('range-now').textContent='';
 }
 async function start(){
  info.textContent='正在建立独立回放…';reset();
  const w=new Worker(moduleUrl(await txt('engine')+'\n'+"// Runs only inside the dedicated worker. No live memory is shared.\nlet sim,boot,serial=0,job=null,active=null,probe=null;\nconst pending=new Map();\nfunction sideProvider(page){\n return new Promise((resolve,reject)=>{pending.set(page,{resolve,reject});postMessage({page})});\n}\nasync function run(){\n if(active)return;\n active=true;\n try{\n  await boot;\n  while(job){\n   const d=job;job=null;\n   if(sim.tick>=d.tick-1)sim.resetResearch();\n   sim.loadDecision(d);\n   const id=d.tick,check=await sim.sample(d,d.pos);\n   if(check!==d.request||sim.lastPath.join()!==d.path.join()){\n    postMessage({id,error:'\u539f\u7ad9\u4f4d\u8bf7\u6c42\u6216\u811a\u672c\u8def\u5f84\u4e0d\u4e00\u81f4\uff0c\u5df2\u9690\u85cf\u672c\u5e27'});continue;\n   }\n   const send=data=>postMessage({id,...data});\n   const points=[],[cx,,cz]=d.frame.monster_position,N=12,levels=[0,d.height*.5,Math.max(0,d.height-36)];\n   for(let l=0;l<levels.length;l++)for(let ring=0;ring<6;ring++)for(let i=0;i<N;i++){\n    const a=d.yaw+i*2*Math.PI/N,r=250+ring*500;\n    points.push([cx+Math.sin(a)*r,d.ground+levels[l],cz+Math.cos(a)*r]);\n   }\n   let lastYield=performance.now();\n   async function pause(){\n    if(performance.now()-lastYield>18){await new Promise(r=>setTimeout(r,0));lastYield=performance.now()}\n   }\n   async function distribution(pos,n,token){\n    const counts={};\n    for(let i=0;i<n&&!job&&token===serial;i++){\n     const v=await sim.sample(d,pos,i*31)||'\u2014';counts[v]=(counts[v]||0)+1;\n     if((i+1)%16===0||i+1===n)send({counts,total:i+1,token,pos});\n     await pause();\n    }\n   }\n   probe={pos:d.pos,n:32,token:serial};\n   let index=0;\n   while(!job){\n    if(probe){const q=probe;probe=null;await distribution(q.pos,q.n,q.token);continue}\n    if(index<points.length){\n     const batch=[];\n     while(index<points.length&&batch.length<12&&!job&&!probe){\n      const pos=points[index++],key=await sim.sample(d,pos);\n      batch.push({pos,key});await pause();\n     }\n     send({batch,index});continue;\n    }\n    await new Promise(r=>wake=r);\n   }\n  }\n }catch(err){postMessage({error:String(err)})}\n finally{active=false;if(job)run()}\n}\nlet wake;\nonmessage=({data:m})=>{\n if(m.init){boot=createEngine({...m.init,sideProvider,experimentalUnitManager:true,researchOnly:true}).then(e=>sim=e);boot.then(()=>postMessage({ready:true}),err=>postMessage({error:String(err)}));return}\n if(m.page!==undefined){const p=pending.get(m.page);pending.delete(m.page);if(m.error)p.reject(Error(m.error));else p.resolve(m.value);return}\n if(m.decision){job=m.decision;serial=m.token;probe=null;run()}\n if(m.probe){serial=m.probe.token;probe=m.probe}\n if(wake){wake();wake=null}\n};\n"),{type:'module'});
  if(box.hidden){w.terminate();return}
  worker=w;
  w.onerror=ev=>{if(w===worker)stop('回放不可用 · '+ev.message)};
  w.onmessage=async({data:m})=>{
   if(worker!==w)return;
   if(m.page!==undefined){
    try{const value=await sideProvider(m.page);w.postMessage({page:m.page,value})}
    catch(e){w.postMessage({page:m.page,error:String(e)})}return;
   }
   if(m.ready){if(!current)info.textContent='等待下一次脚本请求';return}
   if(m.id&&m.id!==current?.tick)return;
   if(m.error){if(!m.id)stop(m.error);else{reset();info.textContent=m.error}return}
   if(m.batch){
    samples.push(...m.batch);plot();pick.disabled=false;
    info.textContent='同帧采样 '+m.index+'/216 · 半径 3000 内 · '+(record.value?'已锁定':'跟随最新');return;
   }
   if(m.counts&&m.token===token){
    if(!focus)at(m.pos);
    point.textContent='坐标 '+m.pos.map(x=>x.toFixed(0)).join(', ')+' · '+m.total+' 次样本';
    weights.replaceChildren();
    for(const [k,n] of Object.entries(m.counts).sort((a,b)=>b[1]-a[1])){
     const row=document.createElement('div'),v=document.createElement('b');v.textContent=(100*n/m.total).toFixed(1)+'%';
     if(k!=='—')row.dataset.request=k;row.append(k==='—'?'当帧无请求':full(k),v);weights.append(row);
    }
   }
  };
  const snapshotGzip=raw('snapshot'),wasmBytes=await bytes('aiwasm');
  if(w!==worker)return;
  w.postMessage({init:{metadata,wasmBytes,snapshotGzip}},[snapshotGzip.buffer,wasmBytes.buffer]);
  engine.listenRange(true);
 }
 toggle.onclick=()=>{
  box.hidden=!box.hidden;group.visible=!box.hidden;toggle.setAttribute('aria-pressed',!box.hidden);document.body.classList.toggle('ranging',!box.hidden);
  if(box.hidden)stop('');else{if(!$('jmr-monitor').hidden)$('jmr-monitor-button').click();start().catch(err=>stop(String(err)))}
 };
 return {accept,draw};
}
const ranges=createRangeView();

function makeForecast(){
 const detailBox=document.createElement('section');
 detailBox.id='forecast-branches';detailBox.hidden=true;document.body.append(detailBox);
 let detailSerial=0;
 const trNext=(zh,ja,en)=>({en,ja})[document.documentElement.lang]||zh;
 function hideDetail(){
  detailBox.hidden=true;detailBox.replaceChildren();worker?.postMessage({cancelDetail:++detailSerial})
 }
 function detailReply(m){
  if(detailBox.hidden||m.serial!==detailSerial)return;
  const body=detailBox.lastChild;body.replaceChildren();
  if(!m.rows){body.textContent=trNext('本次入口未解析','未解析','Entry unresolved');return}
  for(const {entry,weight,best,done,skip} of m.rows){
   const row=document.createElement('div'),head=document.createElement('small'),v=document.createElement('strong');
   head.textContent=entry.split('>').map(x=>'0x'+x).join(' → ')+' · '+percent(weight);
   v.textContent=best?'→ '+best[0]+(names[best[0]]?' · '+names[best[0]]:'')+'  '+percent(best[1]):done?trNext('未解析','未解析','Unresolved'):'…';
   row.append(head,v);body.append(row);
   if(Number.isInteger(skip)){
    row.className='pick-route';row.tabIndex=0;row.setAttribute('role','button');
    row.onclick=()=>chooseEntry(entry,skip);
    row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click()}}
   }
  }
 }
 function showDetail(k,w,pos,id,at){
  if(!worker||w==null||!pos)return;
  if(!paused)$('toggle').click();
  const serial=++detailSerial;detailTarget={key:k,at,id};
  const back=document.createElement('button'),title=document.createElement('strong'),hint=document.createElement('small'),body=document.createElement('div');
  back.textContent='×';back.setAttribute('aria-label',trNext('关闭','閉じる','Close'));back.onclick=hideDetail;
  title.textContent=k+(names[k]?' · '+names[k]:'')+'  '+percent(w);
  hint.textContent='#'+at+' · '+trNext('入口权重 → 后续单区最高概率','分岐の重み → 次の行動の最大確率','Entry weight → peak in one region');
  hint.textContent+=' · '+trNext('点选仅指定下一招入口','タップで次の分岐のみ指定','Tap to select the next entry only');
  body.textContent='…';detailBox.replaceChildren(back,title,hint,body);detailBox.hidden=false;
  worker.postMessage({detail:true,serial,key:k,weight:w,pos,id});
 }

 let observedKey='',observedTail='';
 window.addEventListener('monster-aliases',()=>{
  names=window.jmrAliases();lastCell=null;
  for(const {el,g} of labels){
   el.textContent=g.pool.slice(0,2).map(([k,w])=>alias(k)+' '+percent(w)).join('\n')+(g.pool.length>2?' +'+(g.pool.length-2):'');
  }
  if(observedKey)note.textContent='上次实出 '+alias(observedKey)+observedTail;
  if(data&&!box.hidden)draw();
 });
 const btn=$('forecast'),box=$('forecast-box'),status=$('forecast-status'),list=$('forecast-list'),note=$('forecast-note');
 let chosen=null,pickSerial=0,pickWait=null,detailTarget=null;
 const picked=document.createElement('button');
 picked.id='forecast-pick';picked.hidden=true;status.after(picked);
 function cancelPick(){
  chosen=null;picked.hidden=true;
  if(pickWait)pickWait(null)
 }
 picked.onclick=cancelPick;
 function chooseEntry(entry,skip){
  if(!detailTarget||!paused||!worker||!ready)return;
  const {key,at,id}=detailTarget;
  if(id!==seq||state.tick>=at){detailBox.lastChild.textContent=trNext('预判已更新，请重新选择','再選択してください','Forecast changed. Select again.');return}
  cancelPick();
  chosen={key,entry,at,skip};
  picked.textContent=trNext('仅下招 ','次の行動のみ ','Next only ')+key+' · 0x'+entry.split('>').at(-1)+'  ×';
  picked.hidden=false;
  hideDetail();
  $('toggle').click()
 }
 async function beforePick(input,hit){
  if(!chosen)return;
  if(hit||!worker||state.tick+1>chosen.at){cancelPick();return}
  if(state.tick+1!==chosen.at)return;
  const choice=chosen,seed=engine.forecastSeed();
  if(!seed||seed.tick!==choice.at){cancelPick();return}
  const pos=[...(input??seed.frame.hunter_position)],token=++pickSerial;
  const answer=await new Promise(resolve=>{
   const timer=setTimeout(()=>pickWait?.(null),3500);
   pickWait=v=>{clearTimeout(timer);pickWait=null;resolve(v)};
   try{worker.postMessage({pick:token,seed,pos,...choice},[seed.pages.buffer])}catch{pickWait(null)}
  });
  if(chosen!==choice)return;
  chosen=null;
  if(!answer||engine.tick+1!==choice.at||engine.rngState()!==answer.rng||wantedDown!==appliedDown){
   picked.textContent=trNext('入口未复现 · 正常抽选','再現不可 · 通常抽選','Unavailable · normal draw')+'  ×';return
  }
  engine.branchSkip(answer.n);
  picked.hidden=true;
  return {key:choice.key,path:answer.path}
 }
 function checkPick(target,d){
  if(target&&(d?.request!==target.key||engine.route().join(',')!==target.path)){
   picked.hidden=false;picked.textContent=trNext('实出路径有变化','経路が変化','Route changed')+'  ×'
  }
 }
 let worker,ready=false,seq=0,seedTick=0,epoch='',data=null,model=null,names={},labels=[],lastCell=null,observed='',lastOrigin=null,inspect=null;
 // The opaque floor is a backdrop. Draw it first, without writing depth;
 // the actor and hunter still occlude the translucent overlay normally.
 ground.renderOrder=-1000;ground.material.depthWrite=false;
 const root=new THREE.Group(),tau=Math.PI*2;scene.add(root);
 const keyOf=f=>{const c=engine.combatState();return [f.script,f.group,c.hp,c.enraged].join('/')};
 const stats=window.jmrForecastStats={started:0,replaced:0,late:0,errors:0,finished:0,recent:[]};
 let current=null;
 function finish(reason){
  if(!current)return;
  current.result=reason;stats[reason]++;current.elapsedMs=Math.round(performance.now()-current.start);
  stats.recent.push(current);if(stats.recent.length>50)stats.recent.shift();current=null;
 }
 const percent=w=>Number(w.toFixed(2))+'%';
 const alias=k=>names[k]||k;
 function clear(){
  for(const m of root.children){m.geometry.dispose();m.material.dispose()}
  fixedBanner.hidden=true;root.clear();labels.forEach(x=>x.el.remove());labels=[];lastCell=null;list.replaceChildren();
 }
 function lookup(x,z){
  if(!data)return null;
  const dx=x-data.o[0],dz=z-data.o[2],r=Math.hypot(dx,dz),a=((Math.atan2(dx,dz)*256/tau-data.yaw+640)%256)-128;
  if(r===0)return null;
  return data.cells.find(c=>{const [u,v,l,h]=c.box;return a>=u&&a<v&&r>=l&&r<h});
 }
 // Split shared edges at all radial and angular endpoints. Flood only through
 // complete equal weight vectors, including the seam behind the monster.
 const fixedBanner=document.createElement('div');
 fixedBanner.id='fixed-banner';fixedBanner.hidden=true;
 fixedBanner.style.cssText='margin:6px 0;padding:6px 8px;border-left:3px solid #77f5ca;background:#12433c;color:#dcfff5;font-weight:600';
 status.before(fixedBanner);
 function paint(m){
  clear();data=m;
  if(m.fixed){
   const {from,to,script}=m.fixed;
   const label=k=>names[k]?k+' · '+names[k]:k;
   fixedBanner.textContent='固定派生（未受打断） #'+script+' · '+label(from)+' → '+label(to);
   fixedBanner.hidden=false;
  }
  inspect=null;
  const ticks=i=>[...new Set(m.cells.flatMap(c=>c.box.slice(i,i+2)).concat(i?[0,3000]:[-128,128]))].sort((a,b)=>a-b);
  const A=ticks(0),R=ticks(2),cols=A.length-1,rows=R.length-1;
  const grid=new Map(),verts=[],colors=[],edges=[];
  const point=(u,r)=>[m.o[0]-offsets[0]+Math.sin((m.yaw+u)*tau/256)*r,2,m.o[2]-offsets[2]+Math.cos((m.yaw+u)*tau/256)*r];
  const idx=(a,r)=>r*cols+(a+cols)%cols;
  for(const c of m.cells){
   if(!c.pool)continue;
   c.sig=JSON.stringify(c.pool);
   const [a,b,l,h]=c.box;
   for(let i=A.indexOf(a);i<A.indexOf(b);i++)for(let j=R.indexOf(l);j<R.indexOf(h);j++)grid.set(idx(i,j),{c,i,j});
  }
  const groups=[];
  for(const start of grid.values()){
   if(start.group)continue;
   const g={pool:start.c.pool.slice().sort((a,b)=>b[1]-a[1]),size:0},stack=[start];
   groups.push(g);start.group=g;
   while(stack.length){
    const {c,i,j}=stack.pop();c.group=g;
    const a=A[i],b=A[i+1],l=R[j],h=R[j+1],area=(b-a)*(h*h-l*l);g.size+=area;
    if(!g.best||area>g.best){g.best=area;g.sample=c.box;g.center=point((a+b)/2,(l+h)/2)}
    const border=(di,dj)=>{
     const next=grid.get(idx(i+di,j+dj));
     if(!next||next.c.sig!==c.sig)return true;
     if(!next.group){next.group=g;stack.push(next)}return false;
    };
    if(border(-1,0))edges.push(...point(a,l),...point(a,h));
    if(border(1,0))edges.push(...point(b,l),...point(b,h));
    const inner=border(0,-1),outer=border(0,1);
    const hash=[...c.sig].reduce((s,x)=>Math.imul(s^x.charCodeAt(0),16777619),2166136261)>>>0;
    const color=new THREE.Color().setHSL(((hash^(hash>>>13))>>>0)%360/360,.7,.53);
    g.tint='#'+color.getHexString();
    const count=Math.ceil((b-a)/1.5);
    for(let t=0;t<count;t++){
     const u=a+(b-a)*t/count,v=a+(b-a)*(t+1)/count;
     const p=point(u,l),q=point(u,h),s=point(v,l),w=point(v,h);
     verts.push(...p,...q,...w,...w,...s,...p);
     for(let k=0;k<6;k++)colors.push(color.r,color.g,color.b);
     if(inner)edges.push(...p,...s);if(outer)edges.push(...q,...w)
    }
   }
  }
  function geometry(arr){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));return g}
  if(verts.length){
   const geo=geometry(verts);geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   root.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,transparent:true,opacity:.45,depthWrite:false})));
   root.add(new THREE.LineSegments(geometry(edges),new THREE.LineBasicMaterial({color:0xe6f7ef,transparent:true,opacity:.64,depthWrite:false})));
  }
  for(const g of groups.sort((x,y)=>y.size-x.size)){
   const el=document.createElement('div');el.className='floor-label';el.style.borderLeftColor=g.tint;
   el.textContent=g.pool.slice(0,2).map(([k,w])=>alias(k)+' '+percent(w)).join('\n')+(g.pool.length>2?' +'+(g.pool.length-2):'');
   el.onclick=()=>{inspect=inspect===g?null:g;lastCell=null};
   document.body.append(el);labels.push({el,g,pos:new THREE.Vector3(...g.center)});
  }
  model=m.at;status.textContent='预计 #'+m.at+' · '+groups.length+' 个区域'+(m.done?(groups.length?'':' · 分支待解'):' · 计算中');
  
 }
  // Compare live frames against the existing forecast, not joystick distance.
 let route=null,firstGap=0,lastGap=null,steady=0,lastRefresh=-Infinity;
 const gapText=(zh,ja,en)=>({ja,en}[document.documentElement.lang]||zh);
 function resetGap(){firstGap=steady=0;lastGap=null}
 function trajectoryGap(f){
  const t=state.tick,ref=route?.[t-seedTick-1];
  if(!ref)return false;
  const [x,y,z]=f.monster_position;
  const delta=[x-ref[0],y-ref[1],z-ref[2],((f.angle-ref[3]+32768)&65535)-32768];
  const different=delta.some(v=>Math.abs(v)>.001)||f.motion_index!==ref[4]||f.script!==ref[5];
  if(!different){
   if(firstGap&&data)status.textContent=data.caption;
   resetGap();return false
  }
  if(!firstGap)firstGap=t;
  steady=lastGap&&delta.every((v,i)=>Math.abs(v-lastGap[i])<.001)?steady+1:0;
  lastGap=delta;
  if(data&&!current)status.textContent=gapText('轨迹已变 · 暂示旧盘','軌道変化 · 前の予測','Path changed · previous forecast');
  const left=seedTick+route.length+1-t;
  return !current&&left>5&&t-lastRefresh>=24&&(steady>=3||t-firstGap>=12||left<=12);
 }

 function update(f,d,hit){
  if(!ready||box.hidden)return;
  if(chosen&&(d||hit))cancelPick();
  const k=keyOf(f);
  if(d?.pos&&data){
   const c=lookup(d.pos[0],d.pos[2]);
   const pool=c?.pool;
   observedKey=d.request;
   observedTail=data.at!==d.tick?' · 时点变化':!pool?' · 未覆盖':pool.some(x=>x[0]===d.request)?' · 在预判池内':' · 与预判不符';
   note.textContent='上次实出 '+alias(observedKey)+observedTail;
  }
  const hard=!!(hit||d||!epoch||k.split('/').slice(2).join('/')!==epoch.split('/').slice(2).join('/')||model&&state.tick>=model||route&&state.tick>seedTick+route.length||!data&&state.tick-seedTick>300);
  const refresh=!hard&&trajectoryGap(f);
  if(hard||refresh){
   const start=performance.now(),seed=engine.forecastSeed();if(!seed)return;
   finish('replaced');stats.started++;
   current={start,tick:state.tick,why:refresh?'trajectory':hit?'input':d?'request':k!==epoch?'script/state':model&&state.tick>=model?'expired':'refresh',seedMs:performance.now()-start,bytes:seed.pages.byteLength};
   route=null;resetGap();lastRefresh=refresh?state.tick:-Infinity;
   if(refresh&&data){
    epoch=k;seedTick=state.tick;model=null;
    status.textContent=gapText('修正预判中 · 暂示旧盘','再計算中 · 前の予測','Updating · previous forecast');
   }else{
   lastOrigin=f.hunter_position.slice();epoch=k;seedTick=state.tick;model=null;data=null;inspect=null;$('forecast-title').textContent='地面预判 · 当前站位';clear();names=window.jmrAliases?.()||{};
   status.textContent='从 #'+seedTick+' 向前预演…';
   }
   worker.postMessage({id:++seq,seed,ground:offsets[1]},[seed.pages.buffer]);
  }
 }
 const distanceLine=document.createElement('div');
 distanceLine.id='forecast-distance';
 distanceLine.style.cssText='color:#c1ede5;font-size:12px;font-variant-numeric:tabular-nums;line-height:1.5';
 status.after(distanceLine);
 function draw(){
  if(box.hidden)return;
  const center=state.frame.monster_position;
  const radius=o=>Math.hypot(hunter[0]-o[0],hunter[2]-o[2]).toFixed(1);
  const lang=document.documentElement.lang;
  const [live,disk]=lang==='ja'?['現在距離','予測中心']:lang==='en'?['Distance','To center']:['当前距离','距盘心'];
  const now=radius(center),pred=data&&radius(data.o);
  const text=live+' '+now+(pred&&pred!==now?' · '+disk+' '+pred:'');
  if(distanceLine.textContent!==text)distanceLine.textContent=text;
  if(!data)return;
  const c=inspect||lookup(hunter[0],hunter[2]);
  const group=inspect||c?.group;
  if(c!==lastCell||!list.childNodes.length){
   lastCell=c;list.replaceChildren();
   $('forecast-title').textContent=inspect?'点此返回当前站位':'地面预判 · 当前站位';
   if(!group){
    const r=Math.hypot(hunter[0]-data.o[0],hunter[2]-data.o[2]);
    list.textContent=r>=3000?'站位超出预判半径 3000':r===0?'与预演原点重合，方向未定':!c&&!data.done?'正在计算此站位…':'此分支权重尚未解析';
   }
   else for(const [k,w] of group.pool){
    const row=document.createElement('button'),pct=document.createElement('b');row.type='button';
    row.textContent=k+(names[k]?' · '+names[k]:'');pct.textContent=percent(w);row.append(pct);list.append(row);
    const disk=data,region=group;
    row.disabled=w==null||!/^\d+:\d+$/.test(k);
    row.onclick=()=>{
     let pos=inspect?null:hunter;
     if(!pos&&region.sample){
      const [a,b,l,h]=region.sample,t=(disk.yaw+(a+b)/2)*tau/256,r=(l+h)/2;
      pos=[disk.o[0]+r*Math.sin(t),hunter[1],disk.o[2]+r*Math.cos(t)]
     }
     if(pos)showDetail(k,w,[...pos],disk.id,disk.at)
    };
   }
  }
  const used=[];
  for(const {el,pos,g} of labels){
   const v=pos.clone().project(camera),x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2;
   el.hidden=Math.abs(v.z)>1||x<50||x>innerWidth-50||y<50||y>innerHeight-28||used.some(([a,b])=>Math.abs(x-a)<153&&Math.abs(y-b)<55);
   if(!el.hidden){el.style.left=x+'px';el.style.top=y+'px';el.style.outline=group===g?'1px solid white':'';used.push([x,y])}
  }
 }
 function close(){cancelPick();hideDetail();observedKey=observedTail=note.textContent="";route=null;resetGap();
  finish('replaced');++seq;worker?.terminate();worker=null;ready=false;epoch='';model=data=null;clear();
  engine.listenRange(false);box.hidden=true;btn.setAttribute('aria-pressed','false');document.body.classList.remove('ranging');
 }
 async function open(){
  if(!$('range-box').hidden)$('range-toggle').click();
  if(!$('jmr-monitor').hidden)$('jmr-monitor-button').click();
  box.hidden=false;btn.setAttribute('aria-pressed','true');document.body.classList.add('ranging');
  status.textContent='启动独立预演…';note.textContent='';
  const id=++seq,src=moduleUrl(await txt('engine')+'\n'+"// Ground partition in relative turn units (256 per revolution), game distance.\nconst tau=Math.PI*2,limit=3000;\nconst floatOf=x=>new Float32Array(new Uint32Array([x]).buffer)[0];\nconst point=(o,yaw,u,r,g)=>[o[0]+Math.sin((u+yaw)*tau/256)*r,g,o[2]+Math.cos((u+yaw)*tau/256)*r];\nfunction splitTest(q,pos,box,draws){\n const roll=draws.at(-1),sites=[];let generation=-1,retry=-1;\n const [a,b,l,h]=box;\n let end=100,weighted=false,checked=false,unsupported=false,cut=null;\n const dist=Math.hypot(...pos.map((x,i)=>x-q.origin[i]));\n if(q.tests.some(([op])=>[29,46,22].includes(op))&&q.target.some((x,i)=>Math.abs(x-pos[i])>.01))unsupported=true;\n for(const [op,x,y,n] of q.tests){\n  const code=emc[q.path[n-1]];\n  if(op===99)unsupported=true;\n  if(op===2){\n   if(x!==generation){\n    generation=x;\n    const site=q.path[n-1];\n    retry=sites.indexOf(site);sites.push(site);\n    if(sites.length>draws.length)break;\n   }\n   if(y!==draws[sites.length-1]||code!==2)unsupported=true;\n   weighted=true;checked=false;\n  }\n  if(op===3&&code===2){\n   if(y!==draws[sites.length-1]||!weighted)unsupported=true;\n   checked=true;if(sites.length===draws.length&&x>roll)end=Math.min(end,x);\n  }\n  if(op===29||op===46){\n   if((y&65535)!==q.angle)unsupported=true;\n   for(const t of (op===29?[-x,x]:[0]))if(t>a&&t<b&&!cut)cut=[0,t];\n  }\n  if(op===22){\n   const radius=floatOf(x),value=floatOf(y);\n   if(Math.abs(value-dist)>.05||![11,22].includes(code)||!Number.isFinite(radius+value))unsupported=true;\n   const t=Math.sqrt(Math.max(0,radius**2-(q.origin[1]-pos[1])**2));\n   if(t>l&&t<h&&!cut)cut=[2,t];\n  }\n }\n if(weighted&&!checked)unsupported=true;\n const next=sites.length>draws.length;\n const stop=next?q.tests.filter(t=>t[0]===2).at(draws.length)?.[3]:undefined;\n if(q.path.slice(0,stop).some(pc=>!allowed.has(emc[pc])))unsupported=true;\n return {cut,end,unsupported,next,retry};\n}\nconst allowed=new Set([0x98,0,1,2,10,11,0x11,0x14,0x16,0x1c,0x1d,0x20,0x24,0x2e,0x35,0x3f,0x4b,0x4e,0x54,0x5f,0x61,0x6a,0x6e,0x6f,0x79,0x82,0x83,0x90,0x92,0x96,0x97,0x9b,255]);\nconst scriptRanges=[[8176,8199,2],[8304,8403,9],[8432,8447,11],[8496,8513,15],[8736,8808,28],[9392,9404,49],[9440,9579,52],[9600,9634,54],[9648,9712,55],[9728,9851,56],[9904,9967,58],[9968,10000,59],[10016,10097,60],[10112,10144,61],[10160,10202,62],[10240,10377,65],[10384,10425,66],[10448,10526,68],[10528,10560,69],[10592,10616,71],[10624,10659,72],[10672,10706,73],[10720,10792,74],[10864,10899,79],[10912,10988,80],[10992,11018,81],[11024,11049,82],[11072,11135,84],[11136,11175,85],[11184,11216,86],[11248,11272,88],[11280,11312,89],[11376,11400,92],[11408,11443,93],[11472,11504,95],[11520,11560,96],[11584,11622,98],[11632,11745,99],[11776,11800,101],[11808,11832,102],[11840,11882,103],[11888,11912,104],[11968,11992,108],[12416,12474,117],[12720,12808,122],[12816,12851,123],[12896,13047,126],[13056,13099,127],[13104,13346,128],[13360,13405,129],[13408,13461,130],[13472,13497,131],[13504,13599,132],[13600,13637,133],[13664,13702,135],[13712,13856,136],[13872,13930,137],[14016,14059,139],[14064,14136,140],[14144,14176,141],[14192,14414,142],[14416,14459,143],[14464,14507,144],[14512,14555,145],[14560,14603,146],[14608,14651,147],[14656,14699,148],[14704,14747,149],[14752,14795,150],[14800,14843,151],[14848,14891,152],[14896,14939,153],[14944,14987,154],[14992,15035,155],[15040,15083,156],[15088,15131,157],[15136,15179,158],[15184,15227,159],[15232,15247,160],[15248,15275,161],[15280,15286,162],[15296,15302,163],[15360,15375,167],[15376,15391,168],[15392,15407,169],[15408,15423,170],[15424,15439,171],[15440,15455,172],[15456,15471,173],[15472,15487,174],[15488,15503,175],[15504,15519,176],[15520,15535,177],[15536,15551,178],[15552,15567,179]];\nfunction fixedRoute(pc,q){\n const p=q.path,last=p.at(-1),r=scriptRanges.find(([lo,hi])=>pc-3>=lo&&last<=hi);\n if(!r||p[0]!==pc||emc[pc-3]!==0||emc[last]!==0||!q.key)return null;\n if(p.some((x,i)=>x<pc||x>last||(i&&x<=p[i-1])||(i<p.length-1&&![0x6f,0x92,0x98,0x6a].includes(emc[x]))))return null;\n if(q.tests.some(([op])=>[2,22,29,46,99].includes(op)))return null;\n const key=i=>emc[i+1]+':'+emc[i+2];\n return key(last)===q.key?{script:r[2],from:key(pc-3),to:q.key}:null;\n}\nasync function partition(sim,d,g,send,cancel,pc=-1,single=null,detail=null){\n const check=await sim.sample(d,d.pos,0,999);\n if(check.key!==d.request||check.path.map(x=>x.toString(16)).join()!==d.path.join())throw Error('预演现场复核失败');\n const o=check.origin,yaw=check.angle/256;\n const queue=detail?[[0,0,0,0]]:[[-128,128,0,limit]],cells=[];\n const leaf=q=>detail&&q.key===detail.key?q.key+'@'+entryKey(q):q.key??'本帧无新指令';\n if(detail)single=detail.pos;\n const dx=d.pos[0]-o[0],dz=d.pos[2]-o[2];\n const focus=[((Math.atan2(dx,dz)*256/tau-yaw+640)%256)-128,Math.hypot(dx,dz)];\n let calls=0,last=performance.now(),sent=0;\n while(queue.length&&!cancel()){\n  const box=queue.pop(),[a,b,l,h]=box;\n  const pos=single||point(o,yaw,(a+b)/2,(l+h)/2,g),pool={};\n  let cut=null,bad=false;\n  async function enumerate(prefix){\n   const totals={};let valid=0;\n   for(let roll=0;roll<100&&!bad&&!cut;){\n    const draws=[...prefix,roll];\n    let q;try{q=await sim.sample(d,pos,0,draws,true)}catch(err){if(String(err).includes('条件过多')){bad=true;break}throw err}calls++;\n    const t=splitTest(q,pos,box,draws);\n    if(t.cut){cut=t.cut;break}\n    if(q.angle!==check.angle||q.origin.some((x,i)=>Math.abs(x-o[i])>.01)||t.unsupported||t.end<=roll){bad=true;break}\n    const weight=t.end-roll;roll=t.end;\n    if(t.next&&t.retry===prefix.length)continue;\n    if(t.next&&(t.retry>=0||draws.length>=8)||!t.next&&!q.key){bad=true;break}\n    const branch=t.next?await enumerate(draws):{[leaf(q)]:1};\n    if(bad||cut)break;\n    valid+=weight;\n    for(const [k,v] of Object.entries(branch))totals[k]=(totals[k]||0)+v*weight;\n   }\n   // A return to this same draw without issuing an action consumes a new\n   // random value. Report weights conditional on an accepted request.\n   if(!valid&&!cut)bad=true;\n   for(const k in totals)totals[k]/=valid;\n   return totals;\n  }\n  let weights;try{weights=await enumerate([])}finally{sim.releaseRoll()}\n  for(const [k,v] of Object.entries(weights))pool[k]=Number((100*v).toFixed(10));\n  if(detail){send({pool:bad?null:Object.entries(pool)});return}\n  if(cut){\n   const [i,t]=cut,left=box.slice(),right=box.slice();left[i+1]=right[i]=t;\n   // Visit the branch containing the hunter first; never infer a pool from a neighbour.\n   if(focus[i/2]>=t)queue.push(left,right);else queue.push(right,left);\n  }else{\n   cells.push({box,pool:bad?null:Object.entries(pool).sort(([x],[y])=>x.localeCompare(y))});\n  }\n  if(!queue.length||cells.length>sent&&(!sent||performance.now()-last>140)){\n   sent=cells.length;\n   send({fixed:!queue.length&&cells.length===1&&cells[0].pool?.length===1&&cells[0].pool[0][0]===check.key&&cells[0].pool[0][1]===100?fixedRoute(pc,check):null,cells,o,yaw,calls,done:!queue.length,at:d.tick});\n   if(queue.length)await new Promise(r=>setTimeout(r,0));last=performance.now();\n  }\n  if(calls>2400)throw Error('本次条件过多');\n }\n}\nlet branchSource,detailJob,detailSerial=0;\nfunction entryKey(q){\n const pc=q.path.at(-1);\n if(!q.key||pc==null)return '—';\n const calls=q.path.filter(x=>emc[x]===20);\n return [...calls,pc].map(x=>x.toString(16)).join('>');\n}\nasync function branchDetail(sim,m,source,send){\n const {pos,key,serial}=m,stop=()=>serial!==detailSerial||!!job;\n if(!source||source.id!==m.id)throw Error('expired');\n const {d}=source;\n const restore=()=>{sim.releaseRoll();sim.startForecast(d);sim.loadDecision(d)};\n restore();\n try{\n  let pool;\n  await partition(sim,d,pos[1],r=>pool=r.pool,stop,-1,null,{pos,key});\n  if(stop())return;\n  if(!pool?.length)throw Error('unresolved');\n  const rows=pool.filter(([k])=>k.startsWith(key+'@')).map(([k,w])=>({entry:k.split('@')[1],weight:w}));\n  if(!rows.length||Math.abs(rows.reduce((s,x)=>s+x.weight,0)-m.weight)>.001)throw Error('changed');\n  send(rows);\n  const todo=new Set(rows);\n  let last=performance.now();\n  for(let n=0;n<384&&todo.size&&!stop();n++){\n   if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now();if(stop())return}\n   if(await sim.sample(d,pos,n)!==key)continue;\n   const path=sim.lastPath.join(',');\n   const route=entryKey({key,path:sim.lastPath.map(x=>parseInt(x,16))});\n   const hit=[...todo].filter(x=>route===x.entry||route.endsWith('>'+x.entry)).sort((a,b)=>b.entry.length-a.entry.length)[0];\n   if(!hit)continue;\n   try{\n    sim.startForecast(d);sim.branchSkip(n);\n    await sim.advance(pos,d.damage);\n    const first=sim.takeDecision();\n    if(first?.request!==key||first.path.join(',')!==path)continue;\n    hit.skip=n;\n    for(let i=0;i<480&&!stop();i++){\n     await sim.advance();\n     const next=sim.takeDecision();\n     if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now()}\n     if(!next)continue;\n     sim.loadDecision(next);\n     let best=null,complete=false;\n     await partition(sim,next,pos[1],r=>{\n      if(!r.cells)return;\n      for(const c of r.cells)for(const [k,v] of c.pool||[]){\n       if(/^\\d+:\\d+$/.test(k)&&(!best||v>best[1]||v===best[1]&&k.startsWith('7:')&&!best[0].startsWith('7:')))best=[k,v]\n      }\n      complete=r.done&&r.cells.every(c=>c.pool?.length);\n     },()=>stop()||best?.[1]===100&&best[0].startsWith('7:'));\n     if(best&&(complete||best[1]===100))hit.best=best;\n     break\n    }\n   }catch(err){console.warn('branch replay',String(err))}\n   finally{restore()}\n   hit.done=true;todo.delete(hit);send(rows);\n  }\n  for(const r of todo)r.done=true;\n  send(rows)\n }finally{restore()}\n}\nlet pickJob;\nasync function matchPick(sim,m){\n const {seed,pos,key,entry,skip}=m;\n try{\n  sim.releaseRoll();sim.startForecast(seed);sim.loadDecision(seed);\n  const tryRoll=async n=>{\n   if(await sim.sample(seed,pos,n)!==key)return null;\n   const path=sim.lastPath,route=entryKey({key,path:path.map(x=>parseInt(x,16))});\n   if(route===entry||route.endsWith('>'+entry))return {n,path:path.join(','),rng:sim.rngState()};\n   return null\n  };\n  const first=await tryRoll(skip);\n  if(first)return first;\n  let last=performance.now();\n  for(let i=0;i<384;i++){\n   if(i===skip)continue;\n   const ok=await tryRoll(i);if(ok)return ok;\n   if(performance.now()-last>30){await new Promise(r=>setTimeout(r,0));last=performance.now()}\n  }\n  return null\n }finally{\n  sim.releaseRoll();\n  if(branchSource){sim.startForecast(branchSource.d);sim.loadDecision(branchSource.d)}\n }\n}\nlet pending=new Map(),boot,emc,job,running=false;\nfunction sideProvider(page){return new Promise((resolve,reject)=>{pending.set(page,{resolve,reject});postMessage({page})})}\nasync function processQueue(){\n if(running)return;running=true;\n while(job||detailJob||pickJob){\n  if(pickJob){\n   const m=pickJob;pickJob=null;\n   try{postMessage({pick:m.pick,value:await matchPick(await boot,m)})}\n   catch(e){postMessage({pick:m.pick,value:null})}\n   continue\n  }\n  if(!job&&detailJob){\n   const m=detailJob;detailJob=null;\n   const send=rows=>{if(m.serial===detailSerial)postMessage({detail:true,serial:m.serial,rows})};\n   try{await branchDetail(await boot,m,branchSource,send)}catch(e){send(null)}\n   continue\n  }\n  const {seed,ground,id}=job;job=null;\n  const start=performance.now();\n  let initMs=0,forwardMs=0;\n  const poses=[];let sentPath=false;const send=data=>postMessage({id,...data,poses:sentPath?undefined:(sentPath=true,poses),initMs,forwardMs,totalMs:performance.now()-start});\n  try{\n   const sim=await boot;sim.startForecast(seed);initMs=performance.now()-start;\n   let last=performance.now();\n   for(let i=0;i<480&&!job;i++){\n    const {frame:f}=await sim.advance();\n    const d=sim.takeDecision();\n    if(!d)poses.push([...f.monster_position,f.angle,f.motion_index,f.script]);\n    if(d){\n     if(d.error)throw Error(d.error);\n     branchSource={id,d};sim.loadDecision(d);forwardMs=performance.now()-start-initMs;\n     await partition(sim,d,ground,send,()=>!!job,Number(seed.frame.script));break;\n    }\n    if(i===479)send({error:'480 帧内未见请求'});\n    if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now()}\n   }\n  }catch(e){send({error:String(e)})}\n }\n running=false;\n}\nonmessage=({data:m})=>{\n if(m.pick){pickJob=m;processQueue();return}\n if(m.cancelDetail){detailSerial=m.cancelDetail;detailJob=null;return}\n if(m.detail){detailSerial=m.serial;detailJob=m;processQueue();return}\n if(m.init){emc=m.emc;boot=createEngine({...m.init,sideProvider,experimentalUnitManager:true,researchOnly:true});boot.then(()=>postMessage({ready:true}),e=>postMessage({error:String(e)}));return}\n if(m.page!==undefined){const p=pending.get(m.page);pending.delete(m.page);if(m.error)p.reject(Error(m.error));else p.resolve(m.value);return}\n job=m;processQueue();\n};\n");
  if(seq!==id){URL.revokeObjectURL(src);return}
  const w=worker=new Worker(src,{type:'module'});URL.revokeObjectURL(src);
  w.onerror=ev=>{status.textContent=ev.message};
  w.onmessage=async({data:m})=>{
   if(worker!==w)return;if(m.pick){if(m.pick===pickSerial)pickWait?.(m.value);return}if(m.detail){detailReply(m);return}
   if(m.page!==undefined){try{w.postMessage({page:m.page,value:await sideProvider(m.page)})}catch(e){w.postMessage({page:m.page,error:String(e)})}return}
   if(m.ready){ready=true;engine.listenRange(true,true);status.textContent='等待战斗开始';if(state.tick)update(state.frame);return}
   if(m.id&&m.id!==seq)return;
   if(m.error){route=null;if(current)current.error=m.error;finish('errors');clear();data=null;status.textContent=m.error;return}
   if(!current)return;
   Object.assign(current,{at:m.at,calls:m.calls,initMs:m.initMs,forwardMs:m.forwardMs,splitMs:m.totalMs-m.forwardMs-m.initMs});
   if(m.at>state.tick){
    if(m.poses)route=m.poses;
    if(current.why==='trajectory'&&data&&!m.done)return;
    const t=performance.now();paint(m);m.caption=status.textContent;
    current.firstMs??=Math.round(t-current.start);current.paintMs=(current.paintMs||0)+performance.now()-t;
    if(m.done)finish('finished');
   }else{finish('late');clear();data=null;epoch='';status.textContent="本次预演未赶上选招"}
  };
  const wasmBytes=await bytes('aiwasm'),snapshotGzip=raw('snapshot');
  if(w===worker)w.postMessage({init:{metadata,wasmBytes,snapshotGzip},emc:Uint8Array.from(atob(emcData),x=>x.charCodeAt(0))},[wasmBytes.buffer,snapshotGzip.buffer]);
 }
 $('forecast-title').onclick=()=>{inspect=null;lastCell=null};
 btn.onclick=()=>box.hidden?open().catch(e=>status.textContent=String(e)):close();
 $('range-toggle').addEventListener('click',()=>{if(!box.hidden)close()},true);
 return {beforePick,checkPick,draw,update};
}
const forecast=makeForecast();

const postureButton=$('hunter-posture');
let wantedDown=false,appliedDown=null;
function applyPosture(){
 if(wantedDown===appliedDown||!engine.setDown(wantedDown))return false;
 appliedDown=wantedDown;
 postureButton.textContent=appliedDown?'猎人摔倒':'猎人站立';
 postureButton.setAttribute('aria-pressed',String(appliedDown));
 return true;
}
applyPosture();
postureButton.onclick=()=>{
 wantedDown=!wantedDown;
 // A pending native update will apply the input at its next safe boundary.
 if(applyPosture()&&state.tick)forecast.update(state.frame,null,true);
};

 async function poll(){if(paused){setTimeout(poll,50);return}const started=performance.now();try{const input=pendingInput;pendingInput=undefined;const parts=window.jlgParts,readyForHit=engine.tick>=metadata.startTick,request=readyForHit&&parts.take(),before=request&&engine.partState(),hit=!!request||pendingHits>0&&readyForHit;if(hit&&!request)pendingHits--;const selected=await forecast.beforePick(input,hit);state=await engine.advance(input,request||hit);if(hit||state.tick%6===0)parts.update(engine.partState(),before,state.frame);rateCount++;if(performance.now()-rateStart>=1000){rate=rateCount*1000/(performance.now()-rateStart);rateStart=performance.now();rateCount=0}err.textContent='';$('status').textContent=`本机原程序运行中 · 第 ${state.tick} 次更新`;const f=state.frame,combat=engine.combatState();window.jmrObserve?.(f);try{const d=engine.takeDecision();forecast.checkPick(selected,d);ranges.accept(d);const changed=applyPosture();forecast.update(f,d,hit||changed)}catch(error){console.warn(error)}if(input&&!pendingInput)hunter.splice(0,3,...f.hunter_position);monster.pos.set(f.monster_position[0]-offsets[0],f.monster_position[1]-offsets[1],f.monster_position[2]-offsets[2]);monster.yaw=(f.angle&65535)*Math.PI*2/65536;monster.syncTransform();applyOriginalPose(f);$('stats').textContent=`怪物动作 ${f.action.slice(0,2).join(':')}  脚本组 ${f.group}\n动画 0x${f.motion_index.toString(16)}  帧 ${f.motion_frame.toFixed(1)}（原骨骼）\n距离 ${f.distance.toFixed(1)}  更新耗时 ${(state.tick_seconds*1000).toFixed(1)} ms  实际 ${rate.toFixed(1)} 次/秒\n体力 ${combat.hp} / ${combat.maxHp}  ${combat.enraged?'愤怒':'普通'}
猎人坐标 ${f.hunter_position.map(x=>x.toFixed(0)).join(', ')}`;setTimeout(poll,Math.max(0,1000/30-(performance.now()-started)))}catch(e){$('status').textContent='原程序运行已停止';err.textContent=e.stack||String(e)}}
 function draw(now){const dt=Math.min(.1,(now-lastFrame)/1000);lastFrame=now;const dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,dz=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;if(dx||dz){let l=Math.max(1,Math.hypot(dx,dz)),forward=new THREE.Vector3().subVectors(controls.target,camera.position).setY(0).normalize(),right=new THREE.Vector3(-forward.z,0,forward.x);hunter[0]+=(right.x*dx-forward.x*dz)/l*1750*dt;hunter[2]+=(right.z*dx-forward.z*dz)/l*1750*dt;if(now-lastSend>1000/30){send();lastSend=now}}player.position.set(hunter[0]-offsets[0],hunter[1]-offsets[1]+70,hunter[2]-offsets[2]);const w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;camera.clearViewOffset();camera.updateProjectionMatrix()}const nextTarget=new THREE.Vector3(hunter[0]-offsets[0],70,hunter[2]-offsets[2]),shift=nextTarget.clone().sub(controls.target);camera.position.add(shift);controls.target.copy(nextTarget);controls.update();renderer.render(scene,camera);ranges.draw();forecast.draw();requestAnimationFrame(draw)}
 applyOriginalPose(initial);poll();requestAnimationFrame(draw);
}catch(e){$('status').textContent='模型初始化失败';err.textContent=e.stack||String(e)}

}