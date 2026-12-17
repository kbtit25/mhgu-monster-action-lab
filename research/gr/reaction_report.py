"""Group observed responses without assigning knockdown semantics to animation IDs."""
from pathlib import Path
import json,sys,os
root=Path(os.getenv('SHOWHTML','/root/showhtml'))
rows=json.loads((root/'ct/catalog.json').read_text())
def summarize(folder):
 out=[];conditions=set()
 for row in rows:
  key=('ex-' if row['type']=='超特' else '')+row['slug']
  f=folder/(key+'.json')
  if not f.exists():continue
  d=json.loads(f.read_text())
  if d.get('error') or not d.get('trials'):raise ValueError((key,d.get('error')))
  conditions.add((d['seed'],d['at']))
  control,*trials=d['trials']
  assert control['id'] is None and 'error' not in control
  groups={}
  for t in trials:
   i=t['id']
   if 'error' in t:label='错误 '+t['error']
   else:
    assert t['start']==control['start']
    label=('归零' if t['mask']&(1<<i) else '未归零')+' · R'+str(t['reaction'])+' · '+' → '.join(t['sequence'])
   groups.setdefault(label,[]).append(str(i))
  out.append((row,control,trials,groups))
 if len(conditions)!=1:raise ValueError(conditions)
 seed,at=conditions.pop()
 print('# 同帧部位受击对照\n')
 print(f'种子 {seed}，每次先从初始快照运行 {at} 步。共 {len(out)} 个条目、{sum(len(t) for _,_,t,_ in out)} 次独立输入。每条目另有一次无输入对照。\n')
 print('每次只打一个槽。表中 R 为反应字段，斜杠后为动画编号，记录输入当步及随后三步的变化。归零读自该槽的位图。动作编号、动画差异和归零都不能单独证明倒地。\n')
 print('| 条目 | 无输入 | 槽位与结果 |\n|---|---|---|')
 for row,control,_,groups in out:
  labels='<br>'.join(', '.join(ids)+'　'+label for label,ids in groups.items())
  print('|',row['name'],'|',' → '.join(control['sequence']),'|',labels,'|')
if __name__=='__main__':summarize(Path(sys.argv[1]))
