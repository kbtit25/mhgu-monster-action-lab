function makeForecast(){
 const btn=$('forecast'),box=$('forecast-box'),status=$('forecast-status'),list=$('forecast-list'),note=$('forecast-note');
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
  clear();data=m;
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
    if(!g.best||area>g.best){g.best=area;g.center=point((a+b)/2,(l+h)/2)}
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
  note.textContent=observed;
 }
 function update(f,d,hit){
  if(!ready||box.hidden)return;
  const k=keyOf(f);
  if(d?.pos&&data){
   const c=lookup(d.pos[0],d.pos[2]);
   observed='上次实出 '+alias(d.request)+(data.at!==d.tick?' · 时点变化':!c?.pool?' · 未覆盖':c.pool.some(x=>x[0]===d.request)?' · 在预判池内':' · 与预判不符');
  }
  const drift=lastOrigin&&Math.hypot(f.hunter_position[0]-lastOrigin[0],f.hunter_position[2]-lastOrigin[2]);
  if(k!==epoch||hit||d||model&&state.tick>=model||(!data&&state.tick-seedTick>300)||data?.done&&drift>450&&state.tick-seedTick>35&&data.at-state.tick>26){
   const start=performance.now(),seed=engine.forecastSeed();if(!seed)return;
   finish('replaced');stats.started++;
   current={start,tick:state.tick,why:hit?'input':d?'request':k!==epoch?'script/state':model&&state.tick>=model?'expired':'refresh',seedMs:performance.now()-start,bytes:seed.pages.byteLength};
   lastOrigin=f.hunter_position.slice();epoch=k;seedTick=state.tick;model=null;data=null;inspect=null;$('forecast-title').textContent='地面预判 · 当前站位';clear();names=window.jmrAliases?.()||{};
   status.textContent='从 #'+seedTick+' 向前预演…';note.textContent=observed;
   worker.postMessage({id:++seq,seed,ground:offsets[1]},[seed.pages.buffer]);
  }
 }
 function draw(){
  if(!data||box.hidden)return;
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
    const row=document.createElement('div'),pct=document.createElement('b');
    row.textContent=k+(names[k]?' · '+names[k]:'');pct.textContent=percent(w);row.append(pct);list.append(row);
   }
  }
  const used=[];
  for(const {el,pos,g} of labels){
   const v=pos.clone().project(camera),x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2;
   el.hidden=Math.abs(v.z)>1||x<50||x>innerWidth-50||y<50||y>innerHeight-28||used.some(([a,b])=>Math.abs(x-a)<153&&Math.abs(y-b)<55);
   if(!el.hidden){el.style.left=x+'px';el.style.top=y+'px';el.style.outline=group===g?'1px solid white':'';used.push([x,y])}
  }
 }
 function close(){
  finish('replaced');++seq;worker?.terminate();worker=null;ready=false;epoch='';model=data=null;observed='';clear();
  engine.listenRange(false);box.hidden=true;btn.setAttribute('aria-pressed','false');document.body.classList.remove('ranging');
 }
 async function open(){
  if(!$('range-box').hidden)$('range-toggle').click();
  if(!$('jmr-monitor').hidden)$('jmr-monitor-button').click();
  box.hidden=false;btn.setAttribute('aria-pressed','true');document.body.classList.add('ranging');
  status.textContent='启动独立预演…';note.textContent='';
  const id=++seq,src=moduleUrl(await txt('engine')+'\n'+__FORECAST_WORKER__);
  if(seq!==id){URL.revokeObjectURL(src);return}
  const w=worker=new Worker(src,{type:'module'});URL.revokeObjectURL(src);
  w.onerror=ev=>{status.textContent=ev.message};
  w.onmessage=async({data:m})=>{
   if(worker!==w)return;
   if(m.page!==undefined){try{w.postMessage({page:m.page,value:await sideProvider(m.page)})}catch(e){w.postMessage({page:m.page,error:String(e)})}return}
   if(m.ready){ready=true;engine.listenRange(true,true);status.textContent='等待战斗开始';if(state.tick)update(state.frame);return}
   if(m.id&&m.id!==seq)return;
   if(m.error){if(current)current.error=m.error;finish('errors');clear();data=null;status.textContent=m.error;return}
   if(!current)return;
   Object.assign(current,{at:m.at,calls:m.calls,initMs:m.initMs,forwardMs:m.forwardMs,splitMs:m.totalMs-m.forwardMs-m.initMs});
   if(m.at>state.tick){
    const t=performance.now();paint(m);
    current.firstMs??=Math.round(t-current.start);current.paintMs=(current.paintMs||0)+performance.now()-t;
    if(m.done)finish('finished');
   }else{finish('late');clear();data=null;epoch='';status.textContent="本次预演未赶上选招"}
  };
  const wasmBytes=await bytes('aiwasm'),snapshotGzip=raw('snapshot');
  if(w===worker)w.postMessage({init:{metadata,wasmBytes,snapshotGzip},emc:Uint8Array.from(atob('__EMC__'),x=>x.charCodeAt(0))},[wasmBytes.buffer,snapshotGzip.buffer]);
 }
 $('forecast-title').onclick=()=>{inspect=null;lastCell=null};
 btn.onclick=()=>box.hidden?open().catch(e=>status.textContent=String(e)):close();
 $('range-toggle').addEventListener('click',()=>{if(!box.hidden)close()},true);
 return {draw,update};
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
