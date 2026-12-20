 let chosen=null,pickSerial=0,pickWait=null,detailTarget=null;
 const picked=document.createElement('button');
 picked.id='forecast-pick';picked.hidden=true;status.after(picked);
 function cancelPick(){
  chosen=null;picked.hidden=true;
  if(pickWait)pickWait(null)
 }
 picked.onclick=cancelPick;
 function chooseEntry(entry,skip){
  if(!detailTarget||!paused||!worker||!ready)return;
  const {key,at,id}=detailTarget;
  if(id!==seq||state.tick>=at){detailBox.lastChild.textContent=trNext('预判已更新，请重新选择','再選択してください','Forecast changed. Select again.');return}
  cancelPick();
  chosen={key,entry,at,skip};
  picked.textContent=trNext('仅下招 ','次の行動のみ ','Next only ')+key+' · 0x'+entry.split('>').at(-1)+'  ×';
  picked.hidden=false;
  hideDetail();
  $('toggle').click()
 }
 async function beforePick(input,hit){
  if(!chosen)return;
  if(hit||!worker||state.tick+1>chosen.at){cancelPick();return}
  if(state.tick+1!==chosen.at)return;
  const choice=chosen,seed=engine.forecastSeed();
  if(!seed||seed.tick!==choice.at){cancelPick();return}
  const pos=[...(input??seed.frame.hunter_position)],token=++pickSerial;
  const answer=await new Promise(resolve=>{
   const timer=setTimeout(()=>pickWait?.(null),3500);
   pickWait=v=>{clearTimeout(timer);pickWait=null;resolve(v)};
   try{worker.postMessage({pick:token,seed,pos,...choice},[seed.pages.buffer])}catch{pickWait(null)}
  });
  if(chosen!==choice)return;
  chosen=null;
  if(!answer||engine.tick+1!==choice.at||engine.rngState()!==answer.rng||wantedDown!==appliedDown){
   picked.textContent=trNext('入口未复现 · 正常抽选','再現不可 · 通常抽選','Unavailable · normal draw')+'  ×';return
  }
  engine.branchSkip(answer.n);
  picked.hidden=true;
  return {key:choice.key,path:answer.path}
 }
 function checkPick(target,d){
  if(target&&(d?.request!==target.key||engine.route().join(',')!==target.path)){
   picked.hidden=false;picked.textContent=trNext('实出路径有变化','経路が変化','Route changed')+'  ×'
  }
 }
