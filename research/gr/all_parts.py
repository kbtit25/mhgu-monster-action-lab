import sys,json,re,gzip,base64,hashlib,os
from pathlib import Path
import pickup
base=Path(__file__).resolve().parent
root=Path(os.environ.get('SHOWHTML','/root/showhtml'))
ct=root/'ct'
rows=json.loads((ct/'catalog.json').read_text())
def file(n):return (base/n).read_text()
def one(s,a,b):
 if s.count(a)!=1:raise ValueError((a,s.count(a)))
 return s.replace(a,b)
def patch(raw,actor):
 s=gzip.decompress(raw).decode()
 if 'function partState()' not in s:
  state=file('../jlg/parts/state.js')
  state=re.sub(r'charged:.*?,\.\.\.combatState','...combatState',state)
  s=one(s,'function combatState()',state+'function combatState()')
  s=one(s,'advance,snapshot,boneMatrices,','partState,advance,snapshot,boneMatrices,')
 if '硬直输入无效' not in s:
  s=one(s,'   if(damage){',file('../jlg/parts/hit.js'))
  s=pickup.patch(s,actor)
 if actor=='em084_00' and '受击栈初始化失败' not in s:
  s=one(s,'if(loaded!==',file('part_stack.js')+'if(loaded!==')
 if gzip.decompress(raw)==s.encode():return raw
 return gzip.compress(s.encode(),6,mtime=0)
def embedded(s):return re.search('"engine":"(.*?)"',s)
def load(r):
 folder=root/r['url'].strip('/')
 if folder.parent==ct:
  ref=json.loads((folder/'record.json').read_text())['refs']['engine']
  return (ct/'data'/ref).read_bytes()
 return base64.b64decode(embedded((folder/'index.html').read_text())[1])
if __name__=='__main__' and '--probe' in sys.argv:
 out=Path('/tmp/part-engines');out.mkdir(exist_ok=True)
 for r in rows:
  try:(out/(r['url'].strip('/').replace('/','-')+'.gz')).write_bytes(patch(load(r),r['actor']))
  except Exception as e:print(r['slug'],e,flush=True)
def words():
 d={}
 for name in ['monsters.tsv','ui.tsv']:
  for line in file(name).splitlines():
   k,j,e=line.split('|');d[k]=[j,e.replace(r'\s',' ')]
 return d
def put(f,b):
 if isinstance(b,str):b=b.encode()
 if f.exists() and f.read_bytes()==b:return
 t=f.with_suffix('.batch-new');t.write_bytes(b);t.replace(f)
def localize(s,actor=None):
 catalog=actor is None
 d=words()
 if catalog:
  d[re.search('</summary>(.*?)</details>',s)[1]]=['G級の基本体力倍率、攻撃倍率、配置順、クエスト番号の順で選択。獰猛化は別集計。実際の初期体力は補正される場合があります。平地で単体を実行し、他のモンスターやクエストの仕掛けは含みません。特殊な行動と予測範囲は検証中です。','Quests are ranked by base HP, attack, slot and quest ID. Hyper variants are separate. The engine may adjust starting HP. Battles run on flat ground without other monsters or quest events. Special mechanics and forecasts still need verification.']
  if 'id="lab-lang"' not in s:s=s.replace("document.querySelectorAll('button').forEach(b=>","document.querySelectorAll('nav button').forEach((b,i)=>").replace("filter=b.textContent","filter=['全部','超特','常规','狞猛化'][i]").replace('[x.name,x.slug',"[x.name,mhguTranslate(x.name,'en'),mhguTranslate(x.name,'ja'),x.slug")
  keys=[]
 else:
  keys=['mhgu.'+actor+'.partNames.v1']
  match=re.search(r'const aliasKey="([^"]+)"',s)
  if match:keys.append(match[1])
 css='<style id="lab-style">'+file('parts_panel.css')+'</style>'
 bar='<div id="languages" role="group" aria-label="Language"><button type="button" lang="zh">中文</button><button type="button" lang="ja">日本語</button><button type="button" lang="en">EN</button></div>'
 js='<script id="lab-lang">'+file('locale.js').replace('__WORDS__',json.dumps(d,ensure_ascii=False)).replace('__ALIASES__',json.dumps(keys)[1:-1])+'</script>'
 if 'id="lab-lang"' in s:
  for id,v in [('lab-lang',js),('lab-style',css)]:
   i=s.index(v[:v.index('>')+1]);end=v[v.rindex('</'):]
   s=s[:i]+v+s[s.index(end,i)+len(end):]
  return s
 if catalog:return one(s,'<small>MHGU',css+bar+js+'<small>MHGU')
 return one(s,'<div id="panel">','<div id="panel">'+css+bar+js)
def panel(s,atlas,actor):
 ui='<details id="partBox"><summary>'+('部位别名' if atlas else '普通受击硬直')+'</summary><div id="partLive"></div><button type="button" id="partChoice" aria-expanded="false" aria-controls="partList" disabled>部位</button><div id="partList" hidden></div>'
 ui+=('<div class="partEdit"><input id="partName" maxlength="28" aria-label="部位别名" placeholder="部位别名，留空清除" disabled><button id="partSave" disabled>保存别名</button></div>' if atlas else '<button id="partHit" disabled>普通硬直 · 耐久归零</button><div id="partResult" role="status"></div><small>模拟最后一击，会扣少量体力。归零时可能不出硬直。</small>')
 ui+='</details><script>'+file('parts_panel.js').replace('__ACTOR__',actor)+'</script>'
 if '<details id="partBox">' in s:
  i=s.index('<details id="partBox">')
  return s[:i]+ui+s[s.index('</script>',i)+9:]
 if atlas:
  s=one(s,"type:'ready',initial,scale:","type:'ready',initial,parts:engine.partState(),scale:")
  s=one(s,"if(d.type==='ready'){ready=true;","if(d.type==='ready'){window.jlgParts.init(d.parts);ready=true;")
  anchor='<div id="meta"'
 else:
  s=one(s,'const initial=engine.snapshot(),','window.jlgParts.init(engine.partState());const initial=engine.snapshot(),')
  s=one(s,'const hit=pendingHits>0&&engine.tick>=metadata.startTick;if(hit)pendingHits--;state=await engine.advance(input,hit);','const parts=window.jlgParts,readyForHit=engine.tick>=metadata.startTick,request=readyForHit&&parts.take(),before=request&&engine.partState(),hit=!!request||pendingHits>0&&readyForHit;if(hit&&!request)pendingHits--;state=await engine.advance(input,request||hit);if(hit||state.tick%6===0)parts.update(engine.partState(),before,state.frame);')
  anchor='</div><button id="jmr-monitor-button"'
 return one(s,anchor,ui+anchor)
def deploy(r):
 folder=root/r['url'].strip('/')
 batch=folder.parent==ct
 if batch:
  record=folder/'record.json';obj=json.loads(record.read_text());old=obj['refs']['engine']
  new=patch(load(r),r['actor']);key=hashlib.sha256(new).hexdigest()[:32]+'.bin'
  put(ct/'data'/key,new)
 for atlas in (False,True):
  if folder.suffix and atlas:continue
  path=folder if folder.suffix else folder/('action' if atlas else '')/'index.html'
  s=path.read_text()
  if batch:
   if old!=key and key not in s:s=one(s,old,key)
  else:
   item=embedded(s);raw=base64.b64decode(item[1])
   val=patch(raw,r['actor'])
   if raw!=val:s=s[:item.start(1)]+base64.b64encode(val).decode()+s[item.end(1):]
  s=panel(s,atlas,r['actor'])
  put(path,localize(s,r['actor']))
 if batch:
  obj['refs']['engine']=key;put(record,json.dumps(obj,ensure_ascii=False,separators=(',',':')))
if __name__=='__main__' and '--apply' in sys.argv:
 f=ct/'index.html';put(f,localize(f.read_text()))
 for r in sorted(rows,key=lambda r:r['type']=='超特')+[dict(slug='codexjmr',actor='em080_04',url='/codexjmr/'),dict(slug='jmr.html',actor='em080_04',url='/kbtit25/jmr.html')]:
  if len(sys.argv)>2 and r['slug'] not in sys.argv[2:]:continue
  print(r['slug'],flush=True);deploy(r)
