(()=>{
 const el=id=>document.getElementById(id), select=el('partChoice'),name=el('partName'),save=el('partSave'),key='mhgu.em057_04.partNames.v1';
 let aliases={},items=[],last='',pending=null;
 function read(){try{aliases=JSON.parse(localStorage.getItem(key))||{}}catch{aliases={}}}
 function refresh(){
  for(const {id,hp,count} of items){
   const txt='部位 '+id+(aliases[id]?' · '+aliases[id]:'')+'  ｜  耐久 '+hp+' · '+count+' 次';
   const o=select.options.namedItem('slot'+id);
   if(!o){const opt=new Option(txt,id);opt.id='slot'+id;select.add(opt)}
   else if(o.text!==txt)o.text=txt;
  }
 }
 function edit(){name.value=aliases[select.value]||'';save.textContent='保存别名'}
 select.onchange=edit;
 name.oninput=()=>save.textContent='保存别名';
 name.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing)save.click()};
 save.onclick=()=>{
  read();const text=name.value.trim();
  if(text)aliases[select.value]=text;else delete aliases[select.value];
  try{localStorage.setItem(key,JSON.stringify(aliases));save.textContent='已保存'}catch{save.textContent='未能保存'}
  refresh();
 };
 window.addEventListener('storage',e=>{if(e.key===key||!e.key){read();refresh();edit()}});
 const button=el('partHit'),result=el('partResult');
 const info=x=>(x.charged?'超带电':'未超带电')+' · 电量 '+x.charge+' · '+(x.enraged?'愤怒':'非怒');
 window.jlgParts={
  init(x){
   items=x.parts.filter(p=>p.hp>0);read();refresh();edit();
   select.disabled=name.disabled=save.disabled=!items.length;
   if(button){
    this.update(x);button.onclick=()=>{
     if(pending!==null||!select.value)return;
     pending=+select.value;button.disabled=true;
     result.textContent='部位 '+pending+' · 等待战斗推进';
    };
   }
  },
  take(){return pending===null?null:{part:pending}},
  update(x,before,f){
   const msg=info(x);
   if(last!==msg){el('partLive').textContent=last=msg}
   items=items.map(p=>x.parts[p.id]);refresh();
   if(before){
    const i=pending,a=before.parts[i],b=x.parts[i],crossed=x.mask&(1<<i);
    const reaction=!crossed?'未检测到归零':x.selected!==i?'归零 · 本帧选中部位 '+x.selected:
     !x.reaction?'归零 · 无新反应':'反应 '+x.reaction+' · 动作 '+f.action.slice(0,2).join(':')+' / LMT '+f.motion_index;
    result.textContent='部位 '+i+' · '+a.hp+(crossed?' → 0':'')+' → '+b.hp+' · 体力 −'+(before.hp-x.hp)+'\n'+reaction+'\n电量 '+before.charge+' → '+x.charge;
    pending=null;
   }
   button.disabled=pending!==null||!items.length||x.hp<=0;
  }
 };
})();
