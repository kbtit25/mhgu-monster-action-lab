 const detailBox=document.createElement('section');
 detailBox.id='forecast-branches';detailBox.hidden=true;document.body.append(detailBox);
 let detailSerial=0;
 const trNext=(zh,ja,en)=>({en,ja})[document.documentElement.lang]||zh;
 function hideDetail(){
  detailBox.hidden=true;detailBox.replaceChildren();worker?.postMessage({cancelDetail:++detailSerial})
 }
 function detailReply(m){
  if(detailBox.hidden||m.serial!==detailSerial)return;
  const body=detailBox.lastChild;body.replaceChildren();
  if(!m.rows){body.textContent=trNext('本次入口未解析','未解析','Entry unresolved');return}
  for(const {entry,weight,best,done} of m.rows){
   const row=document.createElement('div'),head=document.createElement('small'),v=document.createElement('strong');
   head.textContent=entry.split('>').map(x=>'0x'+x).join(' → ')+' · '+percent(weight);
   v.textContent=best?'→ '+best[0]+(names[best[0]]?' · '+names[best[0]]:'')+'  '+percent(best[1]):done?trNext('未解析','未解析','Unresolved'):'…';
   row.append(head,v);body.append(row)
  }
 }
 function showDetail(k,w,pos,id,at){
  if(!worker||w==null||!pos)return;
  if(!paused)$('toggle').click();
  const serial=++detailSerial;
  const back=document.createElement('button'),title=document.createElement('strong'),hint=document.createElement('small'),body=document.createElement('div');
  back.textContent='×';back.setAttribute('aria-label',trNext('关闭','閉じる','Close'));back.onclick=hideDetail;
  title.textContent=k+(names[k]?' · '+names[k]:'')+'  '+percent(w);
  hint.textContent='#'+at+' · '+trNext('入口权重 → 后续单区最高概率','分岐の重み → 次の行動の最大確率','Entry weight → peak in one region');
  body.textContent='…';detailBox.replaceChildren(back,title,hint,body);detailBox.hidden=false;
  worker.postMessage({detail:true,serial,key:k,weight:w,pos,id});
 }
