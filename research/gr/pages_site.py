"""Generate a project-relative GitHub Pages site from a deployed research instance."""
from pathlib import Path
import os,json,re,hashlib,shutil
src=Path(os.getenv('SHOWHTML','/root/showhtml'))
repo=Path(__file__).resolve().parents[2]
dst=repo/'docs'
host='https://i.penguinlicker.dpdns.org'
def save(rel,s):
 f=dst/rel
 f.parent.mkdir(parents=True,exist_ok=True)
 f.write_text(s)
def page(rel):
 s=(src/rel).read_text()
 level='../'*(len(Path(rel).parts)-1)
 s=s.replace('href="/ct/"',f'href="{level}"')
 for url in ['/ct/data/','/ct/modules/','/codexjmr/compiler/page/']:
  s=s.replace("'"+url+"'","'"+host+url+"'")
 if 'const ASSETS={' in s:
  i=s.index('const ASSETS={');j=s.index('}',i)+1
  data=s[i+len('const ASSETS='):j]
  assert data.startswith('{"core"') and len(data)>1000000
  digest=hashlib.sha256(data.encode()).hexdigest()
  s=s[:i]+'const bundled=false'+s[j:]
  tag='<script type="module">'
  assert s.count(tag)==1
  loader="""\nconst ASSETS=await (async()=>{
 const res=await fetch('__URL__');
 if(!res.ok)throw Error('HTTP '+res.status);
 const html=await res.text(),marker='const ASSETS={',at=html.indexOf(marker);
 if(at<0)throw Error('Asset format');
 const body=html.slice(at+marker.length-1,html.indexOf('}',at)+1);
 const sum=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
 if(Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('')!=='__SHA__')throw Error('Version mismatch');
 return JSON.parse(body)
})().catch(e=>{document.getElementById('status').textContent='资源加载失败 / 読込失敗 / Load failed · '+e.message;throw e});
"""
  s=s.replace(tag,tag+loader.replace('__SHA__',digest).replace('__URL__',host+'/'+rel))
  s=s.replace('<div id="panel">','<div id="panel"><a style="color:#9cddd4" href="'+level+'">全部 G 位</a>',1)
 assert "fetch('compiler/" not in s and "fetch('/" not in s and len(s)<1500000,rel
 save(rel,s)
def main():
 rows=json.loads((src/'ct/catalog.json').read_text())
 for r in rows:
  path=r['url'].strip('/')
  for sub in ['index.html','action/index.html']:page(path+'/'+sub)
  r['url']='./'+path+'/'
 save('catalog.json',json.dumps(rows,ensure_ascii=False,separators=(',',':')))
 s=(src/'ct/index.html').read_text().replace("'/ct/catalog.json'","'./catalog.json'")
 s=s.replace('<small>MHGU　/　G RANK</small>','<small>MHGU　/　MONSTER ACTION LAB</small>').replace('<nav>', '''<p style="display:flex;flex-wrap:wrap;gap:10px"><a href="./jmr/">烬灭刃 · Hellblade</a><a href="./jlg/">金雷公 · Thunderlord</a><a href="./jmr.html" download>烬灭刃离线版 / Offline HTML · 46 MB</a></p><nav>''')
 save('index.html',s)
 save('ct/index.html','<!doctype html><meta charset=utf-8><meta http-equiv=refresh content="0;url=../"><a href="../">Monster Action Lab</a>')
 save('.nojekyll','')
 shutil.copyfile(src/'kbtit25/jmr.html',dst/'jmr.html')
 print(len(rows),'encounters')
if __name__=='__main__':main()
