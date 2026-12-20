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
 window.jlgParts.init(engine.partState());const initial=engine.snapshot(),offsets=[initial.monster_position[0],0,initial.monster_position[2]],hunter=[initial.monster_position[0],0,initial.monster_position[2]+1800],keys=new Set(), clipCache=new Map();let lastSend=0,lastFrame=performance.now(), state={frame:initial}, pendingMotion=null, clipKey=null, follow=true, initializedHunter=true, pointerDown=null,pendingInput=hunter.slice(),pendingHits=0,paused=true,rateStart=performance.now(),rateCount=0,rate=0;
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(50000,50000),new THREE.MeshStandardMaterial({color:0x36423e,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-1;scene.add(ground);
  const joystick=$('joystick'),stick=$('stick'),joy={x:0,y:0,id:null};function joyMove(ev){const r=joystick.getBoundingClientRect(),radius=r.width*.36;let x=(ev.clientX-r.left-r.width/2)/radius,y=(ev.clientY-r.top-r.height/2)/radius;const n=Math.hypot(x,y);if(n>1){x/=n;y/=n}joy.x=x;joy.y=y;stick.style.transform=`translate(${x*radius}px,${y*radius}px)`}joystick.addEventListener('pointerdown',ev=>{ev.preventDefault();joy.id=ev.pointerId;joystick.setPointerCapture(ev.pointerId);joyMove(ev)});joystick.addEventListener('pointermove',ev=>{if(ev.pointerId===joy.id)joyMove(ev)});function joyEnd(ev){if(ev.pointerId!==joy.id)return;joy.id=null;joy.x=joy.y=0;stick.style.transform=''}joystick.addEventListener('pointerup',joyEnd);joystick.addEventListener('pointercancel',joyEnd);
 controls.target.set(hunter[0]-offsets[0],70,hunter[2]-offsets[2]);camera.position.copy(controls.target).add(new THREE.Vector3(0,300,2000));controls.update();monster.pos.set(initial.monster_position[0]-offsets[0],0,initial.monster_position[2]-offsets[2]);monster.yaw=(initial.angle&65535)*Math.PI*2/65536;monster.syncTransform();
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
  const auraCanvas=document.createElement('canvas');auraCanvas.width=auraCanvas.height=96;
 const pen=auraCanvas.getContext('2d'),halo=pen.createRadialGradient(48,48,16,48,48,47);
 halo.addColorStop(0,'#23091eff');halo.addColorStop(.57,'#760d45da');halo.addColorStop(1,'#ff286600');
 pen.fillStyle=halo;pen.fillRect(0,0,96,96);pen.textAlign='center';pen.textBaseline='middle';pen.font='bold 51px sans-serif';pen.fillStyle='#fff1ce';pen.fillText('狞',48,50);
 const badge=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(auraCanvas),depthWrite:false,depthTest:false,sizeAttenuation:false,transparent:true});
 const auras=[0,1].map(()=>{const s=new THREE.Sprite(badge);s.renderOrder=999;s.scale.setScalar(.047);s.visible=false;scene.add(s);return s});
 const jointPos=new THREE.Vector3();
 function updateAuras(){
  const parts=engine.hyperParts();
  for(let i=0;i<2;i++){
   const mark=auras[i],part=parts[i];mark.visible=false;if(!part)continue;
   mark.position.set(0,0,0);let n=0;
   for(const j of part.joints){
    const idx=mesh.remapTable[j],bone=monster.boneObjs[idx];
    if(!bone||mesh.bones[idx].boneId!==j)continue;
    mark.position.add(bone.getWorldPosition(jointPos));n++
   }
   if(n){mark.position.divideScalar(n);mark.visible=true}
  }
 }
 function applyOriginalPose(f){const bones=engine.boneMatrices(),scale=engine.modelScale();if(bones.length!==monster.boneObjs.length||scale.some(x=>!Number.isFinite(x)||x===0))throw Error('原模型骨骼或尺寸不匹配');monster.root.scale.set(...scale);monster.animGroup.position.set(0,0,0);monster.animGroup.quaternion.identity();const rootWorld=new THREE.Vector3(...bones[0].slice(0,3));rootWorld.sub(new THREE.Vector3(...f.monster_position)).applyAxisAngle(new THREE.Vector3(0,1,0),-monster.yaw);rootWorld.set(rootWorld.x/scale[0],rootWorld.y/scale[1],rootWorld.z/scale[2]);for(let i=0;i<bones.length;i++){const b=monster.boneObjs[i],v=bones[i];if(i===0)b.position.copy(rootWorld);else b.position.set(v[4],v[5],v[6]);b.quaternion.set(v[8],v[9],v[10],v[11]).normalize();b.scale.set(v[12],v[13],v[14])}monster.root.updateMatrixWorld(true);monster.skeleton.update();updateAuras()}

 function changeHunter(x,z){hunter[0]=x+offsets[0];hunter[2]=z+offsets[2];send()}
 canvas.addEventListener('pointerdown',ev=>{pointerDown=[ev.clientX,ev.clientY]});canvas.addEventListener('pointerup',ev=>{if(!pointerDown||Math.hypot(ev.clientX-pointerDown[0],ev.clientY-pointerDown[1])>6)return;pointerDown=null;const r=canvas.getBoundingClientRect(),v=new THREE.Vector2((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);const ray=new THREE.Raycaster();ray.setFromCamera(v,camera);const hit=ray.intersectObject(ground)[0];if(hit&&!forecast.probe(hit.point))changeHunter(hit.point.x,hit.point.z)});
 window.addEventListener('keydown',e=>{if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())){keys.add(e.key.toLowerCase());e.preventDefault()}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());$('recenter').onclick=()=>{const t=new THREE.Vector3(hunter[0]-offsets[0],70,hunter[2]-offsets[2]);controls.target.copy(t);camera.position.copy(t).add(new THREE.Vector3(0,300,2000));controls.update()};$('near').onclick=()=>{if(state?.frame){const m=state.frame.monster_position;hunter.splice(0,3,m[0]+3,m[1]+4,m[2]+12);send()}};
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

 const probeButton=$('probe-floor');
 let probing=false,probePos=null,probePool=null;
 function probeMode(on){
  probing=on;probePos=probePool=inspect=lastCell=null;
  probeButton.textContent=on?'退出查点':'查询地面点';
  probeButton.setAttribute('aria-pressed',String(on));
  probeButton.style.background=on?'#126c66':'';
  pin.visible=false;
 }
 const pin=new THREE.Mesh(new THREE.SphereGeometry(27,12,8),new THREE.MeshBasicMaterial({color:0xffdf73}));
 pin.visible=false;scene.add(pin);
 function probe(p){
  if(!probing||box.hidden)return false;
  if(!data||!worker){list.textContent='等待预演到达选招帧';return true}
  probePos=[p.x+offsets[0],hunter[1],p.z+offsets[2]];
  pin.position.set(p.x,30,p.z);pin.visible=true;
  inspect=lastCell=probePool=null;
  worker.postMessage({id:seq,point:probePos});
  return true;
 }
 probeButton.onclick=()=>probeMode(!probing);
 
 let pendingPoint=null,pointTime=0;
 function matchesPoint(p,x,z){return p&&Math.abs(p[0]-x)<.001&&Math.abs(p[2]-z)<.001}
 function poolAt(c,x,z){return c?.pool|| (matchesPoint(data?.standing?.pos,x,z)?data.standing.pool:null)}
 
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
  root.clear();labels.forEach(x=>x.el.remove());labels=[];lastCell=null;list.replaceChildren();
 }
 function lookup(x,z){
  if(!data)return null;
  const dx=x-data.o[0],dz=z-data.o[2],r=Math.hypot(dx,dz),a=((Math.atan2(dx,dz)*256/tau-data.yaw+640)%256)-128;
  if(r===0)return null;
  return data.cells.find(c=>{const [u,v,l,h]=c.box;return a>=u&&a<v&&r>=l&&r<h});
 }
 // Split shared edges at all radial and angular endpoints. Flood only through
 // complete equal weight vectors, including the seam behind the monster.
 function paint(m){
  clear();data=m;pendingPoint=null;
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
  model=m.at;status.textContent='预计 #'+m.at+' · '+groups.length+' 个区域'+(m.done?(m.cells.some(c=>!c.pool)?' · 空白区可点选查询':''):' · 计算中');
  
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
   const pool=poolAt(c,d.pos[0],d.pos[2]);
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
   probePos=probePool=null;pin.visible=false;lastOrigin=f.hunter_position.slice();epoch=k;seedTick=state.tick;model=null;data=null;inspect=null;$('forecast-title').textContent='地面预判 · 当前站位';clear();names=window.jmrAliases?.()||{};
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
  if(probing){
   if(!probePos){$('forecast-title').textContent='点地面查权重 · 猎人不移动';list.replaceChildren();return}
   if(!probePool){list.textContent='正在按选招帧查询…';return}
  }
  const c=inspect||lookup(hunter[0],hunter[2]);
  const [px,py,pz]=hunter;
  const point=!inspect&&!c?.group&&matchesPoint(data.standing?.pos,px,pz)?data.standing:null;
  const group=probing?probePool:inspect||c?.group||point;
  if(current?.why!=='trajectory'&&!group&&c&&data.done&&!point&&!pendingPoint&&performance.now()-pointTime>=100){
   pendingPoint=[px,py,pz];pointTime=performance.now();
   worker.postMessage({id:seq,point:pendingPoint});
  }
  if((probing?probePool:point||c)!==lastCell||!list.childNodes.length){
   lastCell=probing?probePool:point||c;list.replaceChildren();
   $('forecast-title').textContent=probing?'黄点 · 选招帧单点权重':inspect?'点此返回当前站位':point?'当前站位 · 单点权重':'地面预判 · 当前站位';
   if(!group){
    const r=Math.hypot(hunter[0]-data.o[0],hunter[2]-data.o[2]);
    list.textContent=r>=3000?'站位超出预判半径 3000':r===0?'与预演原点重合，方向未定':!c&&!data.done?'正在计算此站位…':c?'正在计算当前站位…':'此分支权重尚未解析';
   }
   else for(const [k,w] of group.pool){
    const row=document.createElement('button'),pct=document.createElement('b');row.type='button';
    row.textContent=k+(names[k]?' · '+names[k]:'');pct.textContent=w==null?'':percent(w);row.append(pct);list.append(row);
    const disk=data,region=group;
    row.disabled=w==null||!/^\d+:\d+$/.test(k);
    row.onclick=()=>{
     let pos=probing?probePos:inspect?null:hunter;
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
  probeMode(false);finish('replaced');++seq;worker?.terminate();worker=null;ready=false;epoch='';model=data=null;clear();
  engine.listenRange(false);box.hidden=true;btn.setAttribute('aria-pressed','false');document.body.classList.remove('ranging');
 }
 async function open(){
  if(!$('jmr-monitor').hidden)$('jmr-monitor-button').click();
  box.hidden=false;btn.setAttribute('aria-pressed','true');document.body.classList.add('ranging');
  status.textContent='启动独立预演…';note.textContent='';
  const id=++seq,src=moduleUrl(await txt('engine')+'\n'+"// Ground partition in relative turn units (256 per revolution), game distance.\nconst tau=Math.PI*2,limit=3000;\nconst floatOf=x=>new Float32Array(new Uint32Array([x]).buffer)[0];\nconst point=(o,yaw,u,r,g)=>[o[0]+Math.sin((u+yaw)*tau/256)*r,g,o[2]+Math.cos((u+yaw)*tau/256)*r];\n// Offset circles intersect a polar cell over a range of radii. Keep the\n// transition strip unresolved instead of assigning it the centre's pool.\nfunction offsetCut(x,z,radius,a,b,l,h){\n const length=Math.hypot(x,z);\n const theta=Math.atan2(x,z)*256/tau;\n const proj=u=>length*Math.cos((u-theta)*tau/256);\n const v=[proj(a),proj(b)];\n for(const u of [theta,theta-256,theta+256,theta-128,theta+128])if(u>=a&&u<=b)v.push(proj(u));\n const lo=Math.min(...v),hi=Math.max(...v);\n const r=Math.max(l,Math.min(hi,h));\n const d2=(r,p)=>r*r-2*r*p+length*length;\n if(d2(r,hi)>=radius**2||Math.max(d2(l,lo),d2(h,lo))<=radius**2)return null;\n // Conservative triangle inequality for the inner and outer full annuli.\n for(const t of [Math.abs(radius-length),radius+length])if(t>l+.01&&t<h-.01)return [2,t];\n return false;\n}\nfunction splitTest(q,pos,box,draws,exact=false,origins=[]){\n const roll=draws.at(-1),sites=[];let generation=-1,prior=-1,stop;\n const [a,b,l,h]=box;\n let end=100,weighted=false,checked=false,unsupported=false,cut=null;\n const dist=Math.hypot(...pos.map((x,i)=>x-q.origin[i]));\n for(const [op,x,y,entry] of q.tests){\n  const n=entry&65535;\n  if(!exact&&(entry&65536))unsupported=true;\n  const code=emc[q.path[n-1]];\n  if(op===99)unsupported=true;\n  if(op===100){prior=x;continue}\n  if(op===2){\n   if(x!==generation){\n    generation=x;\n    const site=q.path[n-1]+\":\"+prior;\n    sites.push(site);\n    if(sites.length>draws.length){stop=n;break}\n   }\n   if(y!==draws[sites.length-1]||code!==2)unsupported=true;\n   weighted=true;checked=false;\n  }\n  if(op===3&&code===2){\n   if(y!==draws[sites.length-1]||!weighted)unsupported=true;\n   checked=true;if(sites.length===draws.length&&x>roll)end=Math.min(end,x);\n  }\n  if(op===29||op===46){\n   if(!exact&&(y&65535)!==q.angle)unsupported=true;\n   for(const t of (op===29?[-x,x]:[0]))if(t>a&&t<b&&!cut)cut=[0,t];\n  }\n  if(op===22&&!exact){\n   const radius=floatOf(x),value=floatOf(y);\n   if(!Number.isFinite(radius+value))unsupported=true;\n   // 0x8e3c8 takes the absolute vertical difference, constant on the floor.\n   if(code===0x73){if(Math.abs(value-Math.abs(pos[1]-q.origin[1]))>.05)unsupported=true;continue}\n   if(code===0x58||code===11&&!origins[0]?.some(Boolean)){\n    if(Math.abs(value-Math.hypot(pos[0]-q.origin[0],pos[2]-q.origin[2]))>.05)unsupported=true;\n    if(radius>l&&radius<h&&!cut)cut=[2,radius];continue\n   }\n   if(code===11&&origins.length){\n    const [dx,dz]=origins[0],yaw=q.angle*tau/65536;\n    if(dx||dz){\n     const x=q.origin[0]+dx*Math.cos(yaw)+dz*Math.sin(yaw);\n     const z=q.origin[2]+dz*Math.cos(yaw)-dx*Math.sin(yaw);\n     if(!Number.isFinite(x+z)||Math.abs(Math.hypot(pos[0]-x,pos[2]-z)-value)>.05){unsupported=true;continue}\n     const edge=offsetCut(dx,dz,radius,a,b,l,h);\n     if(edge===false)unsupported=true;else if(edge&&!cut)cut=edge;\n     continue\n    }\n   }\n   if(Math.abs(value-dist)>.05||![11,22,0x77,0x7c].includes(code))unsupported=true;\n   const t=Math.sqrt(Math.max(0,radius**2-(q.origin[1]-pos[1])**2));\n   if(t>l&&t<h&&!cut)cut=[2,t];\n  }\n }\n // 0x89270 compares the unsigned relative bearing against two byte endpoints.\n if(!exact)for(const pc of q.path){\n  if(emc[pc]!==0x6c||emc[pc+1]!==0)continue;\n  if(emc[pc+2]!==0||q.target.some((x,i)=>Math.abs(x-pos[i])>.01)){unsupported=true;continue}\n  for(const val of [emc[pc+3],emc[pc+4]]){\n   const t=val>127?val-256:val;\n   if(t>a&&t<b&&!cut)cut=[0,t];\n  }\n }\n if(weighted&&!checked)unsupported=true;\n const next=sites.length>draws.length;\n\n if(q.path.slice(0,stop).some(pc=>!allowed.has(emc[pc])&&!(emc[pc]===0x80&&[0,2,255].includes(emc[pc+1]))))unsupported=true;\n return {cut,end,unsupported,next,sites};\n}\nconst allowed=new Set([0x60,0x8e,0xa5,0x41,0x75,0x31,0x66,0x59,0x5a,0x70,0x7c,0x39,0x76,0x48,0x58,0x6d,0x72,0x73,0x87,0x91,0x29,0x3a,0x2a,0x64,0x65,0x69,0x77,0x78,0x84,0x98,0x43,0x6c,0,1,2,10,11,0xc,0x68,0x11,0x14,0x16,0x1c,0x1d,0x20,0x24,0x2e,0x35,0x3f,0x4b,0x4e,0x54,0x5f,0x61,0x6a,0x6e,0x6f,0x79,0x82,0x83,0x90,0x92,0x96,0x97,0x9b,255]);\nfunction entryPose(q){\n const [a,b]=q.tests;\n if(a?.[0]===101&&b?.[0]===102){\n  q.origin=[floatOf(a[1]),floatOf(b[1]),floatOf(a[2])];q.angle=b[2]&65535;\n }\n return q\n}\nasync function partition(sim,d,g,send,cancel,single=null,detail=null){\n const check=entryPose(await sim.sample(d,d.pos,0,999));\n if(check.key!==d.request||check.path.map(x=>x.toString(16)).join()!==d.path.join())throw Error('预演现场复核失败');\n const o=check.origin,yaw=check.angle/256;\n g=d.pos[1];\n const origins=sim.distanceOrigins?.()||[];\n const queue=detail?[[0,0,0,0]]:[[-128,128,0,limit]],cells=[];\n const leaf=q=>detail&&q.key===detail.key?q.key+'@'+entryKey(q):q.key??'本帧无新指令';\n if(detail)single=detail.pos;\n const dx=d.pos[0]-o[0],dz=d.pos[2]-o[2];\n const focus=[((Math.atan2(dx,dz)*256/tau-yaw+640)%256)-128,Math.hypot(dx,dz)];\n let standing=null;let calls=0,last=performance.now(),sent=0;\n while(queue.length&&!cancel()){\n  const box=queue.pop(),[a,b,l,h]=box;let exact=!!single;\n  let pos=single||point(o,yaw,(a+b)/2,(l+h)/2,g),pool={};\n  let cut=null,bad=false;\n  async function enumerate(){\n   const nodes=[{prefix:[],edges:new Map(),leaves:new Map()}],ids=new Map();\n   for(let i=0;i<nodes.length;i++){\n    const {prefix,edges,leaves}=nodes[i];\n    if(prefix.length>=8){bad=true;return {}}\n    for(let roll=0;roll<100;){\n     const draws=[...prefix,roll];\n     let q;\n     try{q=entryPose(await sim.sample(d,pos,0,draws,true))}\n     catch(err){if(String(err).includes('条件过多')){bad=true;return {}}throw err}\n     calls++;\n     const t=splitTest(q,pos,box,draws,exact,origins);\n     if(!exact&&t.cut){cut=t.cut;return {}}\n     if(!exact&&(!q.path.length||q.tests.length&&(q.angle!==check.angle||q.origin.some((x,i)=>Math.abs(x-o[i])>.01)))||t.unsupported||t.end<=roll){bad=true;return {}}\n     if(t.sites.length){\n      const here=t.sites[prefix.length];\n      if(!ids.has(here)&&!i)ids.set(here,0);\n      if(ids.get(here)!==i){bad=true;return {}}\n     }\n     const weight=(t.end-roll)/100;roll=t.end;\n     if(t.next){\n      const key=t.sites.at(-1);\n      if(!ids.has(key)){\n       if(nodes.length>=32){bad=true;return {}}\n       ids.set(key,nodes.length);nodes.push({prefix:draws,edges:new Map(),leaves:new Map()})\n      }\n      const j=ids.get(key);edges.set(j,(edges.get(j)||0)+weight);\n     }else{\n      const key=leaf(q);\n      leaves.set(key,(leaves.get(key)||0)+weight)\n     }\n    }\n   }\n   // Expected visits: (I - P^T) v = e0. Separate history states at the same draw.\n   const n=nodes.length,mat=nodes.map((_,i)=>{const row=new Float64Array(n+1);row[i]=1;row[n]=+(i===0);return row});\n   nodes.forEach(({edges},j)=>{for(const [i,v] of edges)mat[i][j]-=v});\n   for(let j=0;j<n;j++){\n    const diag=mat[j][j];if(!(diag>1e-10)){bad=true;return {}}\n    for(let k=j;k<=n;k++)mat[j][k]/=diag;\n    for(let i=0;i<n;i++)if(i!==j){\n     const v=mat[i][j];if(v)for(let k=j;k<=n;k++)mat[i][k]-=v*mat[j][k]\n    }\n   }\n   const totals={};\n   nodes.forEach(({leaves},i)=>{for(const [key,v] of leaves)totals[key]=(totals[key]||0)+v*mat[i][n]});\n   if(!(Math.abs(Object.values(totals).reduce((x,y)=>x+y,0)-1)<1e-7))bad=true;\n   return totals\n  }\n  let weights;try{weights=await enumerate([])}finally{sim.releaseRoll()}\n  for(const [k,v] of Object.entries(weights))pool[k]=Number((100*v).toFixed(10));\n  if(single){send({point:single,pool:bad?null:Object.entries(pool).sort((a,b)=>b[1]-a[1]),at:d.tick});return}\n  if(cut){\n   const [i,t]=cut,left=box.slice(),right=box.slice();left[i+1]=right[i]=t;\n   // Visit the branch containing the hunter first; never infer a pool from a neighbour.\n   if(focus[i/2]>=t)queue.push(left,right);else queue.push(right,left);\n  }else{\n   const unresolved=bad;\n   cells.push({box,pool:bad?null:Object.entries(pool).sort(([x],[y])=>x.localeCompare(y))});\n   if(unresolved&&!standing&&focus[0]>=a&&focus[0]<b&&focus[1]>=l&&focus[1]<h){\n    exact=true;pos=d.pos;bad=false;\n    try{const result=await enumerate([]);if(!bad)standing={pos,pool:Object.entries(result).map(([k,v])=>[k,100*v]).sort((a,b)=>b[1]-a[1])}}\n    finally{sim.releaseRoll()}\n   }\n  }\n  if(!queue.length||cells.length>sent&&(!sent||performance.now()-last>140)){\n   sent=cells.length;\n   send({cells,standing,o,yaw,calls,done:!queue.length,at:d.tick});\n   if(queue.length)await new Promise(r=>setTimeout(r,0));last=performance.now();\n  }\n  if(calls>12000)throw Error('本次条件过多');\n }\n}\nlet savedDecision,pointJob;\nlet branchSource,detailJob,detailSerial=0;\nfunction entryKey(q){\n const pc=q.path.at(-1);\n if(!q.key||pc==null)return '—';\n const calls=q.path.filter(x=>emc[x]===20);\n return [...calls,pc].map(x=>x.toString(16)).join('>');\n}\nasync function branchDetail(sim,m,source,send){\n const {pos,key,serial}=m,stop=()=>serial!==detailSerial||!!job;\n if(!source||source.id!==m.id)throw Error('expired');\n const {d}=source;\n const restore=()=>{sim.releaseRoll();sim.startForecast(d);sim.loadDecision(d)};\n restore();\n try{\n  let pool;\n  await partition(sim,d,pos[1],r=>pool=r.pool,stop,null,{pos,key});\n  if(stop())return;\n  if(!pool?.length)throw Error('unresolved');\n  const rows=pool.filter(([k])=>k.startsWith(key+'@')).map(([k,w])=>({entry:k.split('@')[1],weight:w}));\n  if(!rows.length||Math.abs(rows.reduce((s,x)=>s+x.weight,0)-m.weight)>.001)throw Error('changed');\n  send(rows);\n  const todo=new Set(rows);\n  let last=performance.now();\n  for(let n=0;n<384&&todo.size&&!stop();n++){\n   if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now();if(stop())return}\n   if(await sim.sample(d,pos,n)!==key)continue;\n   const path=sim.lastPath.join(',');\n   const route=entryKey({key,path:sim.lastPath.map(x=>parseInt(x,16))});\n   const hit=[...todo].filter(x=>route===x.entry||route.endsWith('>'+x.entry)).sort((a,b)=>b.entry.length-a.entry.length)[0];\n   if(!hit)continue;\n   try{\n    sim.startForecast(d);sim.branchSkip(n);\n    await sim.advance(pos,d.damage);\n    const first=sim.takeDecision();\n    if(first?.request!==key||first.path.join(',')!==path)continue;\n    hit.skip=n;\n    for(let i=0;i<480&&!stop();i++){\n     await sim.advance();\n     const next=sim.takeDecision();\n     if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now()}\n     if(!next)continue;\n     sim.loadDecision(next);\n     let best=null,complete=false;\n     await partition(sim,next,pos[1],r=>{\n      if(!r.cells)return;\n      for(const c of r.cells)for(const [k,v] of c.pool||[]){\n       if(/^\\d+:\\d+$/.test(k)&&(!best||v>best[1]||v===best[1]&&k.startsWith('7:')&&!best[0].startsWith('7:')))best=[k,v]\n      }\n      complete=r.done&&r.cells.every(c=>c.pool?.length);\n     },()=>stop()||best?.[1]===100&&best[0].startsWith('7:'));\n     if(best&&(complete||best[1]===100))hit.best=best;\n     break\n    }\n   }catch(err){console.warn('branch replay',String(err))}\n   finally{restore()}\n   hit.done=true;todo.delete(hit);send(rows);\n  }\n  for(const r of todo)r.done=true;\n  send(rows)\n }finally{restore()}\n}\nlet pickJob;\nasync function matchPick(sim,m){\n const {seed,pos,key,entry,skip}=m;\n try{\n  sim.releaseRoll();sim.startForecast(seed);sim.loadDecision(seed);\n  const tryRoll=async n=>{\n   if(await sim.sample(seed,pos,n)!==key)return null;\n   const path=sim.lastPath,route=entryKey({key,path:path.map(x=>parseInt(x,16))});\n   if(route===entry||route.endsWith('>'+entry))return {n,path:path.join(','),rng:sim.rngState()};\n   return null\n  };\n  const first=await tryRoll(skip);\n  if(first)return first;\n  let last=performance.now();\n  for(let i=0;i<384;i++){\n   if(i===skip)continue;\n   const ok=await tryRoll(i);if(ok)return ok;\n   if(performance.now()-last>30){await new Promise(r=>setTimeout(r,0));last=performance.now()}\n  }\n  return null\n }finally{\n  sim.releaseRoll();\n  if(branchSource){sim.startForecast(branchSource.d);sim.loadDecision(branchSource.d)}\n }\n}\nlet pending=new Map(),boot,emc,job,running=false;\nfunction sideProvider(page){return new Promise((resolve,reject)=>{pending.set(page,{resolve,reject});postMessage({page})})}\nasync function processQueue(){\n if(running)return;running=true;\n while(job||pointJob||detailJob||pickJob){\n  if(pickJob){\n   const m=pickJob;pickJob=null;\n   try{postMessage({pick:m.pick,value:await matchPick(await boot,m)})}\n   catch(e){postMessage({pick:m.pick,value:null})}\n   continue\n  }\n  if(!job&&detailJob){\n   const m=detailJob;detailJob=null;\n   const send=rows=>{if(m.serial===detailSerial)postMessage({detail:true,serial:m.serial,rows})};\n   try{await branchDetail(await boot,m,branchSource,send)}catch(e){send(null)}\n   continue\n  }\n  if(!job){\n   const {point,id}=pointJob;pointJob=null;\n   if(savedDecision?.id===id){\n    try{await partition(await boot,savedDecision.d,point[1],sendPoint=>postMessage({id,...sendPoint}),()=>!!job,point)}\n    catch(e){postMessage({id,point,pool:null,detail:String(e)})}\n   }\n   continue\n  }\n  savedDecision=pointJob=null;\n  const {seed,ground,id}=job;job=null;\n  const start=performance.now();\n  let initMs=0,forwardMs=0;\n  const poses=[];let sentPath=false;const send=data=>postMessage({id,...data,poses:sentPath?undefined:(sentPath=true,poses),initMs,forwardMs,totalMs:performance.now()-start});\n  try{\n   const sim=await boot;sim.startForecast(seed);initMs=performance.now()-start;\n   let last=performance.now();\n   for(let i=0;i<480&&!job;i++){\n    const {frame:f}=await sim.advance();\n    const d=sim.takeDecision();\n    if(!d)poses.push([...f.monster_position,f.angle,f.motion_index,f.script]);\n    if(d){\n     if(d.error)throw Error(d.error);\n     branchSource={id,d};sim.loadDecision(d);savedDecision={id,d};forwardMs=performance.now()-start-initMs;\n     await partition(sim,d,ground,send,()=>!!job);break;\n    }\n    if(i===479)send({error:'480 帧内未见请求'});\n    if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now()}\n   }\n  }catch(e){send({error:String(e)})}\n }\n running=false;\n}\nonmessage=({data:m})=>{\n if(m.pick){pickJob=m;processQueue();return}\n if(m.cancelDetail){detailSerial=m.cancelDetail;detailJob=null;return}\n if(m.detail){detailSerial=m.serial;detailJob=m;processQueue();return}\n if(m.init){emc=m.emc;boot=createEngine({...m.init,sideProvider,experimentalUnitManager:true,researchOnly:true});boot.then(()=>postMessage({ready:true}),e=>postMessage({error:String(e)}));return}\n if(m.page!==undefined){const p=pending.get(m.page);pending.delete(m.page);if(m.error)p.reject(Error(m.error));else p.resolve(m.value);return}\n if(m.point)pointJob=m;else job=m;processQueue();\n};\n");
  if(seq!==id){URL.revokeObjectURL(src);return}
  const w=worker=new Worker(src,{type:'module'});URL.revokeObjectURL(src);
  w.onerror=ev=>{status.textContent=ev.message};
  w.onmessage=async({data:m})=>{
   if(worker!==w)return;if(m.pick){if(m.pick===pickSerial)pickWait?.(m.value);return}if(m.detail){detailReply(m);return}
   if(m.page!==undefined){try{w.postMessage({page:m.page,value:await sideProvider(m.page)})}catch(e){w.postMessage({page:m.page,error:String(e)})}return}
   if(m.ready){ready=true;engine.listenRange(true,true);status.textContent='等待战斗开始';if(state.tick)update(state.frame);return}
   if(m.id&&m.id!==seq)return;
   if(m.point){
    if(probing){
     pendingPoint=null;
     if(probePos&&matchesPoint(m.point,probePos[0],probePos[2])&&data&&(!m.at||m.at===data.at)){
      probePool={pool:m.pool||[['权重待核',null]]};lastCell=null;
     }
     return
    }
    pendingPoint=null;
    if(data&&data.at===m.at){
     data.standing={pos:m.point,pool:m.pool||[['权重待核',null]]};lastCell=null;
    }
    return
   }
   if(m.error){route=null;if(current)current.error=m.error;finish('errors');clear();data=null;status.textContent=m.error;return}
   if(!current)return;
   Object.assign(current,{at:m.at,calls:m.calls,initMs:m.initMs,forwardMs:m.forwardMs,splitMs:m.totalMs-m.forwardMs-m.initMs});
   if(m.at>state.tick){
    if(m.poses)route=m.poses;
    if(current.why==='trajectory'&&m.done){probePos=probePool=null;pin.visible=false}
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
 return {beforePick,checkPick,draw,update,probe};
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
 async function poll(){if(paused){setTimeout(poll,50);return}const started=performance.now();try{const input=pendingInput;pendingInput=undefined;const parts=window.jlgParts,readyForHit=engine.tick>=metadata.startTick,request=readyForHit&&parts.take(),before=request&&engine.partState(),hit=!!request||pendingHits>0&&readyForHit;if(hit&&!request)pendingHits--;const selected=await forecast.beforePick(input,hit);state=await engine.advance(input,request||hit);if(hit||state.tick%6===0)parts.update(engine.partState(),before,state.frame);rateCount++;if(performance.now()-rateStart>=1000){rate=rateCount*1000/(performance.now()-rateStart);rateStart=performance.now();rateCount=0}err.textContent='';$('status').textContent=`本机原程序运行中 · 第 ${state.tick} 次更新`;const f=state.frame,combat=engine.combatState();window.jmrObserve?.(f);try{const d=engine.takeDecision();forecast.checkPick(selected,d);const changed=applyPosture();forecast.update(f,d,hit||changed)}catch(error){console.warn(error)}if(input&&!pendingInput)hunter.splice(0,3,...f.hunter_position);monster.pos.set(f.monster_position[0]-offsets[0],f.monster_position[1]-offsets[1],f.monster_position[2]-offsets[2]);monster.yaw=(f.angle&65535)*Math.PI*2/65536;monster.syncTransform();applyOriginalPose(f);$('stats').textContent=`怪物动作 ${f.action.slice(0,2).join(':')}  脚本组 ${f.group}\n动画 0x${f.motion_index.toString(16)}  帧 ${f.motion_frame.toFixed(1)}（原骨骼）\n距离 ${f.distance.toFixed(1)}  更新耗时 ${(state.tick_seconds*1000).toFixed(1)} ms  实际 ${rate.toFixed(1)} 次/秒\n体力 ${combat.hp} / ${combat.maxHp}  ${combat.enraged?'愤怒':'普通'}
猎人坐标 ${f.hunter_position.map(x=>x.toFixed(0)).join(', ')}`;setTimeout(poll,Math.max(0,1000/30-(performance.now()-started)))}catch(e){$('status').textContent='原程序运行已停止';err.textContent=e.stack||String(e)}}
 function draw(now){const dt=Math.min(.1,(now-lastFrame)/1000);lastFrame=now;const dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,dz=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;if(dx||dz){let l=Math.max(1,Math.hypot(dx,dz)),forward=new THREE.Vector3().subVectors(controls.target,camera.position).setY(0).normalize(),right=new THREE.Vector3(-forward.z,0,forward.x);hunter[0]+=(right.x*dx-forward.x*dz)/l*1750*dt;hunter[2]+=(right.z*dx-forward.z*dz)/l*1750*dt;if(now-lastSend>1000/30){send();lastSend=now}}player.position.set(hunter[0]-offsets[0],hunter[1]-offsets[1]+70,hunter[2]-offsets[2]);const w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;camera.clearViewOffset();camera.updateProjectionMatrix()}const nextTarget=new THREE.Vector3(hunter[0]-offsets[0],70,hunter[2]-offsets[2]),shift=nextTarget.clone().sub(controls.target);camera.position.add(shift);controls.target.copy(nextTarget);controls.update();renderer.render(scene,camera);forecast.draw();requestAnimationFrame(draw)}
 applyOriginalPose(initial);poll();requestAnimationFrame(draw);
}catch(e){$('status').textContent='模型初始化失败';err.textContent=e.stack||String(e)}

}