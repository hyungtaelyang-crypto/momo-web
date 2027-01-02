import {Engine} from './photohuman/core/renderer.js';
import {assemble} from './photohuman/assemble.js';
import {Face} from './photohuman/acting/face.js';
import {imageTexture} from './photohuman/core/gl.js';
import {colorMix,shapeFields,clearFrame} from './looks.js';
import {clamp,ease} from './motion.js';
import {HeadMotion} from './dynamics.js';

export const scenes={office:'창가',studio:'따뜻한 방',beach:'해변',softbox:'스튜디오',loft:'로프트',forest:'숲',city:'도시',plainColor:'단색'};
export const shots={
 closeup:{label:'얼굴 확대',zoom:1.24,dist:.85,drop:.024,pitch:1.2},
 portrait:{label:'얼굴 기본',zoom:1.0,dist:1.055,drop:.032,pitch:1.4},
 bust:{label:'상반신 · 제스처',zoom:.58,dist:1.82,drop:.23,pitch:2.0},
 full:{label:'전신',zoom:.24,dist:4.68,drop:.77,pitch:2.4}
};
const RAD=Math.PI/180;
const tick=()=>new Promise(requestAnimationFrame);
const sin=Math.sin;
const SPECIAL_SHAPE_KEYS=new Set([
 'hairShine','hairSoftness','hairVolume','hairCurl','hairLength','hairWind','hairGrey','hairRoots','hairDyeAmount','hairPart','hairDensity',
 'beardLength','beardDensity','browDensity','browThickness','browArch','browShade','lashLength','lashDensity','lashCurl',
 'irisSize','pupil','eyeRing','eyeWetness','eyeCatchlight','eyeRedness','teeth'
]);
const HAIR_GROOM_KEYS=['hairVolume','hairCurl','hairLength','hairPart','hairDensity','beardLength','beardDensity','browDensity','browThickness','browArch','lashLength','lashDensity','lashCurl'];
export const QUALITY_TIERS=[
 {id:0,label:'초고속',scale:.62,densityCap:1.0,maxPx:640,hairSamples:1,strands:.52,shadowSize:256,maxShadowLights:1,shadowSkip:4,aoOn:false,aoScale:0,sssSamples:0,dofOn:false,bloomLevels:0,shaderQuality:.14,hairSimSteps:0,fuzzOn:false},
 {id:1,label:'매우 빠르게',scale:.72,densityCap:1.0,maxPx:740,hairSamples:1,strands:.68,shadowSize:256,maxShadowLights:1,shadowSkip:3,aoOn:false,aoScale:0,sssSamples:0,dofOn:false,bloomLevels:0,shaderQuality:.26,hairSimSteps:1,fuzzOn:false},
 {id:2,label:'빠르게',scale:.80,densityCap:1.15,maxPx:880,hairSamples:1,strands:.86,shadowSize:384,maxShadowLights:1,shadowSkip:2,aoOn:false,aoScale:0,sssSamples:0,dofOn:false,bloomLevels:0,shaderQuality:.42,hairSimSteps:2,fuzzOn:false},
 {id:3,label:'균형',scale:.86,densityCap:1.35,maxPx:1040,hairSamples:2,strands:1.08,shadowSize:512,maxShadowLights:2,shadowSkip:1,aoOn:true,aoScale:.5,sssSamples:8,dofOn:false,bloomLevels:3,shaderQuality:.62,hairSimSteps:4,fuzzOn:false},
 {id:4,label:'고화질',scale:.94,densityCap:1.5,maxPx:1200,hairSamples:4,strands:1.38,shadowSize:768,maxShadowLights:3,shadowSkip:1,aoOn:true,aoScale:.5,sssSamples:14,dofOn:false,bloomLevels:4,shaderQuality:.82,hairSimSteps:6,fuzzOn:true},
 {id:5,label:'최고 화질',scale:1.0,densityCap:1.65,maxPx:1320,hairSamples:4,strands:1.65,shadowSize:1024,maxShadowLights:4,shadowSkip:1,aoOn:true,aoScale:.75,sssSamples:22,dofOn:true,bloomLevels:5,shaderQuality:1.0,hairSimSteps:9,fuzzOn:true}
];
function isMobileDevice(){
 if(typeof navigator==='undefined')return false;
 if(navigator.userAgentData?.mobile)return true;
 const ua=navigator.userAgent||'';
 if(/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua))return true;
 if(typeof window!=='undefined'&&window.matchMedia?.('(pointer: coarse)')?.matches&&Math.min(screen.width||9999,screen.height||9999)<=920)return true;
 return false;
}
function detectInitialTier(gl,mobile){
 let renderer='';
 try{
  const ext=gl?.getExtension('WEBGL_debug_renderer_info');
  renderer=String(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER)||'');
 }catch{}
 if(/SwiftShader|llvmpipe|Software|Basic Render|Mesa OffScreen/i.test(renderer))return 0;
 const cores=navigator.hardwareConcurrency||4;
 const mem=navigator.deviceMemory||4;
 if(mobile){
  if(mem<=3||cores<=4)return 1;
  return 2;
 }
 if(/RTX|GTX|Radeon RX|Apple M[1-9]|Quadro|Arc A/i.test(renderer))return 5;
 if(/Intel|UHD|HD Graphics|Vega|Iris/i.test(renderer))return 4;
 return cores>=6&&mem>=8?5:4;
}
const IDLE_MOODS=[
 {tilt:0,au:{lip_corner_puller_l:.24,lip_corner_puller_r:.24,cheek_raiser_l:.12,cheek_raiser_r:.12,dimpler_l:.08,dimpler_r:.08}},
 {tilt:1.8,au:{lip_corner_puller_l:.32,lip_corner_puller_r:.32,cheek_raiser_l:.18,cheek_raiser_r:.18,dimpler_l:.1,dimpler_r:.1}},
 {tilt:2.4,au:{lip_corner_puller_l:.28,lip_corner_puller_r:.28,cheek_raiser_l:.14,cheek_raiser_r:.14,inner_brow_raiser_l:.16,inner_brow_raiser_r:.16,outer_brow_raiser_l:.20,outer_brow_raiser_r:.20}},
 {tilt:-2.0,au:{lip_corner_puller_l:.30,lip_corner_puller_r:.30,cheek_raiser_l:.15,cheek_raiser_r:.15,outer_brow_raiser_l:.12,outer_brow_raiser_r:.12}},
 {tilt:1.4,au:{lip_corner_puller_l:.38,lip_corner_puller_r:.38,cheek_raiser_l:.22,cheek_raiser_r:.22,dimpler_l:.12,dimpler_r:.12,upper_lid_raiser_l:.08,upper_lid_raiser_r:.08}},
 {tilt:-1.8,au:{lip_corner_puller_l:.30,lip_corner_puller_r:.30,cheek_raiser_l:.16,cheek_raiser_r:.16,inner_brow_raiser_l:.1,inner_brow_raiser_r:.1}}
];

export function shotForZoom(z){
 const n=Number(z)||.58;
 let best='bust',diff=99;
 for(const [id,s] of Object.entries(shots)){const d=Math.abs(s.zoom-n);if(d<diff){diff=d;best=id}}
 return best;
}

export class Actor {
 constructor(canvas) {
   this.canvas=canvas;this.busy=false;this.live=false;this.life=true;
   this.headMotion=new HeadMotion();
   this.blink=0;this.blinkAt=2.8;this.blinkDur=.22;this.blinkDepth=1;this.blinkDouble=0;
   this.nextGaze=1.1;this.gaze=[0,0];this.aim=[0,0];this.gazeFront=true;
   this.speechMix=0;this.speechEmph=0;this.gestHold=0;this.gestQuiet=0;this.aiHold=0;this.smoothBody={};
   this.autoGest={kind:0,timer:1.0,phase:0,wasPeak:false};
   this.idlePose={kind:0,timer:4.8,active:0,mix:0};
   this.lookAround={timer:5.0,active:0,dir:1,yaw:0,pitch:0,targetYaw:12,targetPitch:5};
   this.idleMood={kind:1,timer:5.2,cur:{},tilt:0};
   this.camTrack={active:false,mode:'gaze',x:0,y:0,found:false,mirror:null};
   this.mirrorSmooth={};
   this.dynCam={yaw:0,pitch:0,dist:0,drop:0,focus:0,quiet:0};
   this.scene='office';this.shot='bust';this.zoom=shots.bust.zoom;this.camState=null;
   this.orbitYaw=0;this.orbitPitch=0;this.orbitScale=1;this.orbitX=0;this.orbitY=0;this.followCam=true;this.autoCam=true;
   this.quality='auto';this.isMobile=isMobileDevice();this.tier=this.isMobile?2:5;this.extraScale=1;this.scale=QUALITY_TIERS[this.tier].scale;
   this.frameTimes=[];this.windowElapsed=0;this.warmupFrames=8;this.fps=60;this.fastStreak=0;this.upgradeCooldownUntil=0;this.oscillations=0;this.autoNotified=false;
   this.onQualityChange=null;
 }
 setShot(id){
   if(shots[id]){this.shot=id;this.zoom=shots[id].zoom;this.orbitScale=1;this.orbitX=0;this.orbitY=0;}
 }
 resetOrbit(){
   this.orbitYaw=0;this.orbitPitch=0;this.orbitScale=1;this.orbitX=0;this.orbitY=0;
 }
 notifyAI(sec=3.5){
   this.aiHold=Math.max(this.aiHold,sec);
 }
 setCamTrack(t){
   this.camTrack=t||{active:false,mode:'gaze',x:0,y:0,found:false,mirror:null};
 }
 orbit(dx,dy){
   this.orbitYaw=clamp(this.orbitYaw-dx*.32,-180,180);
   this.orbitPitch=clamp(this.orbitPitch+dy*.22,-45,60);
 }
 pan(dx,dy){
   const k=(this.camState?.dist||1.8)*.0012;
   this.orbitX=clamp(this.orbitX-dx*k,-.85,.85);
   this.orbitY=clamp(this.orbitY+dy*k,-1.1,.85);
 }
 panY(dy){
   this.pan(0,dy);
 }
 wheelZoom(delta){
   this.orbitScale=clamp(this.orbitScale*(1+delta*.0012),.3,4.0);
 }
 async init(look,scene,progress){
   this.engine=new Engine(this.canvas,{base:'/assets/',envSize:this.isMobile?128:256});
   const e=this.engine;
   try{
     const ext=e.gl?.getExtension('WEBGL_debug_renderer_info');
     const raw=String(ext?e.gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):e.gl?.getParameter(e.gl.RENDERER)||'');
     this.gpuName=raw.replace(/^ANGLE\s*\(([^,]+,\s*)?/i,'').replace(/\)\s*$/,'').replace(/\s*Direct3D.*$/i,'').trim()||raw||'WebGL2 GPU';
     this.hwAccel=!/SwiftShader|llvmpipe|Software|Basic Render|Mesa OffScreen/i.test(raw);
   }catch{this.gpuName='WebGL2 GPU';this.hwAccel=true}
   this.tier=detectInitialTier(e.gl,this.isMobile);
   this.extraScale=1;
   e.params.env=scene==='studio'||scene==='plainColor'?'office':scene;
   e.set({
     exposure:1.1,aperture:13,grain:.012,envYaw:18,bloom:.042,vignette:.08,sharpen:.36,
     rim:{on:true,yaw:196,pitch:28,power:.82,size:15,warm:.14},
     clothes:{moving:false}
   });
   this.resize();
   const bg=scene==='studio'?imageTexture(e.gl,'/room.png',{srgb:true}).then(tex=>{this.roomTex=tex;if(this.scene==='studio')e.studio=tex}).catch(()=>null):Promise.resolve(null);
   const bgBeach=scene==='beach'?imageTexture(e.gl,'/beach.png',{srgb:true}).then(tex=>{this.beachTex=tex;if(this.scene==='beach'){e.studio=tex;e.reset=true;}}).catch(()=>null):Promise.resolve(null);
   const initialIdentity=look.photo||look.base;
   await assemble(e,{only:['people','skin','eyes','hair','clothes','glasses'],person:initialIdentity,onStage:progress});
   if(Object.keys(e.failed).length || !e.people.current) throw Error('3D 모델 파일을 확인해 주세요.');
   this.h=e.human;this.solver=new Face(this.h);
   this.loaded=e.people.current.id;
   this.orig=structuredClone(e.params);
   await Promise.all([bg,bgBeach]);
   await this.background(scene);
   await this.setLook(look);
   this.applyQuality(false);
   progress('render');
   const warmCount=this.isMobile?2:4;
   for(let i=0;i<warmCount;i++){this.draw(1/60,{},null);await tick()}
   this.live=true;
 }
 async background(id){
   const e=this.engine,env=id==='beach'?'city':id==='studio'||id==='plainColor'?'office':id;
   this.scene=id;
   if(e.env.cur.meta.id!==env)await e.env.set(env);
   if(this.scene!==id)return;
   if(id==='beach'){
     if(!this.beachTex)this.beachTex=await imageTexture(e.gl,'/beach.png',{srgb:true}).catch(()=>null);
     if(this.scene!==id)return;
     if(this.beachTex)e.studio=this.beachTex;
     e.set({env,envYaw:35,exposure:1.18,backdrop:'studio',backdropColor:[.32,.66,.88],rim:{on:true,yaw:155,pitch:38,power:1.05,size:18,warm:.32}});
   }else if(id==='studio'){
     if(!this.roomTex)this.roomTex=await imageTexture(e.gl,'/room.png',{srgb:true}).catch(()=>null);
     if(this.scene!==id)return;
     if(this.roomTex)e.studio=this.roomTex;
     e.set({env,envYaw:18,exposure:1.1,backdrop:'studio',backdropColor:[.22,.24,.33],rim:{on:true,yaw:196,pitch:28,power:.82,size:15,warm:.14}});
   }else{
     e.set({env,envYaw:env==='office'?18:0,exposure:env==='office'?1.1:1.05,backdrop:id==='plainColor'?'solid':'room',backdropColor:[.22,.24,.33],rim:{on:true,yaw:196,pitch:28,power:.82,size:15,warm:.14}});
   }
   e.reset=true;
 }
 activeTier(){
   if(this.quality==='high')return QUALITY_TIERS[5];
   if(this.quality==='medium')return QUALITY_TIERS[3];
   if(this.quality==='low')return QUALITY_TIERS[2];
   if(this.quality==='ultraLow')return QUALITY_TIERS[0];
   return QUALITY_TIERS[clamp(this.tier,0,QUALITY_TIERS.length-1)];
 }
 setQuality(mode){
   this.quality=mode||'auto';
   this.frameTimes=[];this.windowElapsed=0;this.fastStreak=0;this.oscillations=0;this.extraScale=1;
   if(this.quality==='auto'&&this.engine){
     this.tier=detectInitialTier(this.engine.gl,this.isMobile);
     this.warmupFrames=6;
   }
   this.resize();
 }
 getPerfInfo(){
   const t=this.activeTier(),c=this.canvas;
   const effScale=clamp(t.scale*(this.quality==='auto'?this.extraScale:1),.34,1);
   const rw=Math.round((c?.width||0)*effScale),rh=Math.round((c?.height||0)*effScale);
   return {quality:this.quality,tier:t.id,label:t.label,fps:Math.round(this.fps),width:rw,height:rh,scale:effScale,isMobile:this.isMobile,gpu:this.gpuName||'WebGL2 GPU',hwAccel:this.hwAccel!==false};
 }
 captureSnapshot(maxSide=720,quality=.86){
   if(!this.engine||!this.h)return null;
   try{
     const shot=this.engine.grab();
     const src=document.createElement('canvas');
     src.width=shot.width;src.height=shot.height;
     src.getContext('2d').putImageData(new ImageData(shot.data,shot.width,shot.height),0,0);
     const scale=Math.min(1,maxSide/Math.max(shot.width,shot.height,1));
     const outW=Math.max(16,Math.round(shot.width*scale)),outH=Math.max(16,Math.round(shot.height*scale));
     const out=document.createElement('canvas');
     out.width=outW;out.height=outH;
     const ctx=out.getContext('2d');
     ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
     ctx.drawImage(src,0,0,outW,outH);
     const dataUrl=out.toDataURL('image/jpeg',quality);
     const base64=dataUrl.split(',')[1]||'';
     src.width=0;out.width=0;
     return {dataUrl,base64,mimeType:'image/jpeg',width:outW,height:outH};
   }catch(err){
     console.warn('captureSnapshot failed',err);
     return null;
   }
 }
 applyQuality(forceReset=false){
   if(!this.engine)return;
   const c=this.canvas,w=Math.max(16,c.clientWidth),h=Math.max(16,c.clientHeight);
   const t=this.activeTier();
   const density=Math.min(devicePixelRatio||1,t.densityCap,t.maxPx/Math.max(w,h));
   const cw=Math.max(16,Math.round(w*density)),ch=Math.max(16,Math.round(h*density));
   const sizeChanged=c.width!==cw||c.height!==ch;
   if(sizeChanged){c.width=cw;c.height=ch;}
   const effScale=clamp(t.scale*(this.quality==='auto'?this.extraScale:1),.34,1);
   this.scale=effScale;
   const p=this.engine.params;
   const prevKey=[p.scale,p.hairSamples,p.shadowSize,p.aoOn,p.aoScale,p.sssSamples,p.dofOn,p.bloomLevels].join();
   p.scale=effScale;
   p.hairSamples=t.hairSamples;
   p.strands=t.strands;
   p.shadowSize=t.shadowSize;
   p.maxShadowLights=t.maxShadowLights;
   p.shadowSkip=t.shadowSkip;
   p.aoOn=t.aoOn;
   p.aoScale=t.aoScale;
   p.sssSamples=t.sssSamples;
   p.dofOn=t.dofOn;
   p.bloomLevels=t.bloomLevels;
   p.shaderQuality=t.shaderQuality;
   p.hairSimSteps=t.hairSimSteps;
   p.fuzzOn=t.fuzzOn;
   const nextKey=[p.scale,p.hairSamples,p.shadowSize,p.aoOn,p.aoScale,p.sssSamples,p.dofOn,p.bloomLevels].join();
   if(forceReset||sizeChanged||prevKey!==nextKey)this.engine.reset=true;
 }
 resize() {
   this.applyQuality(false);
 }
 async setLook(look) {
   this.pending=structuredClone(look);
   if(this.updating)return this.updating;
   this.updating=(async()=>{
     const e=this.engine,h=this.h;
     while(this.pending){
       const next=this.pending;this.pending=null;
       const identity=next.photo||next.base;
       if(identity!==this.loaded){
         this.busy=true;
         try{
           await e.people.load(identity);
           if(next.photo&&e.people.current?.id!==identity){
             await e.people.load(next.base);
             this.onNote?.('이 브라우저에 저장된 사진 얼굴이 없어 기본 인물을 표시합니다.');
           }
           this.loaded=e.people.current?.id||next.base;
           this.orig=structuredClone(e.params);
         } finally { this.busy=false; }
       }
       const original=this.orig,params=e.params,sh=next.shape||{},cl={...(next.clothes||{})};
       const hair=next.hair||original.hair.style;
       const beard=next.beard??original.beard?.style??'none';
       const prevCl=this.look?.clothes||{};
       const clothesChanged=!!this.look&&['top','bottom','shoes'].some(k=>(prevCl[k]||'')!==(cl[k]||''));
       const groomChanged=!this.look||(this.look.photo||this.look.base)!==identity||this.look.hair!==next.hair||this.look.beard!==next.beard||clothesChanged||
         HAIR_GROOM_KEYS.some(k=>(this.look.shape?.[k]??shapeFields[k]?.initial)!==(sh[k]??shapeFields[k]?.initial));
       const mix=colorMix[next.color]||original.hair;
       const hairSoft=sh.hairSoftness??shapeFields.hairSoftness.initial;
       const hairPatch={
         style:hair,
         shine:sh.hairShine??shapeFields.hairShine.initial,
         roughness:clamp(.62-hairSoft*.38,.18,.68),
         frizz:clamp(.58-hairSoft*.46,.08,.62),
         volume:sh.hairVolume??original.hair.volume??shapeFields.hairVolume.initial,
         curl:sh.hairCurl??original.hair.curl??shapeFields.hairCurl.initial,
         length:sh.hairLength??original.hair.length??shapeFields.hairLength.initial,
         part:sh.hairPart??original.hair.part??0,
         density:sh.hairDensity??1.15,
         grey:sh.hairGrey??mix.grey??original.hair.grey??0,
         roots:sh.hairRoots??original.hair.roots??.25,
         wind:(cl.top==='swimsuit'||cl.top==='swimtop')?Math.max(.24,sh.hairWind??0):(sh.hairWind??shapeFields.hairWind.initial),
         variation:Math.max(original.hair.variation||.4,.46)
       };
       if(next.hairDye&&/^#[0-9a-fA-F]{6}$/.test(next.hairDye)){
         hairPatch.dye=next.hairDye;
         hairPatch.dyeAmount=sh.hairDyeAmount??.72;
       }else if(sh.hairDyeAmount!==undefined){
         hairPatch.dyeAmount=sh.hairDyeAmount;
       }
       Object.assign(params.hair,original.hair,mix,hairPatch);
       if(params.beard){
         Object.assign(params.beard,original.beard,{
           style:beard,
           length:sh.beardLength??original.beard?.length??1,
           density:sh.beardDensity??original.beard?.density??1
         });
       }
       if(params.brows){
         Object.assign(params.brows,original.brows,{
           density:sh.browDensity??original.brows?.density??1,
           thickness:sh.browThickness??original.brows?.thickness??.75,
           arch:sh.browArch??original.brows?.arch??0,
           shade:sh.browShade??original.brows?.shade??0
         });
       }
       if(params.lashes){
         Object.assign(params.lashes,original.lashes,{
           length:sh.lashLength??original.lashes?.length??1,
           density:sh.lashDensity??original.lashes?.density??1,
           curl:sh.lashCurl??original.lashes?.curl??.5
         });
       }
       Object.assign(params.eyes,{
         color:next.eyes||original.eyes.color,
         irisSize:sh.irisSize??original.eyes.irisSize??1,
         pupil:sh.pupil??original.eyes.pupil??.38,
         ring:sh.eyeRing??original.eyes.ring??.45,
         wetness:sh.eyeWetness??.9,
         catchlight:sh.eyeCatchlight??.82,
         redness:sh.eyeRedness??original.eyes.redness??.22,
         teeth:sh.teeth??original.eyes.teeth??.55
       });
       Object.assign(params.clothes,original.clothes,cl,{moving:false});
       Object.assign(params.glasses,clearFrame,next.glasses);
       if((cl.top==='swimsuit'||cl.top==='swimtop')&&this.scene!=='beach')this.background('beach').catch(()=>{});
       for (const [key,meta] of Object.entries(shapeFields)){
         if(SPECIAL_SHAPE_KEYS.has(key))continue;
         const value=sh[key];
         if(Object.hasOwn(h.sliders.face,key)){
           const n=value??e.people.current?.params?.face?.[key]??0;
           if(n!==h.sliders.face[key])h.setFace(key,n);
         }else if(Object.hasOwn(h.sliders.body,key)){
           const n=value??e.people.current?.params?.body?.[key]??0;
           if(n!==h.sliders.body[key])h.setBody(key,n);
         }else params.skin[key]=value??original.skin[key]??meta.initial;
       }
       if(next.lipColor&&/^#[0-9a-fA-F]{6}$/.test(next.lipColor)){
         params.skin.lipColor=next.lipColor;
       }else{
         params.skin.lipColor=original.skin.lipColor||'#ad4b4e';
       }
       const isFemale=(h.sliders.body.figure??0)<-.25;
       const wantBustH=isFemale?.82:0,wantBustP=isFemale?-.12:0;
       if(h.bustHeight!==wantBustH||h.bustProjection!==wantBustP){
         h.bustHeight=wantBustH;h.bustProjection=wantBustP;h.dirtyShape=true;
       }
       this.look=next;
       if(groomChanged){
         this.busy=true;
         try{await e.settled(12000)}finally{this.busy=false}
       } else { if(h.dirtyShape)h.shape();e.reset=true; }
       this.applyQuality(false);
     }
   })();
   try{await this.updating}finally{this.updating=null;}
 }
 camera(dt=1/60){
   const e=this.engine,h=this.h,c=e.camera;
   const eyeY=(h.eyes[0][1]+h.eyes[1][1])*.5,eyeZ=h.eyes[0][2]-.026;
   const spec=shots[this.shot]||shots[shotForZoom(this.zoom)]||shots.bust;
   let dYaw=0,dPitch=0,dDist=0,dDrop=0;
   if(this.autoCam&&this.life){
     const raL=this.smoothBody.raL||0,raR=this.smoothBody.raR||0,tYaw=this.smoothBody.tYaw||0;
     const legsMoving=(h.legActive||0)>.3;
     const talking=this.speechMix>.14||this.gestHold>.35;
     if(talking&&!legsMoving){this.dynCam.quiet=0;}else{this.dynCam.quiet+=dt;}
     // Talk -> gently zoom IN & focus on face; quiet/idle -> calmly zoom OUT to show outfit & body
     const wantFocus=legsMoving?0:(talking?1:(this.dynCam.quiet<2.4?this.dynCam.focus*.98:0));
     const fk=1-Math.exp(-dt/(wantFocus>this.dynCam.focus?1.5:3.4));
     this.dynCam.focus+=(wantFocus-this.dynCam.focus)*fk;
     const f=this.dynCam.focus;
     const idleZoomOut=this.dynCam.quiet>3.5&&!legsMoving?clamp((this.dynCam.quiet-3.5)/6,0,1):0;
     const armBias=clamp((raL-raR)*.12,-6.5,6.5);
     const slowDrift=sin(e.time*.22)*3.8+sin(e.time*.13+1.4)*2.0;
     const wantDynYaw=clamp(slowDrift*(.55+.45*this.speechMix)+armBias+tYaw*.2,-11,11);
     const wantDynPitch=clamp(sin(e.time*.19+.7)*1.5-f*.6,-4,4);
     const zoomPull=this.shot==='full'?(-f*.38):this.shot==='bust'?(-f*.56):this.shot==='portrait'?(-f*.16):0;
     const zoomPush=this.shot==='full'?(idleZoomOut*.14):this.shot==='bust'?(idleZoomOut*.48):this.shot==='portrait'?(idleZoomOut*.34):(idleZoomOut*.18);
     const wantDynDist=zoomPull+zoomPush+(Math.max(raL,raR)>55&&!f?.08:0)-this.speechEmph*.025;
     const wantDynDrop=this.shot==='full'?(-f*.12):this.shot==='bust'?(-f*.16):0;
     const dk=1-Math.exp(-dt/1.9);
     this.dynCam.yaw+=(wantDynYaw-this.dynCam.yaw)*dk;
     this.dynCam.pitch+=(wantDynPitch-this.dynCam.pitch)*dk;
     this.dynCam.dist+=(wantDynDist-this.dynCam.dist)*dk;
     this.dynCam.drop+=(wantDynDrop-this.dynCam.drop)*dk;
     dYaw=this.dynCam.yaw;dPitch=this.dynCam.pitch;dDist=this.dynCam.dist;dDrop=this.dynCam.drop;
   }
   const wantDist=clamp((spec.dist+dDist)*this.orbitScale,.45,7.2);
   const wantX=clamp(this.orbitX,-.85,.85);
   const wantY=clamp(eyeY-(spec.drop+dDrop)+this.orbitY,.25,eyeY+.38);
   const wantPitch=clamp(spec.pitch+this.orbitPitch+dPitch,-45,60);
   const wantYaw=clamp(this.orbitYaw+dYaw,-180,180);
   if(!this.camState){this.camState={dist:wantDist,x:wantX,y:wantY,pitch:wantPitch,yaw:wantYaw}}
   else{
     const k=1-Math.exp(-dt*9.5);
     this.camState.dist+=(wantDist-this.camState.dist)*k;
     this.camState.x+=(wantX-this.camState.x)*k;
     this.camState.y+=(wantY-this.camState.y)*k;
     this.camState.pitch+=(wantPitch-this.camState.pitch)*k;
     this.camState.yaw+=(wantYaw-this.camState.yaw)*k;
   }
   c.target=[this.camState.x,this.camState.y,eyeZ];c.dist=this.camState.dist;c.pitch=this.camState.pitch;c.yaw=this.camState.yaw;
   c.fov=23;
 }
 update(dt,values,speech,acting=false){
   const e=this.engine,h=this.h,w=h.expr,X=h.exprIndex,s=this.solver;
   const t=e.time,live=this.life?1:0;
   s.refresh(); w.fill(0);
   for(const key in values)if(Object.hasOwn(X,key))w[X[key]]=values[key];
   const activeSpeech=!!speech;
   const emphRaw=speech?.emphasis??(speech?.open?Math.min(1,speech.open*1.8):0);
   this.speechMix+=(Number(activeSpeech)-this.speechMix)*(1-Math.exp(-dt*(activeSpeech?8:3.6)));
   this.speechEmph+=(emphRaw-this.speechEmph)*(1-Math.exp(-dt*(emphRaw>this.speechEmph?11:4.2)));
   if(activeSpeech){this.gestQuiet=0;this.gestHold+=(1-this.gestHold)*(1-Math.exp(-dt*7.5));}
   else{this.gestQuiet+=dt;if(this.gestQuiet>.92)this.gestHold+=(0-this.gestHold)*(1-Math.exp(-dt*2.1));}
   if(this.aiHold>0)this.aiHold=Math.max(0,this.aiHold-dt);
   // Varied organic blinking (Momo Studio 3.1): normal, quick double-blink, slow serene, soft micro-flutter
   if(t>=this.blinkAt){
     if(this.speechEmph>.58&&t-this.blinkAt<.7){this.blinkAt=t+.22}
     else if(this.blinkDouble>0){
       this.blinkDouble--;this.blink=t;this.blinkDur=.18;this.blinkDepth=.95;
       this.blinkAt=t+1.9+3.2*Math.random();
     }else{
       this.blink=t;
       const r=Math.random();
       if(r<.26){this.blinkDur=.16;this.blinkDepth=1;this.blinkDouble=1;this.blinkAt=t+.22+Math.random()*.07}
       else if(r<.44){this.blinkDur=.33+Math.random()*.06;this.blinkDepth=1;this.blinkAt=t+2.6+3.0*Math.random()}
       else if(r<.58){this.blinkDur=.15;this.blinkDepth=.62;this.blinkAt=t+1.6+2.4*Math.random()}
       else{this.blinkDur=.20+Math.random()*.05;this.blinkDepth=1;this.blinkAt=t+2.1+3.1*Math.random()}
     }
   }
   const bAge=t-this.blink,bDur=this.blinkDur||.22,bClose=bDur*.36;
   const auto=this.blink>0&&bAge<bDur?live*(this.blinkDepth??1)*(bAge<bClose?ease(bAge/bClose):1-ease((bAge-bClose)/(bDur-bClose))):0;
   const hasExplicitHead=values.headYaw!==undefined||values.headPitch!==undefined||values.headTilt!==undefined;
   const hasExplicitGaze=values.gazeX!==undefined||values.gazeY!==undefined;
   const manualArms=values.armRaiseL!==undefined||values.armRaiseR!==undefined||values.elbowL!==undefined||values.elbowR!==undefined;
   const manualLegs=values.legRaiseL!==undefined||values.legRaiseR!==undefined||values.kneeL!==undefined||values.kneeR!==undefined||values.legOutL!==undefined||values.legOutR!==undefined||values.jumpY!==undefined||values.bodySpin!==undefined;
   const cam=this.camTrack;
   const mirrorOn=!!(cam.active&&cam.mode==='mirror'&&cam.mirror&&!acting);
   const idleFree=live&&!acting&&!mirrorOn&&!hasExplicitHead&&!manualArms&&!manualLegs&&this.aiHold<=0&&this.speechMix<.18;
   if(t>=this.nextGaze){
     if(idleFree){
       if(!this.gazeFront||Math.random()<.68){
         // Default calm state: centered front eye contact
         this.gazeFront=true;
         this.nextGaze=t+2.1+Math.random()*2.0;
         this.aim=[(Math.random()-.5)*.9,(Math.random()-.5)*.7];
       }else{
         // Brief, gentle glance (never extreme sclera) then back to front center
         this.gazeFront=false;
         this.nextGaze=t+.85+Math.random()*.7;
         if(Math.random()<.48){
           this.aim=[(Math.random()-.5)*3.4,3.5+Math.random()*2.8];
         }else{
           const sx=Math.random()<.5?1:-1;
           this.aim=[sx*(3.6+Math.random()*2.6),(Math.random()-.25)*3.2];
         }
       }
     }else{
       this.gazeFront=true;
       this.nextGaze=t+1.3+Math.random()*1.6;
       this.aim=[(Math.random()-.5)*1.4,(Math.random()-.5)*1.0];
     }
   }
   for(let i=0;i<2;i++)this.gaze[i]+=(this.aim[i]-this.gaze[i])*(1-Math.exp(-dt*11));
   const val=(k,noise=0)=>(values[k]||0)+live*noise;
   const talk=speech?.open||0,sm=this.speechMix,se=this.speechEmph,gh=this.gestHold;
   const breath=sin(t*1.42);
   const eyeY=(h.eyes[0][1]+h.eyes[1][1])*.5;
   const camPos=e.camPos();
   const camYawDeg=this.followCam?(this.camState?.yaw||0):0;
   const camDownDeg=Math.atan2(eyeY-camPos[1],Math.max(.35,Math.hypot(camPos[0],camPos[2]-h.eyes[0][2])))/RAD;
   const followTorsoYaw=this.followCam?clamp(camYawDeg*.24,-16,16):0;
   const followHeadYaw=this.followCam?clamp((camYawDeg-followTorsoYaw)*.78,-42,42):0;
   const followHeadPitch=this.followCam?clamp(camDownDeg*.48,-12,18):0;
   const shotPitch=this.followCam?Math.max(this.shot==='full'?5.5:this.shot==='bust'?4.5:2.2,followHeadPitch):(this.shot==='full'?5.5:this.shot==='bust'?4.5:2.2);
   // Living idle set: looking around, lively eye glances, and periodic gentle micro-expressions (yields cleanly when AI intervenes)
   const la=this.lookAround;
   if(idleFree){
     if(la.active>0){
       la.active-=dt;
     }else{
       la.timer-=dt;
       if(la.timer<=0){
         la.active=2.2+Math.random()*1.5;
         la.dir=Math.random()<.5?1:-1;
         const r=Math.random();
         if(r<.36){
           // Gentle chin-down downward look, then back to front eye contact
           la.targetYaw=la.dir*(6+Math.random()*8);
           la.targetPitch=10+Math.random()*7;
         }else if(r<.76){
           // Expressive natural sideways head turn with eyes leading
           la.targetYaw=la.dir*(16+Math.random()*12);
           la.targetPitch=2+Math.random()*4;
         }else{
           // Curious slight chin-up & tilt
           la.targetYaw=la.dir*(9+Math.random()*8);
           la.targetPitch=-(5+Math.random()*6);
         }
         la.timer=3.2+Math.random()*3.6;
       }
     }
   }else{la.active=Math.max(0,la.active-dt*3.2);}
   const laWantYaw=la.active>0&&idleFree?la.targetYaw:0;
   const laWantPitch=la.active>0&&idleFree?la.targetPitch:0;
   const lak=1-Math.exp(-dt/(idleFree?.68:.28));
   la.yaw+=(laWantYaw-la.yaw)*lak;
   la.pitch+=(laWantPitch-la.pitch)*lak;
   const im=this.idleMood;
   if(idleFree){
     im.timer-=dt;
     if(im.timer<=0){
       let next=Math.floor(Math.random()*IDLE_MOODS.length);
       if(next===im.kind)next=(next+1)%IDLE_MOODS.length;
       im.kind=next;
       im.timer=4.5+Math.random()*4.2;
     }
   }
   const negExpr=Math.max(w[X.lip_corner_depressor_l]||0,w[X.lip_corner_depressor_r]||0,w[X.brow_lowerer_l]||0,w[X.brow_lowerer_r]||0,w[X.nose_wrinkler_l]||0,w[X.nose_wrinkler_r]||0);
   const moodSpec=idleFree&&negExpr<.2?IDLE_MOODS[im.kind]:{tilt:0,au:{}};
   const moodK=1-Math.exp(-dt/(idleFree?.75:.26));
   im.tilt+=(moodSpec.tilt-im.tilt)*moodK;
   const seenAU=new Set();
   for(const m of IDLE_MOODS)for(const k in m.au){
     if(seenAU.has(k))continue;seenAU.add(k);
     const target=moodSpec.au[k]||0;
     const cur=im.cur[k]||0;
     const nv=cur+(target-cur)*moodK;
     im.cur[k]=nv;
     if(nv>.003&&Object.hasOwn(X,k))w[X[k]]=clamp(Math.max(w[X[k]],nv),0,1);
   }
   if(live&&!mirrorOn&&negExpr<.15&&(w[X.jaw_drop]||0)<.3&&this.restMood!=='neutral'&&this.restMood!=='focused'){
     const smileFloor=this.restMood==='happy'?.34:.26;
     const cheekFloor=this.restMood==='happy'?.16:.12;
     for(const side of ['l','r']){
       w[X['lip_corner_puller_'+side]]=Math.max(w[X['lip_corner_puller_'+side]],smileFloor);
       w[X['cheek_raiser_'+side]]=Math.max(w[X['cheek_raiser_'+side]],cheekFloor);
     }
   }
   // Real-time webcam facial expression mirroring (52 ARKit blendshapes -> 68 GNM channels)
   let mirYaw=0,mirPitch=0,mirTilt=0,mirGX=0,mirGY=0;
   if(mirrorOn){
     const mk=1-Math.exp(-dt/.055),m=cam.mirror;
     for(const k in m){
       const prev=this.mirrorSmooth[k]??m[k];
       const nv=prev+(m[k]-prev)*mk;
       this.mirrorSmooth[k]=nv;
       if(Object.hasOwn(X,k))w[X[k]]=clamp(nv,0,1);
     }
     mirYaw=this.mirrorSmooth.headYaw||0;
     mirPitch=this.mirrorSmooth.headPitch||0;
     mirTilt=this.mirrorSmooth.headTilt||0;
     mirGX=this.mirrorSmooth.gazeX||0;
     mirGY=this.mirrorSmooth.gazeY||0;
   }else{
     for(const k in this.mirrorSmooth)this.mirrorSmooth[k]*=Math.exp(-dt/.18);
   }
   const camEyeOn=!!(cam.active&&cam.found&&!mirrorOn&&!hasExplicitHead);
   const camHeadYaw=camEyeOn?clamp(cam.x*22,-22,22):0;
   const camHeadPitch=camEyeOn?clamp(-cam.y*12,-12,12):0;
   // Living varied idle poses (8 calm non-verbal habits: soft knee shift, hand poise, shoulder stretch, warm nod)
   const ip=this.idlePose;
   if(idleFree){
     if(ip.active>0){ip.active-=dt;}
     else{
       ip.timer-=dt;
       if(ip.timer<=0){
         ip.kind=(ip.kind+1+Math.floor(Math.random()*3))%8;
         ip.active=2.4+Math.random()*1.5;
         ip.timer=5.5+Math.random()*5.0;
       }
     }
   }else{ip.active=Math.max(0,ip.active-dt*3.5);}
   const ipGoal=ip.active>0&&idleFree?1:0;
   ip.mix=(ip.mix||0)+(ipGoal-(ip.mix||0))*(1-Math.exp(-dt/.45));
   const ipOn=ip.mix;
   const ipK=ip.kind;
   const idleExtra={
     headPitch:ipOn*(ipK===5?5.2:ipK===4?-2.2:0),
     headTilt:ipOn*(ipK===2?4.0:ipK===6?-4.4:ipK===0?2.0:ipK===1?-2.0:0),
     tPitch:ipOn*(ipK===4?-2.5:ipK===5?2:0),
     tYaw:ipOn*(ipK===6?4.5:ipK===2?-3.5:0),
     tTilt:ipOn*(ipK===0?-2.2:ipK===1?2.2:0),
     shL:ipOn*(ipK===4?5:0),shR:ipOn*(ipK===4?5:ipK===2?2.5:0),
     raL:ipOn*(ipK===6?18:ipK===3?13:ipK===7?8:0),
     raR:ipOn*(ipK===2?22:ipK===3?15:ipK===5?13:ipK===7?8:0),
     ouL:ipOn*(ipK===6?10:ipK===3?9:ipK===4?7:0),
     ouR:ipOn*(ipK===2?9:ipK===3?10:ipK===4?7:0),
     elL:ipOn*(ipK===6?58:ipK===3?46:ipK===7?26:0),
     elR:ipOn*(ipK===2?70:ipK===3?50:ipK===5?44:ipK===7?26:0),
     wtL:ipOn*(ipK===6?32:ipK===3?24:ipK===7?18:0),wtR:ipOn*(ipK===2?36:ipK===3?24:ipK===5?22:ipK===7?18:0),
     wbL:ipOn*(ipK===6?20:ipK===3?16:ipK===7?14:0),wbR:ipOn*(ipK===2?24:ipK===3?16:ipK===5?18:ipK===7?14:0),
     wwL:ipOn*(ipK===6?-22:ipK===3?20:ipK===7?-16:0),wwR:ipOn*(ipK===2?24:ipK===3?-20:ipK===5?18:ipK===7?16:0),
     fgL:ipOn*(ipK===6||ipK===3?-.26:0),fgR:ipOn*(ipK===2||ipK===3?-.28:0),
     lRaL:ipOn*(ipK===1?5:0),lKnL:ipOn*(ipK===1?11:0),lAnL:ipOn*(ipK===1?-6:0),
     lRaR:ipOn*(ipK===0?5:0),lKnR:ipOn*(ipK===0?11:0),lAnR:ipOn*(ipK===0?-6:0),
     hSway:ipOn*(ipK===0?.016:ipK===1?-.016:0)
   };
   // Critically damped HeadMotion springs eliminate abrupt tic-like head snapping (Momo Studio 3.1)
   const yawGoal=mirrorOn?clamp(mirYaw,-45,45):clamp(val('headYaw',followHeadYaw+camHeadYaw+la.yaw+sin(t*.72)*4.2+sin(t*1.48)*1.2+gh*sin(t*1.12)*(4.0+se*4.8)),-52,52);
   const pitchGoal=mirrorOn?clamp(shotPitch*.45+mirPitch,-30,30):clamp(val('headPitch',shotPitch+camHeadPitch+la.pitch+idleExtra.headPitch+2.2*sin(t*1.15)-1.0*sin(t*.52)+gh*sin(t*1.85)*(2.8+se*4.2)),-30,30);
   const tiltGoal=mirrorOn?clamp(mirTilt,-28,28):clamp(val('headTilt',la.yaw*.26+im.tilt+idleExtra.headTilt+sin(t*.68+.5)*3.6+sin(t*1.32)*1.0+gh*sin(t*.92+1.1)*(3.8+se*4.0)),-30,30);
   const [yaw,pitch,tilt]=this.headMotion.follow(yawGoal,pitchGoal,tiltGoal,dt,hasExplicitHead||mirrorOn);
   if(live&&!mirrorOn&&se>.02){
     for(const side of ['l','r']){
       w[X['inner_brow_raiser_'+side]]=clamp(w[X['inner_brow_raiser_'+side]]+se*.16,0,1);
       w[X['outer_brow_raiser_'+side]]=clamp(w[X['outer_brow_raiser_'+side]]+se*.18,0,1);
       w[X['cheek_raiser_'+side]]=clamp(w[X['cheek_raiser_'+side]]+se*.1,0,1);
     }
   }
   const pose=h.pose;pose.fill(0);
   const setJ=(j,rx,ry,rz)=>{pose[j*3]=rx*RAD;pose[j*3+1]=ry*RAD;pose[j*3+2]=rz*RAD};
   const damp=(key,target,tau=.09)=>{
     const cur=this.smoothBody[key]??target;
     const next=cur+(target-cur)*(1-Math.exp(-dt/tau));
     this.smoothBody[key]=next;
     return next;
   };
   // Real 6-joint lower-body kinematics (hips, knees, ankles) with exact floor-planted root height
   const talkKnee=live&&!manualLegs?gh*Math.max(0,sin(t*2.4))*.5*(4+se*5):0;
   const lRaL=damp('lRaL',val('legRaiseL',idleExtra.lRaL+talkKnee*.55),.14);
   const lRaR=damp('lRaR',val('legRaiseR',idleExtra.lRaR+talkKnee*.55),.14);
   const lOuL=damp('lOuL',val('legOutL',0),.14);
   const lOuR=damp('lOuR',val('legOutR',0),.14);
   const lKnL=damp('lKnL',val('kneeL',idleExtra.lKnL+talkKnee),.14);
   const lKnR=damp('lKnR',val('kneeR',idleExtra.lKnR+talkKnee),.14);
   const lAnL=damp('lAnL',val('ankleL',idleExtra.lAnL-talkKnee*.48),.14);
   const lAnR=damp('lAnR',val('ankleR',idleExtra.lAnR-talkKnee*.48),.14);
   const jY=damp('jumpY',val('jumpY',0),.07);
   const rawSpin=val('bodySpin',0);
   const prevSpin=this.smoothBody.bSpin??0;
   // Wrap smoothly when returning from 360° back to 0° without rewinding backwards!
   const spinTarget=Math.abs(rawSpin-prevSpin)>220?(rawSpin===0&&prevSpin>240?360:rawSpin):rawSpin;
   const bSpin=damp('bSpin',spinTarget,.11);
   if(rawSpin===0&&Math.abs(bSpin-360)<1.5)this.smoothBody.bSpin=0;
   const spinning=Math.abs(bSpin%360)>1.5&&Math.abs(bSpin%360)<358.5;
   const legMag=Math.max(Math.abs(lRaL),Math.abs(lRaR),Math.abs(lOuL),Math.abs(lOuR),Math.abs(lKnL),Math.abs(lKnR),Math.abs(lAnL),Math.abs(lAnR),jY*120,spinning?40:0);
   h.legActive=damp('legAct',legMag>.4?1:0,legMag>.4?.05:.18);
   const hY=h.joints[49]||.855,hZ=h.joints[50]||.008,kY=h.joints[52]||.471,kZ=h.joints[53]||.015,aY=h.joints[55]||.078,aZ=h.joints[56]||-.050;
   const dy1=kY-hY,dz1=kZ-hZ,dy2=aY-kY,dz2=aZ-kZ;
   const dropOf=(ra,ou,kn)=>{
     const a=-ra*RAD,ab=ou*RAD,b=kn*RAD,ca=Math.cos(a),sa=Math.sin(a),cab=Math.cos(ab);
     const d1y=dy1*ca-dz1*sa;
     const c2=Math.cos(a+b),s2=Math.sin(a+b);
     const d2y=dy2*c2-dz2*s2;
     const ankleNowY=hY+(d1y+d2y)*cab;
     return Math.max(0,ankleNowY-aY);
   };
   const airborne=clamp(jY/.05);
   const supportDrop=Math.min(dropOf(lRaL,lOuL,lKnL),dropOf(lRaR,lOuR,lKnR))*h.legActive*(1-airborne);
   // Living continuous hip weight-shift sway & gentle breathing bounce
   const idleSway=sin(t*.55)*.012+sin(t*1.12+.7)*.003+idleExtra.hSway;
   const idleBounce=(sin(t*1.28)-.2)*.003;
   const hSway=damp('hipSway',val('hipSway',idleSway+gh*sin(t*.82)*.009),.18);
   const hBounce=damp('hipBounce',val('hipBounce',idleBounce-se*.004),.16);
   const squatPelvis=(Math.min(lKnL,lKnR)/90)*7*(1-airborne);
   h.root[0]=clamp(hSway,-.06,.06);
   h.root[1]=clamp(hBounce-supportDrop+jY,-.42,.48);
   h.root[2]=-(Math.min(lKnL,lKnR)/90)*.065*h.legActive*(1-airborne);
   const laScale=h.legActive;
   setJ(0,hBounce*-140*(1-laScale*.65)+squatPelvis*laScale,hSway*135*(1-laScale*.35)+bSpin,hSway*-145*(1-laScale*.45));
   setJ(16,-lRaL-squatPelvis*laScale,0,lOuL);
   setJ(17,lKnL,0,0);
   setJ(18,lAnL,0,0);
   setJ(19,-lRaR-squatPelvis*laScale,0,-lOuR);
   setJ(20,lKnR,0,0);
   setJ(21,lAnR,0,0);
   // Upper-body breathing, supple conversational sway, and explicit torso gestures
   const tPitch=damp('tPitch',val('torsoPitch',idleExtra.tPitch+breath*1.2+se*1.0+gh*.4),.17);
   const tYaw=damp('tYaw',val('torsoYaw',followTorsoYaw+camHeadYaw*.25+idleExtra.tYaw+la.yaw*.2+sin(t*.5)*1.7+gh*sin(t*.92)*(1.6+se*1.4)),.17);
   const tTilt=damp('tTilt',val('torsoTilt',idleExtra.tTilt+sin(t*.55+.9)*1.5+gh*sin(t*.78+.4)*1.2),.17);
   for(const [j,wt] of [[1,.24],[2,.36],[3,.4]])setJ(j,tPitch*wt,tYaw*wt,-tTilt*wt);
   for(const [j,wt] of [[4,.38],[5,.62]])setJ(j,pitch*wt,yaw*wt,-tilt*wt);
   // Natural, poised conversational arm & hand gestures while speaking (10 varied styles; yields to explicit AI clips)
   const ag=this.autoGest;
   if(live&&gh>.08&&!manualArms){
     ag.phase+=dt*(1.75+se*1.55);
     ag.timer-=dt;
     const peak=se>.55&&!ag.wasPeak;
     ag.wasPeak=se>.45;
     if(ag.timer<=0||(peak&&ag.timer<.8)){
       const pool=peak?[0,1,2,4,6,8,9]:[0,1,2,3,4,5,6,7,8,9];
       let next=pool[Math.floor(Math.random()*pool.length)];
       if(next===ag.kind)next=(next+1)%pool.length;
       ag.kind=next;
       ag.timer=1.5+Math.random()*1.45;
     }
   }else if(gh<.05){
     ag.timer=Math.min(ag.timer,.35);ag.wasPeak=false;
   }
   const gWeight=live&&!manualArms?gh:0;
   const beat=sin(ag.phase),beat2=sin(ag.phase*.65+1.2),pulse=.15+se*.68;
   const autoArm=(side)=>{
     if(gWeight<.02)return {sh:0,ra:0,ou:0,tw:0,el:0,wb:0,ww:0,wt:0,fg:0};
     const R=side==='R',k=ag.kind;
     // 0: calm right, 1: calm left, 2: soft two-hand open, 3: gentle right explain, 4: alternating rhythm,
     // 5: poised soft rest, 6: sincere hand-to-chest, 7: symmetric gentle roll, 8: friendly left open-palm, 9: poised emphasis accent
     let ra=0,ou=0,tw=0,el=0,wb=0,ww=0,wt=0,sh=0,fg=0;
     if(k===0&&R){
       ra=19+pulse*11+beat*5;ou=11+pulse*7+beat2*3;tw=-6+beat*6;el=62+pulse*10-beat*6;
       wb=14+beat*18+pulse*10;ww=beat2*24+beat*14;wt=36+pulse*20+beat2*16;sh=1.5+pulse*2.5;fg=-.32-pulse*.28+beat*.14;
     }else if(k===0&&!R){
       ra=9+pulse*4+beat2*2.5;ou=6+pulse*2;el=34+pulse*7;wb=8+beat2*12;ww=beat*16;wt=20+beat2*14;fg=-.15-pulse*.12;
     }else if(k===1&&!R){
       ra=19+pulse*11+beat*5;ou=11+pulse*7+beat2*3;tw=-6+beat*6;el=62+pulse*10-beat*6;
       wb=14+beat*18+pulse*10;ww=beat2*24+beat*14;wt=36+pulse*20+beat2*16;sh=1.5+pulse*2.5;fg=-.32-pulse*.28+beat*.14;
     }else if(k===1&&R){
       ra=9+pulse*4+beat2*2.5;ou=6+pulse*2;el=34+pulse*7;wb=8+beat2*12;ww=beat*16;wt=20+beat2*14;fg=-.15-pulse*.12;
     }else if(k===2){
       const s=R?1:-1;
       ra=18+pulse*10+beat*4.5;ou=14+pulse*10+beat2*4;tw=5+pulse*8;el=58+pulse*8-beat*5;
       wb=14+beat*16+pulse*10;ww=s*(beat2*24+beat*10);wt=44+pulse*20+beat*16;sh=2+pulse*2.5;fg=-.42-pulse*.24+beat*.12;
     }else if(k===3&&R){
       ra=18+pulse*9+beat*4;ou=14+pulse*11+beat2*6;tw=8+beat2*8;el=56-beat2*6;
       wb=16+beat*20;ww=beat*26+beat2*12;wt=40+pulse*18+beat2*16;sh=1.5+pulse*2;fg=-.36-pulse*.24+beat*.14;
     }else if(k===3&&!R){
       ra=11+pulse*5;ou=7+pulse*3;el=38+pulse*7;wb=8+beat2*12;ww=beat*15;wt=24+beat*14;fg=-.2-pulse*.14;
     }else if(k===4){
       const alt=R?beat:-beat;
       ra=16+pulse*9+alt*6;ou=10+pulse*6+(R?beat2:-beat2)*4;tw=-3+alt*6;el=58+pulse*8-alt*6;
       wb=14+alt*20;ww=alt*26;wt=32+pulse*18+alt*18;sh=1+pulse*2;fg=-.28-pulse*.22+alt*.16;
     }else if(k===6&&R){
       ra=24+pulse*9+beat*3.5;ou=4+pulse*5;tw=-18+beat*4;el=78+pulse*10-beat*4;
       wb=16+beat*14;ww=14+beat2*16;wt=28+pulse*16;sh=1.5+pulse*2;fg=-.24-pulse*.18;
     }else if(k===6&&!R){
       ra=10+pulse*4;ou=7+pulse*3;el=36+pulse*6;wb=8+beat2*10;ww=beat*14;wt=20+beat2*12;fg=-.16;
     }else if(k===7){
       const s=R?1:-1;
       ra=15+pulse*8+beat2*4;ou=12+pulse*7+beat*3;tw=4+s*beat*5;el=54+pulse*8;
       wb=16+beat*18;ww=s*beat*24;wt=38+beat2*24;sh=1+pulse*2;fg=-.32-pulse*.2;
     }else if(k===8&&!R){
       ra=20+pulse*10+beat*4;ou=15+pulse*10+beat2*5;tw=10+beat2*6;el=56-beat*5;
       wb=16+beat*18;ww=-beat*24+beat2*10;wt=44+pulse*18+beat2*16;sh=1.5+pulse*2;fg=-.45-pulse*.22;
     }else if(k===8&&R){
       ra=10+pulse*5;ou=7+pulse*3;el=36+pulse*6;wb=8+beat2*10;ww=beat*14;wt=20+beat2*12;fg=-.18;
     }else if(k===9&&R){
       ra=22+pulse*10+beat*5.5;ou=12+pulse*6;tw=-4+beat*4;el=68+pulse*10-beat*6;
       wb=18+beat*18;ww=beat2*20;wt=28+pulse*16;sh=2+pulse*2.5;fg=.28+pulse*.42;
     }else if(k===9&&!R){
       ra=12+pulse*5+beat2*3;ou=8+pulse*4;el=42+pulse*6;wb=10+beat2*10;ww=beat*14;wt=22+beat2*12;fg=-.15;
     }else{
       ra=10+pulse*5+beat*2.5;ou=7+pulse*4;el=36+pulse*8;wb=12+beat*14;ww=beat2*18;wt=24+pulse*14+beat*14;sh=1+pulse*1.5;fg=-.18-pulse*.15;
     }
     return {sh:sh*gWeight,ra:ra*gWeight,ou:ou*gWeight,tw:tw*gWeight,el:el*gWeight,wb:wb*gWeight,ww:ww*gWeight,wt:wt*gWeight,fg:fg*gWeight};
   };
   const shIdle=breath*1.2+se*1.0;
   const setArm=(side,jSh,jArm,jElb,jHand,sg)=>{
     const a=autoArm(side);
     const isL=side==='L';
     const sh=damp('sh'+side,val('shoulder'+side,shIdle+(isL?idleExtra.shL:idleExtra.shR)+a.sh),.17);
     const raise=damp('ra'+side,val('armRaise'+side,2.2+(isL?idleExtra.raL:idleExtra.raR)+a.ra+sin(t*.62+(isL?1.5:0))*1.4+breath*.6),.18);
     let outRaw=val('armOut'+side,1.8+(isL?idleExtra.ouL:idleExtra.ouR)+a.ou+sin(t*.52+(isL?2.2:0))*.9);
     let twistRaw=val('armTwist'+side,a.tw+sin(t*.56+(isL?1:0))*1.5);
     const elb=damp('el'+side,val('elbow'+side,10.5+(isL?idleExtra.elL:idleExtra.elR)+a.el+breath*1.6+sin(t*.68+(isL?1.1:0))*1.4),.17);
     if(raise>38&&elb>78){
       const near=clamp((raise-38)/35)*clamp((elb-78)/35);
       const minOut=15*near,minTwist=-16*near;
       if(outRaw<minOut)outRaw=minOut;
       if(twistRaw<minTwist)twistRaw=minTwist;
     }
     const out=damp('ou'+side,outRaw,.18);
     const twist=damp('tw'+side,twistRaw,.18);
     const wb=damp('wb'+side,val('wristBend'+side,(isL?idleExtra.wbL:idleExtra.wbR)+a.wb+sin(t*.86+(isL?1.6:.2))*11+sin(t*.46+(isL?.5:2.1))*5),.11);
     const ww=damp('ww'+side,val('wristWave'+side,(isL?idleExtra.wwL:idleExtra.wwR)+a.ww+sin(t*.96+(isL?1.1:2.6))*15+sin(t*.52)*5),.10);
     const wt=damp('wt'+side,val('wristTwist'+side,(isL?idleExtra.wtL:idleExtra.wtR)+a.wt+sin(t*.64+(isL?2.0:.4))*16),.12);
     setJ(jSh,0,0,sg*sh);
     setJ(jArm,-raise,sg*twist,sg*out);
     setJ(jElb,-elb,0,0);
     setJ(jHand,-wb,sg*wt,sg*ww);
     return a.fg+(isL?idleExtra.fgL:idleExtra.fgR);
   };
   const fgL=setArm('L',8,9,10,11,1);
   const fgR=setArm('R',12,13,14,15,-1);
   // Hand finger curl (-1 open, 0 relaxed, +1 closed fist)
   const fBase=live*.06;
   h.fingers[0]=clamp(damp('fL',values.fingersL??(fBase+fgL),.08),-1,1);
   h.fingers[1]=clamp(damp('fR',values.fingersR??(fBase+fgR),.08),-1,1);
   // Smooth eye-leading gaze damped via HeadMotion springs
   const leadX=clamp((laWantYaw-la.yaw)*.16,-2.2,2.2),leadY=clamp((laWantPitch-la.pitch)*.12,-1.4,1.4);
   const lookBiasX=la.yaw*1.12+camHeadYaw*.42+leadX,lookBiasY=la.pitch*1.0+camHeadPitch*.42+leadY;
   const gazeScale=hasExplicitGaze||mirrorOn?.15:1;
   const xMax=hasExplicitGaze||mirrorOn?22:9.5,yMin=hasExplicitGaze||mirrorOn?-16:-6.5,yMax=hasExplicitGaze||mirrorOn?18:9.5;
   const xGoal=mirrorOn?clamp(mirGX,-18,18):clamp((values.gazeX||0)+camYawDeg-(yaw+tYaw*.85)+lookBiasX+live*gazeScale*this.gaze[0],-xMax,xMax);
   const yGoal=mirrorOn?clamp(-mirGY+1.2,-15,15):clamp(-(values.gazeY||0)-(pitch+tPitch*.65)*.92+camDownDeg+1.8+lookBiasY+live*gazeScale*this.gaze[1],yMin,yMax);
   const [x,y]=this.headMotion.eyes(xGoal,yGoal,dt);
   const shut=mirrorOn?[0,0]:[auto,auto];
   const wakeAvg=((s.wake[0]||0)+(s.wake[1]||0))*.5;
   for(const i of [0,1]){
     const dx=x+(i?1:-1)*1.55,dy=y+auto*2;
     pose.set([dy*RAD,dx*RAD,-dx*dy*RAD*RAD*.5],18+i*3);
     const up=Math.max(0,-dy/25),dn=Math.max(0,dy/30);
     w[X.eyes_look_down_l+i]+=dn; w[X.eyes_look_up_l+i]+=up;
     w[X.eyes_look_left_l+i]+=Math.max(0,dx/34);
     w[X.eyes_look_right_l+i]+=Math.max(0,-dx/34);
     w[X.upper_lid_raiser_l+i]+=up*1.28+wakeAvg*.9;
     w[X.eyes_closed_l+i]+=dn*.29;
     w[X.lid_tightener_l+i]+=.18*up;
   }
   let seal=0;
   if(speech) {
     seal=speech.seal;
     w[X.jaw_drop]=(.31*w[X.jaw_drop]+talk)*(1-seal*.91);
     for(const side of ['l','r']){
       w[X['lip_pucker_'+side]]+=speech.round*.67;
       w[X['lip_stretcher_'+side]]+=speech.wide*.53;
       w[X['lower_lip_depressor_'+side]]+=talk*.48;
       w[X['upper_lip_raiser_'+side]]+=talk*.14*(1-speech.round*.6);
       w[X['lip_corner_puller_'+side]]*=1-.32*speech.round;
       w[X['lip_pressor_'+side]]+=seal*.42;
       for(const q of ['t','b'])w[X['lip_funneler_'+side+q]]+=speech.round*.43;
     }
   }
   s.finish(w,shut,seal,speech?0:1);
 }
 draw(dt,values,speech,acting=false) {
   if(this.busy||!this.h)return;
   const step=Math.min(dt,.1);
   this.camera(step);
   this.update(step,values,speech,acting);
   this.engine.render(Math.min(dt,.08));
   if(dt>0&&dt<1.2){
     const sampleDt=Math.min(dt,.5);
     const instFps=1/Math.max(sampleDt,.008);
     this.fps=this.fps*.9+instFps*.1;
     if(this.quality==='auto'){
       if(this.warmupFrames>0){this.warmupFrames--;return;}
       this.frameTimes.push(sampleDt);
       this.windowElapsed+=sampleDt;
       const count=this.frameTimes.length;
       if(count>=20||(this.windowElapsed>=1.05&&count>=6)){
         const sorted=this.frameTimes.sort((a,b)=>a-b);
         const medMs=sorted[Math.floor(count*.55)]*1000;
         this.frameTimes=[];this.windowElapsed=0;
         const now=performance.now();
         let changed=false;
         if(medMs>62){
           this.fastStreak=0;
           const prevTier=this.tier,prevExtra=this.extraScale;
           if(this.tier>0)this.tier=Math.max(0,this.tier-2);
           else this.extraScale=Math.max(.75,+(this.extraScale-.1).toFixed(2));
           changed=this.tier!==prevTier||this.extraScale!==prevExtra;
           if(changed){this.oscillations++;this.upgradeCooldownUntil=now+Math.min(28000,9000+this.oscillations*4000);}
         }else if(medMs>38){
           this.fastStreak=0;
           const prevTier=this.tier,prevExtra=this.extraScale;
           if(this.tier>0)this.tier=this.tier-1;
           else this.extraScale=Math.max(.75,+(this.extraScale-.08).toFixed(2));
           changed=this.tier!==prevTier||this.extraScale!==prevExtra;
           if(changed){this.oscillations++;this.upgradeCooldownUntil=now+Math.min(28000,8000+this.oscillations*3500);}
         }else if(medMs<20.5&&now>=this.upgradeCooldownUntil){
           this.fastStreak++;
           if(this.fastStreak>=2){
             this.fastStreak=0;
             const prevTier=this.tier,prevExtra=this.extraScale;
             if(this.extraScale<1)this.extraScale=Math.min(1,+(this.extraScale+.1).toFixed(2));
             else if(this.tier<QUALITY_TIERS.length-1)this.tier=this.tier+1;
             changed=this.tier!==prevTier||this.extraScale!==prevExtra;
           }
         }else{
           this.fastStreak=0;
         }
         if(changed){
           this.applyQuality(false);
           this.warmupFrames=5;
           const info=this.getPerfInfo();
           this.onQualityChange?.(info);
           if(!this.autoNotified&&this.tier<=1){
             this.autoNotified=true;
             this.onNote?.('기기에 맞춰 그래픽 화질을 자동으로 낮춰 속도를 최적화했어요. ('+info.label+')');
           }
         }
       }
     }
   }
 }
}
