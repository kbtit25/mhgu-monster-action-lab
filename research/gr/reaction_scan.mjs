// Compare independent part inputs against a no-hit control, using one loaded engine.
export async function scan(e,seed,ground,at,trace){
 const cases=[null,...e.partState().parts.filter(p=>p.hp>0).map(p=>p.id)]
 trace.at=at;trace.trials=[]
 const act=f=>f.action.slice(0,2).join(':')
 for(const id of cases){
  const trial={id};trace.trials.push(trial)
  try{
   e.resetResearch();e.setFlatSeed(seed);e.setDown(false)
   let f=e.snapshot()
   for(let i=0;i<at;i++){
    const [x,,z]=f.monster_position
    f=(await e.advance(i%100===0?[x,ground,z+850]:undefined,i>=200&&i<240&&i%5===0)).frame
   }
   const before=e.partState()
   trial.start=[act(f),f.motion_index,before.hp,before.enraged,...f.monster_position]
   const sequence=[]
   for(let i=0;i<4;i++){
    f=(await e.advance(undefined,i===0&&id!==null?{part:id}:false)).frame
    const label=act(f)+'/'+f.motion_index
    if(sequence.at(-1)!==label)sequence.push(label)
    if(i===0){
     const b=e.partState()
     Object.assign(trial,{mask:b.mask,reaction:b.reaction,selected:b.selected})
     if(id!==null)trial.durability=[before.parts[id].hp,b.parts[id].hp]
    }
   }
   trial.sequence=sequence
   if(JSON.stringify(trial.start)!==JSON.stringify(trace.trials[0].start))throw Error('pre-hit state differs')
  }catch(err){trial.error=String(err).slice(0,140)}
 }
}
