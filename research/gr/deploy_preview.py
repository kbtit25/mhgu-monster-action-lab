"""Upgrade an existing local research deployment. Never runs during import."""
import base64,gzip,hashlib,json,re,sys,os
from pathlib import Path
import pickup,area_binding
here=Path(__file__).resolve().parent
web=Path(os.environ.get('SHOWHTML','/root/showhtml'))
ct=web/'ct'
def code(n):return (here/n).read_text()
def once(s,a,b):
 if s.count(a)!=1:raise ValueError((a,s.count(a)))
 return s.replace(a,b)
def upgrade_atlas(s):
 if 'function promote(' not in s or 'function rebuildLmtPeers(' in s:return s
 s=once(s,'const peers=new Map(families.flatMap(ids=>ids.map(id=>[id,ids])));',code('refresh_peers.js')+'const peers=new Map();')
 return once(s,'function fill(want=current()?.id){','function fill(want=current()?.id){\n rebuildLmtPeers(groups,peers);')
def static_provider(s,action):
 # A relative compiler URL resolves under /jmr/, which is a static-only route.
 s=s.replace("fetch('compiler/page/'","fetch('/codexjmr/compiler/page/'").replace("new URL('compiler/page/'","new URL('/codexjmr/compiler/page/'")
 s=s.replace("throw Error('代码页服务 HTTP '+response.status)","throw Error('代码页服务 HTTP '+response.status+' · 0x'+page.toString(16))")
 if 'function localModule(' in s:return s
 tag='const sideProvider=async page=>'
 s=once(s,tag,code('static_provider.js')+tag)
 expr='const r=await fetch(compiler+' if action else "const response=await fetch('/codexjmr/compiler/page/'+"
 return once(s,expr,"const local=await localModule(page,"+('compiler' if action else 'location.href')+");if(local)return local;"+expr)
def change_engine(raw,slug,actor,quest):
 s=gzip.decompress(raw).decode()
 if slug in ['yn','nmyn','jlg']:s=pickup.patch(s,actor)
 if slug in ('tmsw','nmtmsw'):
  s=area_binding.bind(s,quest)
 if slug in stack and '碰撞临时记录初始化失败' not in s:
  s=once(s,'if(loaded!==',code('collision_stack.js')+'if(loaded!==')
 if slug in ('js','yl','nmjs') and 'function distanceOrigins()' not in s:
  s=once(s,'function combatState()',code('offset.js')+'function combatState()')
  s=once(s,'releaseRoll,posture,','distanceOrigins,releaseRoll,posture,')
 if s==gzip.decompress(raw).decode():return raw
 return gzip.compress(s.encode(),6,mtime=0)
def write(p,b):
 if isinstance(b,str):b=b.encode()
 if p.exists() and p.read_bytes()==b:return
 tmp=p.with_suffix('.preview-new');tmp.write_bytes(b);tmp.replace(p)
stack=set((here/'stack_cases.txt').read_text().split())
def deploy(row):
 slug=row['slug'];folder=web/row['url'].strip('/')
 batch=folder.parent==ct
 if batch:
  record=folder/'record.json';r=json.loads(record.read_text())
  old=r['refs']['engine'];raw=(ct/'data'/old).read_bytes()
  new=change_engine(raw,slug,row['actor'],row['quest'])
  key=hashlib.sha256(new).hexdigest()[:32]+'.bin'
  if raw==new:key=old
  write(ct/'data'/key,new)
 for action in [False,True]:
  f=folder/('action' if action else '')/'index.html';s=f.read_text()
  if batch:
   if old!=key and key not in s:s=once(s,old,key)
  elif slug in stack or slug in ('jlg','yl'):
   item=re.search('"engine":"(.*?)"',s)
   blob=base64.b64decode(item[1]);v=change_engine(blob,slug,row['actor'],row['quest'])
   if v!=blob:s=s[:item.start(1)]+base64.b64encode(v).decode()+s[item.end(1):]
  if batch and slug in ('yl','kl'):
   legacy=slug+'_action_aliases_v1'
   if 'const aliasKey="'+legacy+'"' in s:
    s=once(s,'const aliasKey="'+legacy+'"',"""const aliasKey="ct_"""+legacy+"""";
 // This slug was historically shared with a Deviant. Preserve the original key.
 try{
  if(localStorage.getItem(aliasKey)===null){
   const prior=localStorage.getItem('"""+legacy+"""');
   if(prior)localStorage.setItem(aliasKey,prior);
  }
 }catch{}
 const legacyAliasKey="""+json.dumps(legacy))
    s=s.replace('d.monster&&d.monster!==aliasKey','d.monster&&d.monster!==legacyAliasKey&&d.monster!==aliasKey')
  if action:s=upgrade_atlas(s)
  s=static_provider(s,action)
  if not action and 'function matchesPoint(' in s:s=upgrade_forecast(s)
  write(f,s)
 if batch and key!=old:
  r['refs']['engine']=key
  write(record,json.dumps(r,ensure_ascii=False,separators=(',',':')))
def upgrade_forecast(s):
 i=s.index('"// Ground partition');j=s.index('");',i)+1
 s=s[:i]+json.dumps(code('forecast.mjs'),ensure_ascii=False)+s[j:]
 if 'id="probe-floor"' in s:return s
 s=once(s,'<div id="forecast-status">','''<button type="button" id="probe-floor" aria-pressed="false">查询地面点</button><div id="forecast-status">''')
 s=once(s,'if(hit)changeHunter(hit.point.x,hit.point.z)',"if(hit&&!forecast.probe(hit.point))changeHunter(hit.point.x,hit.point.z)")
 s=once(s,'function makeForecast(){',"""function makeForecast(){
 const probeButton=$('probe-floor');
 let probing=false,probePos=null,probePool=null;
 function probeMode(on){
  probing=on;probePos=probePool=inspect=lastCell=null;
  probeButton.textContent=on?'退出查点':'查询地面点';
  probeButton.setAttribute('aria-pressed',String(on));
  probeButton.style.background=on?'#126c66':'';
  pin.visible=false;
 }
 const pin=new THREE.Mesh(new THREE.SphereGeometry(27,12,8),new THREE.MeshBasicMaterial({color:0xffdf73}));
 pin.visible=false;scene.add(pin);
 function probe(p){
  if(!probing||box.hidden)return false;
  if(!data||!worker){list.textContent='等待预演到达选招帧';return true}
  probePos=[p.x+offsets[0],hunter[1],p.z+offsets[2]];
  pin.position.set(p.x,30,p.z);pin.visible=true;
  inspect=lastCell=probePool=null;
  worker.postMessage({id:seq,point:probePos});
  return true;
 }
 probeButton.onclick=()=>probeMode(!probing);
 """)
 s=once(s,'if(!data||box.hidden)return;',"""if(!data||box.hidden)return;
  if(probing){
   if(!probePos){$('forecast-title').textContent='点地面查权重 · 猎人不移动';list.replaceChildren();return}
   if(!probePool){list.textContent='正在按选招帧查询…';return}
  }""")
 s=once(s,'const group=inspect||c?.group||point;', 'const group=probing?probePool:inspect||c?.group||point;')
 s=once(s,'if((point||c)!==lastCell||!list.childNodes.length){','if((probing?probePool:point||c)!==lastCell||!list.childNodes.length){')
 s=once(s,'lastCell=point||c;','lastCell=probing?probePool:point||c;')
 s=once(s,"inspect?'点此返回当前站位':point?", "probing?'黄点 · 选招帧单点权重':inspect?'点此返回当前站位':point?")
 s=once(s,'if(m.point){',"""if(m.point){
    if(probing){
     pendingPoint=null;
     if(probePos&&matchesPoint(m.point,probePos[0],probePos[2])&&data&&(!m.at||m.at===data.at)){
      probePool={pool:m.pool||[['权重待核',null]]};lastCell=null;
     }
     return
    }""")
 s=once(s,'lastOrigin=f.hunter_position.slice();epoch=k;', 'probePos=probePool=null;pin.visible=false;lastOrigin=f.hunter_position.slice();epoch=k;')
 s=once(s,"function close(){\n  finish('replaced');","function close(){\n  probeMode(false);finish('replaced');")
 s=once(s,'return {draw,update};','return {draw,update,probe};')
 s=s.replace('空白区按站位计算','空白区可点选查询')
 return s

if __name__=='__main__':
 rows=json.loads((ct/'catalog.json').read_text())
 for row in rows:
  if len(sys.argv)>1 and row['slug'] not in sys.argv[1:]:continue
  print(row['slug'],flush=True);deploy(row)
