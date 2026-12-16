// Ground partition in relative turn units (256 per revolution), game distance.
const tau=Math.PI*2,limit=3000;
const floatOf=x=>new Float32Array(new Uint32Array([x]).buffer)[0];
const point=(o,yaw,u,r,g)=>[o[0]+Math.sin((u+yaw)*tau/256)*r,g,o[2]+Math.cos((u+yaw)*tau/256)*r];
function splitTest(q,pos,box,draws){
 const roll=draws.at(-1),sites=[];let generation=-1,retry=-1;
 const [a,b,l,h]=box;
 let end=100,weighted=false,checked=false,unsupported=false,cut=null;
 const dist=Math.hypot(...pos.map((x,i)=>x-q.origin[i]));
 if(q.tests.some(([op])=>[29,46,22].includes(op))&&q.target.some((x,i)=>Math.abs(x-pos[i])>.01))unsupported=true;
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
   if((y&65535)!==q.angle)unsupported=true;
   for(const t of (op===29?[-x,x]:[0]))if(t>a&&t<b&&!cut)cut=[0,t];
  }
  if(op===22){
   const radius=floatOf(x),value=floatOf(y);
   if(Math.abs(value-dist)>.05||![11,22].includes(code)||!Number.isFinite(radius+value))unsupported=true;
   const t=Math.sqrt(Math.max(0,radius**2-(q.origin[1]-pos[1])**2));
   if(t>l&&t<h&&!cut)cut=[2,t];
  }
 }
 if(weighted&&!checked)unsupported=true;
 const next=sites.length>draws.length;
 const stop=next?q.tests.filter(t=>t[0]===2).at(draws.length)?.[3]:undefined;
 if(q.path.slice(0,stop).some(pc=>!allowed.has(emc[pc])))unsupported=true;
 return {cut,end,unsupported,next,retry};
}
const allowed=new Set([0,1,2,10,11,0x11,0x14,0x16,0x1c,0x1d,0x20,0x24,0x2e,0x35,0x3f,0x4b,0x4e,0x54,0x5f,0x61,0x6a,0x6e,0x6f,0x79,0x82,0x83,0x90,0x92,0x96,0x97,0x9b,255]);
async function partition(sim,d,g,send,cancel){
 const check=await sim.sample(d,d.pos,0,999);
 if(check.key!==d.request||check.path.map(x=>x.toString(16)).join()!==d.path.join())throw Error('预演现场复核失败');
 const o=check.origin,yaw=check.angle/256;
 const queue=[[-128,128,0,limit]],cells=[];
 const dx=d.pos[0]-o[0],dz=d.pos[2]-o[2];
 const focus=[((Math.atan2(dx,dz)*256/tau-yaw+640)%256)-128,Math.hypot(dx,dz)];
 let calls=0,last=performance.now(),sent=0;
 while(queue.length&&!cancel()){
  const box=queue.pop(),[a,b,l,h]=box;
  const pos=point(o,yaw,(a+b)/2,(l+h)/2,g),pool={};
  let cut=null,bad=false;
  async function enumerate(prefix){
   const totals={};let valid=0;
   for(let roll=0;roll<100&&!bad&&!cut;){
    const draws=[...prefix,roll];
    let q;try{q=await sim.sample(d,pos,0,draws,true)}catch(err){if(String(err).includes('条件过多')){bad=true;break}throw err}calls++;
    const t=splitTest(q,pos,box,draws);
    if(t.cut){cut=t.cut;break}
    if(q.angle!==check.angle||q.origin.some((x,i)=>Math.abs(x-o[i])>.01)||t.unsupported||t.end<=roll){bad=true;break}
    const weight=t.end-roll;roll=t.end;
    if(t.next&&t.retry===prefix.length)continue;
    if(t.next&&(t.retry>=0||draws.length>=8)||!t.next&&!q.key){bad=true;break}
    const branch=t.next?await enumerate(draws):{[q.key]:1};
    if(bad||cut)break;
    valid+=weight;
    for(const [k,v] of Object.entries(branch))totals[k]=(totals[k]||0)+v*weight;
   }
   // A return to this same draw without issuing an action consumes a new
   // random value. Report weights conditional on an accepted request.
   if(!valid&&!cut)bad=true;
   for(const k in totals)totals[k]/=valid;
   return totals;
  }
  let weights;try{weights=await enumerate([])}finally{sim.releaseRoll()}
  for(const [k,v] of Object.entries(weights))pool[k]=Number((100*v).toFixed(10));
  if(cut){
   const [i,t]=cut,left=box.slice(),right=box.slice();left[i+1]=right[i]=t;
   // Visit the branch containing the hunter first; never infer a pool from a neighbour.
   if(focus[i/2]>=t)queue.push(left,right);else queue.push(right,left);
  }else{
   cells.push({box,pool:bad?null:Object.entries(pool).sort(([x],[y])=>x.localeCompare(y))});
  }
  if(!queue.length||cells.length>sent&&(!sent||performance.now()-last>140)){
   sent=cells.length;
   send({cells,o,yaw,calls,done:!queue.length,at:d.tick});
   if(queue.length)await new Promise(r=>setTimeout(r,0));last=performance.now();
  }
  if(calls>2400)throw Error('本次条件过多');
 }
}
let pending=new Map(),boot,emc,job,running=false;
function sideProvider(page){return new Promise((resolve,reject)=>{pending.set(page,{resolve,reject});postMessage({page})})}
async function processQueue(){
 if(running)return;running=true;
 while(job){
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
     sim.loadDecision(d);forwardMs=performance.now()-start-initMs;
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
 job=m;processQueue();
};
