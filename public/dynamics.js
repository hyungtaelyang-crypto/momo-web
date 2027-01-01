// Critically damped head and eye joint dynamics (degrees, seconds) from Momo Studio 3.1.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export class Joint{
 constructor(tau,limit){this.tau=tau;this.limit=limit;this.speed=0}
 sample(target,dt,pace=1){
  if(this.value===undefined)this.value=target;
  const omega=2*pace/this.tau;
  let left=clamp(dt,0,.1);
  while(left>1e-8){
   const h=Math.min(1/90,left),f=Math.exp(-omega*h);
   const offset=clamp(this.value-target,-this.limit*2/omega,this.limit*2/omega);
   const u=(this.speed+omega*offset)*h;
   const shift=(offset+u)*f-offset;
   this.speed=clamp((this.speed-omega*u)*f,-this.limit,this.limit);
   this.value+=clamp(shift,-this.limit*h,this.limit*h);
   left-=h;
  }
  return this.value;
 }
}
export class HeadMotion{
 yaw=new Joint(.115,190);
 pitch=new Joint(.105,165);
 tilt=new Joint(.128,135);
 lookX=new Joint(.055,250);
 lookY=new Joint(.058,215);
 follow(yaw,pitch,tilt,dt,tracking=false){
  const rate=tracking?1.45:1;
  return [this.yaw.sample(yaw,dt,rate),this.pitch.sample(pitch,dt,rate),this.tilt.sample(tilt,dt,rate)];
 }
 eyes(x,y,dt){
  return [this.lookX.sample(x,dt),this.lookY.sample(y,dt)];
 }
}
