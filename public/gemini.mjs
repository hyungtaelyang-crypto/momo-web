import {InputError,shotNames,sceneNames} from './core.mjs';
import {faces,moves} from './motion.js';
import {
 people,hairStyles,eyes,colors,tops,bottoms,shoes,
 topColors,bottomColors,shoeColors,glassesStyles,glassesColors,
 shapeFields,lookName
} from './looks.js';
import {FACE_VIBES,LIVE_VOICES,resolveColorHex,resolveVoiceName} from './ai-avatar.js';

const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const discoveredCache=new Map();
const workingModelCache=new Map();

const EXCLUDE_RE=/(embedding|imagen|veo|tts|audio|robotics|computer-use|deep-research|aqa|image-gen|image-preview|image$|vision|live|bisociative|gemma|learnlm)/i;

function scoreModel(id){
 const low=id.toLowerCase();
 if(!low.startsWith('gemini-'))return -1000;
 if(EXCLUDE_RE.test(low))return -1000;
 let s=0;
 if(low==='gemini-flash-lite-latest')s+=435;
 if(low==='gemini-flash-latest')s+=410;
 const m=low.match(/^gemini-(\d+)(?:\.(\d+))?/);
 if(m){
  const maj=Number(m[1])||0,min=Number(m[2])||0;
  s+=maj*100+min*10;
 }
 if(low.includes('flash-lite'))s+=68;
 else if(low.includes('flash'))s+=58;
 else if(low.includes('pro'))s+=20;
 if(low.includes('preview')||low.includes('exp'))s-=12;
 if(/-\d{3}$/.test(low)||/-\d{2}-\d{4}$/.test(low))s-=8;
 return s;
}

async function discoverModels(cleanKey,request){
 if(discoveredCache.has(cleanKey))return discoveredCache.get(cleanKey);
 const seeds=[
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite'
 ];
 const ctrl=typeof AbortController!=='undefined'?new AbortController():null;
 const timer=ctrl?setTimeout(()=>ctrl.abort(),7500):0;
 try{
  const r=await request('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key='+encodeURIComponent(cleanKey),{
   method:'GET',
   ...(ctrl?{signal:ctrl.signal}:{})
  });
  if(r.ok){
   const data=await r.json();
   const live=(data.models||[])
    .filter(m=>Array.isArray(m.supportedGenerationMethods)&&m.supportedGenerationMethods.includes('generateContent'))
    .map(m=>String(m.name||'').replace(/^models\//,''))
    .filter(id=>scoreModel(id)>0)
    .sort((a,b)=>scoreModel(b)-scoreModel(a));
   const merged=[...new Set([...live,...seeds])];
   if(live.length)discoveredCache.set(cleanKey,merged);
   return merged;
  }
 }catch{}finally{if(timer)clearTimeout(timer)}
 return seeds;
}

export async function gemini({message,history=[],key,model='auto',state},request=fetch){
 const cleanKey=String(key||'').trim();
 if(!cleanKey)throw new InputError('먼저 상단에서 Gemini API 키(AIza…)를 입력해 주세요.');
 if(!Array.isArray(history)||history.some(t=>!['user','assistant'].includes(t?.role)||typeof t.content!=='string'))throw new InputError('대화 기록을 확인해 주세요.');

 const actionMap=Object.fromEntries([...moves,...(state.customs||[])].map(m=>[m.id,m.name]));
 const actionIds=Object.keys(actionMap);

 const systemText=[
  '너는 화면 속 3D AI 아바타 '+lookName(state.current)+'이자 사용자의 자율 AI 파트너야. 따뜻하고 자연스러운 한국어 구어체 대사만 JSON의 text에 담아. 지문, 이모지, 마크다운은 생략해.',
  '아바타의 얼굴·머리·눈·안경·의상·색상·이름·목소리·표정·전신 동작·배경·카메라는 네가 스스로 결정하고 연출해. 사용자가 얼굴이나 외모를 바꿔 달라고 하면 반드시 현재 base와 다른 base와 어울리는 faceVibe·hair·color·eyes를 직접 골라 적용해.',
  '기본 분위기는 부드러운 미소(soft 또는 happy, intensity 0.65~0.85). actions에는 talkFlow, explainHands, handWave, nod, tilt, greetFlow, thinkFlow, chestHand, openArms, bowDeep, spin, jump, jumpCheer, ballet, stepWalk, stepDance, cutePose 등 0~3개를 자연스럽게 골라.',
  '반드시 JSON 객체만 출력해. 사용하지 않는 문자열 필드는 빈 문자열, 배열은 빈 배열로 둬.',
  JSON.stringify({
   faces:Object.keys(faces),
   actions:actionMap,
   shots:shotNames,
   scenes:sceneNames,
   people,hairStyles,colors,eyes,
   faceVibes:Object.keys(FACE_VIBES),
   glassesStyles,glassesColors,
   tops,bottoms,shoes,
   voices:Object.keys(LIVE_VOICES),
   savedLooks:(state.looks||[]).map(l=>l.name),
   current:state.current
  })
 ].join('\n');

 const responseSchema={
  type:'OBJECT',
  properties:{
   text:{type:'STRING'},
   expression:{type:'STRING'},
   intensity:{type:'NUMBER'},
   shot:{type:'STRING'},
   scene:{type:'STRING'},
   actions:{type:'ARRAY',items:{type:'STRING'}},
   preset:{type:'STRING'},
   base:{type:'STRING'},
   faceVibe:{type:'STRING'},
   hair:{type:'STRING'},
   color:{type:'STRING'},
   eyes:{type:'STRING'},
   glasses:{type:'STRING'},
   glassesColor:{type:'STRING'},
   sunglasses:{type:'NUMBER'},
   top:{type:'STRING'},
   topColor:{type:'STRING'},
   bottom:{type:'STRING'},
   bottomColor:{type:'STRING'},
   shoes:{type:'STRING'},
   shoeColor:{type:'STRING'},
   name:{type:'STRING'},
   voice:{type:'STRING'},
   saveFaceAs:{type:'STRING'}
  },
  required:['text','expression','intensity','actions']
 };

 const contents=[
  ...history.slice(-14).map(t=>({role:t.role==='assistant'?'model':'user',parts:[{text:t.content.slice(0,1500)}]})),
  {role:'user',parts:[{text:message}]}
 ];

 const callModel=async(m,useSchema=true)=>{
  const genCfg={temperature:.75,maxOutputTokens:2048,responseMimeType:'application/json'};
  if(useSchema)genCfg.responseSchema=responseSchema;
  const payload={
   systemInstruction:{parts:[{text:systemText}]},
   contents,
   generationConfig:genCfg
  };
  const url='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(m)+':generateContent?key='+encodeURIComponent(cleanKey);
  const ctrl=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=ctrl?setTimeout(()=>ctrl.abort(),12000):0;
  try{
   return await request(url,{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(payload),
    ...(ctrl?{signal:ctrl.signal}:{})
   });
  }finally{if(timer)clearTimeout(timer)}
 };

 const list=await discoverModels(cleanKey,request);
 const cached=workingModelCache.get(cleanKey);
 const explicit=model&&model!=='auto'?[model]:[];
 const candidates=[...new Set([...explicit,...(cached?[cached]:[]),...list])].slice(0,10);

 let r=null,lastDetail='',usedModel='',netErrs=0;
 for(const m of candidates){
  usedModel=m;
  try{
   r=await callModel(m,true);
  }catch(e){
   netErrs++;
   lastDetail=e?.name==='AbortError'?'응답 시간 초과(12초)':String(e?.message||'네트워크 오류');
   if(workingModelCache.get(cleanKey)===m)workingModelCache.delete(cleanKey);
   if(netErrs>=3)break;
   continue;
  }
  if(r.ok)break;
  let detail='';
  try{const err=await r.json();detail=err?.error?.message||''}catch{}
  lastDetail=detail;
  if(r.status===401||/api[_ ]?key/i.test(detail))break;
  if(r.status===400&&/schema|response_schema/i.test(detail)){
   try{
    r=await callModel(m,false);
    if(r.ok)break;
    try{const err2=await r.json();lastDetail=err2?.error?.message||lastDetail}catch{}
   }catch{}
  }
  if(r.status===404||r.status===429||r.status===403||r.status>=500||/no longer available|not found|not supported|deprecated|quota|permission|high demand|overloaded|unavailable/i.test(lastDetail)){
   if(workingModelCache.get(cleanKey)===m)workingModelCache.delete(cleanKey);
   continue;
  }
  break;
 }

 if(!r||!r.ok){
  const status=r?.status||0;
  if(status===0)throw new InputError('Gemini 서버 응답 지연 ('+usedModel+': '+lastDetail+'). 인터넷을 확인해 주세요.');
  if(status===401||/api[_ ]?key/i.test(lastDetail)){
   throw new InputError('Gemini API 키가 올바르지 않아요. "AIza..." 키를 확인해 주세요.');
  }
  if(status===429)throw new InputError('무료 사용량 한도에 도달했어요. 잠시 후 다시 시도해 주세요.');
  throw new InputError('Gemini 오류 ('+status+', '+usedModel+')'+(lastDetail?': '+lastDetail.slice(0,140):''));
 }

 workingModelCache.set(cleanKey,usedModel);
 const data=await r.json();
 const rawText=data?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'';
 if(!rawText)throw new InputError('Gemini 응답이 비어 있어요. 다시 말씀해 주세요.');

 let x;
 try{
  const cleaned=rawText.replace(/^```json\s*/i,'').replace(/```$/,'').trim();
  x=JSON.parse(cleaned);
 }catch{
  return {cmd:{text:rawText.slice(0,1100),expression:'soft',intensity:.75,actions:['talkFlow']},nextVoice:''};
 }

 const cmd={
  text:typeof x.text==='string'?x.text.slice(0,1200):'',
  actions:Array.isArray(x.actions)?x.actions.filter(id=>actionIds.includes(id)).slice(0,4):[],
  speak:false
 };
 if(has(faces,x.expression)){
  cmd.expression=x.expression;
  cmd.intensity=Number.isFinite(Number(x.intensity))?clamp(Number(x.intensity),0,1):.75;
 }
 if(shotNames.includes(x.shot))cmd.shot=x.shot;
 if(sceneNames.includes(x.scene))cmd.scene=x.scene;
 if(typeof x.preset==='string'&&(state.looks||[]).some(l=>l.name===x.preset.trim()))cmd.selectFace=x.preset.trim();

 const patch={};
 if(has(people,x.base))patch.base=x.base;
 if(has(colors,x.color))patch.color=x.color;
 if(has(hairStyles,x.hair))patch.hair=x.hair;
 if(has(eyes,x.eyes))patch.eyes=x.eyes;
 if(has(FACE_VIBES,x.faceVibe))patch.shape={...FACE_VIBES[x.faceVibe]};

 const gl={};
 if(has(glassesStyles,x.glasses))gl.style=x.glasses;
 if(has(glassesColors,x.glassesColor))gl.color=x.glassesColor;
 if(x.sunglasses!==undefined&&Number.isFinite(Number(x.sunglasses))&&Number(x.sunglasses)>0)gl.tint=clamp(Number(x.sunglasses),0,1);
 if(Object.keys(gl).length)patch.glasses=gl;

 const cl={};
 if(has(tops,x.top))cl.top=x.top;
 const tc=resolveColorHex(x.topColor,topColors);if(tc)cl.topColor=tc;
 if(has(bottoms,x.bottom))cl.bottom=x.bottom;
 const bc=resolveColorHex(x.bottomColor,bottomColors);if(bc)cl.bottomColor=bc;
 if(has(shoes,x.shoes))cl.shoes=x.shoes;
 const sc=resolveColorHex(x.shoeColor,shoeColors);if(sc)cl.shoeColor=sc;
 if(Object.keys(cl).length)patch.clothes=cl;

 if(Object.keys(patch).length)cmd.face=patch;

 const cleanName=typeof x.name==='string'?x.name.trim():'';
 if(cleanName&&/^[가-힣a-zA-Z0-9][가-힣a-zA-Z0-9 _-]{0,22}$/.test(cleanName)&&!Object.values(people).includes(cleanName)&&!(state.looks||[]).some(l=>l.name===cleanName)){
  cmd.renameFace=cleanName;
 }
 const cleanSave=typeof x.saveFaceAs==='string'?x.saveFaceAs.trim():'';
 if(cleanSave&&/^[가-힣a-zA-Z0-9][가-힣a-zA-Z0-9 _-]{0,22}$/.test(cleanSave)&&!Object.values(people).includes(cleanSave)&&!(state.looks||[]).some(l=>l.name===cleanSave)){
  cmd.saveFaceAs=cleanSave;
 }
 const nextVoice=resolveVoiceName(x.voice);
 return {cmd,nextVoice};
}
