import {faces,moves,channels} from './motion.js';
import {
 people,hairStyles,eyes,colors,tops,bottoms,shoes,
 topColors,bottomColors,shoeColors,glassesStyles,glassesColors,lensColors,
 shapeFields,lookName
} from './looks.js';
import {shotNames,sceneNames} from './core.mjs';

const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export const LIVE_VOICES={
 F1:{label:'F1 · 차분하고 또렷한 여성 (자연음)',gender:'female',gemini:'Kore'},
 F2:{label:'F2 · 따뜻하고 밝은 여성 (자연음)',gender:'female',gemini:'Aoede'},
 F3:{label:'F3 · 생기 있고 경쾌한 여성 (자연음)',gender:'female',gemini:'Zephyr'},
 F4:{label:'F4 · 부드럽고 나긋한 여성 (자연음)',gender:'female',gemini:'Leda'},
 F5:{label:'F5 · 성숙하고 지적인 여성 (자연음)',gender:'female',gemini:'Kore'},
 M1:{label:'M1 · 밝고 친근한 남성 (자연음)',gender:'male',gemini:'Puck'},
 M2:{label:'M2 · 차분한 저음 남성 (자연음)',gender:'male',gemini:'Charon'},
 M3:{label:'M3 · 힘 있고 당당한 남성 (자연음)',gender:'male',gemini:'Fenrir'},
 M4:{label:'M4 · 안정적이고 따뜻한 남성 (자연음)',gender:'male',gemini:'Orus'},
 M5:{label:'M5 · 젊은 캐주얼 남성 (자연음)',gender:'male',gemini:'Puck'},
 Aoede:{label:'Aoede · 따뜻하고 밝은 여성 (F2)',gender:'female',gemini:'Aoede'},
 Kore:{label:'Kore · 차분하고 또렷한 여성 (F1)',gender:'female',gemini:'Kore'},
 Leda:{label:'Leda · 부드럽고 나긋한 여성 (F4)',gender:'female',gemini:'Leda'},
 Zephyr:{label:'Zephyr · 발랄하고 경쾌한 여성 (F3)',gender:'female',gemini:'Zephyr'},
 Puck:{label:'Puck · 밝고 친근한 남성 (M1)',gender:'male',gemini:'Puck'},
 Charon:{label:'Charon · 차분한 저음 남성 (M2)',gender:'male',gemini:'Charon'},
 Fenrir:{label:'Fenrir · 힘 있고 당당한 남성 (M3)',gender:'male',gemini:'Fenrir'},
 Orus:{label:'Orus · 안정적인 남성 (M4)',gender:'male',gemini:'Orus'}
};

export const FACE_VIBES={
 soft_cute:{eyeSize:.22,faceWidth:-.08,jawWidth:-.18,chinWidth:-.12,cheeks:.14,upperLip:.1,lowerLip:.08,lipTint:.28,lipGloss:.26,blush:.14,softness:1.12,wrinkles:.22},
 chic_sharp:{eyeSize:.14,eyeTilt:.14,faceWidth:-.1,cheekbones:.16,jawWidth:-.14,chinWidth:-.14,noseBridge:.16,noseWidth:-.1,lipTint:.24,lipGloss:.22,softness:1.05,wrinkles:.2},
 warm_natural:{eyeSize:.12,faceWidth:-.04,cheeks:.08,jawWidth:-.08,chinWidth:-.06,lipTint:.18,lipGloss:.18,blush:.1,warmth:.08,softness:1.08},
 doll_glam:{eyeSize:.26,eyeTilt:.08,faceWidth:-.09,faceLength:-.08,jawWidth:-.2,chinWidth:-.14,noseWidth:-.12,upperLip:.14,lowerLip:.12,lipTint:.36,lipGloss:.36,blush:.16,softness:1.15,wrinkles:.18,hairVolume:.68,hairShine:.88},
 cool_neutral:{eyeSize:.08,eyeTilt:.04,faceWidth:-.05,jawWidth:-.04,cheekbones:.1,noseBridge:.12,warmth:-.08,tone:.08,lipTint:.14,softness:1.0},
 masculine_sharp:{masculine:.42,browRidge:.22,jawWidth:.16,chinWidth:.08,cheekbones:.14,noseBridge:.16,eyeSize:-.04,lipTint:.08,blush:0,wrinkles:.35}
};

const COLOR_ALIASES=[
 [/(black|검정|검은|블랙|흑)/i,'#1b1b1d'],
 [/(white|화이트|하양|하얀|흰)/i,'#f1f1ee'],
 [/(ivory|cream|아이보리|크림|오프화이트)/i,'#f5ebd6'],
 [/(charcoal|차콜|진회색)/i,'#3a3c3f'],
 [/(gray|grey|그레이|회색)/i,'#8d9092'],
 [/(navy|네이비|남색|인디고)/i,'#28324a'],
 [/(sky|dusty|하늘|연파랑|라이트)/i,'#7d92a8'],
 [/(blue|sapphire|파랑|파란|블루)/i,'#1d5fa7'],
 [/(lavender|라벤더|연보라)/i,'#9aa8e8'],
 [/(purple|violet|퍼플|보라)/i,'#8e3b8e'],
 [/(burgundy|wine|버건디|와인|자주)/i,'#5e2430'],
 [/(crimson|red|레드|빨강|빨간|로즈레드)/i,'#c92a48'],
 [/(blush|연핑크|연분홍|살구)/i,'#d3a9a0'],
 [/(pink|rose|핑크|분홍|로즈)/i,'#e04882'],
 [/(coral|orange|코랄|오렌지|주황)/i,'#e97451'],
 [/(gold|yellow|mustard|골드|금색|노랑|노란|머스타드)/i,'#d4a017'],
 [/(emerald|teal|에메랄드|청록)/i,'#0f766e'],
 [/(olive|khaki|올리브|카키)/i,'#7b846a'],
 [/(green|forest|그린|초록|녹색)/i,'#2f4a3a'],
 [/(beige|sand|tan|베이지|샌드|카멜)/i,'#c3ae8d'],
 [/(brown|rust|브라운|갈색|밤색)/i,'#a4583a']
];

export function resolveColorHex(val,palette){
 if(typeof val!=='string')return '';
 const s=val.trim();
 if(!s)return '';
 if(/^#[0-9a-fA-F]{6}$/.test(s))return s.toLowerCase();
 if(/^#[0-9a-fA-F]{3}$/.test(s)){
  return ('#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3]).toLowerCase();
 }
 if(palette){
  for(const [hex,label] of Object.entries(palette)){
   if(label.toLowerCase().includes(s.toLowerCase()))return hex;
  }
 }
 for(const [re,hex] of COLOR_ALIASES){
  if(re.test(s))return hex;
 }
 return '';
}

export function resolveVoiceName(val){
 if(typeof val!=='string')return '';
 const raw=val.trim();
 const low=raw.toLowerCase();
 if(!low)return '';
 const fm=raw.match(/^([fm])\s*([1-5])$/i);
 if(fm)return fm[1].toUpperCase()+fm[2];
 for(const k of Object.keys(LIVE_VOICES)){
  if(k.toLowerCase()===low)return k;
 }
 if(/여성\s*1|여자\s*1|차분.*여|또렷|지적|kore/i.test(low))return 'F1';
 if(/여성\s*2|여자\s*2|따뜻|밝은\s*여|여성\s*기본|aoede/i.test(low))return 'F2';
 if(/여성\s*3|여자\s*3|발랄|경쾌|귀여|상큼|생기|zephyr/i.test(low))return 'F3';
 if(/여성\s*4|여자\s*4|부드러|나긋|포근|leda/i.test(low))return 'F4';
 if(/여성\s*5|여자\s*5|성숙|고급/i.test(low))return 'F5';
 if(/남성\s*1|남자\s*1|밝은\s*남|친근.*남|소년|청년|puck/i.test(low))return 'M1';
 if(/남성\s*2|남자\s*2|저음|중저음|차분.*남|charon/i.test(low))return 'M2';
 if(/남성\s*3|남자\s*3|힘.*남|강한|당당|씩씩|fenrir/i.test(low))return 'M3';
 if(/남성\s*4|남자\s*4|안정.*남|따뜻.*남|orus/i.test(low))return 'M4';
 if(/남성\s*5|남자\s*5|젊은\s*남|캐주얼/i.test(low))return 'M5';
 if(/남성|남자/i.test(low))return 'M1';
 if(/여성|여자/i.test(low))return 'F2';
 return '';
}

export const AI_TOOL_DECLARATIONS=[
 {
  name:'avatar_perform',
  description:'Express emotion, full-body gesture/dance, backdrop scene, or camera framing while talking.',
  parameters:{
   type:'OBJECT',
   properties:{
    expression:{type:'STRING',description:'Mood: soft, happy, joy, curious, surprised, shy, thinking, calm, amused, touched, excited, sad, worried, proud, neutral'},
    intensity:{type:'NUMBER',description:'Expression strength 0.0 to 1.0 (default 0.75)'},
    actions:{
     type:'ARRAY',
     items:{type:'STRING'},
     description:'Up to 3 gestures: handWave, hiBoth, nod, nodOnce, tilt, shake, greet, greetFlow, talkFlow, explainHands, openArms, chestHand, thinkPose, shrugHands, happyFlow, grooveFlow, cheer, fist, fistBoth, cutePose, wink, smile, laugh, bowDeep, spin, jump, jumpCheer, ballet, crouch, squat, stepWalk, stepDance, kneeBounce, kickPlayful'
    },
    shot:{type:'STRING',description:'Camera framing: closeup, portrait, bust, full'},
    scene:{type:'STRING',description:'Background: office, studio, beach, softbox, loft, forest, city, plainColor'},
    camera_reset:{type:'BOOLEAN',description:'Reset manual camera orbit to front'}
   }
  }
 },
 {
  name:'avatar_design',
  description:'Create or customize the AI avatar itself: identity/name, face base, facial style, hair, eyes, glasses, outfit and colors, or voice.',
  parameters:{
   type:'OBJECT',
   properties:{
    name:{type:'STRING',description:'Character name chosen by the AI (1-20 chars, Korean/English)'},
    preset:{type:'STRING',description:'Load a saved look by exact name (e.g. 엘리, 지아, 루미, 하린, 하린 로즈)'},
    base:{type:'STRING',description:'Base human template. Female: mei, clara, freya, anjali, rosa, ingrid, helen, ellen, ruth. Male: nico, isaac, tomas, joel, marco, samuel, paul, kenji, walter, frank'},
    face_vibe:{type:'STRING',description:'High-level facial preset: soft_cute, chic_sharp, warm_natural, doll_glam, cool_neutral, masculine_sharp'},
    hair:{type:'STRING',description:'Hairstyle: bob, longwavy, long, medium, sidebob, ponytail, highpony, bun, lowbun, partbun, braids, short, sidepart, slick, fringe, curls, coils, afro, buzz, bald'},
    hair_color:{type:'STRING',description:'Hair color: natural, black, brown, chestnut, blond, grey, wine'},
    eyes:{type:'STRING',description:'Eye color: darkbrown, brown, amber, hazel, green, blue, greyblue'},
    eye_size:{type:'NUMBER',description:'Fine-tune eye size (-0.5 to 0.5)'},
    jaw_width:{type:'NUMBER',description:'Fine-tune jaw width (-0.5 to 0.5, negative is slimmer)'},
    lip_tint:{type:'NUMBER',description:'Lip color tint (0.0 to 0.8)'},
    skin_tone:{type:'NUMBER',description:'Skin brightness (-0.5 to 0.5)'},
    hair_length:{type:'NUMBER',description:'Hair length (0.5 to 1.4)'},
    glasses:{type:'STRING',description:'Eyewear: none, round, rectangle, square, cateye, browline, aviator, halfrim, rimless'},
    glasses_color:{type:'STRING',description:'Frame color: black, tortoise, brown, navy, wine, green, honey, grey, gold, silver, rose, gunmetal, blackmetal'},
    sunglasses:{type:'NUMBER',description:'Sunglasses lens tint 0 (clear) to 1 (dark)'},
    top:{type:'STRING',description:'Top or dress: minidress, velvetdress, knitdress, mididress, gown, velvetgown, swimsuit, swimtop, silkblouse, shirt, turtleneck, sweatshirt, hoodie, tee, singlet'},
    top_color:{type:'STRING',description:'Top color name or #RRGGBB hex (e.g. black, ivory, rose, navy, emerald, #c92a48)'},
    bottom:{type:'STRING',description:'Bottom: miniskirt, denimskirt, woolskirt, midiskirt, longskirt, jeans, chinos, shorts, swimshorts'},
    bottom_color:{type:'STRING',description:'Bottom color name or #RRGGBB hex'},
    shoes:{type:'STRING',description:'Shoes: sneakers, flats, pumps, none'},
    shoe_color:{type:'STRING',description:'Shoe color name or #RRGGBB hex'},
    voice:{type:'STRING',description:'AI voice preset: F1..F5 (5 distinct natural female voices), M1..M5 (5 distinct natural male voices), or Aoede, Kore, Leda, Zephyr, Puck, Charon, Fenrir, Orus'},
    save_as:{type:'STRING',description:'Optional name to save this newly created look'}
   }
  }
 }
];

export function translateToolCall(name,args,state){
 const a=args&&typeof args==='object'?args:{};
 const cmd={speak:false};
 const notes=[];
 let nextVoice='';

 if(name==='avatar_perform'||name==='momo_act'){
  if(a.stop===true){cmd.stop=true;notes.push('동작 정지')}
  if(has(faces,a.expression)){
   cmd.expression=a.expression;
   cmd.intensity=Number.isFinite(Number(a.intensity))?clamp(Number(a.intensity),0,1):.78;
   notes.push('표정: '+faces[a.expression]);
  }else if(a.intensity!==undefined&&Number.isFinite(Number(a.intensity))){
   cmd.intensity=clamp(Number(a.intensity),0,1);
  }
  const rawActions=Array.isArray(a.actions)?a.actions:(typeof a.action==='string'&&a.action?[a.action]:[]);
  const allMoves=[...moves,...(state?.customs||[])];
  const actions=[];
  for(const rawId of rawActions){
   if(typeof rawId!=='string')continue;
   const t=rawId.trim();
   const found=allMoves.find(m=>m.id===t||m.name===t||m.id.toLowerCase()===t.toLowerCase());
   if(found)actions.push(found.id);
   if(actions.length>=8)break;
  }
  if(actions.length){
   cmd.actions=actions;
   notes.push('동작: '+actions.map(id=>allMoves.find(m=>m.id===id)?.name||id).join(', '));
  }
  if(Array.isArray(a.frames)&&a.frames.length>=1){
   const cleanFrames=[];
   let lastMs=-1;
   for(const f of a.frames.slice(0,36)){
    if(!f||typeof f!=='object'||!f.values||typeof f.values!=='object'||lastMs>=30000)continue;
    let ms=Math.round(Number(f.ms));
    if(!Number.isFinite(ms))ms=lastMs+400;
    ms=Math.min(30000,Math.max(lastMs+50,ms));
    const vals={};
    for(const [ck,cv] of Object.entries(f.values)){
     if(!has(channels,ck))continue;
     const num=Number(cv);
     if(!Number.isFinite(num))continue;
     vals[ck]=clamp(num,channels[ck].min,channels[ck].max);
    }
    if(Object.keys(vals).length){
     cleanFrames.push({ms,values:vals});
     lastMs=ms;
    }
   }
   if(cleanFrames.length){
    cmd.frames=cleanFrames;
    notes.push('커스텀 동작('+cleanFrames.length+'단계)');
   }
  }
  if(typeof a.save_motion==='string'&&a.save_motion.trim()&&cmd.frames){
   cmd.saveAs=a.save_motion.trim().slice(0,23);
   notes.push('동작 저장: '+cmd.saveAs);
  }
  if(a.speed!==undefined&&Number.isFinite(Number(a.speed))){
   cmd.speed=clamp(Number(a.speed),.4,2);
  }
  if(shotNames.includes(a.shot)){cmd.shot=a.shot;notes.push('구도: '+a.shot)}
  if(sceneNames.includes(a.scene)){cmd.scene=a.scene;notes.push('배경: '+a.scene)}
  const cam={};
  if(a.camera&&typeof a.camera==='object'){
   if(a.camera.reset===true)cam.reset=true;
   if(Number.isFinite(Number(a.camera.yaw)))cam.yaw=clamp(Number(a.camera.yaw),-85,85);
   if(Number.isFinite(Number(a.camera.pitch)))cam.pitch=clamp(Number(a.camera.pitch),-22,36);
   if(Number.isFinite(Number(a.camera.zoom)))cam.zoom=clamp(Number(a.camera.zoom),.45,2.6);
  }
  if(a.camera_reset===true)cam.reset=true;
  if(a.camera_yaw!==undefined&&Number.isFinite(Number(a.camera_yaw)))cam.yaw=clamp(Number(a.camera_yaw),-85,85);
  if(a.camera_pitch!==undefined&&Number.isFinite(Number(a.camera_pitch)))cam.pitch=clamp(Number(a.camera_pitch),-22,36);
  if(a.camera_zoom!==undefined&&Number.isFinite(Number(a.camera_zoom)))cam.zoom=clamp(Number(a.camera_zoom),.45,2.6);
  if(Object.keys(cam).length){cmd.camera=cam;notes.push(cam.reset?'카메라 정면':'카메라 조정')}
  // Allow legacy momo_act outfit shortcuts
  const legacyCl={};
  if(has(tops,a.top))legacyCl.top=a.top;
  if(has(bottoms,a.bottom))legacyCl.bottom=a.bottom;
  if(has(shoes,a.shoes))legacyCl.shoes=a.shoes;
  if(Object.keys(legacyCl).length){cmd.face={clothes:legacyCl};notes.push('의상 변경')}
  return {cmd,nextVoice,summary:notes.join(' · ')};
 }

 if(name==='avatar_design'){
  if(typeof a.preset==='string'&&a.preset.trim()){
   const found=(state?.looks||[]).find(l=>l.name===a.preset.trim());
   if(found){
    cmd.selectFace=found.name;
    notes.push('프리셋: '+found.name);
   }
  }
  const patch={};
  if(has(people,a.base)){patch.base=a.base;notes.push('얼굴: '+people[a.base])}
  if(has(hairStyles,a.hair)){patch.hair=a.hair;notes.push('헤어: '+hairStyles[a.hair])}
  const hc=a.hair_color??a.color;
  if(has(colors,hc)){patch.color=hc;notes.push('머리색: '+colors[hc])}
  if(has(eyes,a.eyes)){patch.eyes=a.eyes;notes.push('눈: '+eyes[a.eyes])}

  const sh={};
  if(has(FACE_VIBES,a.face_vibe)){
   Object.assign(sh,FACE_VIBES[a.face_vibe]);
   notes.push('스타일: '+a.face_vibe);
  }
  // Support ALL 44 shapeFields via nested `shape: {...}` AND flat camelCase/snake_case keys!
  const applyShapeVal=(shapeKey,rawVal)=>{
   if(rawVal===undefined||!has(shapeFields,shapeKey))return;
   const n=Number(rawVal);
   if(!Number.isFinite(n))return;
   const spec=shapeFields[shapeKey];
   sh[shapeKey]=clamp(n,spec.min,spec.max);
  };
  const aliasMap={skin_tone:'tone',skinTone:'tone',hair_length:'hairLength',hair_volume:'hairVolume',hair_curl:'hairCurl',hair_shine:'hairShine',hair_softness:'hairSoftness',hair_wind:'hairWind'};
  if(a.shape&&typeof a.shape==='object'){
   for(const [k,v] of Object.entries(a.shape)){
    const camel=aliasMap[k]||k.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
    applyShapeVal(has(shapeFields,k)?k:camel,v);
   }
  }
  for(const [k,v] of Object.entries(a)){
   if(k==='shape'||k==='base'||k==='hair'||k==='eyes'||k==='top'||k==='bottom'||k==='shoes')continue;
   const camel=aliasMap[k]||k.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
   if(has(shapeFields,k))applyShapeVal(k,v);
   else if(has(shapeFields,camel))applyShapeVal(camel,v);
  }
  if(Object.keys(sh).length){
   patch.shape=sh;
   if(!has(FACE_VIBES,a.face_vibe))notes.push('세부 외모 '+Object.keys(sh).length+'항목');
  }

  const gl={};
  const gObj=(a.glasses&&typeof a.glasses==='object')?a.glasses:null;
  const gStyle=gObj?gObj.style:a.glasses;
  const gColor=gObj?gObj.color:a.glasses_color;
  const gSize=gObj?gObj.size:a.glasses_size;
  const gHeight=gObj?gObj.height:a.glasses_height;
  const gTint=gObj?gObj.tint:(a.sunglasses??a.glasses_tint);
  const gLens=gObj?gObj.tintColor:(a.lens_color??a.glasses_lens);
  if(has(glassesStyles,gStyle)){gl.style=gStyle;notes.push('안경: '+glassesStyles[gStyle])}
  if(has(glassesColors,gColor))gl.color=gColor;
  if(gSize!==undefined&&Number.isFinite(Number(gSize)))gl.size=clamp(Number(gSize),.88,1.14);
  if(gHeight!==undefined&&Number.isFinite(Number(gHeight)))gl.height=clamp(Number(gHeight),-8,3);
  if(gTint!==undefined&&Number.isFinite(Number(gTint)))gl.tint=clamp(Number(gTint),0,1);
  if(has(lensColors,gLens))gl.tintColor=gLens;
  if(Object.keys(gl).length)patch.glasses=gl;

  const cl={};
  const cObj=(a.clothes&&typeof a.clothes==='object')?a.clothes:null;
  const topVal=cObj?cObj.top:a.top;
  const topCol=cObj?cObj.topColor:(a.top_color??a.topColor);
  const botVal=cObj?cObj.bottom:a.bottom;
  const botCol=cObj?cObj.bottomColor:(a.bottom_color??a.bottomColor);
  const shoeVal=cObj?cObj.shoes:a.shoes;
  const shoeCol=cObj?cObj.shoeColor:(a.shoe_color??a.shoeColor);
  if(has(tops,topVal)){cl.top=topVal;notes.push('상의: '+tops[topVal])}
  const tc=resolveColorHex(topCol,topColors);
  if(tc)cl.topColor=tc;
  if(has(bottoms,botVal)){cl.bottom=botVal;notes.push('하의: '+bottoms[botVal])}
  const bc=resolveColorHex(botCol,bottomColors);
  if(bc)cl.bottomColor=bc;
  if(has(shoes,shoeVal)){cl.shoes=shoeVal;notes.push('신발: '+shoes[shoeVal])}
  const sc=resolveColorHex(shoeCol,shoeColors);
  if(sc)cl.shoeColor=sc;
  if(Object.keys(cl).length)patch.clothes=cl;

  if(Object.keys(patch).length)cmd.face=patch;

  const cleanName=typeof a.name==='string'?a.name.trim():'';
  if(cleanName&&/^[가-힣a-zA-Z0-9][가-힣a-zA-Z0-9 _-]{0,22}$/.test(cleanName)&&!Object.values(people).includes(cleanName)){
   const exists=(state?.looks||[]).some(l=>l.name===cleanName);
   if(!exists||Object.keys(patch).length){
    cmd.saveFaceAs=cleanName;
    notes.push('이름: '+cleanName);
   }else if(!cmd.selectFace){
    cmd.selectFace=cleanName;
    notes.push('프리셋: '+cleanName);
   }
  }
  const cleanSave=typeof a.save_as==='string'?a.save_as.trim():'';
  if(cleanSave&&/^[가-힣a-zA-Z0-9][가-힣a-zA-Z0-9 _-]{0,22}$/.test(cleanSave)&&!Object.values(people).includes(cleanSave)){
   cmd.saveFaceAs=cleanSave;
   notes.push('저장: '+cleanSave);
  }

  const v=resolveVoiceName(a.voice);
  if(v){
   nextVoice=v;
   notes.push('목소리: '+v);
  }
  return {cmd,nextVoice,summary:notes.join(' · ')};
 }

 return {cmd:null,nextVoice:'',summary:''};
}

export function buildAiSystemPrompt({state,voice='Aoede',withTools=true}){
 const avatarName=lookName(state?.current||{base:'ingrid',name:'엘리'});
 const savedNames=(state?.looks||[]).map(l=>l.name).filter(Boolean).join(', ');
 const parts=[
  `너는 화면 속 3D AI 아바타 "${avatarName}"이자 사용자와 소통하는 자율 AI 파트너야.`,
  '사용자와 자연스럽고 따뜻하게 한국어로 대화해. 길게 늘어놓지 말고 실제 대화처럼 간결하고 생동감 있게 주고받아.',
  '이 아바타의 얼굴·머리·의상·목소리·표정·동작·배경은 사용자가 수동으로 조작하는 게 아니라, 너(AI)가 스스로 결정하고 연출하는 너 자신의 몸이야.'
 ];
 if(withTools){
  parts.push(
   '도구 사용 가이드:',
   '- 대화 중 표정, 손짓, 전신 동작(인사, 춤, 점프, 발레, 한 바퀴 돌기), 카메라 구도(closeup/portrait/bust/full), 배경(office/studio/beach/softbox/loft/forest/city)은 `avatar_perform`으로 자연스럽게 연출해.',
   '- 사용자가 "네 얼굴 만들어 봐", "외모 바꿔 봐", "목소리 바꿔 봐", "다른 옷 입어 봐"처럼 요청하거나 네가 새 캐릭터로 변신하고 싶을 때는 `avatar_design` 도구로 기본 인물(base), 얼굴 분위기(face_vibe), 헤어(hair/hair_color), 눈(eyes), 안경(glasses), 의상·색상(top/bottom/shoes), 이름(name), 목소리(voice)를 자유롭게 직접 선택해.',
   `- 현재 목소리는 ${voice}야. 자연스러운 한국어 목소리 10종: 여성(F1 차분·또렷, F2 따뜻·밝음, F3 생기·경쾌, F4 부드러움, F5 성숙·지적) / 남성(M1 밝고 친근, M2 차분한 저음, M3 힘·당당, M4 안정·따뜻, M5 젊은 캐주얼). (Aoede, Kore, Leda, Zephyr, Puck, Charon, Fenrir, Orus도 호환됨)`
  );
  if(savedNames)parts.push(`- 저장된 프리셋 얼굴: ${savedNames}`);
 }
 return parts.join('\n');
}

export function getPublicCatalog(state,voice='Aoede'){
 return {
  currentName:lookName(state?.current||{base:'ingrid',name:'엘리'}),
  currentLook:state?.current,
  currentVoice:voice,
  voices:LIVE_VOICES,
  faceVibes:Object.keys(FACE_VIBES),
  people,hairStyles,colors,eyes,glassesStyles,glassesColors,
  tops,bottoms,shoes,topColors,bottomColors,shoeColors,
  faces,moves:moves.map(({id,name,group})=>({id,name,group})),
  shots:shotNames,scenes:sceneNames,
  savedLooks:(state?.looks||[]).map(l=>l.name),
  tools:AI_TOOL_DECLARATIONS
 };
}
