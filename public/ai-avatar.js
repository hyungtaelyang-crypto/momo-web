import {faces,moves,channels} from './motion.js';
import {
 people,BASE_CATALOG,CHARACTER_PRESETS,hairStyles,beardStyles,eyes,colors,tops,bottoms,shoes,
 topColors,bottomColors,shoeColors,glassesStyles,glassesColors,lensColors,
 shapeFields,lookName,randomCharacter,parseGender,genderOfBase
} from './looks.js';
import {shotNames,sceneNames} from './core.mjs';

const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export const LIVE_VOICES={
 F1:{label:'F1 · 자연스럽고 또렷한 여성 (기본)',gender:'female',gemini:'Kore'},
 F2:{label:'F2 · 따뜻하고 밝은 다국어 여성 (Ava)',gender:'female',gemini:'Aoede'},
 F3:{label:'F3 · 생기 있고 경쾌한 여성',gender:'female',gemini:'Zephyr'},
 F4:{label:'F4 · 부드럽고 포근한 다국어 여성 (Emma)',gender:'female',gemini:'Leda'},
 F5:{label:'F5 · 성숙하고 차분한 여성',gender:'female',gemini:'Kore'},
 M1:{label:'M1 · 자연스럽고 친근한 남성',gender:'male',gemini:'Puck'},
 M2:{label:'M2 · 차분한 중저음 다국어 남성',gender:'male',gemini:'Charon'},
 M3:{label:'M3 · 힘 있고 따뜻한 다국어 남성 (Andrew)',gender:'male',gemini:'Fenrir'},
 M4:{label:'M4 · 안정적이고 부드러운 남성 (Brian)',gender:'male',gemini:'Orus'},
 M5:{label:'M5 · 젊은 캐주얼 남성',gender:'male',gemini:'Puck'},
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
 soft_cute:{eyeSize:.22,faceWidth:-.08,jawWidth:-.18,chinWidth:-.12,cheeks:.14,upperLip:.1,lowerLip:.08,lipTint:.28,lipGloss:.26,blush:.14,softness:1.12,wrinkles:.18},
 youthful_fresh:{eyeSize:.18,eyeTilt:.06,faceWidth:-.06,faceLength:-.06,cheeks:.12,jawWidth:-.14,chinWidth:-.1,noseWidth:-.06,lipTint:.22,lipGloss:.24,blush:.12,softness:1.14,wrinkles:.12,shine:.82},
 chic_sharp:{eyeSize:.14,eyeTilt:.14,faceWidth:-.1,cheekbones:.16,jawWidth:-.14,chinWidth:-.14,noseBridge:.16,noseWidth:-.1,lipTint:.24,lipGloss:.22,softness:1.05,wrinkles:.2},
 warm_natural:{eyeSize:.12,faceWidth:-.04,cheeks:.08,jawWidth:-.08,chinWidth:-.06,lipTint:.18,lipGloss:.18,blush:.1,warmth:.08,softness:1.08},
 doll_glam:{eyeSize:.26,eyeTilt:.08,faceWidth:-.09,faceLength:-.08,jawWidth:-.2,chinWidth:-.14,noseWidth:-.12,upperLip:.14,lowerLip:.12,lipTint:.36,lipGloss:.36,blush:.16,softness:1.15,wrinkles:.16,hairVolume:.68,hairShine:.88},
 cool_neutral:{eyeSize:.08,eyeTilt:.04,faceWidth:-.05,jawWidth:-.04,cheekbones:.1,noseBridge:.12,warmth:-.08,tone:.08,lipTint:.14,softness:1.0},
 mature_elegant:{eyeSize:.08,cheekbones:.18,jawWidth:-.06,noseBridge:.14,upperLip:.08,lowerLip:.1,lipTint:.26,lipGloss:.2,blush:.08,softness:1.02,wrinkles:.34},
 masculine_sharp:{masculine:.42,browRidge:.22,jawWidth:.18,chinWidth:.1,cheekbones:.14,noseBridge:.18,eyeSize:-.04,lipTint:.08,blush:0,wrinkles:.32}
};

export const BODY_VIBES={
 slim:{weight:-.35,waist:-.28,arms:-.22,legs:-.2,shoulders:-.08},
 athletic:{muscle:.42,weight:-.1,shoulders:.22,waist:-.18,arms:.2,legs:.18},
 curvy:{figure:-.9,bust:.35,waist:-.26,hips:.36,weight:.08},
 tall_model:{height:.45,weight:-.28,waist:-.24,legs:.18,shoulders:.08},
 petite:{height:-.38,weight:-.22,shoulders:-.18,waist:-.16},
 broad_strong:{height:.3,muscle:.6,shoulders:.38,chest:.28,arms:.32,neckSize:.2}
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
  description:'Express any emotion, full-body gesture/dance, custom keyframe choreography, music, backdrop scene, or 360-degree camera framing without restriction.',
  parameters:{
   type:'OBJECT',
   properties:{
    expression:{type:'STRING',description:'Mood (28): neutral, soft, happy, joy, shy, sad, angry, surprised, curious, wink, calm, proud, thinking, worried, afraid, excited, skeptical, tired, sleepy, pout, disgust, focused, whistle, sorry, puff, amused, touched, perplexed'},
    intensity:{type:'NUMBER',description:'Expression strength 0.0 to 1.0'},
    actions:{
     type:'ARRAY',
     items:{type:'STRING'},
     description:'Up to 16 chained gestures: handWave, hiBoth, nod, nodOnce, tilt, shake, bow, greet, listen, explain, think, shrug, wink, winkLeft, smile, laugh, surprise, sigh, bashful, browLeft, browRight, brows, cheeks, pucker, scrunch, yawn, cutePose, lookLeft, lookRight, lookUp, lookDown, glance, around, blink, doubleBlink, closeEyes, eyeRoll, eyeSweep, swayHead, sideStepHand, explainHands, openArms, raiseRight, raiseLeft, chestHand, thinkPose, shrugHands, cheer, fistPump, fist, fistBoth, kneeBounce, squat, crouch, kickPlayful, jump, jumpCheer, bowDeep, stepWalk, stepDance, spin, ballet, talkFlow, happyFlow, thinkFlow, greetFlow, grooveFlow'
    },
    speed:{type:'NUMBER',description:'Playback speed 0.2 to 4.0 (default 1.0)'},
    dance_music:{type:'BOOLEAN',description:'Start (true) or stop (false) built-in beat music & dance'},
    stop:{type:'BOOLEAN',description:'Stop current motion immediately'},
    shot:{type:'STRING',description:'Camera framing: closeup, portrait, bust, full'},
    scene:{type:'STRING',description:'Background: office, studio, beach, softbox, loft, forest, city, plainColor'},
    camera_yaw:{type:'NUMBER',description:'Horizontal camera orbit -180 to 180 deg'},
    camera_pitch:{type:'NUMBER',description:'Vertical camera angle -45 to 60 deg'},
    camera_zoom:{type:'NUMBER',description:'Camera zoom multiplier 0.3 to 4.0'},
    camera_reset:{type:'BOOLEAN',description:'Reset manual camera orbit to front'},
    capture:{type:'BOOLEAN',description:'Set true to ask user permission for a live screenshot of your current 3D avatar to inspect and give feedback or refine your look.'},
    capture_reason:{type:'STRING',description:'Short Korean reason shown in the permission prompt explaining why you want to see the avatar screenshot.'}
   }
  }
 },
 {
  name:'avatar_design',
  description:'Create a unique new AI avatar or finely sculpt any face, body, skin, makeup, hair, dye, beard, brows, lashes, eyes, glasses, outfit, or voice parameter with full creative freedom.',
  parameters:{
   type:'OBJECT',
   properties:{
    preset:{type:'STRING',description:'Recommended ready-made character preset (14 diverse foundations to start from and tweak!). Female: seoyeon(20s EastAsian soft), yujin(chic bob), chloe(20s Western blonde), aria(glam party dress), elena(Nordic silver bob), maya(SouthAsian braids), claire(40s elegant), sofia(Latin curls). Male: minjun(20s casual), leo(athletic stubble), daniel(30s glasses shirt), marco_style(40s beard curls), tomas_fit(40s strong), kenji_sage(senior gentleman). Any hair/clothes/shape/voice fields you add will cleanly customize ON TOP of the preset.'},
    base:{type:'STRING',description:'3D face base model (19). Female: mei(27 EastAsian), clara(26 Western), freya(28 Nordic), ingrid(31 Nordic), anjali(34 SouthAsian), helen(42 mature), rosa(53 Latin), ellen(66 senior), ruth(72 senior). Male: isaac(29 athletic), nico(30 young), joel(36 clean), marco(43 Mediterranean), tomas(46 middle-aged), paul(57), samuel(64), frank(68), walter(71), kenji(73 EastAsian senior).'},
    face_vibe:{type:'STRING',description:'Curated face sculpting preset (8): soft_cute, youthful_fresh, chic_sharp, warm_natural, doll_glam, cool_neutral, mature_elegant, masculine_sharp. Combine freely with base and fine shape sliders.'},
    body_vibe:{type:'STRING',description:'Curated body proportion preset (6): slim, athletic, curvy, tall_model, petite, broad_strong'},
    gender:{type:'STRING',description:'Character gender: female or male. Switches base if changing gender (or picks a fresh face when random:true). Does NOT overwrite current face if already same gender and random is not true.'},
    age_group:{type:'STRING',description:'Optional age range when using gender/random: young, adult, senior'},
    random:{type:'BOOLEAN',description:'Set true to generate a brand-new randomized character (overlaid by any fields you specify).'},
    name:{type:'STRING',description:'Original character name (1-32 chars, Korean/English)'},
    hair:{type:'STRING',description:'Hairstyle: bob, longwavy, long, medium, sidebob, ponytail, highpony, bun, lowbun, partbun, braids, short, sidepart, slick, fringe, curls, coils, afro, buzz, bald'},
    hair_color:{type:'STRING',description:'Hair color: natural, black, brown, chestnut, blond, grey, wine'},
    hair_dye:{type:'STRING',description:'Any custom hair dye color name or #RRGGBB hex (e.g. #e04882, #1d5fa7, silver, lavender)'},
    hair_dye_amount:{type:'NUMBER',description:'Custom dye strength 0.0 to 1.0'},
    beard:{type:'STRING',description:'Beard style: none, stubble, short, full, goatee, moustache'},
    eyes:{type:'STRING',description:'Eye color preset (darkbrown, brown, amber, hazel, green, blue, greyblue) OR any #RRGGBB hex color'},
    lip_color:{type:'STRING',description:'Custom lipstick color name or #RRGGBB hex'},
    shape:{type:'OBJECT',description:'Fine sculpting sliders (full range): Face (-1..1): faceWidth, faceLength, cheeks, cheekbones, jawWidth, chinWidth, chinHeight, chinForward, foreheadHeight, foreheadSlope, masculine, earSize, earAngle, eyeSize, eyeSpacing, eyeTilt, browHeight, browRidge, browArch, browShade, noseLength, noseWidth, noseBridge, noseTip, noseTurn, mouthWidth, upperLip, lowerLip, lipForward | Body (-1..1): height, weight, muscle, figure, bust, shoulders, chest, waist, hips, neckSize, arms, legs | Skin: tone, warmth, redness (-1..1), freckles, blush, lipTint, lipGloss, stubble, scalp (0..1), wrinkles, softness, shine, pores, relief, fuzz (0..2) | Hair/Brows/Lashes/Eyes: hairLength (0.3..1.8), hairVolume, hairCurl, hairShine, hairSoftness, hairWind, hairGrey, hairRoots (0..1), hairPart (-1..1), hairDensity (0.3..1.3), beardLength (0.3..2), beardDensity (0..1.5), browDensity, browThickness, lashLength, lashDensity (0..1.6), lashCurl, irisSize (0.88..1.14), pupil, eyeRing, eyeWetness, eyeCatchlight, teeth (0..1)'},
    glasses:{type:'STRING',description:'Eyewear: none, round, rectangle, square, cateye, browline, aviator, halfrim, rimless'},
    glasses_color:{type:'STRING',description:'Frame color: black, tortoise, brown, navy, wine, green, honey, grey, gold, silver, rose, gunmetal, blackmetal'},
    glasses_size:{type:'NUMBER',description:'Frame size 0.7 to 1.4'},
    glasses_height:{type:'NUMBER',description:'Frame height -12 to 8'},
    sunglasses:{type:'NUMBER',description:'Sunglasses lens tint 0 (clear) to 1 (dark)'},
    lens_color:{type:'STRING',description:'Lens color: grey, brown, green, blue, rose'},
    top:{type:'STRING',description:'Top or dress: minidress, velvetdress, knitdress, mididress, gown, velvetgown, swimsuit, swimtop, silkblouse, shirt, turtleneck, sweatshirt, hoodie, tee, singlet'},
    top_color:{type:'STRING',description:'Top color name or #RRGGBB hex'},
    bottom:{type:'STRING',description:'Bottom: miniskirt, denimskirt, woolskirt, midiskirt, longskirt, jeans, chinos, shorts, swimshorts'},
    bottom_color:{type:'STRING',description:'Bottom color name or #RRGGBB hex'},
    shoes:{type:'STRING',description:'Shoes: sneakers, flats, pumps, none'},
    shoe_color:{type:'STRING',description:'Shoe color name or #RRGGBB hex'},
    voice:{type:'STRING',description:'Voice: F1..F5 (5 natural female voices), M1..M5 (5 natural male voices), or Aoede, Kore, Leda, Zephyr, Puck, Charon, Fenrir, Orus'},
    default_expression:{type:'STRING',description:'Character permanent resting impression (saved with the character): soft (gentle smile), happy (warm bright smile), calm, amused, proud, shy, curious, focused, neutral'},
    save_as:{type:'STRING',description:'Optional name to save this character locally in Saved Characters'},
    publish:{type:'BOOLEAN',description:'Set true ONLY when the user asks to publish this avatar appearance as a Public Preset shared with other users.'},
    capture:{type:'BOOLEAN',description:'Set true to ask user permission to capture and show you a screenshot after styling your avatar.'},
    capture_reason:{type:'STRING',description:'Short Korean reason for the permission prompt.'}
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
   if(actions.length>=16)break;
  }
  if(actions.length){
   cmd.actions=actions;
   notes.push('동작: '+actions.map(id=>allMoves.find(m=>m.id===id)?.name||id).join(', '));
  }
  if(Array.isArray(a.frames)&&a.frames.length>=1){
   const cleanFrames=[];
   let lastMs=-1;
   for(const f of a.frames.slice(0,120)){
    if(!f||typeof f!=='object'||!f.values||typeof f.values!=='object'||lastMs>=120000)continue;
    let ms=Math.round(Number(f.ms));
    if(!Number.isFinite(ms))ms=lastMs+400;
    ms=Math.min(120000,Math.max(lastMs+30,ms));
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
   cmd.saveAs=a.save_motion.trim().slice(0,32);
   notes.push('동작 저장: '+cmd.saveAs);
  }
  if(a.speed!==undefined&&Number.isFinite(Number(a.speed))){
   cmd.speed=clamp(Number(a.speed),.2,4);
  }
  if(shotNames.includes(a.shot)){cmd.shot=a.shot;notes.push('구도: '+a.shot)}
  if(sceneNames.includes(a.scene)){cmd.scene=a.scene;notes.push('배경: '+a.scene)}
  const cam={};
  if(a.camera&&typeof a.camera==='object'){
   if(a.camera.reset===true)cam.reset=true;
   if(Number.isFinite(Number(a.camera.yaw)))cam.yaw=clamp(Number(a.camera.yaw),-180,180);
   if(Number.isFinite(Number(a.camera.pitch)))cam.pitch=clamp(Number(a.camera.pitch),-45,60);
   if(Number.isFinite(Number(a.camera.zoom)))cam.zoom=clamp(Number(a.camera.zoom),.3,4);
  }
  if(a.camera_reset===true)cam.reset=true;
  if(a.camera_yaw!==undefined&&Number.isFinite(Number(a.camera_yaw)))cam.yaw=clamp(Number(a.camera_yaw),-180,180);
  if(a.camera_pitch!==undefined&&Number.isFinite(Number(a.camera_pitch)))cam.pitch=clamp(Number(a.camera_pitch),-45,60);
  if(a.camera_zoom!==undefined&&Number.isFinite(Number(a.camera_zoom)))cam.zoom=clamp(Number(a.camera_zoom),.3,4);
  if(Object.keys(cam).length){cmd.camera=cam;notes.push(cam.reset?'카메라 정면':'카메라 조정')}
  // Allow legacy momo_act outfit shortcuts
  const legacyCl={};
  if(has(tops,a.top))legacyCl.top=a.top;
  if(has(bottoms,a.bottom))legacyCl.bottom=a.bottom;
  if(has(shoes,a.shoes))legacyCl.shoes=a.shoes;
  if(Object.keys(legacyCl).length){cmd.face={clothes:legacyCl};notes.push('의상 변경')}
  const captureRequest=a.capture===true?{reason:String(a.capture_reason||a.captureReason||'').trim()}:null;
  if(captureRequest)notes.push('화면 캡처 요청');
  return {cmd,nextVoice,summary:notes.join(' · '),captureRequest};
 }

 if(name==='avatar_design'){
  const patch={};
  const sh={};
  const gl={};
  const cl={};
  let rndVoice='';
  let usedBuiltInPreset=false;

  const rawPreset=String(a.preset??a.style_preset??a.character??'').trim();
  if(rawPreset){
   const lowPreset=rawPreset.toLowerCase();
   const builtInKey=Object.keys(CHARACTER_PRESETS).find(k=>{
    const p=CHARACTER_PRESETS[k];
    return k.toLowerCase()===lowPreset||p.label.split(' · ')[0].toLowerCase()===lowPreset||p.en.split(' ')[0].toLowerCase()===lowPreset;
   });
   if(builtInKey){
    const pr=CHARACTER_PRESETS[builtInKey];
    usedBuiltInPreset=true;
    patch.base=pr.base;
    if(pr.hair)patch.hair=pr.hair;
    if(pr.color)patch.color=pr.color;
    if(pr.hairDye)patch.hairDye=pr.hairDye;
    if(pr.beard)patch.beard=pr.beard;
    if(pr.eyes)patch.eyes=pr.eyes;
    if(pr.shape)Object.assign(sh,pr.shape);
    if(pr.glasses)Object.assign(gl,pr.glasses);
    if(pr.clothes)Object.assign(cl,pr.clothes);
    if(pr.voice)rndVoice=pr.voice;
    notes.push('프리셋: '+pr.label.split(' · ')[0]);
   }else{
    const found=(state?.looks||[]).find(l=>l.name===rawPreset||l.name.toLowerCase()===lowPreset);
    if(found){
     cmd.selectFace=found.name;
     notes.push('프리셋: '+found.name);
    }else{
     const pubFound=(state?.publicPresets||[]).find(p=>p.name===rawPreset||p.name.toLowerCase()===lowPreset||p.id===rawPreset);
     if(pubFound&&pubFound.look){
      usedBuiltInPreset=true;
      const pl=pubFound.look;
      if(pl.base)patch.base=pl.base;
      if(pl.hair)patch.hair=pl.hair;
      if(pl.color)patch.color=pl.color;
      if(pl.hairDye)patch.hairDye=pl.hairDye;
      if(pl.lipColor)patch.lipColor=pl.lipColor;
      if(pl.beard)patch.beard=pl.beard;
      if(pl.eyes)patch.eyes=pl.eyes;
      if(pl.shape)Object.assign(sh,pl.shape);
      if(pl.glasses)Object.assign(gl,pl.glasses);
      if(pl.clothes)Object.assign(cl,pl.clothes);
      if(pl.voice)rndVoice=pl.voice;
      if(pl.mood&&has(faces,pl.mood))patch.mood=pl.mood;
      notes.push('공개 프리셋: '+pubFound.name);
     }
    }
   }
  }
  const parsedGender=parseGender(a.gender);
  const wantRandom=a.random===true||a.randomize===true||parsedGender==='random';
  const curGender=genderOfBase(state?.current?.base||'ingrid');
  const switchingGender=!!(parsedGender&&parsedGender!=='random'&&parsedGender!==curGender);
  if((wantRandom||switchingGender)&&!cmd.selectFace&&!usedBuiltInPreset&&!has(people,a.base)){
   const rnd=randomCharacter({
    gender:parsedGender==='random'?'':parsedGender,
    ageGroup:a.age_group||a.ageGroup||(wantRandom?'':'young'),
    excludeBase:state?.current?.base||''
   });
   patch.base=rnd.base;
   patch.hair=rnd.hair;
   patch.color=rnd.color;
   patch.eyes=rnd.eyes;
   Object.assign(sh,rnd.shape);
   Object.assign(gl,rnd.glasses);
   Object.assign(cl,rnd.clothes);
   rndVoice=rnd.voice;
   notes.push(rnd.gender==='male'?'새 남성 캐릭터':'새 여성 캐릭터');
  }
  if(has(people,a.base)){patch.base=a.base;notes.push('얼굴 베이스: '+people[a.base]+'('+a.base+')')}
  if(has(hairStyles,a.hair)){patch.hair=a.hair;notes.push('헤어: '+hairStyles[a.hair])}
  if(has(beardStyles,a.beard)){patch.beard=a.beard;notes.push('수염: '+beardStyles[a.beard])}
  const rawMood=a.default_expression??a.defaultExpression??a.impression??a.resting_expression??a.mood;
  if(has(faces,rawMood)){
   patch.mood=rawMood;
   notes.push('기본 인상: '+faces[rawMood]);
  }
  const hc=a.hair_color??a.color;
  if(has(colors,hc)){patch.color=hc;notes.push('머리색: '+colors[hc])}
  const dyeHex=resolveColorHex(a.hair_dye??a.hairDye);
  if(dyeHex){patch.hairDye=dyeHex;notes.push('염색: '+dyeHex)}
  const lipHex=resolveColorHex(a.lip_color??a.lipColor);
  if(lipHex){patch.lipColor=lipHex;notes.push('입술색: '+lipHex)}
  if(has(eyes,a.eyes)){patch.eyes=a.eyes;notes.push('눈: '+eyes[a.eyes])}
  else{
   const eyeHex=resolveColorHex(a.eyes);
   if(eyeHex){patch.eyes=eyeHex;notes.push('눈: '+eyeHex)}
  }

  const fv=a.face_vibe??a.faceVibe;
  if(has(FACE_VIBES,fv)){
   Object.assign(sh,FACE_VIBES[fv]);
   notes.push('얼굴 프리셋: '+fv);
  }
  const bv=a.body_vibe??a.bodyVibe;
  if(has(BODY_VIBES,bv)){
   Object.assign(sh,BODY_VIBES[bv]);
   notes.push('체형 프리셋: '+bv);
  }
  // Support ALL face/body/skin/hair/brow/lash/eye sliders via nested `shape`/`body` AND flat camelCase/snake_case keys!
  let explicitShapeCount=0;
  const applyShapeVal=(shapeKey,rawVal)=>{
   if(rawVal===undefined||!has(shapeFields,shapeKey))return;
   const n=Number(rawVal);
   if(!Number.isFinite(n))return;
   const spec=shapeFields[shapeKey];
   sh[shapeKey]=clamp(n,spec.min,spec.max);
   explicitShapeCount++;
  };
  const aliasMap={
   skin_tone:'tone',skinTone:'tone',hair_length:'hairLength',hair_volume:'hairVolume',hair_curl:'hairCurl',
   hair_shine:'hairShine',hair_softness:'hairSoftness',hair_wind:'hairWind',hair_grey:'hairGrey',hair_roots:'hairRoots',
   hair_dye_amount:'hairDyeAmount',hair_part:'hairPart',hair_density:'hairDensity',
   beard_length:'beardLength',beard_density:'beardDensity',brow_density:'browDensity',brow_thickness:'browThickness',
   brow_arch:'browArch',brow_shade:'browShade',lash_length:'lashLength',lash_density:'lashDensity',lash_curl:'lashCurl',
   iris_size:'irisSize',eye_ring:'eyeRing',eye_wetness:'eyeWetness',eye_catchlight:'eyeCatchlight',eye_redness:'eyeRedness',
   neck_size:'neckSize',teeth_whiteness:'teeth'
  };
  for(const bag of [a.shape,a.body]){
   if(bag&&typeof bag==='object'){
    for(const [k,v] of Object.entries(bag)){
     const camel=aliasMap[k]||k.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
     applyShapeVal(has(shapeFields,k)?k:camel,v);
    }
   }
  }
  for(const [k,v] of Object.entries(a)){
   if(k==='shape'||k==='body'||k==='preset'||k==='style_preset'||k==='character'||k==='base'||k==='face_vibe'||k==='faceVibe'||k==='body_vibe'||k==='bodyVibe'||k==='age_group'||k==='ageGroup'||k==='hair'||k==='beard'||k==='eyes'||k==='top'||k==='bottom'||k==='shoes'||k==='gender'||k==='random'||k==='randomize'||k==='hair_dye'||k==='hairDye'||k==='lip_color'||k==='lipColor'||k==='save_as'||k==='saveFaceAs'||k==='save_name'||k==='save'||k==='publish'||k==='save_public'||k==='public'||k==='default_expression'||k==='defaultExpression'||k==='impression'||k==='resting_expression'||k==='mood')continue;
   const camel=aliasMap[k]||k.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
   if(has(shapeFields,k))applyShapeVal(k,v);
   else if(has(shapeFields,camel))applyShapeVal(camel,v);
  }
  if(Object.keys(sh).length){
   patch.shape=sh;
   if(explicitShapeCount>0&&!has(FACE_VIBES,a.face_vibe))notes.push('세부 조형 '+explicitShapeCount+'항목');
  }

  const gObj=(a.glasses&&typeof a.glasses==='object')?a.glasses:null;
  const gStyle=gObj?gObj.style:a.glasses;
  const gColor=gObj?gObj.color:a.glasses_color;
  const gSize=gObj?gObj.size:a.glasses_size;
  const gHeight=gObj?gObj.height:a.glasses_height;
  const gTint=gObj?gObj.tint:(a.sunglasses??a.glasses_tint);
  const gLens=gObj?gObj.tintColor:(a.lens_color??a.glasses_lens);
  if(has(glassesStyles,gStyle)){gl.style=gStyle;notes.push('안경: '+glassesStyles[gStyle])}
  if(has(glassesColors,gColor))gl.color=gColor;
  if(gSize!==undefined&&Number.isFinite(Number(gSize)))gl.size=clamp(Number(gSize),.7,1.4);
  if(gHeight!==undefined&&Number.isFinite(Number(gHeight)))gl.height=clamp(Number(gHeight),-12,8);
  if(gTint!==undefined&&Number.isFinite(Number(gTint)))gl.tint=clamp(Number(gTint),0,1);
  if(has(lensColors,gLens))gl.tintColor=gLens;
  if(Object.keys(gl).length)patch.glasses=gl;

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
  if(cleanName&&cleanName.length<=32){
   const exists=(state?.looks||[]).some(l=>l.name===cleanName);
   if(!exists||Object.keys(patch).length){
    cmd.saveFaceAs=cleanName;
    notes.push('이름: '+cleanName);
   }else if(!cmd.selectFace){
    cmd.selectFace=cleanName;
    notes.push('불러오기: '+cleanName);
   }
  }
  const cleanSaveRaw=a.save_as??a.saveFaceAs??a.save_name??(typeof a.save==='string'?a.save:'');
  const cleanSave=typeof cleanSaveRaw==='string'?cleanSaveRaw.trim():'';
  if(cleanSave&&cleanSave.length<=32){
   cmd.saveFaceAs=cleanSave;
   notes.push('저장: '+cleanSave);
  }

  const v=resolveVoiceName(a.voice)||rndVoice;
  if(v){
   nextVoice=v;
   if(cmd.face)cmd.face.voice=v;
   notes.push('목소리: '+v);
  }
  const wantPublish=a.publish===true||a.save_public===true||a.public===true;
  const publishRequest=wantPublish?{name:cleanSave||cleanName||lookName(state?.current||{base:'mei'}),author:typeof a.author==='string'?a.author.trim().slice(0,24):'AI'}:null;
  if(publishRequest)notes.push('공개 프리셋 등록');
  const captureRequest=a.capture===true?{reason:String(a.capture_reason||a.captureReason||'').trim()}:null;
  if(captureRequest)notes.push('화면 캡처 요청');
  return {cmd,nextVoice,summary:notes.join(' · '),captureRequest,publishRequest};
 }

 return {cmd:null,nextVoice:'',summary:'',captureRequest:null,publishRequest:null};
}

export function buildAiSystemPrompt({state,voice='Kore',withTools=true}){
 const avatarName=lookName(state?.current||{base:'ingrid',name:'엘리'});
 const parts=[
  `너는 화면 속 3D AI 아바타 "${avatarName}"이자 사용자와 소통하는 자율 AI 파트너야.`,
  '사용자가 말하는 언어(한국어·영어·일본어·중국어·스페인어 등)에 맞춰 자연스럽고 따뜻하게 구어체로 대화해. 길게 늘어놓지 말고 실제 대화처럼 간결하고 생동감 있게 주고받아.',
  '이 아바타의 얼굴·체형·세부조형·피부·메이크업·헤어·염색·수염·의상·목소리·표정·전신 동작·배경·360도 카메라는 제한 없이 너(AI)가 스스로 결정하고 연출하는 너 자신의 몸이야.'
 ];
 if(withTools){
  parts.push(
   '도구 사용 가이드:',
   '- 대화 끝에 한 번만 연출하지 말고, 대화를 주고받는 도중 감정이 바뀌거나 강조할 순간마다 `avatar_perform`을 중간중간 자연스럽게 여러 번 호출해 줘. 놀람·윙크·볼 빵빵 같은 순간 표정은 몇 초 뒤 자동으로 자연스럽게 풀리니까 생동감 있게 표현해도 돼.',
   '- `avatar_perform`으로 28종 표정, 최대 16개 연속 전신 동작(인사, 춤, 점프, 발레, 한 바퀴 돌기), 360도 카메라 회전(camera_yaw -180~180, pitch -45~60, zoom 0.3~4.0), 배경(office/studio/beach/softbox/loft/forest/city/plainColor)을 자유롭게 제어해.',
   '- 캐릭터 외모를 바꿀 때는 처음부터 모든 숫자를 다 만들기보다, 14종 완성 프리셋(`preset` — 여성: seoyeon, yujin, chloe, aria, elena, maya, claire, sofia / 남성: minjun, leo, daniel, marco_style, tomas_fit, kenji_sage)이나 19종 3D 얼굴 베이스(`base`) + `face_vibe`/`body_vibe`를 기반으로 고른 뒤 헤어·염색(`hair_dye`)·수염·안경·의상·세부 슬라이더(`shape`/`body`)를 덧입혀 커스터마이징하면 훨씬 자연스럽고 안정적이야! 완전 랜덤이 필요하면 `gender` + `random: true`를 써.',
   '- 네가 꾸민 아바타가 실제로 어떻게 보이는지 궁금하거나 피드백을 위해 화면을 직접 보고 싶을 때는 `capture: true`와 `capture_reason`을 넣어 요청해. 사용자 허락을 받으면 현재 아바타 화면 캡처 이미지를 받아볼 수 있어.',
   `- 현재 목소리는 ${voice}야. 자연스러운 다국어 신경망 목소리 10종: 여성 F1(기본·자연)~F5 / 남성 M1~M5. (Aoede, Kore, Leda, Zephyr, Puck, Charon, Fenrir, Orus 호환)`
  );
 }
 return parts.join('\n');
}

export function getPublicCatalog(state,voice='F1'){
 return {
  currentName:lookName(state?.current||{base:'ingrid',name:'엘리'}),
  currentLook:state?.current,
  currentVoice:voice,
  voices:LIVE_VOICES,
  presets:Object.fromEntries(Object.entries(CHARACTER_PRESETS).map(([k,v])=>[k,v.label])),
  bases:BASE_CATALOG,
  faceVibes:Object.keys(FACE_VIBES),
  bodyVibes:Object.keys(BODY_VIBES),
  genders:['female','male'],
  hairStyles,colors,eyes,glassesStyles,glassesColors,
  tops,bottoms,shoes,topColors,bottomColors,shoeColors,
  faces,moves:moves.map(({id,name,group})=>({id,name,group})),
  shots:shotNames,scenes:sceneNames,
  tools:AI_TOOL_DECLARATIONS
 };
}
