"""Read-only inventory. Run from any directory, passing the showhtml root if needed."""
from pathlib import Path
import json,sys,collections
root=Path(sys.argv[1] if len(sys.argv)>1 else '/root/showhtml')
ct=root/'ct'
read=lambda p:json.loads(p.read_text())
catalog=read(ct/'catalog.json')
counts=collections.Counter()
warnings=collections.defaultdict(list)
for x in catalog:
    if not x.get('url'):
        warnings['no page'].append(x['name'])
        continue
    page=root/x['url'].strip('/')
    counts[x['type']]+=1
    for key in filter(None,x['note'].split(' · ')):
        warnings[key].append(x['name'])
    battle=page/'index.html'
    atlas=page/'action/index.html'
    assert battle.is_file() and atlas.is_file(),page
    # Search the script, skipping embedded base64 blobs when possible.
    import mmap
    with atlas.open('rb') as f, mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as s:
        if s.find(b'function promote(')>=0:
            counts['lazy']+=1
            counts["dynamic_peers"]+=s.find(b"rebuildLmtPeers(groups,peers);")>=0
            if s.find(b'const peers=new Map(families.flatMap')>=0 and s.find(b'peers.set(')<0:
                counts['lazy_static_peers_pattern']+=1
    if page.parent!=ct:continue
    rec=read(page/'record.json')
    assert rec['quest']==x['quest'],page
    for ref in [*rec['chain'],*rec['refs'].values()]:
        assert (ct/'data'/ref).stat().st_size>0,ref
    for k in ['entries','recorded']:counts[k]+=rec['stats'][k]
    counts['ct_compiler_route']+='/compiler/page/' in battle.read_text()
    for k,v in [('hp','actualHP'),('attack','actualATK')]:
        counts[k+'_sample_diff']+=abs(rec[k]-rec[v])>.001
report=read(Path(__file__).with_name('forecast_report.json'))
counts['forecast_sample']=len(report)
for key,r in report.items():
    counts['decisions']+=len(r['partitions'])
    counts['point_samples']+=len(r['points'])
    counts['point_pages']+=bool(r['points'])
    assert all(n==v or i in r['points'] for i,n,v in r['partitions']),key
print(json.dumps(dict(counts=counts,notes=warnings),ensure_ascii=False,indent=2))
