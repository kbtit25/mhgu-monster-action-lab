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
  const w=new Worker(moduleUrl(await txt('engine')+'\n'+__WORKER__),{type:'module'});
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
     row.append(k==='—'?'当帧无请求':full(k),v);weights.append(row);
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
