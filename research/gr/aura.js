 // XFS active part records, BDD primary volumes, MOD joint identifiers.
 function hyperParts(){
  if(!read8(actor+0xb720))return [];
  const body=read32(actor+0x75cc);
  if(!body)return [];
  const header=read32(body+0x64),rows=read32(body+0x68);
  if(!header||!rows||read32(header)!==0x444442)return [];
  const n=read32(header+8);
  if(n>1024||rows!==header+16)return [];
  const out=[];
  for(const offset of [0xca90,0xcaa4]){
   const part=read32(actor+offset);
   if(!part)continue;
   const id=read8(part+6),slot=read8(part+4);
   if(id===255)continue;
   const joints=[],zones=Array.from({length:4},(_,i)=>read8(part+24+i)).filter(x=>x!==255);
   for(let i=0;i<n;i++){
    const p=rows+i*44;
    if(read8(p+8)!==id)continue;
    const j=read8(p);
    if(j!==255&&!joints.includes(j))joints.push(j)
   }
   out.push({slot,id,zones,joints});
  }
  return out
 }
