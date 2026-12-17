from compact_assets import *
import shutil
here=Path(__file__).resolve().parent
source=Path(os.getenv('PAGES_SOURCE','/root/mhgu-ai-lab/docs'))
snaps=read(out/'snapshots.json')
refs=read(out/'chunks.json')
def save_text(rel,text):
 f=out/rel;f.parent.mkdir(exist_ok=True,parents=True);f.write_text(text)
def page(rel):
 s=(source/rel).read_text()
 level='../'*(len(Path(rel).parts)-1)
 url='/'+rel.replace('action/','').removesuffix('index.html')
 if 'const RESOURCE_MAP=' in s:
  i=s.index('const RESOURCE_MAP=');j=json.JSONDecoder().raw_decode(s,i+len('const RESOURCE_MAP='))[1]
  s=s[:i]+'const bundled=true'+s[j:]
 i=s.index('<script type="module">')+len('<script type="module">')
 j=s.index('const $=',i)
 config=js(dict(snap=snaps[url],refs=refs[rel]))
 s=s[:i]+f"""
import {{load as compactLoad}} from '{level}compact_loader.mjs';
const ASSETS=await compactLoad({config}).catch(e=>{{document.querySelector('#status').textContent='Load failed · '+e.message;throw e}});
"""+s[j:]
 for k in ['key','k']:
  for scope in ['ASSETS','assets']:
   tag='function raw('+k+'){return Uint8Array.from(atob('+scope
   s=s.replace(tag,'function raw('+k+'){if('+k+"==='snapshot')return "+scope+'['+k+'].slice();return Uint8Array.from(atob('+scope)
 i=s.index('let moduleIndex;');j=s.index('const sideProvider=async page=>',i);k=s.index('const local=await localModule(',j);end=s.index('\n',k)
 s=s[:i]+s[j:k]+"""throw Error('Missing local module 0x'+page.toString(16))};"""+s[end:]
 s=re.sub(r"compiler:new URL\('https://[^']+',location.href\).href","compiler:null",s)
 assert 'penguinlicker' not in s and 'fetch(' not in s and 'RESOURCE_MAP' not in s,rel
 # Move the two per-monster catalogue variants out of the page source.
 tag='<script type="module">'
 pos=s.index(tag)
 action='/action/' in rel
 name='CATALOGUE' if action else 'catalogue'
 marker=name+'='
 k=s.index(marker)+len(marker)
 catalogue,end=json.JSONDecoder().raw_decode(s,k)
 catid=save(compress(js(catalogue).encode()))
 before=s[:s.index('<script>const bundled=')]
 monitor='' if action else s[s.rindex('<script>',0,k)+8:k]+'entries'+s[end:pos].removesuffix('</script>')
 init="import {json as getCatalog} from '"+level+"compact_loader.mjs';\nconst "+('CATALOGUE' if action else 'entries')+"=await getCatalog('"+catid+"');\n"
 s=before+tag+'\n'+init+monitor+'\n'+s[pos+len(tag):]
 # Preserve behavior-specific variants. Only share identical JS, with per-page inputs.
 start=s.index('const $=',s.index(tag));stop=s.rindex('</script>')
 code=s[start:stop];params=['ASSETS'];args=['ASSETS']
 if action:
  params.append('CATALOGUE');args.append('CATALOGUE')
  pat=r'^const families=(.*?),variants=(.*);$'
  match=re.search(pat,code,re.M)
  if match:
   for var,val in zip(['families','variants'],match.groups()):
    json.loads(val);params.append(var);args.append(val)
   code=code[:match.start()]+code[match.end():]
  match=re.search(r'^const aliasKey=("[^"]+"),defaultAliases=(.*);$',code,re.M)
  if match:
   for var,val in zip(['aliasKey','defaultAliases'],match.groups()):
    json.loads(val);params.append(var);args.append(val)
   code=code[:match.start()]+code[match.end():]
 else:
  match=re.search(r"atob\('([A-Za-z0-9+/=]{500,})'\)",code)
  if match:
   params.append('emcData');args.append(js(match[1]))
   code=code[:match.start()]+'atob(emcData)'+code[match.end():]
 module='export async function boot('+','.join(params)+'){\n'+code+'\n}'
 ident=('atlas-' if action else 'battle-')+signature(module.encode())[:16]+'.mjs'
 save_text('runtime/'+ident,module)
 s=s[:start]+"import {boot} from '"+level+"runtime/"+ident+"';\nawait boot("+','.join(args)+');'+s[stop:]
 save_text(rel,s)
for rel in refs:page(rel)
for name in ['index.html','ct/index.html','catalog.json','.nojekyll']:
 save_text(name,(source/name).read_text())
shutil.copyfile(here/'compact_loader.mjs',out/'compact_loader.mjs')
print('bytes',sum(p.stat().st_size for p in out.rglob('*') if p.is_file()))
