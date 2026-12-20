let branchSource,detailJob,detailSerial=0;
function entryKey(q){
 const pc=q.path.at(-1);
 if(!q.key||pc==null)return '—';
 const calls=q.path.filter(x=>emc[x]===20);
 return [...calls,pc].map(x=>x.toString(16)).join('>');
}
async function branchDetail(sim,m,source,send){
 const {pos,key,serial}=m,stop=()=>serial!==detailSerial||!!job;
 if(!source||source.id!==m.id)throw Error('expired');
 const {d}=source;
 const restore=()=>{sim.releaseRoll();sim.startForecast(d);sim.loadDecision(d)};
 restore();
 try{
  let pool;
  await partition(sim,d,pos[1],r=>pool=r.pool,stop,null,{pos,key});
  if(stop())return;
  if(!pool?.length)throw Error('unresolved');
  const rows=pool.filter(([k])=>k.startsWith(key+'@')).map(([k,w])=>({entry:k.split('@')[1],weight:w}));
  if(!rows.length||Math.abs(rows.reduce((s,x)=>s+x.weight,0)-m.weight)>.001)throw Error('changed');
  send(rows);
  const todo=new Set(rows);
  let last=performance.now();
  for(let n=0;n<384&&todo.size&&!stop();n++){
   if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now();if(stop())return}
   if(await sim.sample(d,pos,n)!==key)continue;
   const path=sim.lastPath.join(',');
   const route=entryKey({key,path:sim.lastPath.map(x=>parseInt(x,16))});
   const hit=[...todo].filter(x=>route===x.entry||route.endsWith('>'+x.entry)).sort((a,b)=>b.entry.length-a.entry.length)[0];
   if(!hit)continue;
   try{
    sim.startForecast(d);sim.branchSkip(n);
    await sim.advance(pos,d.damage);
    const first=sim.takeDecision();
    if(first?.request!==key||first.path.join(',')!==path)continue;
    for(let i=0;i<480&&!stop();i++){
     await sim.advance();
     const next=sim.takeDecision();
     if(performance.now()-last>40){await new Promise(r=>setTimeout(r,0));last=performance.now()}
     if(!next)continue;
     sim.loadDecision(next);
     let best=null,complete=false;
     await partition(sim,next,pos[1],r=>{
      if(!r.cells)return;
      for(const c of r.cells)for(const [k,v] of c.pool||[]){
       if(/^\d+:\d+$/.test(k)&&(!best||v>best[1]||v===best[1]&&k.startsWith('7:')&&!best[0].startsWith('7:')))best=[k,v]
      }
      complete=r.done&&r.cells.every(c=>c.pool?.length);
     },()=>stop()||best?.[1]===100&&best[0].startsWith('7:'));
     if(best&&(complete||best[1]===100))hit.best=best;
     break
    }
   }catch(err){console.warn('branch replay',String(err))}
   finally{restore()}
   hit.done=true;todo.delete(hit);send(rows);
  }
  for(const r of todo)r.done=true;
  send(rows)
 }finally{restore()}
}
