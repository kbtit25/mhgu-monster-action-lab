from pathlib import Path
import json,re,shutil,hashlib,sys,gzip,os,subprocess
base=Path('/root/showhtml')
site=base/'monster-lab'
def read(p):return Path(p).read_text()
def js(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))
def span(s,a,b,v):
 i=s.index(a);return s[:i]+v+s[s.index(b,i):]
def save(p,s):
 rel=p.relative_to(base)
 f=Path('stage')/rel;f.parent.mkdir(exist_ok=True,parents=True);f.write_text(s)
 old=Path('before')/rel;old.parent.mkdir(exist_ok=True,parents=True)
 if p.exists() and not old.exists():os.link(p,old)
def names(s):
 start='const stepsOf=' if 'const stepsOf=' in s else 'function sharedNames(){'
 return span(s,start,'const siteMap=','const staticLmt=families;\n'+read('names.js'))
def mod(s):
 s=names(s)
 s=span(s,'const peers=new Map(families.' if 'const peers=new Map(families.' in s else '// Complete observed signatures','for(const r of CATALOGUE){','')
 s=span(s,'const display=id=>','function raw(k)',read('editor.js'))
 s=s.replace('()=>{selectSite();choose()}','()=>{folded=false;selectSite();choose()}').replace('picked.set(list.value,sites.value);choose()','picked.set(list.value,sites.value);folded=false;updateInfo();drawTree();choose()')
 return s
def battle(s,sig):
 s=names(s)
 s=s.replace('const alias=names[id]??names[r.request];','const alias=names[id]??joinSteps(id,names);')
 if 'MutationObserver(reloadNames)' not in s:s=s.replace('window.jmrAliases=aliases;',"""new MutationObserver(reloadNames).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.jmrAliases=aliases;""")
 return span(s,'const families=',',variants=','const families='+sig)
def page(s):
 if 'id="actionTree"' not in s:
  s=s.replace('</style><div id="languages"',css+'</style><div id="languages"').replace('<select id="actions"></select>','<select id="actions"></select><div id="actionTree" aria-label="动作树"></div>')
  s=span(s,'<label id="aliasLabel"','<div class="row"><button id="save"',controls)
 s=s.replace('id="merged">','id="merged" checked>')
 s=span(s,'</a><p>','</p><div id="status"','</a><p>'+tip)
 return s.replace('const dict={','const dict={'+js(tr)[1:-1]+',')
def run():
 for r in json.loads(read(site/'catalog.json')):
  u=r['url']
  p=site/u/'action/index.html';s=read(p)
  cat=json.loads(gzip.decompress((site/'assets'/(re.search("getCatalog\\('([^']+)",s)[1]+'.bin')).read_bytes()))
  extra={}
  if u=='./ct/jajsz/':
   for l in read('runs/jajsz').splitlines():
    x=json.loads(l)
    if x.get('boundary')=='left-script':extra[x['id']]=x
  sig={}
  for x in cat:
   if x['id'] in extra:x.update(extra[x['id']])
   if not x['chain'].startswith('chain:'):continue
   k=x['chain'];a=x['lmt']
   v=','.join(map(str,a)) if x['frames']>1 and a and all(0<=i<65535 for i in a) else ''
   if v not in sig.setdefault(k,[]):sig[k].append(v)
  sig=js(sig)
  for root in (site,base):
   for url in ([u,'codexjmr'] if root==base and u=='./jmr/' else [u]):
    p=root/url/'action/index.html';s=page(read(p))
    if root==site:
     old=re.search('runtime/(atlas-.*?.mjs)',s)[1]
     if old not in mods:
      m=mod(read(root/'runtime'/old))
      subprocess.run(['node','--check','--input-type=module'],input=m.encode(),check=True)
      new='atlas-'+hashlib.sha256(m.encode()).hexdigest()[:16]+'.mjs'
      save(root/'runtime'/new,m);mods[old]=new
     s=s.replace(old,mods[old])
     a='await boot(ASSETS,CATALOGUE,';i=s.index(a)+len(a);n=json.JSONDecoder().raw_decode(s[i:])[1]
     s=s[:i]+sig+s[i+n:]
    else:s=mod(span(s,'const families=',',variants=','const families='+sig))
    if extra:
     s=s.replace('const siteMap=Object.fromEntries(CATALOGUE', 'const siteMap=Object.fromEntries(CATALOGUE') if root==base else s
     init='const preload='+js(extra)+';for(const r of CATALOGUE)if(preload[r.id])Object.assign(r,preload[r.id]);\n'
     pos='await boot(' if root==site else 'const aliasKey='
     s=s.replace(pos,init+pos,1)
    assert 'id="actionTree"' in s and 'id="steps"' in s and 'id="merged" checked' in s,p
    save(p,s)
    p=root/url/'index.html';save(p,battle(read(p),sig))
 print(len(mods),'modules')
mods={}
t=read(site/'jlg/action/index.html')
css=t[t.index('#actions{display:none}'):t.index('</style><div id="languages"')]
controls=t[t.index('<div id="steps"'):t.index('<div class="row"><button id="save"')]
tip='按完整 LMT 合并。给单个动作命名，动作链自动拼接。'
tr={tip:['同じ LMT 列をまとめ、各動作の別名を自動でつなぎます。','Identical LMT sequences are grouped. Name each move once to compose chains.'],'整链别名（选填，优先于自动拼接）':['行動列の別名（任意、優先）','Chain override (optional)'],'留空自动拼接':['空欄で自動連結','Leave blank to combine'],'动作树':['行動ツリー','Move tree']}
run()
