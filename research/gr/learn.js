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
