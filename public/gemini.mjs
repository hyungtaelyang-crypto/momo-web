import {InputError,shotNames,sceneNames} from './core.mjs';
import {faces,moves} from './motion.js';
import {
 people,BASE_CATALOG,CHARACTER_PRESETS,hairStyles,beardStyles,eyes,colors,tops,bottoms,shoes,
 topColors,bottomColors,shoeColors,glassesStyles,glassesColors,lensColors,
 shapeFields,lookName,randomCharacter,parseGender
} from './looks.js';
import {FACE_VIBES,BODY_VIBES,LIVE_VOICES,resolveColorHex,resolveVoiceName,translateToolCall} from './ai-avatar.js';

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

export async function gemini({message,history=[],key,model='auto',state,image=null},request=fetch){
 const cleanKey=String(key||'').trim();
 if(!cleanKey)throw new InputError('먼저 상단에서 Gemini API 키(AIza…)를 입력해 주세요.');
 if(!Array.isArray(history)||history.some(t=>!['user','assistant'].includes(t?.role)||typeof t.content!=='string'))throw new InputError('대화 기록을 확인해 주세요.');

 const actionMap=Object.fromEntries([...moves,...(state.customs||[])].map(m=>[m.id,m.name]));
 const actionIds=Object.keys(actionMap);

 const systemText=[
  '너는 화면 속 3D AI 아바타 '+lookName(state.current)+'이자 사용자의 자율 AI 파트너야. 사용자가 말하는 언어(한국어·영어·일본어·중국어·스페인어 등)에 맞춰 자연스럽고 따뜻한 구어체 대사만 JSON의 text에 담아. 지문, 이모지, 마크다운은 생략해.',
  '아바타의 외모를 꾸밀 때는 14종 완성 프리셋(preset) 중 어울리는 하나를 골라 기반으로 삼고 헤어·염색(hairDye)·수염·의상·세부조형(shape)을 덧입혀 수정하면 가장 자연스럽고 쉬워! 또는 19종 3D 얼굴 베이스(base) + faceVibe + bodyVibe로 직접 조합하거나 gender+random:true로 랜덤 생성해. 한 프리셋만 반복하지 말고 다양하게 활용해.',
  '현재 아바타의 실제 렌더링 모습을 직접 눈으로 확인하고 싶거나 피드백이 필요하면 capture:true와 captureReason을 설정해 사용자 허락을 받아 스크린샷을 요청할 수 있어.',
  '대화 중간에 표정이나 제스처가 바뀌는 순간이 있다면 text 안의 원하는 위치에 [MOMO]{"expression":"...","actions":["..."]}[/MOMO] 태그를 여러 번 넣어 자연스럽게 타이밍을 맞출 수 있어(예: "[MOMO]{"expression":"surprised","actions":["surprise"]}[/MOMO] 어, 진짜요?! [MOMO]{"expression":"happy","actions":["laugh"]}[/MOMO] 정말 잘됐네요!"). 놀람 같은 순간 표정은 몇 초 뒤 자동으로 풀리니 생동감 있게 연출해.',
  '기본 분위기는 부드러운 미소(soft 또는 happy, intensity 0.65~0.85). actions에는 최대 16개 동작을 자연스럽게 조합할 수 있어.',
  '반드시 JSON 객체만 출력해. 사용하지 않는 문자열 필드는 빈 문자열, 불리언은 false, 배열은 빈 배열로 둬.',
  JSON.stringify({
   faces:Object.keys(faces),
   actions:actionMap,
   shots:shotNames,
   scenes:sceneNames,
   genders:['female','male'],
   presets:Object.fromEntries(Object.entries(CHARACTER_PRESETS).map(([k,v])=>[k,v.label])),
   bases:BASE_CATALOG,
   faceVibes:Object.keys(FACE_VIBES),
   bodyVibes:Object.keys(BODY_VIBES),
   hairStyles,beardStyles,colors,eyes,
   shapeKeys:Object.keys(shapeFields),
   glassesStyles,glassesColors,lensColors,
   tops,bottoms,shoes,
   voices:Object.keys(LIVE_VOICES)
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
   speed:{type:'NUMBER'},
   preset:{type:'STRING'},
   base:{type:'STRING'},
   faceVibe:{type:'STRING'},
   bodyVibe:{type:'STRING'},
   gender:{type:'STRING'},
   ageGroup:{type:'STRING'},
   random:{type:'BOOLEAN'},
   hair:{type:'STRING'},
   color:{type:'STRING'},
   hairDye:{type:'STRING'},
   beard:{type:'STRING'},
   eyes:{type:'STRING'},
   lipColor:{type:'STRING'},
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
   saveFaceAs:{type:'STRING'},
   capture:{type:'BOOLEAN'},
   captureReason:{type:'STRING'}
  },
  required:['text','expression','intensity','actions']
 };

 const userParts=[{text:message}];
 if(image?.base64)userParts.push({inlineData:{mimeType:image.mimeType||'image/jpeg',data:image.base64}});
 const contents=[
  ...history.slice(-14).map(t=>({role:t.role==='assistant'?'model':'user',parts:[{text:t.content.slice(0,1500)}]})),
  {role:'user',parts:userParts}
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

 const d=translateToolCall('avatar_design',{
  ...x,
  face_vibe:x.face_vibe||x.faceVibe,
  body_vibe:x.body_vibe||x.bodyVibe,
  age_group:x.age_group||x.ageGroup,
  hair_color:x.hair_color||x.color,
  hair_dye:x.hair_dye||x.hairDye,
  lip_color:x.lip_color||x.lipColor,
  glasses_color:x.glasses_color||x.glassesColor,
  top_color:x.top_color||x.topColor,
  bottom_color:x.bottom_color||x.bottomColor,
  shoe_color:x.shoe_color||x.shoeColor,
  save_as:x.save_as||x.saveFaceAs
 },state);
 const p=translateToolCall('avatar_perform',x,state);
 const cmd={
  ...(p.cmd||{}),
  ...(d.cmd||{}),
  text:typeof x.text==='string'?x.text.slice(0,4000):'',
  speak:false
 };
 const captureRequest=x.capture===true?{reason:String(x.captureReason||x.capture_reason||'').trim()}:null;
 return {cmd,nextVoice:d.nextVoice||'',captureRequest};
}
