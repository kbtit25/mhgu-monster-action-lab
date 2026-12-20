from next_patch import once
from deploy_spatial import root,site,rows,digest
from pathlib import Path
import subprocess,re,os
st=Path('note_stage')
def save(p,s):
 f=st/p.relative_to(site);f.parent.mkdir(exist_ok=True,parents=True);f.write_text(s)
def ui(s):
 a='<div id="forecast-note"></div>'
 s=once(s,a,a+'<small>点击下招查看下下招信息</small>')
 return once(s,'const dict={','const dict={"点击下招查看下下招信息":["次の行動をタップしてその次の行動を確認","Tap a move to see what follows."],')
def code(s):
 s=once(s,'  if(data&&!box.hidden)draw();',"""  if(observedKey)note.textContent='上次实出 '+alias(observedKey)+observedTail;
  if(data&&!box.hidden)draw();""")
 s=once(s,'  const hard=!!(hit||d||',"""  if(d?.pos&&data){
   const c=lookup(d.pos[0],d.pos[2]);
   const pool=POOL;
   observedKey=d.request;
   observedTail=data.at!==d.tick?' · 时点变化':!pool?' · 未覆盖':pool.some(x=>x[0]===d.request)?' · 在预判池内':' · 与预判不符';
   note.textContent='上次实出 '+alias(observedKey)+observedTail;
  }
  const hard=!!(hit||d||""".replace('POOL','poolAt(c,d.pos[0],d.pos[2])' if 'function poolAt(' in s else 'c?.pool'))
 return once(s,'function close(){hideDetail();','function close(){hideDetail();observedKey=observedTail=note.textContent="";')
def build():
 mods={}
 for r in rows:
  p=root/r['url']/'index.html';s=p.read_text()
  mo=re.search('runtime/(battle-.*?.mjs)',s)[1]
  if mo not in mods:
   m=code((root/'runtime'/mo).read_text());subprocess.run(['node','--input-type=module','--check'],input=m.encode(),check=True)
   dest='battle-'+digest(m.encode())[:16]+'.mjs';save(root/'runtime'/dest,m);mods[mo]=dest
  save(p,ui(s).replace(mo,mods[mo]))
 for k in [r['url'] for r in rows]+['codexjmr']:
  p=site/k/'index.html';save(p,code(ui(p.read_text())))
if __name__=='__main__':
 build()
 fs=list(st.rglob('*.mjs'))+list(st.rglob('*.html'))
 assert len(fs)==292
 for f in fs:
  p=site/f.relative_to(st);tmp=p.with_suffix('.note.tmp');os.link(f,tmp);tmp.replace(p)
 print(len(fs))
