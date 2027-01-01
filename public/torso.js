// Anatomical falloff evaluated in bind space, before garments are refit.
// Use the common template so the adjustment follows height and posture.
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function positionChest(h){
 const amount=h.bustHeight||0,projection=h.bustProjection||0;
 if(!amount&&!projection)return;
 if(!h.liftWeights){
  const {nBody:n,a,meta}=h,offset=meta.bodySliders.indexOf('bust')*n*3;
  if(offset<0)return;
  const w=h.liftWeights=new Float32Array(n),depth=h.depthWeights=new Float32Array(n);
  let center=0,peak=0;
  for(let i=0;i<n;i++){
   const d=Math.abs(a.bodyDelta[offset+3*i+2]);
   if(d>peak){peak=d;center=a.base[3*i+1]}
  }
  for(let i=0;i<n;i++){
   const x=Math.abs(a.base[3*i]),dy=a.base[3*i+1]-center,z=a.base[3*i+2];
   const yFall=dy>=0?smooth((.185-dy)/.135):smooth((.155+dy)/.105);
   w[i]=yFall*smooth((.182-x)/.068)*smooth((z-.005)/.072);
   depth[i]=w[i]*smooth((z-.054)/.088)*smooth((.138-Math.abs(dy))/.105);
  }
 }
 const lift=.058*Math.max(-1,Math.min(1,amount));
 const depth=.026*Math.max(-1,Math.min(1,projection));
 for(let i=0;i<h.nBody;i++){
  h.rest[3*i+1]+=lift*h.liftWeights[i];
  h.rest[3*i+2]+=depth*h.depthWeights[i];
 }
}
