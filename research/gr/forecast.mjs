// Ground partition in relative turn units (256 per revolution), game distance.
const tau=Math.PI*2,limit=3000;
const floatOf=x=>new Float32Array(new Uint32Array([x]).buffer)[0];
const point=(o,yaw,u,r,g)=>[o[0]+Math.sin((u+yaw)*tau/256)*r,g,o[2]+Math.cos((u+yaw)*tau/256)*r];
// Offset circles intersect a polar cell over a range of radii. Keep the
// transition strip unresolved instead of assigning it the centre's pool.
function offsetCut(x,z,radius,a,b,l,h){
 const length=Math.hypot(x,z);
 const theta=Math.atan2(x,z)*256/tau;
 const proj=u=>length*Math.cos((u-theta)*tau/256);
 const v=[proj(a),proj(b)];
 for(const u of [theta,theta-256,theta+256,theta-128,theta+128])if(u>=a&&u<=b)v.push(proj(u));
 const lo=Math.min(...v),hi=Math.max(...v);
 const r=Math.max(l,Math.min(hi,h));
 const d2=(r,p)=>r*r-2*r*p+length*length;
 if(d2(r,hi)>=radius**2||Math.max(d2(l,lo),d2(h,lo))<=radius**2)return null;
 // Conservative triangle inequality for the inner and outer full annuli.
 for(const t of [Math.abs(radius-length),radius+length])if(t>l+.01&&t<h-.01)return [2,t];
 return false;
}
function splitTest(q,pos,box,draws,exact=false,origins=[]){
 const roll=draws.at(-1),sites=[];let generation=-1,retry=-1;
 const [a,b,l,h]=box;
 let end=100,weighted=false,checked=false,unsupported=false,cut=null;
 const dist=Math.hypot(...pos.map((x,i)=>x-q.origin[i]));
 if(!exact&&q.tests.some(([op])=>[29,46,22].includes(op))&&q.target.some((x,i)=>Math.abs(x-pos[i])>.01))unsupported=true;
 for(const [op,x,y,n] of q.tests){
  const code=emc[q.path[n-1]];
  if(op===99)unsupported=true;
  if(op===2){
   if(x!==generation){
    generation=x;
    const site=q.path[n-1];
    retry=sites.indexOf(site);sites.push(site);
    if(sites.length>draws.length)break;
   }
   if(y!==draws[sites.length-1]||code!==2)unsupported=true;
   weighted=true;checked=false;
  }
  if(op===3&&code===2){
   if(y!==draws[sites.length-1]||!weighted)unsupported=true;
   checked=true;if(sites.length===draws.length&&x>roll)end=Math.min(end,x);
  }
  if(op===29||op===46){
   if(!exact&&(y&65535)!==q.angle)unsupported=true;
   for(const t of (op===29?[-x,x]:[0]))if(t>a&&t<b&&!cut)cut=[0,t];
  }
  if(op===22&&!exact){
   const radius=floatOf(x),value=floatOf(y);
   if(!Number.isFinite(radius+value))unsupported=true;
   // 0x8e3c8 takes the absolute vertical difference, constant on the floor.
   if(code===0x73){if(Math.abs(value-Math.abs(pos[1]-q.origin[1]))>.05)unsupported=true;continue}
   if(code===0x58){
    if(Math.abs(value-Math.hypot(pos[0]-q.origin[0],pos[2]-q.origin[2]))>.05)unsupported=true;
    if(radius>l&&radius<h&&!cut)cut=[2,radius];continue
   }
   if(code===11&&origins.length){
    const [dx,dz]=origins[0],yaw=q.angle*tau/65536;
    if(dx||dz){
     const x=q.origin[0]+dx*Math.cos(yaw)+dz*Math.sin(yaw);
     const z=q.origin[2]+dz*Math.cos(yaw)-dx*Math.sin(yaw);
     if(!Number.isFinite(x+z)||Math.abs(Math.hypot(pos[0]-x,pos[2]-z)-value)>.05){unsupported=true;continue}
     const edge=offsetCut(dx,dz,radius,a,b,l,h);
     if(edge===false)unsupported=true;else if(edge&&!cut)cut=edge;
     continue
    }
   }
   if(Math.abs(value-dist)>.05||![11,22,0x77,0x7c].includes(code))unsupported=true;
   const t=Math.sqrt(Math.max(0,radius**2-(q.origin[1]-pos[1])**2));
   if(t>l&&t<h&&!cut)cut=[2,t];
  }
 }
 // 0x89270 compares the unsigned relative bearing against two byte endpoints.
 if(!exact)for(const pc of q.path){
  if(emc[pc]!==0x6c||emc[pc+1]!==0)continue;
  if(emc[pc+2]!==0||q.target.some((x,i)=>Math.abs(x-pos[i])>.01)){unsupported=true;continue}
  for(const val of [emc[pc+3],emc[pc+4]]){
   const t=val>127?val-256:val;
   if(t>a&&t<b&&!cut)cut=[0,t];
  }
 }
 if(weighted&&!checked)unsupported=true;
 const next=sites.length>draws.length;
 const stop=next?q.tests.filter(t=>t[0]===2).at(draws.length)?.[3]:undefined;
 if(q.path.slice(0,stop).some(pc=>!allowed.has(emc[pc])&&!(emc[pc]===0x80&&[0,2,255].includes(emc[pc+1]))))unsupported=true;
 return {cut,end,unsupported,next,retry};
}
const allowed=new Set([0x41,0x75,0x31,0x66,0x59,0x5a,0x70,0x7c,0x39,0x76,0x48,0x58,0x6d,0x72,0x73,0x87,0x91,0x29,0x3a,0x2a,0x64,0x65,0x69,0x77,0x78,0x84,0x98,0x43,0x6c,0,1,2,10,11,0xc,0x68,0x11,0x14,0x16,0x1c,0x1d,0x20,0x24,0x2e,0x35,0x3f,0x4b,0x4e,0x54,0x5f,0x61,0x6a,0x6e,0x6f,0x79,0x82,0x83,0x90,0x92,0x96,0x97,0x9b,255]);
async function partition(sim,d,g,send,cancel,single=null){
 const check=await sim.sample(d,d.pos,0,999);
 if(check.key!==d.request||check.path.map(x=>x.toString(16)).join()!==d.path.join())throw Error('预演现场复核失败');
 const o=check.origin,yaw=check.angle/256;
 g=d.pos[1];
 const origins=sim.distanceOrigins?.()||[];
 const queue=[[-128,128,0,limit]],cells=[];
 const dx=d.pos[0]-o[0],dz=d.pos[2]-o[2];
 const focus=[((Math.atan2(dx,dz)*256/tau-yaw+640)%256)-128,Math.hypot(dx,dz)];
 let standing=null;let calls=0,last=performance.now(),sent=0;
 while(queue.length&&!cancel()){
  const box=queue.pop(),[a,b,l,h]=box;let exact=!!single;
  let pos=single||point(o,yaw,(a+b)/2,(l+h)/2,g),pool={};
  let cut=null,bad=false;
  async function enumerate(prefix){
   const totals={};let valid=0;
   for(let roll=0;roll<100&&!bad&&!cut;){
    const draws=[...prefix,roll];
    let q;try{q=await sim.sample(d,pos,0,draws,true)}catch(err){if(String(err).includes('条件过多')){bad=true;break}throw err}calls++;
    const t=splitTest(q,pos,box,draws,exact,origins);
    if(!exact&&t.cut){cut=t.cut;break}
    if(!exact&&(!q.path.length||q.tests.length&&(q.angle!==check.angle||q.origin.some((x,i)=>Math.abs(x-o[i])>.01)))||t.unsupported||t.end<=roll){bad=true;break}
    const weight=t.end-roll;roll=t.end;
    if(t.next&&t.retry===prefix.length)continue;
    if(t.next&&t.retry<0&&draws.length>=8){bad=true;break}
    const branch=t.next?(t.retry>=0?{['retry'+t.retry]:1}:await enumerate(draws)):{[q.key??'本帧无新指令']:1};
    if(bad||cut)break;
    valid+=weight;
    for(const [k,v] of Object.entries(branch))totals[k]=(totals[k]||0)+v*weight;
   }
   // A return to this same draw without issuing an action consumes a new
   // random value. Report weights conditional on an accepted request.
   // A nested draw can return to an ancestor. Remove only that ancestor's
   // self-loop, preserving the conditional mass of all its descendant rolls.
   const loop='retry'+prefix.length;
   if(totals[loop]){valid-=totals[loop];delete totals[loop]}
   if(valid<=1e-10&&!cut)bad=true;
   for(const k in totals)totals[k]/=valid;
   return totals;
  }
  let weights;try{weights=await enumerate([])}finally{sim.releaseRoll()}
  for(const [k,v] of Object.entries(weights))pool[k]=Number((100*v).toFixed(10));
  if(single){send({point:single,pool:bad?null:Object.entries(pool).sort((a,b)=>b[1]-a[1]),at:d.tick});return}
  if(cut){
   const [i,t]=cut,left=box.slice(),right=box.slice();left[i+1]=right[i]=t;
   // Visit the branch containing the hunter first; never infer a pool from a neighbour.
   if(focus[i/2]>=t)queue.push(left,right);else queue.push(right,left);
  }else{
   const unresolved=bad;
   cells.push({box,pool:bad?null:Object.entries(pool).sort(([x],[y])=>x.localeCompare(y))});
   if(unresolved&&!standing&&focus[0]>=a&&focus[0]<b&&focus[1]>=l&&focus[1]<h){
    exact=true;pos=d.pos;bad=false;
    try{const result=await enumerate([]);if(!bad)standing={pos,pool:Object.entries(result).map(([k,v])=>[k,100*v]).sort((a,b)=>b[1]-a[1])}}
    finally{sim.releaseRoll()}
   }
  }
  if(!queue.length||cells.length>sent&&(!sent||performance.now()-last>140)){
   sent=cells.length;
   send({cells,standing,o,yaw,calls,done:!queue.length,at:d.tick});
   if(queue.length)await new Promise(r=>setTimeout(r,0));last=performance.now();
  }
  if(calls>12000)throw Error('本次条件过多');
 }
}
let savedDecision,pointJob;
let pending=new Map(),boot,emc,job,running=false;
function sideProvider(page){return new Promise((resolve,reject)=>{pending.set(page,{resolve,reject});postMessage({page})})}
async function processQueue(){
 if(running)return;running=true;
 while(job||pointJob){
  if(!job){
   const {point,id}=pointJob;pointJob=null;
   if(savedDecision?.id===id){
    try{await partition(await boot,savedDecision.d,point[1],sendPoint=>postMessage({id,...sendPoint}),()=>!!job,point)}
    catch(e){postMessage({id,point,pool:null,detail:String(e)})}
   }
   continue
  }
  savedDecision=pointJob=null;
  const {seed,ground,id}=job;job=null;
  const start=performance.now();
  let initMs=0,forwardMs=0;
  const send=data=>postMessage({id,...data,initMs,forwardMs,totalMs:performance.now()-start});
  try{
   const sim=await boot;sim.startForecast(seed);initMs=performance.now()-start;
   let last=performance.now();
   for(let i=0;i<480&&!job;i++){
    await sim.advance();
    const d=sim.takeDecision();
    if(d){
     if(d.error)throw Error(d.error);
     sim.loadDecision(d);savedDecision={id,d};forwardMs=performance.now()-start-initMs;
     await partition(sim,d,ground,send,()=>!!job);break;
    }
    if(i===479)send({error:'480 帧内未见请求'});
    if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now()}
   }
  }catch(e){send({error:String(e)})}
 }
 running=false;
}
onmessage=({data:m})=>{
 if(m.init){emc=m.emc;boot=createEngine({...m.init,sideProvider,experimentalUnitManager:true,researchOnly:true});boot.then(()=>postMessage({ready:true}),e=>postMessage({error:String(e)}));return}
 if(m.page!==undefined){const p=pending.get(m.page);pending.delete(m.page);if(m.error)p.reject(Error(m.error));else p.resolve(m.value);return}
 if(m.point)pointJob=m;else job=m;processQueue();
};
