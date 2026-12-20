from pathlib import Path
import re,json
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b)
def worker(s):
 single='single=null' in s
 i=s.index('async function partition(');j=s.index('){',i)
 s=s[:j]+(',single=null' if not single else '')+',detail=null'+s[j:]
 s=once(s,'const queue=[[-128,128,0,limit]],cells=[];',"""const queue=detail?[[0,0,0,0]]:[[-128,128,0,limit]],cells=[];
 const leaf=q=>detail&&q.key===detail.key?q.key+'@'+entryKey(q):q.key??'本帧无新指令';
 if(detail)single=detail.pos;""")
 if not single:
  s=once(s,'const pos=point(o,yaw,','const pos=single||point(o,yaw,')
  s=once(s,'  if(cut){\n   const [i,t]',"""  if(detail){send({pool:bad?null:Object.entries(pool)});return}
  if(cut){
   const [i,t]""")
 s=s.replace("{[q.key]:1}","{[leaf(q)]:1}").replace("{[q.key??'本帧无新指令']:1}","{[leaf(q)]:1}").replace("const key=q.key??'本帧无新指令';","const key=leaf(q);")
 assert 'leaf(q)' in s
 s=once(s,'let pending=new Map()',Path('next_worker.js').read_text()+'let pending=new Map()')
 if "pc=-1,single" in s:s=s.replace("stop,null,{pos,key}","stop,-1,null,{pos,key}")
 a='while(job||pointJob){' if single else 'while(job){'
 s=once(s,a,a[:-2]+'''||detailJob){
  if(!job&&detailJob){
   const m=detailJob;detailJob=null;
   const send=rows=>{if(m.serial===detailSerial)postMessage({detail:true,serial:m.serial,rows})};
   try{await branchDetail(await boot,m,branchSource,send)}catch(e){send(null)}
   continue
  }''')
 s=once(s,'sim.loadDecision(d);'+('savedDecision={id,d};' if single else '')+'forwardMs=', 'branchSource={id,d};sim.loadDecision(d);'+('savedDecision={id,d};' if single else '')+'forwardMs=')
 s=once(s,'onmessage=({data:m})=>{','''onmessage=({data:m})=>{
 if(m.cancelDetail){detailSerial=m.cancelDetail;detailJob=null;return}
 if(m.detail){detailSerial=m.serial;detailJob=m;processQueue();return}''')
 return s
def ui(s):
 s=once(s,'#forecast-list div{',Path('next_ui.css').read_text()+'#forecast-list div{')
 s,n=re.subn('<small>点地板标签.*?</small>','',s);assert n==1,n
 return s
def patch(s):
 i=s.index('"// Ground partition')
 t,n=json.JSONDecoder().raw_decode(s[i:])
 t=worker(t)
 # Give the forecast worker the same four-word stream advance as sample(skip).
 hook="""get lastPath""" 
 skip="""branchSkip(n){if(!researchOnly)throw Error('preview only');const rng=read32(0x18858a8)+32;let [a,b,c,h]=[0,4,8,12].map(i=>read32(rng+i));while(n--){const x=a^(a<<15);[a,b,c,h]=[b,c,h,x^(x>>>4)^h^(h>>>21)]} [a,b,c,h].forEach((v,i)=>{if(e.trace_poke32(rng+i*4,v))throw Error('random state')})},get lastPath"""
 s=s[:i]+json.dumps(t,ensure_ascii=False)+s[i+n:]
 s=once(s,"function moduleUrl(text){","function moduleUrl(text){if(text.includes('function branchDetail('))text=text.replace('get lastPath',"+json.dumps(skip)+");")
 s=once(s,'function makeForecast(){','function makeForecast(){\n'+Path('next_ui.js').read_text())
 i=s.index('function makeForecast(){');s=s[:i]+once(s[i:],'if(worker!==w)return;', 'if(worker!==w)return;if(m.detail){detailReply(m);return}')
 s=once(s,'function close(){route=', 'function close(){hideDetail();route=')
 s=once(s,'paused=!paused;',"""if(paused&&!$('forecast-branches').hidden)$('forecast-branches').querySelector('button').click();paused=!paused;""")
 s=re.sub(r'  if\(d\?\.pos&&data\)\{.*?\n  \}\n','',s,flags=re.S)
 s=re.sub(r'  if\(observedKey\)\{.*?\}\n','',s)
 s=s.replace('note.textContent=observed;', '').replace('observedKey=observed=\'\';','')
 s=once(s,'g.best=area;g.center=', 'g.best=area;g.sample=c.box;g.center=')
 s=once(s,"const row=document.createElement('div'),pct=document.createElement('b');","const row=document.createElement('button'),pct=document.createElement('b');row.type='button';")
 pos='probing?probePos:inspect?null:hunter' if 'probePos=' in s else 'inspect?null:hunter'
 s=once(s,'row.append(pct);list.append(row);',"""row.append(pct);list.append(row);
    const disk=data,region=group;
    row.disabled=w==null||!/^\\d+:\\d+$/.test(k);
    row.onclick=()=>{
     let pos="""+pos+""";
     if(!pos&&region.sample){
      const [a,b,l,h]=region.sample,t=(disk.yaw+(a+b)/2)*tau/256,r=(l+h)/2;
      pos=[disk.o[0]+r*Math.sin(t),hunter[1],disk.o[2]+r*Math.cos(t)]
     }
     if(pos)showDetail(k,w,[...pos],disk.id,disk.at)
    };""")
 return s
