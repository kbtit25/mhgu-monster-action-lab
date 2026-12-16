// Complete observed signatures only. A different follow-up is a distinct chain.
function rebuildLmtPeers(groups,peers){
 peers.clear();
 const buckets=new Map();
 for(const [id,entries] of groups){
  if(!id.startsWith('chain:')||!entries.length)continue;
  const signatures=new Set();
  for(const r of entries){
   if(r.boundary!=='left-script'||r.unavailable||!(r.frames>1)||!Array.isArray(r.lmt)||!r.lmt.length||
      !r.lmt.every(n=>Number.isInteger(n)&&n>=0&&n<65535)){signatures.clear();break}
   signatures.add(r.lmt.join(','));
  }
  if(!signatures.size)continue;
  const signature=[...signatures].sort().join(';');
  if(!buckets.has(signature))buckets.set(signature,[]);
  buckets.get(signature).push(id);
 }
 for(const ids of buckets.values())if(ids.length>1)for(const id of ids)peers.set(id,ids);
}
