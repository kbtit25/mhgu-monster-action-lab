(()=>{
 const dict=__WORDS__,key='mhgu.ui.lang',bar=document.getElementById('languages'),langs=['zh','ja','en'];
 let lang='zh',skip=new Set(),rx;
 try{lang=localStorage.getItem(key)||lang}catch{}
 const sources=new WeakMap(),attrs=new WeakMap();
 function protect(){
  skip=new Set();
  try{
   for(const k of [__ALIASES__]){
    const obj=JSON.parse(localStorage.getItem(k)||'{}');
    for(const v of Object.values(obj.aliases||obj))if(typeof v==='string'&&v.trim())skip.add(v);
   }
  }catch{}
  const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  rx=new RegExp([...skip,...Object.keys(dict)].sort((a,b)=>b.length-a.length).map(escape).join('|'),'g')
 }
 const tr=(s,l=lang)=>l==='zh'?s:s.replace(rx,k=>skip.has(k)?k:dict[k][l==='en'?1:0]);
 window.mhguTranslate=tr;
 function render(n){
  if(n.nodeType===3){
   if(!n.parentElement||/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement.tagName))return;
   const old=sources.get(n),val=n.data;
   if(old?.out===val&&old.lang===lang)return;
   const raw=old?.out===val?old.raw:val;
   if(!/[一-鿿]/.test(raw))return;
   const out=tr(raw);sources.set(n,{raw,out,lang});
   if(out!==val)n.data=out;
   return
  }
  if(n.nodeType!==1||n===bar||/^(SCRIPT|STYLE|CANVAS|TEXTAREA)$/.test(n.tagName))return;
  const data=attrs.get(n)||{};
  for(const k of ['placeholder','title','aria-label']){
   const v=n.getAttribute(k);if(!v)continue;
   const raw=data[k]?.out===v?data[k].raw:v,out=tr(raw);
   data[k]={raw,out};attrs.set(n,data);if(out!==v)n.setAttribute(k,out)
  }
  for(const child of n.childNodes)render(child)
 }
 function apply(l){
  lang=langs.includes(l)?l:'zh';document.documentElement.lang=lang==='zh'?'zh-CN':lang;
  for(const b of bar.children)b.setAttribute('aria-pressed',String(b.lang===lang));
  render(document.documentElement)
 }
 protect();apply(lang);
 bar.onclick=e=>{if(e.target.tagName!=='BUTTON')return;apply(e.target.lang);try{localStorage.setItem(key,lang)}catch{}};
 addEventListener('storage',e=>{if(e.key===key)apply(e.newValue);else protect()});
 document.addEventListener('click',e=>{if(['partSave','save'].includes(e.target.id))protect()});
 new MutationObserver(ms=>{
  if(lang==='zh')return;
  for(const m of ms){
   if(m.type==='childList'){for(const n of m.addedNodes)if(n.isConnected)render(n)}
   else if(m.target.isConnected)render(m.target)
  }
 }).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']})
})();
