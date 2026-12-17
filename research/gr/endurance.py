"""Exercise deployed engines and record extra code pages. No game assets in reports."""
import json,subprocess,sys,os,concurrent.futures
from pathlib import Path
base=Path(__file__).resolve().parent
root=Path(os.environ.get('SHOWHTML','/root/showhtml'))
scan=os.getenv('SCAN_AT')
if scan and int(scan)<1:raise ValueError('SCAN_AT must be positive')
default=f'/tmp/mhgu-reactions-{scan}-{os.getenv("SEED","1337")}' if scan else '/tmp/mhgu-endurance'
out=Path(os.environ.get('REPORT_DIR',default))
out.mkdir(exist_ok=True)
rows=json.loads((root/'ct/catalog.json').read_text())
def run(row):
 slug=row['slug']
 if os.getenv('EX_ONLY') and row['type']!='超特':return
 if (not os.getenv('HIT_PARTS') and slug in ['lsl','hl4','gtl','gtlxc']) or (sys.argv[1:] and slug not in sys.argv[1:]):return
 target=out/(('ex-' if row['type']=='超特' else '')+slug+'.json')
 if target.exists() and not sys.argv[1:]:return
 m=slug if row['url'].startswith('/ct/') else '../'+slug
 try:
  a=subprocess.run(['node','endurance.mjs',m,os.getenv('FRAMES','1800'),os.getenv('SEED','1337')],cwd=base,timeout=600 if scan else 150,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
  data=json.loads(a.stdout.splitlines()[-1])
 except Exception as e:
  data={'error':str(e)[:100]}
 target.write_text(json.dumps(data))
 print(target.stem,('trials '+str(len(data.get('trials',[])))+' errors '+str(sum('error' in t for t in data.get('trials',[])))) if os.getenv('SCAN_AT') else data.get('ticks'),data.get('error',''),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=int(os.getenv('JOBS','2'))) as p:
 list(p.map(run,sorted(rows,key=lambda r:(not r['note'],r['type']=='超特'))))
