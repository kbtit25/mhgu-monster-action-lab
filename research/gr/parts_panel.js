(()=>{
 const el=id=>document.getElementById(id),button=el('partHit'),choice=el('partChoice'),list=el('partList'),result=el('partResult'),name=el('partName'),save=el('partSave'),key='mhgu.__ACTOR__.partNames.v1';
 let aliases={},items=[],selected=null,pending=null;
 function read(){try{aliases=JSON.parse(localStorage.getItem(key))||{}}catch{aliases={}}}
 function edit(){if(name){name.value=aliases[selected]||'';save.textContent='保存别名'}}
 function setText(node,text){if(node.dataset.raw!==text){node.dataset.raw=text;node.textContent=text}}
 function refresh(){
  if(!items.length){setText(choice,'无可用部位');return}
  for(const {id,hp,count} of items){
   const label='部位 '+id+(aliases[id]?' · '+aliases[id]:'')+' ｜ 耐久 '+hp+' · '+count+' 次';
   let row=el('partSlot'+id);
   if(!row){
    row=document.createElement('button');row.type='button';row.id='partSlot'+id;
    row.onclick=()=>{selected=id;show(false);refresh();edit();choice.focus()};
    list.append(row)
   }
   setText(row,label);row.setAttribute('aria-pressed',String(selected===id));
   if(id===selected)setText(choice,label);
  }
 }
 function show(on){
  list.hidden=!on;choice.setAttribute('aria-expanded',String(on));
  if(on)list.scrollIntoView({block:'nearest'})
 }
 choice.onclick=()=>show(list.hidden);
 document.addEventListener('pointerdown',e=>{if(!list.hidden&&!el('partBox').contains(e.target))show(false)});
 el('partBox').addEventListener('keydown',e=>{if(e.key==='Escape'){show(false);choice.focus()}});
 if(name){
  name.oninput=()=>save.textContent='保存别名';
  name.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing)save.click()};
  save.onclick=()=>{
   read();const text=name.value.trim();
   if(text)aliases[selected]=text;else delete aliases[selected];
   try{localStorage.setItem(key,JSON.stringify(aliases));save.textContent='已保存'}catch{save.textContent='未能保存'}
   refresh()
  }
 }
 window.addEventListener('storage',e=>{if(e.key===key||!e.key){read();refresh();edit()}});
 window.jlgParts={
  init(x){
   items=x.parts.filter(p=>p.hp>0);selected=items[0]?.id??null;read();refresh();edit();
   choice.disabled=!items.length;
   if(name)name.disabled=save.disabled=!items.length;
   if(button){
    this.update(x);button.onclick=()=>{
     if(pending!==null||selected===null)return;
     pending=selected;show(false);button.disabled=true;
     result.textContent='部位 '+pending+' · 等待战斗推进';
    };
   }
  },
  take(){return pending===null?null:{part:pending}},
  update(x,before,f){
   const info=(x.charge===undefined?'':(x.charged?'超带电':'未超带电')+' · 电量 '+x.charge+' · ')+(x.enraged?'愤怒':'非怒');
   setText(el('partLive'),info);
   items=items.map(p=>x.parts[p.id]);refresh();
   if(before){
    const i=pending,a=before.parts[i],b=x.parts[i],crossed=x.mask&(1<<i);
    const reaction=!crossed?'未检测到归零':x.selected!==i?'归零 · 本帧选中部位 '+x.selected:
     !x.reaction?'归零 · 无新反应':'反应 '+x.reaction+' · 动作 '+f.action.slice(0,2).join(':')+' / LMT '+f.motion_index;
    result.textContent='部位 '+i+' · '+a.hp+(crossed?' → 0':'')+' → '+b.hp+' · 体力 −'+(before.hp-x.hp)+'\n'+reaction+(x.charge===undefined?'':'\n电量 '+before.charge+' → '+x.charge);
    pending=null;
   }
   button.disabled=pending!==null||!items.length||x.hp<=0||!(x.parts[selected]?.hp>0);
  }
 };
})();
