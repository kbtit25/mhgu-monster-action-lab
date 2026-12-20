from next_patch import once,Path,json,re
def worker(t):
 t=once(t,'    for(let i=0;i<480&&!stop();i++){','    hit.skip=n;\n    for(let i=0;i<480&&!stop();i++){')
 t=once(t,'let pending=new Map()',Path('pick_worker.js').read_text()+'let pending=new Map()')
 t=once(t,'||detailJob){\n  if(!job&&detailJob){','''||detailJob||pickJob){
  if(pickJob){
   const m=pickJob;pickJob=null;
   try{postMessage({pick:m.pick,value:await matchPick(await boot,m)})}
   catch(e){postMessage({pick:m.pick,value:null})}
   continue
  }
  if(!job&&detailJob){''')
 return once(t,' if(m.cancelDetail){',' if(m.pick){pickJob=m;processQueue();return}\n if(m.cancelDetail){')
def patch(s):
 i=s.index('"// Ground partition');t,n=json.JSONDecoder().raw_decode(s[i:])
 s=s[:i]+json.dumps(worker(t),ensure_ascii=False)+s[i+n:]
 s=once(s,"if(text.includes('function branchDetail('))text=text.replace", "if(text.includes('get lastPath')&&text.includes('function forecastSeed('))text=text.replace")
 s=once(s,"if(!researchOnly)throw Error('preview only');const rng=", "if(busy||!Number.isInteger(n)||n<0||n>=384)throw Error('invalid draw');if(!n)return;const rng=")
 s=once(s,'for(const {entry,weight,best,done} of m.rows)', 'for(const {entry,weight,best,done,skip} of m.rows)')
 s=once(s,'row.append(head,v);body.append(row)',"""row.append(head,v);body.append(row);
   if(Number.isInteger(skip)){
    row.className='pick-route';row.tabIndex=0;row.setAttribute('role','button');
    row.onclick=()=>chooseEntry(entry,skip);
    row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click()}}
   }""")
 s=once(s,'const serial=++detailSerial;', 'const serial=++detailSerial;detailTarget={key:k,at,id};')
 s=once(s,"body.textContent='…';detailBox.replaceChildren", """hint.textContent+=' · '+trNext('点选仅指定下一招入口','タップで次の分岐のみ指定','Tap to select the next entry only');
  body.textContent='…';detailBox.replaceChildren""")
 s=once(s,' let worker,ready=false,seq=0',Path('pick_ui.js').read_text()+' let worker,ready=false,seq=0')
 s=once(s,'if(worker!==w)return;if(m.detail)', 'if(worker!==w)return;if(m.pick){if(m.pick===pickSerial)pickWait?.(m.value);return}if(m.detail)')
 s=once(s,'function close(){hideDetail();','function close(){cancelPick();hideDetail();')
 s=once(s,'return {draw,update','return {beforePick,checkPick,draw,update')
 s=once(s,'state=await engine.advance(input,request||hit);','const selected=await forecast.beforePick(input,hit);state=await engine.advance(input,request||hit);')
 s=once(s,'try{const d=engine.takeDecision();','try{const d=engine.takeDecision();forecast.checkPick(selected,d);')
 s=once(s,'  const k=keyOf(f);',"""  if(chosen&&(d||hit))cancelPick();
  const k=keyOf(f);""")
 return s
def ui(s):
 return once(s,'#forecast-list button{',"""#forecast-branches .pick-route,#forecast-pick{cursor:pointer;background:#19423f;border:1px solid #447873;border-radius:7px;color:#dcfff5;padding:8px;margin:6px 0;text-align:left}
#forecast-branches .pick-route:hover,#forecast-branches .pick-route:focus{background:#285c59}
#forecast-pick{width:100%;font-size:14px}
#forecast-list button{""")
