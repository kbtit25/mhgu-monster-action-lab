 // Ordinary HTTP hosting can serve local side modules. The engine still
 // verifies source bytes and their validity masks against its own snapshot.
 let moduleIndex;
 async function localModule(page,base){
  try{
   const url=new URL('/ct/modules/',base);
   moduleIndex??=fetch(new URL('pages.json',url),{cache:'no-cache'}).then(r=>r.ok?r.json():null);
   const key=metadata.startTick+(metadata.snapshotTag||'')+'/'+page.toString(16);
   const row=(await moduleIndex)?.[key];
   if(!row)return null;
   const [sha,sourceSha256,validSha256]=row;
   if(!/^[a-f0-9]{64}$/.test(sha))return null;
   const r=await fetch(new URL(sha+'.bin',url));
   if(!r.ok)return null;
   const b=await r.arrayBuffer();
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
   if(digest!==sha)return null;
   const bytes=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   return {bytes,sourceSha256,validSha256};
  }catch{return null}
 }
