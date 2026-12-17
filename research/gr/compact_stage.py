"""Stage only current references, preserving all existing deployments."""
from compact_assets import *
import shutil
def stage(dest):
 assert not dest.exists(),dest
 dest.mkdir(parents=True)
 def copy(f,target):
  target.parent.mkdir(parents=True,exist_ok=True)
  shutil.copyfile(f,target)
 def reuse(f,old,target):
  target.parent.mkdir(parents=True,exist_ok=True)
  if old.exists() and signature(f.read_bytes())==signature(old.read_bytes()) and old.stat().st_dev==dest.stat().st_dev:
   os.link(old,target)
  else:copy(f,target)
 keep=set()
 for f in out.rglob('index.html'):
  s=f.read_text()
  keep.update(re.findall(r'\b[a-f0-9]{32}\b',s))
  copy(f,dest/f.relative_to(out))
 for key in keep:
  f=data/(key+'.bin')
  if f.is_file():
   assert signature(f.read_bytes())[:32]==key
   reuse(f,ct/'data'/f.name,dest/'assets'/f.name)
 for f in [out/'catalog.json',out/'.nojekyll',out/'compact_loader.mjs',*list((out/'runtime').glob('*.mjs'))]:
  copy(f,dest/f.relative_to(out))
 old=web/'kbtit25/jmr.html'
 reuse(old,old,dest/'jmr.html')
 print('total bytes',sum(f.stat().st_size for f in dest.rglob('*') if f.is_file()))
if __name__=='__main__':stage(Path(sys.argv[1]))
