const families=__FAMILIES__,variants=__VARIANTS__;
const chainKey=seq=>'chain:'+seq.filter((x,i)=>!i||seq[i-1]!==x).join('>');
const chainText=id=>id.slice(6).split('>').join(' → ');
function normalize(raw){
 const out={};
 if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
  for(const [k,v] of Object.entries(raw)){
   if(typeof v!=='string'||v.length>100)continue;
   const id=siteMap[k]||k;
   if(/^(?:\d{1,3}:\d{1,3}|chain:\d{1,3}:\d{1,3}(?:>\d{1,3}:\d{1,3})*)$/.test(id)&&(!siteMap[k]||!(id in raw)))
    out[id]=aliasKey==='mhgu_action_aliases_v1'&&['7:101','7:239','chain:7:101>7:81>7:91','chain:7:239>7:235'].includes(id)&&v==='突进二连咬'?'二连咬':v;
  }
 }
 return out;
}
function stored(){
 const data=JSON.parse(localStorage.getItem(aliasKey)||'{}');
 if(!data||Array.isArray(data)||typeof data!=='object')throw Error('别名存储格式异常');
 return data;
}
function sharedNames(){
 let direct={...defaultAliases};
 try{Object.assign(direct,normalize(stored()))}catch(_){}
 const result={...direct};
 for(const [req,seqs] of Object.entries(variants)){
  const names=new Set();
  for(const id of seqs){
   const name=direct[id]??direct[req]??'';
   result[id]=name;names.add(name);
  }
  // A prediction has only the request, so never choose a branch name arbitrarily.
  if(names.size===1)result[req]=[...names][0];
  else if(names.size>1)result[req]=direct[req]||'';
 }
 return result;
}
