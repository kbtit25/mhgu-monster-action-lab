 // Compare live frames against the existing forecast, not joystick distance.
 let route=null,firstGap=0,lastGap=null,steady=0,lastRefresh=-Infinity;
 const gapText=(zh,ja,en)=>({ja,en}[document.documentElement.lang]||zh);
 function resetGap(){firstGap=steady=0;lastGap=null}
 function trajectoryGap(f){
  const t=state.tick,ref=route?.[t-seedTick-1];
  if(!ref)return false;
  const [x,y,z]=f.monster_position;
  const delta=[x-ref[0],y-ref[1],z-ref[2],((f.angle-ref[3]+32768)&65535)-32768];
  const different=delta.some(v=>Math.abs(v)>.001)||f.motion_index!==ref[4]||f.script!==ref[5];
  if(!different){
   if(firstGap&&data)status.textContent=data.caption;
   resetGap();return false
  }
  if(!firstGap)firstGap=t;
  steady=lastGap&&delta.every((v,i)=>Math.abs(v-lastGap[i])<.001)?steady+1:0;
  lastGap=delta;
  if(data&&!current)status.textContent=gapText('轨迹已变 · 暂示旧盘','軌道変化 · 前の予測','Path changed · previous forecast');
  const left=seedTick+route.length+1-t;
  return !current&&left>5&&t-lastRefresh>=24&&(steady>=3||t-firstGap>=12||left<=12);
 }
