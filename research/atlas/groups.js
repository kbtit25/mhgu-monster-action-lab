let refreshPlayback=()=>{};
const groups=new Map(),byId=new Map(),picked=new Map(),sites=$('sites');
const peers=new Map(families.flatMap(ids=>ids.map(id=>[id,ids])));
for(const r of CATALOGUE){
 if(!groups.has(r.chain))groups.set(r.chain,[]);
 groups.get(r.chain).push(r);byId.set(r.id,r);
}
const key=r=>r.id;
const current=()=>byId.get(sites.value);
let aliases=sharedNames(),visible=new Map(),dirty=false;
const display=id=>id.startsWith('chain:')?chainText(id):groups.get(id)[0].request+(groups.get(id)[0].unavailable?' · 未跑通':' · 达到上限')+' @'+groups.get(id)[0].scriptOffset.toString(16);
const label=r=>display(r.chain)+(aliases[r.chain]?' · '+aliases[r.chain]:'');
function updateInfo(reset=true){
 const r=current(),ids=visible.get(list.value)||[];
 if(reset){alias.value=r?aliases[r.chain]||'':'';dirty=false}
 $('save').disabled=alias.disabled=$('replay').disabled=!r;
 $('save').disabled=alias.disabled=!r||!r.chain.startsWith('chain:');
 $('prev').disabled=list.selectedIndex<=0;
 $('next').disabled=list.selectedIndex<0||list.selectedIndex+1>=list.length;
 $('branches').hidden=!r||sites.length<2;
 if(!r){note.textContent='没有匹配的编号';$('aliasLabel').textContent='动作别名';return}
 $('branchTitle').textContent='查看编号和入口 · '+(sites.selectedIndex+1)+' / '+sites.length;
 $('aliasLabel').textContent=!r.chain.startsWith('chain:')?'样本不完整，暂不命名':ids.length>1?'一起命名 '+ids.map(display).join('、'):'给 '+display(r.chain)+' 起别名';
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
 updateInfo();
}
function fill(want=current()?.id){
 const term=search.value.trim().toLowerCase().replace(/\s*(?:→|->|>)\s*/g,'>'),unnamed=$('unnamed').checked;
 const seen=new Set(),opts=[];let match,chosen,total=0,named=0;
 visible.clear();
 for(const [req] of groups){
  if(seen.has(req))continue;
  if(!req.startsWith('chain:')&&(!$('pending').checked||unnamed))continue;
  const family=$('merged').checked&&peers.get(req)||[req];
  const ids=family.filter(id=>(aliases[id]||'')===(aliases[req]||''));
  ids.forEach(k=>seen.add(k));if(req.startsWith('chain:'))total++;
  if(aliases[req])named++;
  if(unnamed&&aliases[req])continue;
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
 if(JSON.stringify(next)===JSON.stringify(aliases))return;
 const draft=alias.value,id=current()?.id,editing=dirty;
 aliases=next;fill(id);refreshPlayback();
 if(editing&&current()?.id===id){alias.value=draft;dirty=true}
}
alias.oninput=()=>dirty=true;
window.addEventListener('storage',e=>{if(!e.key||e.key===aliasKey)refresh()});
window.addEventListener('pageshow',refresh);
window.addEventListener('focus',refresh);
function saveChanges(changes){
 localStorage.setItem(aliasKey,JSON.stringify({...stored(),...changes}));
 aliases=sharedNames();dirty=false;
}
$('save').onclick=()=>{
 const r=current();if(!r||!r.chain.startsWith('chain:'))return;
 const next=sharedNames(),ids=visible.get(list.value),v=alias.value.trim();
 if(ids.some(id=>next[id]!==aliases[id])){refresh();error.textContent='别名已在其他页面改变，请核对后保存';return}
 const patch=Object.fromEntries(ids.map(id=>[id,v]));
 // Preserve the other labels when splitting a previously inherited name.
 if(!$('merged').checked)for(const id of peers.get(r.chain)||[]){
  if(id!==r.chain)patch[id]=next[id]||'';
 }
 try{saveChanges(patch)}catch(e){error.textContent='别名保存失败 '+e.message;return}
 const oldIndex=list.selectedIndex;
 fill(r.id);
 if($('unnamed').checked&&v&&list.length){list.selectedIndex=Math.min(oldIndex,list.length-1);selectSite()}
 refreshPlayback();
};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,monster:aliasKey,aliases},null,2)],{type:'application/json'}));a.download=aliasKey+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('import').onclick=()=>$('file').click();
$('file').onchange=async ev=>{try{
 const f=ev.target.files[0];if(!f)return;
 if(f.size>1000000)throw Error('文件过大');
 const d=JSON.parse(await f.text());
 if(d.monster&&d.monster!==aliasKey)throw Error('这是其他怪物的别名文件');
 if(!d.aliases||typeof d.aliases!=='object'||Array.isArray(d.aliases))throw Error('格式不正确');
 saveChanges(normalize(d.aliases));fill();refreshPlayback();
}catch(e){error.textContent='导入失败 '+e.message}finally{ev.target.value=''}};
