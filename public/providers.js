import {InputError,shotNames,sceneNames} from './core.mjs';
import {faces,moves} from './motion.js';
import {
 people,BASE_CATALOG,CHARACTER_PRESETS,hairStyles,beardStyles,eyes,colors,tops,bottoms,shoes,
 topColors,bottomColors,shoeColors,glassesStyles,glassesColors,lensColors,shapeFields,lookName
} from './looks.js';
import {FACE_VIBES,BODY_VIBES,LIVE_VOICES,translateToolCall} from './ai-avatar.js';

const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function buildJsonSystemPrompt(state){
 const actionMap=Object.fromEntries([...moves,...(state.customs||[])].map(m=>[m.id,m.name]));
 return [
  '너는 화면 속 3D AI 아바타 '+lookName(state.current)+'이자 사용자의 자율 AI 파트너야. 사용자가 말하는 언어(한국어·영어·일본어·중국어·스페인어 등)에 맞춰 자연스럽고 따뜻한 구어체 대사를 JSON의 text에 담아. 지문, 이모지, 마크다운은 빼.',
  '아바타의 외모를 꾸밀 때는 14종 완성 프리셋(preset)을 기반으로 골라 헤어·염색·수염·의상·세부조형(shape)을 덧입혀 수정하면 가장 자연스럽고 쉬워! 또는 19종 3D 얼굴 베이스(base) + faceVibe + bodyVibe로 조합하거나 gender+random:true로 랜덤 생성해.',
  '현재 아바타 화면을 직접 보고 확인·피드백하고 싶다면 capture:true와 captureReason을 넣어 사용자 허락 후 스크린샷을 받아볼 수 있어.',
  '대화 중간중간 표정이나 동작이 바뀌어야 할 때는 text 안의 원하는 위치에 [MOMO]{"expression":"...","actions":["..."]}[/MOMO] 태그를 여러 번 넣어도 돼(예: "[MOMO]{"expression":"surprised","actions":["surprise"]}[/MOMO] 정말요?! [MOMO]{"expression":"happy","actions":["laugh"]}[/MOMO] 축하해요!"). 그러면 아바타가 그 문장을 말할 타이밍에 맞춰 연출하고, 놀람 같은 순간 표정은 몇 초 뒤 자연스럽게 풀려.',
  '반드시 JSON 객체 하나만 출력해. 형식: {"text":"대사","expression":"soft|happy|...","intensity":0.75,"actions":["handWave"],"speed":1,"shot":"","scene":"","camera":{},"preset":"","base":"","faceVibe":"","bodyVibe":"","gender":"female|male|","ageGroup":"","random":false,"hair":"","color":"","hairDye":"","beard":"","eyes":"","lipColor":"","shape":{},"glasses":"","glassesColor":"","sunglasses":0,"top":"","topColor":"","bottom":"","bottomColor":"","shoes":"","shoeColor":"","name":"","voice":"","saveFaceAs":"","capture":false,"captureReason":""}',
  '변경하지 않는 필드는 빈 문자열(""), false, 빈 객체({}) 또는 빈 배열([])로 둬.',
  '허용 목록: '+JSON.stringify({
   faces:Object.keys(faces),actions:actionMap,shots:shotNames,scenes:sceneNames,
   genders:['female','male'],presets:Object.fromEntries(Object.entries(CHARACTER_PRESETS).map(([k,v])=>[k,v.label])),
   bases:BASE_CATALOG,faceVibes:Object.keys(FACE_VIBES),bodyVibes:Object.keys(BODY_VIBES),
   hairStyles,beardStyles,colors,eyes,shapeKeys:Object.keys(shapeFields),
   glassesStyles,glassesColors,lensColors,tops,bottoms,shoes,voices:Object.keys(LIVE_VOICES)
  })
 ].join('\n');
}

export function parseAvatarJson(rawText,state){
 let x;
 try{
  const cleaned=String(rawText||'').replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').trim();
  const start=cleaned.indexOf('{'),end=cleaned.lastIndexOf('}');
  x=JSON.parse(start>=0&&end>start?cleaned.slice(start,end+1):cleaned);
 }catch{
  return {cmd:{text:String(rawText||'').slice(0,3800),expression:'soft',intensity:.75,actions:['talkFlow'],speak:false},nextVoice:'',captureRequest:null};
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

async function postJsonSmart(url,headers,body,request=fetch){
 // Use server /api/proxy for CORS-restricted cloud APIs (DeepSeek, xAI, etc.)
 const needsProxy=/deepseek\.com|x\.ai/i.test(url);
 const tryProxy=async()=>{
  const pr=await request('/api/proxy',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({url,headers,body}),
   signal:AbortSignal.timeout(36000)
  });
  if(pr.status===404||pr.status===405)return null; // static host without /api/proxy
  return pr;
 };
 if(needsProxy&&typeof window!=='undefined'){
  try{
   const pr=await tryProxy();
   if(pr)return pr;
  }catch{}
 }
 try{
  return await request(url,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});
 }catch(directErr){
  if(typeof window!=='undefined'){
   try{
    const pr=await tryProxy();
    if(pr)return pr;
   }catch{}
  }
  throw directErr;
 }
}

export async function openaiCompatibleChat({message,history=[],key='',model='gpt-4.1-mini',baseUrl='https://api.openai.com/v1',requireKey=true,state,image=null},request=fetch){
 const cleanKey=String(key||'').trim();
 if(requireKey&&!cleanKey)throw new InputError('메뉴 → AI 연결 설정에서 API 키를 입력해 주세요.');
 const url=String(baseUrl||'https://api.openai.com/v1').replace(/\/+$/,'')+'/chat/completions';
 const userContent=image?.dataUrl
  ? [{type:'text',text:message},{type:'image_url',image_url:{url:image.dataUrl}}]
  : message;
 const messages=[
  {role:'system',content:buildJsonSystemPrompt(state)},
  ...history.slice(-14).map(t=>({role:t.role==='assistant'?'assistant':'user',content:t.content.slice(0,1500)})),
  {role:'user',content:userContent}
 ];
 const headers={'Content-Type':'application/json'};
 if(cleanKey)headers.Authorization='Bearer '+cleanKey;
 const body={model:model||'gpt-4.1-mini',messages,temperature:.75};
 if(/openai\.com|groq\.com|x\.ai|deepseek\.com/i.test(url))body.response_format={type:'json_object'};

 let r;
 try{
  r=await postJsonSmart(url,headers,body,request);
 }catch(e){
  throw new InputError('AI 서버에 연결하지 못했어요. API 주소·키와 인터넷 연결을 확인해 주세요.');
 }
 if(!r.ok){
  let detail='';try{const j=await r.json();detail=j?.error?.message||''}catch{}
  if(r.status===401)throw new InputError('API 키가 올바르지 않아요. 키를 다시 확인해 주세요.');
  if(r.status===429)throw new InputError('API 사용 한도에 도달했어요. 잠시 후 다시 시도해 주세요.');
  throw new InputError('AI 응답 오류 ('+r.status+')'+(detail?': '+detail.slice(0,140):''));
 }
 const data=await r.json();
 const raw=data?.choices?.[0]?.message?.content||'';
 if(!raw)throw new InputError('AI 응답이 비어 있어요.');
 return parseAvatarJson(raw,state);
}

export async function claudeChat({message,history=[],key='',model='claude-sonnet-4-20250514',state,image=null},request=fetch){
 const cleanKey=String(key||'').trim();
 if(!cleanKey)throw new InputError('메뉴 → AI 연결 설정에서 Claude API 키(sk-ant-…)를 입력해 주세요.');
 const userContent=image?.base64
  ? [{type:'image',source:{type:'base64',media_type:image.mimeType||'image/jpeg',data:image.base64}},{type:'text',text:message}]
  : message;
 const messages=[
  ...history.slice(-14).map(t=>({role:t.role==='assistant'?'assistant':'user',content:t.content.slice(0,1500)})),
  {role:'user',content:userContent}
 ];
 let r;
 try{
  r=await postJsonSmart('https://api.anthropic.com/v1/messages',{
   'Content-Type':'application/json',
   'x-api-key':cleanKey,
   'anthropic-version':'2023-06-01',
   'anthropic-dangerous-direct-browser-access':'true'
  },{
   model:model||'claude-sonnet-4-20250514',
   max_tokens:1200,
   system:buildJsonSystemPrompt(state),
   messages
  },request);
 }catch{
  throw new InputError('Claude 서버에 연결하지 못했어요. 인터넷 상태를 확인해 주세요.');
 }
 if(!r.ok){
  let detail='';try{const j=await r.json();detail=j?.error?.message||''}catch{}
  if(r.status===401)throw new InputError('Claude API 키(sk-ant-…)가 올바르지 않아요.');
  throw new InputError('Claude 오류 ('+r.status+')'+(detail?': '+detail.slice(0,140):''));
 }
 const data=await r.json();
 const raw=(data?.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');
 if(!raw)throw new InputError('Claude 응답이 비어 있어요.');
 return parseAvatarJson(raw,state);
}
