  async function enumerate(){
   const nodes=[{prefix:[],edges:new Map(),leaves:new Map()}],ids=new Map();
   for(let i=0;i<nodes.length;i++){
    const {prefix,edges,leaves}=nodes[i];
    if(prefix.length>=8){bad=true;return {}}
    for(let roll=0;roll<100;){
     const draws=[...prefix,roll];
     let q;
     try{q=await sim.sample(d,pos,0,draws,true)}
     catch(err){if(String(err).includes('条件过多')){bad=true;return {}}throw err}
     calls++;
     const t=splitTest(q,pos,box,draws,exact,origins);
     if(!exact&&t.cut){cut=t.cut;return {}}
     if(!exact&&(!q.path.length||q.tests.length&&(q.angle!==check.angle||q.origin.some((x,i)=>Math.abs(x-o[i])>.01)))||t.unsupported||t.end<=roll){bad=true;return {}}
     if(t.sites.length){
      const here=t.sites[prefix.length];
      if(!ids.has(here)&&!i)ids.set(here,0);
      if(ids.get(here)!==i){bad=true;return {}}
     }
     const weight=(t.end-roll)/100;roll=t.end;
     if(t.next){
      const key=t.sites.at(-1);
      if(!ids.has(key)){
       if(nodes.length>=32){bad=true;return {}}
       ids.set(key,nodes.length);nodes.push({prefix:draws,edges:new Map(),leaves:new Map()})
      }
      const j=ids.get(key);edges.set(j,(edges.get(j)||0)+weight);
     }else{
      const key=q.key??'本帧无新指令';
      leaves.set(key,(leaves.get(key)||0)+weight)
     }
    }
   }
   // Expected visits: (I - P^T) v = e0. Separate history states at the same draw.
   const n=nodes.length,mat=nodes.map((_,i)=>{const row=new Float64Array(n+1);row[i]=1;row[n]=+(i===0);return row});
   nodes.forEach(({edges},j)=>{for(const [i,v] of edges)mat[i][j]-=v});
   for(let j=0;j<n;j++){
    const diag=mat[j][j];if(!(diag>1e-10)){bad=true;return {}}
    for(let k=j;k<=n;k++)mat[j][k]/=diag;
    for(let i=0;i<n;i++)if(i!==j){
     const v=mat[i][j];if(v)for(let k=j;k<=n;k++)mat[i][k]-=v*mat[j][k]
    }
   }
   const totals={};
   nodes.forEach(({leaves},i)=>{for(const [key,v] of leaves)totals[key]=(totals[key]||0)+v*mat[i][n]});
   if(!(Math.abs(Object.values(totals).reduce((x,y)=>x+y,0)-1)<1e-7))bad=true;
   return totals
  }
