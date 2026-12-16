 // 0x710d4 returns the local X/Z reference for each 0x0b distance test.
 function distanceOrigins(){
  const tune=read32(actor+0x75ec);
  if(!tune)return [];
  const p=read32(tune+0x80);
  return p?Array.from({length:read8(tune+0xfb)},(_,i)=>[f32(p+12*i),f32(p+12*i+8)]):[];
 }
