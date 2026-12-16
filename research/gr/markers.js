 const auraCanvas=document.createElement('canvas');auraCanvas.width=auraCanvas.height=96;
 const pen=auraCanvas.getContext('2d'),halo=pen.createRadialGradient(48,48,16,48,48,47);
 halo.addColorStop(0,'#23091eff');halo.addColorStop(.57,'#760d45da');halo.addColorStop(1,'#ff286600');
 pen.fillStyle=halo;pen.fillRect(0,0,96,96);pen.textAlign='center';pen.textBaseline='middle';pen.font='bold 51px sans-serif';pen.fillStyle='#fff1ce';pen.fillText('狞',48,50);
 const badge=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(auraCanvas),depthWrite:false,depthTest:false,sizeAttenuation:false,transparent:true});
 const auras=[0,1].map(()=>{const s=new THREE.Sprite(badge);s.renderOrder=999;s.scale.setScalar(.047);s.visible=false;scene.add(s);return s});
 const jointPos=new THREE.Vector3();
 function updateAuras(){
  const parts=engine.hyperParts();
  for(let i=0;i<2;i++){
   const mark=auras[i],part=parts[i];mark.visible=false;if(!part)continue;
   mark.position.set(0,0,0);let n=0;
   for(const j of part.joints){
    const idx=mesh.remapTable[j],bone=monster.boneObjs[idx];
    if(!bone||mesh.bones[idx].boneId!==j)continue;
    mark.position.add(bone.getWorldPosition(jointPos));n++
   }
   if(n){mark.position.divideScalar(n);mark.visible=true}
  }
 }
