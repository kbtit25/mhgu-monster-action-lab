const stepsOf=id=>id.slice(6).split('>');
const stepName=(raw,k)=>(raw[k]??raw['chain:'+k]??'').trim();
function joinSteps(id,raw){
 const seq=stepsOf(id);
 if(seq.length>1&&raw[id]?.trim())return raw[id];
 if(!seq.some(k=>stepName(raw,k)))return '';
 const sep=['ja','en'].includes(document.documentElement.lang)?' → ':'接';
 return seq.map(k=>stepName(raw,k)||k).join(sep)
}
const peers=new Map();
function sharedNames(){
 let saved={};try{saved=normalize(stored())}catch{}
 const direct={...defaultAliases,...saved}, signatures=new Map();
 for(const [id,seq] of Object.entries(staticLmt))signatures.set(id,new Set(seq));
 try{for(const [key,r] of Object.entries(JSON.parse(localStorage.getItem(aliasKey+'_clips_v1')||'{}'))){
  const req=siteMap[key];if(!req||r.boundary!=='left-script'||!Array.isArray(r.stages))continue;
  const id=chainKey([req,...r.stages]),ids=variants[req]??=[];
  if(!ids.includes(id))ids.push(id);
  if(!signatures.has(id))signatures.set(id,new Set());
  signatures.get(id).add(r.frames>1&&r.lmt?.length&&r.lmt.every(n=>Number.isInteger(n)&&n>=0&&n<65535)?r.lmt.join(','):'');
 }}catch{}
 for(const id of signatures.keys()){
  const req=stepsOf(id)[0],ids=variants[req]??=[];
  if(!ids.includes(id))ids.push(id)
 }
 const sets=new Map();peers.clear();
 for(const [id,sig] of signatures){
  if(sig.size!==1||sig.has(''))continue;
  const key=[...sig][0];if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(id)
 }
 for(const ids of sets.values())if(ids.length>1)for(const id of ids)peers.set(id,ids);
 for(const id of Object.keys(defaultAliases)){
  if(id.startsWith('chain:')&&!(id in saved)&&stepsOf(id).some(k=>k in saved))delete direct[id]
 }
 const result={...direct};
 for(const [req,seqs] of Object.entries(variants)){
  result[req]=stepName(direct,req);
  for(const id of seqs)for(const k of stepsOf(id))result[k]=stepName(direct,k)
 }
 function inherit(singles){
  for(const ids of sets.values()){
   if(ids.length<2)continue;
   const names=new Set(ids.filter(id=>result[id]&&!stepsOf(id).some(k=>result[id].includes(k))).map(id=>result[id]));
   if(names.size!==1)continue;
   for(const id of ids)if((!result[id]||stepsOf(id).some(k=>result[id].includes(k)))&&(!singles||stepsOf(id).length===1)){
    result[id]=[...names][0];
    if(stepsOf(id).length===1)result[id.slice(6)]=result[id]
   }
  }
 }
 for(const ids of Object.values(variants))for(const id of ids)if(stepsOf(id).length===1)result[id]=stepName(result,id);
 inherit(true);
 for(const ids of Object.values(variants))for(const id of ids)result[id]=joinSteps(id,result);
 inherit(false);
 return result
}
