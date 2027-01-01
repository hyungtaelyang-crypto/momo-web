// Continuous hem projection and natural skirt fold drape (from Momo Studio 3.1).
const clamp=x=>Math.max(0,Math.min(1,x));
const smoother=x=>{const t=clamp(x);return t*t*(3-2*t)};
export function drape(h,g){
 const skirt=g.def.skirt||g.def.dress&&g.id!=='swimsuit';
 if(!skirt&&!g.def.hemCut)return;
 const y0=g.def.hemCut,h0=skirt?(.94):1.20;
 const mini=['minidress','velvetdress','knitdress','miniskirt','denimskirt','woolskirt'].includes(g.id);
 const hem=y0??(mini?.65:.115);
 const p=h.rest,off=3*g.off;
 let ySum=0,count=0;
 if(y0){
  for(let i=0;i<g.n;i++){
   const q=off+i*3,y=g.base[i*3+1];
   if(Math.abs(y-y0)<.02){ySum+=p[q+1]-y;count++}
  }
 }
 const shift=count?ySum/count:0;
 for(let i=0;i<g.n;i++){
  const q=off+i*3,y=g.base[i*3+1];
  if(y>h0+.01||y<hem-.09)continue;
  if(y0&&y<y0+.043){
   const blend=1-smoother((y-y0)/.043);
   p[q+1]+=(y0+shift+Math.max(0,y-y0)-p[q+1])*blend;
  }
  if(!skirt)continue;
  const f=smoother((h0-y)/(h0-hem)),x=p[q],z=p[q+2]-.008;
  const a=Math.atan2(z,x),r=Math.max(.035,Math.hypot(x,z));
  const wave=Math.sin(a*12+.4*f)+.32*Math.cos(a*7-.3*f);
  const expand=f*(mini?.027:.073)+f*f*(mini?.004:.011)*wave;
  p[q]+=expand*x/r;p[q+2]+=.84*expand*z/r;
 }
}
