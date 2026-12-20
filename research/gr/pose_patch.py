from pathlib import Path
def pose(s):
 i=s.index('async function partition(')
 s=s[:i]+"""function entryPose(q){
 const [a,b]=q.tests;
 if(a?.[0]===101&&b?.[0]===102){
  q.origin=[floatOf(a[1]),floatOf(b[1]),floatOf(a[2])];q.angle=b[2]&65535;
 }
 return q
}
"""+s[i:]
 return s.replace('const check=await sim.sample(d,d.pos,0,999);','const check=entryPose(await sim.sample(d,d.pos,0,999));').replace('q=await sim.sample(d,pos,0,draws,true)','q=entryPose(await sim.sample(d,pos,0,draws,true))')
if __name__=='__main__':Path('debugforecast.mjs').write_text(pose(Path('forecast.mjs').read_text()))
