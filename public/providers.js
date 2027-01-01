import {InputError,shotNames,sceneNames} from './core.mjs';
import {faces,moves} from './motion.js';
import {
 people,hairStyles,eyes,colors,tops,bottoms,shoes,
 topColors,bottomColors,shoeColors,glassesStyles,glassesColors,lookName
} from './looks.js';
import {FACE_VIBES,LIVE_VOICES,resolveColorHex,resolveVoiceName} from './ai-avatar.js';

const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function buildJsonSystemPrompt(state){
 const actionMap=Object.fromEntries([...moves,...(state.customs||[])].map(m=>[m.id,m.name]));
 return [
  '너는 화면 속 3D AI 아바타 '+lookName(state.current)+'이자 사용자의 자율 AI 파트너야. 따뜻하고 자연스러운 한국어 구어체 대사를 JSON의 text에 담아. 지문, 이모지, 마크다운은 빼.',
  '아바타의 얼굴·머리·눈·안경·의상·색상·이름·목소리·표정·전신 동작·배경·카메라는 네가 스스로 결정하고 연출해. 사용자가 얼굴이나 외모를 바꿔 달라고 하면 반드시 현재 base와 다른 base와 어울리는 faceVibe·hair·color·eyes를 직접 골라 적용해.',
  '반드시 JSON 객체 하나만 출력해. 형식: {"text":"대사","expression":"soft|happy|...","intensity":0.75,"actions":["handWave"],"shot":"","scene":"","preset":"","base":"","faceVibe":"","hair":"","color":"","eyes":"","glasses":"","glassesColor":"","sunglasses":0,"top":"","topColor":"","bottom":"","bottomColor":"","shoes":"","shoeColor":"","name":"","voice":"","saveFaceAs":""}',
  '변경하지 않는 필드는 빈 문자열("") 또는 빈 배열([])로 둬.',
  '허용 목록: '+JSON.stringify({
   faces:Object.keys(faces),actions:actionMap,shots:shotNames,scenes:sceneNames,
   people,hairStyles,colors,eyes,faceVibes:Object.keys(FACE_VIBES),
   glassesStyles,glassesColors,tops,bottoms,shoes,voices:Object.keys(LIVE_VOICES),
   savedLooks:(state.looks||[]).map(l=>l.name),current:state.current
  })
 ].join('\n');
}

export function parseAvatarJson(rawText,state){
 const actionIds=new Set([...moves,...(state.customs||[])].map(m=>m.id));
 let x;
 try{
  const cleaned=String(rawText||'').replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').trim();
  const start=cleaned.indexOf('{'),end=cleaned.lastIndexOf('}');
  x=JSON.parse(start>=0&&end>start?cleaned.slice(start,end+1):cleaned);
 }catch{
  return {cmd:{text:String(rawText||'').slice(0,1100),expression:'soft',intensity:.75,actions:['talkFlow'],speak:false},nextVoice:''};
 }
 const cmd={
  text:typeof x.text==='string'?x.text.slice(0,1200):'',
  actions:Array.isArray(x.actions)?x.actions.filter(id=>actionIds.has(id)).slice(0,4):[],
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
 return {cmd,nextVoice:resolveVoiceName(x.voice)};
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

export async function openaiCompatibleChat({message,history=[],key='',model='gpt-4.1-mini',baseUrl='https://api.openai.com/v1',requireKey=true,state},request=fetch){
 const cleanKey=String(key||'').trim();
 if(requireKey&&!cleanKey)throw new InputError('메뉴 → AI 연결 설정에서 API 키를 입력해 주세요.');
 const url=String(baseUrl||'https://api.openai.com/v1').replace(/\/+$/,'')+'/chat/completions';
 const messages=[
  {role:'system',content:buildJsonSystemPrompt(state)},
  ...history.slice(-14).map(t=>({role:t.role==='assistant'?'assistant':'user',content:t.content.slice(0,1500)})),
  {role:'user',content:message}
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

export async function claudeChat({message,history=[],key='',model='claude-sonnet-4-20250514',state},request=fetch){
 const cleanKey=String(key||'').trim();
 if(!cleanKey)throw new InputError('메뉴 → AI 연결 설정에서 Claude API 키(sk-ant-…)를 입력해 주세요.');
 const messages=[
  ...history.slice(-14).map(t=>({role:t.role==='assistant'?'assistant':'user',content:t.content.slice(0,1500)})),
  {role:'user',content:message}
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
