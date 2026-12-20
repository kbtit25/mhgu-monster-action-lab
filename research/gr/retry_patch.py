from pathlib import Path
def patch(s):
 s=s.replace('let generation=-1,retry=-1;', 'let generation=-1,retry=-1,prior=-1,stop;').replace('if(op===2){','if(op===100){prior=x;continue}\n  if(op===2){').replace('const site=q.path[n-1];','const site=q.path[n-1]+":"+prior;').replace('if(sites.length>draws.length)break;', 'if(sites.length>draws.length){stop=n;break}').replace(' const stop=next?q.tests.filter(t=>t[0]===2).at(draws.length)?.[3]:undefined;','')
 s=s.replace('new Set([0x41','new Set([0x60,0x8e,0xa5,0x41')
 return s
if __name__=='__main__':Path('forecast.mjs').write_text(patch(Path('before_retry.mjs').read_text()))
