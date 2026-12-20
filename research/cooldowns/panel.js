const cdLabels=CD_LABELS,cdPanel=document.createElement('div');
cdPanel.style.cssText='white-space:pre-line;font-size:12px;line-height:1.55;color:#8ee5cf;padding:5px 0;font-variant-numeric:tabular-nums';
detail.after(cdPanel);
const cdTr=(zh,ja,en)=>({ja,en})[document.documentElement.lang]||zh;
function cdTag(pc,a){
 if(!CD_AM)return '';
 if([0x3a88,0x3c32,0x3d04,0x3dca,0x5e8a].some(end=>pc>=end-0x26&&pc<=end))
  return cdTr('远距吼车分支','遠距離咆哮突進','Long-range roar rush');
 if((pc===0x6605&&a==='7:95')||(pc===0x65d7&&a==='1:6'))
  return cdTr('换阶段','段階移行','Phase change');
 if([0x3712,0x3715,0x3718,0x371d,0x3735,0x3738,0x373b,0x3740].includes(pc))return cdTr('树23 · 另一路','ツリー23 · 別経路','Tree 23 · alternate');
 if(pc>=0x5ab9&&pc<=0x5ac8)return 'S103';
 return ''
}
function cdPaint(f,pc,a){
 if(!f.labCd){cdPanel.hidden=true;return}
 const lines=cdLabels.map(([name,rate,cap],i)=>{
  const v=f.labCd[i],t=cap?Math.floor((cap-v)/2)+1:Math.ceil(v*30/rate);
  const val=!Number.isFinite(v)?'—':t<=0?cdTr('已到时','経過済み','Elapsed'):cap&&v===0?cdTr('未起计','未開始','Not started'):(Math.ceil(t/3)/10).toFixed(1)+' s';
  return (Array.isArray(name)?cdTr(...name):name)+'   '+val
 });
 if(f.labPhase!=null){
  const tag=cdTag(pc,a);
  lines.unshift(cdTr('阶段 ','段階 ','Phase ')+f.labPhase+(tag?' · '+tag:''));
 }
 const text=cdTr('分支计时 · 到时不代表必出','分岐タイマー · 発動確定ではない','Branch timers · not guaranteed')+'\n'+lines.join('\n');
 cdPanel.hidden=false;if(cdPanel.textContent!==text)cdPanel.textContent=text
}
new MutationObserver(()=>{if(latest&&!panel.hidden)paint()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
