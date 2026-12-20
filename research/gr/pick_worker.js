let pickJob;
async function matchPick(sim,m){
 const {seed,pos,key,entry,skip}=m;
 try{
  sim.releaseRoll();sim.startForecast(seed);sim.loadDecision(seed);
  const tryRoll=async n=>{
   if(await sim.sample(seed,pos,n)!==key)return null;
   const path=sim.lastPath,route=entryKey({key,path:path.map(x=>parseInt(x,16))});
   if(route===entry||route.endsWith('>'+entry))return {n,path:path.join(','),rng:sim.rngState()};
   return null
  };
  const first=await tryRoll(skip);
  if(first)return first;
  let last=performance.now();
  for(let i=0;i<384;i++){
   if(i===skip)continue;
   const ok=await tryRoll(i);if(ok)return ok;
   if(performance.now()-last>30){await new Promise(r=>setTimeout(r,0));last=performance.now()}
  }
  return null
 }finally{
  sim.releaseRoll();
  if(branchSource){sim.startForecast(branchSource.d);sim.loadDecision(branchSource.d)}
 }
}
