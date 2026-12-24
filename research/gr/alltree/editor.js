const display=id=>id.startsWith('new:')?id.slice(4)+' · 待播放':id.startsWith('chain:')?chainText(id):groups.get(id)[0].request+(groups.get(id)[0].unavailable?' · 未跑通':' · 达到上限')+' @'+groups.get(id)[0].scriptOffset.toString(16);
const label=r=>display(r.chain)+(aliases[r.chain]?' · '+aliases[r.chain]:'');
const tree=$('actionTree');
let baseline={},treeRoot='',folded=false;
function rawNames(){try{return normalize(stored())}catch{return {}}}
function drawTree(){
 const r=current(),raw=rawNames(),roots=new Map(),parts=document.createDocumentFragment();
 for(const [key,ids] of visible){
  const req=groups.get(ids[0])[0].request;
  if(!roots.has(req))roots.set(req,[]);
  roots.get(req).push({key,chains:ids})
 }
 let focus;
 for(const [req,items] of roots){
  const parent=document.createElement('button'),active=items.some(x=>x.key===list.value);
  parent.className='treeHead';parent.type='button';parent.dataset.req=req;
  parent.setAttribute('aria-expanded',String(active&&!folded));
  const title=document.createElement('span'),count=document.createElement('b');
  title.textContent=(active&&!folded?'▾ ':'▸ ')+req+(aliases[req]?' · '+aliases[req]:'');
  count.textContent=items.length;parent.append(title,count);parts.append(parent);
  const play=({key,chains})=>{
   list.value=key;folded=false;
   const id=groups.get(chains[0])[0].id;
   selectSite(id);refreshPlayback()
  };
  parent.onclick=()=>{
   if(active){folded=!folded;drawTree()}
   else play(items.find(x=>x.chains[0]==='chain:'+req)||items[0])
  };
  if(!active)continue;
  focus=parent;if(folded)continue;
  for(const item of items){
   const b=document.createElement('button'),id=item.chains[0],on=item.key===list.value;
   b.className='treeLeaf';b.type='button';b.setAttribute('aria-pressed',String(on));
   const name=[...new Set(item.chains.map(k=>aliases[k]).filter(Boolean))].join(' / ');
   b.textContent=item.chains.map(display).join(' / ')+(name?' · '+name:'');
   if(on)focus=b;
   b.onclick=()=>play(item);parts.append(b)
  }
 }
 tree.replaceChildren(parts);
 if(focus){
  const rect=focus.getBoundingClientRect(),box=tree.getBoundingClientRect();
  if(rect.top<box.top||rect.bottom>box.bottom)tree.scrollTop+=rect.top-box.top-38
 }
}
const fields=$('steps'),preview=$('assembled');
function readDraft(){
 return Object.fromEntries([...fields.querySelectorAll('input')].map(el=>[el.dataset.step,el.value.trim()]))
}
function previewName(){
 const r=current();if(!r?.chain.startsWith('chain:'))return;
 const raw={...baseline,...readDraft()};
 if(stepsOf(r.chain).length>1)raw[r.chain]=alias.value.trim();
 preview.textContent=(!dirty&&aliases[r.chain])||joinSteps(r.chain,raw)||display(r.chain)
}
function editName(){
 const r=current(),ok=r?.chain.startsWith('chain:');
 fields.replaceChildren();preview.textContent='';
 const multi=ok&&stepsOf(r.chain).length>1;
 alias.hidden=$('aliasLabel').hidden=!multi;
 if(!ok)return;
 baseline=rawNames();dirty=false;
 for(const k of new Set(stepsOf(r.chain))){
  const label=document.createElement('label'),input=document.createElement('input');
  label.textContent=k;input.dataset.step=k;input.maxLength=100;
  input.value=stepName(baseline,k);input.placeholder=aliases[k]||k;
  label.append(input);fields.append(label)
 }
 alias.value=multi?baseline[r.chain]||'':'';
 previewName()
}
fields.oninput=alias.oninput=()=>{dirty=true;previewName()};
function updateInfo(reset=true){
 const r=current(),ids=visible.get(list.value)||[];
 if(reset){alias.value='';dirty=false;editName()}
 $('save').disabled=alias.disabled=$('replay').disabled=!r;
 $('save').disabled=alias.disabled=!r||!r.chain.startsWith('chain:');
 $('prev').disabled=list.selectedIndex<=0;
 $('next').disabled=list.selectedIndex<0||list.selectedIndex+1>=list.length;
 $('branches').hidden=!r||sites.length<2;
 if(!r){note.textContent='没有匹配的编号';$('aliasLabel').textContent='动作别名';return}
 $('branchTitle').textContent='查看编号和入口 · '+(sites.selectedIndex+1)+' / '+sites.length;
 $('aliasLabel').textContent='整链别名（选填，优先于自动拼接）';
 const lmt=r.lmt?.map(m=>(m>>8)+':'+(m&255)).join(' → ');
 note.textContent=(r.unavailable?'该入口暂未跑通':r.boundary==='limit'?'样本达到时长上限':r.frames===1?'瞬时阶段':lmt?'LMT '+lmt:'')+
  (r.stages.length?'\n本次播放 '+[r.request,...r.stages].join(' → '):'');
}
function selectSite(id){
 const ids=visible.get(list.value)||[],all=ids.flatMap(k=>groups.get(k));
 sites.replaceChildren(...all.map(r=>new Option(label(r)+' · #'+r.script+' @'+r.scriptOffset.toString(16)+(r.unavailable?' · 未跑通':''),r.id)));
 const keep=id||picked.get(list.value);
 if(all.some(r=>r.id===keep))sites.value=keep;
 if(current())picked.set(list.value,sites.value);
 if(treeRoot!==current()?.request){treeRoot=current()?.request;folded=false}
 updateInfo();drawTree();
}
function fill(want=current()?.id){
 const term=search.value.trim().toLowerCase().replace(/\s*(?:→|->|>)\s*/g,'>'),unnamed=$('unnamed').checked;
 const seen=new Set(),opts=[];let match,chosen,total=0,named=0;
 const direct=rawNames();visible.clear();
 for(const [req] of groups){
  if(seen.has(req))continue;
  if(req.startsWith('pending:')&&(!$('pending').checked||unnamed))continue;
  const family=$('merged').checked&&peers.get(req)||[req];
  const ids=family.filter(id=>groups.has(id));
  ids.forEach(k=>seen.add(k));if(req.startsWith('chain:'))total++;
  const labelled=req.startsWith('chain:')&&ids.some(id=>aliases[id]&&!stepsOf(id).some(k=>aliases[id].includes(k)));
  if(labelled)named++;
  if(unnamed&&labelled)continue;
  const rows=ids.flatMap(k=>groups.get(k));
  const hit=term&&rows.find(r=>/^\d+:\d+$/.test(term)?r.request===term:term.includes('>')?r.chain==='chain:'+term:
     r.id===term||'0x'+r.scriptOffset.toString(16)===term||label(r).toLowerCase().includes(term));
  if(term&&!hit)continue;
  if(rows.some(r=>r.id===want))chosen=req;
  if(hit&&(!match||chosen===req))match=hit.id;
  visible.set(req,ids);
  opts.push(new Option(ids.map(display).join(' / ')+(aliases[req]?' · '+aliases[req]:''),req));
 }
 list.replaceChildren(...opts);
 if(chosen)list.value=chosen;
 selectSite(term?match:want);
 $('count').textContent='已命名 '+named+' / '+total+' · 列表 '+list.length+' 项';
}
function refresh(){
 const next=sharedNames();
 if(JSON.stringify(next)===JSON.stringify(aliases)&&JSON.stringify(rawNames())===JSON.stringify(baseline))return;
 const staged=readDraft(),draft=alias.value,id=current()?.id,editing=dirty,oldBase=baseline;
 aliases=next;fill(id);refreshPlayback();
 if(editing&&current()?.id===id){alias.value=draft;dirty=true;baseline=oldBase;for(const el of fields.querySelectorAll('input'))el.value=staged[el.dataset.step]||'';previewName()}
}
new MutationObserver(()=>{aliases=sharedNames();drawTree();previewName()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.addEventListener('storage',e=>{if(!e.key||e.key===aliasKey)refresh()});
window.addEventListener('pageshow',refresh);
window.addEventListener('focus',refresh);
function saveChanges(changes){
 localStorage.setItem(aliasKey,JSON.stringify({...stored(),...changes}));
 aliases=sharedNames();dirty=false;
}
$('save').onclick=()=>{
 const r=current();if(!r||!r.chain.startsWith('chain:'))return;
 const raw=rawNames(),patch=readDraft();
 if(stepsOf(r.chain).length>1)patch[r.chain]=alias.value.trim();
 for(const k of Object.keys(patch)){
  const val=x=>k.startsWith('chain:')?x[k]||'':stepName(x,k);
  if(val(baseline)===patch[k]){delete patch[k];continue}
  if(val(raw)!==val(baseline)){dirty=false;refresh();error.textContent='别名已在其他页面改变，请核对后保存';return}
 }
 try{saveChanges(patch)}catch(e){error.textContent='别名保存失败 '+e.message;return}
 const oldIndex=list.selectedIndex;
 fill(r.id);
 if($('unnamed').checked&&![...visible.values()].some(ids=>ids.includes(r.chain))&&list.length){list.selectedIndex=Math.min(oldIndex,list.length-1);selectSite()}
 refreshPlayback();
};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,monster:aliasKey,aliases:rawNames()},null,2)],{type:'application/json'}));a.download=aliasKey+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('import').onclick=()=>$('file').click();
$('file').onchange=async ev=>{try{
 const f=ev.target.files[0];if(!f)return;
 if(f.size>1000000)throw Error('文件过大');
 const d=JSON.parse(await f.text());
 if(d.monster&&d.monster!==aliasKey)throw Error('这是其他怪物的别名文件');
 if(!d.aliases||typeof d.aliases!=='object'||Array.isArray(d.aliases))throw Error('格式不正确');
 saveChanges(normalize(d.aliases));fill();refreshPlayback();
}catch(e){error.textContent='导入失败 '+e.message}finally{ev.target.value=''}};
