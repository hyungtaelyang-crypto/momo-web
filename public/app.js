import {art} from './icons.js';
import {Actor,scenes,shots,shotForZoom} from './actor.js';
import {Player,channels,moves,faces,emotion,framesFor,REST_MOOD_PRESETS} from './motion.js';
import {
 clearFrame,glassesStyles,glassesColors,lensColors,frameLimits,people,CHARACTER_PRESETS,shapeFields,
 defaultLook,lookName,hairStyles,beardStyles,colors,eyes,tops,bottoms,shoes,topColors,bottomColors,
 shoeColors,randomLook,randomOutfit,genderOfBase
} from './looks.js';
import {SUPPORTED_LANGS,detectLang,t as tr,buildWebAiBridgePrompt} from './i18n.js';
import {GeminiLiveCall,LIVE_MODEL_PRESETS} from './gemini-live.js';
import {OpenAiLiveCall,OPENAI_VOICES} from './openai-live.js';
import {WebVoice,WEB_TTS_PRESETS} from './speech.js';
import {LIVE_VOICES,getPublicCatalog,translateToolCall} from './ai-avatar.js';
import {mobileApi} from './mobile-api.js';

const $=id=>document.getElementById(id);
const el=(tag,cls='',txt='')=>Object.assign(document.createElement(tag),{className:cls,textContent:txt});
const store={
 get(k,fallback){try{const v=localStorage.getItem('momo.'+k);return v===null?fallback:v}catch{return fallback}},
 set(k,v){try{localStorage.setItem('momo.'+k,String(v))}catch{}}
};

const icon=name=>{
 const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');
 s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('stroke-width','1.85');
 s.setAttribute('aria-hidden','true');
 for(const [tag,attrs] of art[name]||[]){
  const child=document.createElementNS(s.namespaceURI,tag);
  for(const [k,v] of Object.entries(attrs))child.setAttribute(k,v);
  s.append(child);
 }
 return s;
};
document.querySelectorAll('[data-i]').forEach(i=>i.replaceWith(icon(i.dataset.i)));

function btn(label,fn,cls='',name=''){
 const b=el('button',cls,label);b.type='button';if(name)b.prepend(icon(name));b.onclick=fn;return b;
}
function field(label,node){const m=el('label','choose',label);m.append(node);return m}
function select(options,value,onChange){
 const s=el('select');for(const [k,label] of Object.entries(options))s.add(new Option(label,k));s.value=value;
 s.onchange=()=>onChange(s.value);return s;
}
function slider(label,range,value,fn){
 const row=el('label','range',label),i=el('input'),out=el('output');
 i.type='range';i.min=range.min;i.max=range.max;i.step=range.unit?1:.01;i.value=value;
 function update(){out.textContent=range.unit?i.value+'°':String(Math.round(i.value*100))}
 i.oninput=()=>{update();fn(Number(i.value))};update();row.append(i,out);return row;
}

let toastTimer;
function note(text){
 clearTimeout(toastTimer);
 $('toast').textContent=text;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,4500);
}
function dialog(title,...nodes){
 $('modalTitle').textContent=title;
 $('content').replaceChildren(...nodes);
 if(!$('modal').open)$('modal').showModal();
}
const close=()=>$('modal').close();
$('close').onclick=close;
$('modal').onclick=e=>{
 const r=$('modal').getBoundingClientRect();
 if(e.target===$('modal')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close();
};
const hint=t=>el('p','hint',t),heading=t=>el('h3','',t);

function setMenuOpen(open){
 $('dropdown').hidden=!open;
 $('menuBtn').setAttribute('aria-expanded',String(open));
}
$('menuBtn').onclick=e=>{e.stopPropagation();setMenuOpen($('dropdown').hidden)};
document.addEventListener('click',e=>{if(!$('dropdown').hidden&&!$('dropdown').contains(e.target)&&e.target!==$('menuBtn'))setMenuOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dropdown').hidden)setMenuOpen(false)});

const info=await mobileApi('info');
async function api(path,body){
 const data=await mobileApi(path,body);
 if(data&&Array.isArray(data.looks))info.looks=data.looks;
 if(data&&Array.isArray(data.customs))info.customs=data.customs;
 if(data&&data.current)info.current=data.current;
 return data;
}

// Multi-AI provider credentials (persisted locally per provider)
let look=info.current;
let provider=['gemini','openai','claude','custom'].includes(store.get('provider','gemini'))?store.get('provider','gemini'):'gemini';
let geminiKey=store.get('geminiKey','');
let geminiLiveModel=store.get('geminiLiveModel','auto');
let openaiKey=store.get('openaiKey','');
let claudeKey=store.get('claudeKey','');
let openaiModel=store.get('openaiModel','gpt-4.1-mini');
let claudeModel=store.get('claudeModel','claude-sonnet-4-20250514');
const savedCustomUrl=store.get('customUrl','');
let customUrl=(savedCustomUrl&&!/^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(savedCustomUrl))?savedCustomUrl:'https://openrouter.ai/api/v1';
let customKey=store.get('customKey','');
let customModel=store.get('customModel','google/gemini-2.5-flash');
let selectedVoice=LIVE_VOICES[store.get('voice','F1')]?store.get('voice','F1'):'F1';
const geminiVoiceOf=v=>LIVE_VOICES[v]?.gemini||'Kore';
let uiLang=detectLang();
const T=(key,vars)=>tr(uiLang,key,vars);
let openaiVoice=OPENAI_VOICES[store.get('openaiVoice','coral')]?store.get('openaiVoice','coral'):'coral';
let webSystemVoice=store.get('webSystemVoice','');
let webTtsRate=Number(store.get('webTtsRate','1'))||1;
let webTtsPitch=Number(store.get('webTtsPitch','0'))||0;
let bridgeReady=false;

let history=[],sending=false,ready=false,activeClip=null;
let prevLook,manual=null,currentLookUpdate=Promise.resolve(),saveTimer,queued=[];
let compact=store.get('compact','0')==='1';
let danceBeatTimer=null,danceAC=null,danceStep=0,introPlayed=false;
const liveBubbles={user:null,assistant:null};

const actor=new Actor($('person'));
actor.onNote=note;
const savedShot=store.get('shot','');
actor.setShot(shots[savedShot]?savedShot:(store.get('zoom','')?shotForZoom(store.get('zoom','.58')):'full'));
const savedQuality=store.get('quality','auto');
actor.quality=['auto','high','medium','low','ultraLow'].includes(savedQuality)?savedQuality:'auto';
const isMobileClient=actor.isMobile;
if(isMobileClient)document.body.classList.add('mobileClient');
const savedConnMode=store.get('connMode','');
let connMode=isMobileClient?'api':(['plugin','api'].includes(savedConnMode)?savedConnMode:'plugin');
actor.life=store.get('life','1')!=='0';
actor.followCam=store.get('followCam','1')!=='0';
actor.autoCam=store.get('autoCam','1')!=='0';
const initialScene=scenes[store.get('scene','office')]?store.get('scene','office'):'office';

const player=new Player(c=>{activeClip=c});
function syncRestMood(src=look){
 const m=(src?.mood&&Object.hasOwn(faces,src.mood))?src.mood:'soft';
 actor.restMood=m;
 player.setRestMood(m);
}
syncRestMood(look);
player.run({expression:look?.mood||'soft',intensity:REST_MOOD_PRESETS[look?.mood||'soft']?.strength??.78},0);

// Korean TTS + syllable lip-sync for Web AI Bridge (DeepSeek / ChatGPT / Claude Web)
let webVoiceLoop=false,webRec=null,webListenTimer=0;
function pauseWebListen(){
 clearTimeout(webListenTimer);
 if(webRec){
  const r=webRec;webRec=null;
  try{r.abort()}catch{try{r.stop()}catch{}}
 }
 const inp=$('message');
 if(inp&&inp.dataset.ph)inp.placeholder=inp.dataset.ph;
}
const webVoice=new WebVoice(()=>{
 if(webVoiceLoop&&!webRec)scheduleWebListen(250);
},()=>{
 // Keep SpeechRecognition running during TTS so user can barge in naturally while the avatar is talking!
 if(webVoiceLoop&&!webRec)scheduleWebListen(180);
});
webVoice.enabled=store.get('webTts','1')!=='0';
webVoice.setPreset(selectedVoice);
webVoice.setSystemVoice(webSystemVoice);
webVoice.setRate(webTtsRate);
webVoice.setPitch(webTtsPitch);
webVoice.initServer().catch(()=>{});
function syncTtsBtn(){
 $('ttsBtn').classList.toggle('off',!webVoice.enabled);
 $('ttsBtn').replaceChildren(icon(webVoice.enabled?'Volume2':'VolumeX'));
 $('ttsBtn').title=webVoice.enabled?'TTS 음성 읽기 켜짐 (끄면 아바타 조종 전용 모드)':'아바타 조종 전용 모드 · TTS 꺼짐 (눌러서 켜기)';
}
syncTtsBtn();
$('ttsBtn').onclick=()=>{
 webVoice.enabled=!webVoice.enabled;
 store.set('webTts',webVoice.enabled?'1':'0');
 if(!webVoice.enabled)webVoice.stop();
 syncTtsBtn();
 note(webVoice.enabled?'웹 AI 답변을 모모 목소리(TTS)로 읽어줘요.':'아바타 조종 전용 모드: 모모 TTS를 껐어요. (외부 AI 자체 음성 사용 시 추천)');
};
if($('voiceSettingsBtn'))$('voiceSettingsBtn').onclick=()=>voiceDialog();

function updateWebVoiceBtn(){
 const b=$('webVoiceBtn');
 b.classList.toggle('listening',webVoiceLoop);
 b.querySelector('span').textContent=webVoiceLoop?T('listeningStop'):T('speakBtn');
 b.firstElementChild.replaceWith(icon(webVoiceLoop?'MicOff':'Mic'));
}

const urlRoomParam=new URLSearchParams(location.search).get('room');
let bridgeRoom=(urlRoomParam!==null?urlRoomParam:store.get('bridgeRoom','')).trim().toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,24)||'default';
if(urlRoomParam!==null)store.set('bridgeRoom',bridgeRoom==='default'?'':bridgeRoom);

async function sendToWebAiBridge(text,{image='',imageName='momo-avatar.jpg',bubbleLabel=''}={}){
 const clean=String(text||'').trim();
 if(!clean&&!image)return false;
 $('starters').hidden=true;
 message(bubbleLabel||(image?`📷 ${clean||'아바타 화면 캡처를 보냈어요.'}`:clean),'user',true);
 try{
  const r=await fetch('/api/bridge/send',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({text:clean,room:bridgeRoom,...(image?{image,imageName}:{})})
  });
  const j=await r.json().catch(()=>({}));
  if(r.ok&&j.ok){
   if(!j.listeners)note('전송했어요! 연동할 AI 탭에서 크롬 확장 팝업의 "선택한 탭 연결"을 눌러 주세요.');
   return true;
  }
 }catch{}
 note('웹 AI 브릿지 전송에 실패했어요.');
 return false;
}

function activeTtsCorpus(){
 const parts=[];
 if(webVoice.lastSpokenText)parts.push(webVoice.lastSpokenText);
 if(webVoice.current?.text)parts.push(webVoice.current.text);
 if(Array.isArray(webVoice.queue)){
  for(const q of webVoice.queue)if(q?.text)parts.push(q.text);
 }
 return parts.join(' ');
}
const BARGE_IN_KEYWORDS=/^(잠깐|잠시|잠시만|멈춰|그만|스톱|아니|저기|있잖아|근데|잠깐만|됐어|알겠어|wait|stop|hold on|hey|excuse me|actually|no wait)/i;
function isEchoOfRecentTts(transcript,speakingNow=false){
 const corpus=activeTtsCorpus();
 if(!corpus)return false;
 if(!speakingNow&&performance.now()-webVoice.lastEndedAt>3200)return false;
 const raw=String(transcript||'').trim();
 if(BARGE_IN_KEYWORDS.test(raw)&&raw.length<=12)return false;
 const norm=s=>String(s||'').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
 const t=norm(raw),s=norm(corpus);
 if(!t||!s||t.length<3)return false;
 if(s.includes(t)&&t.length>=(speakingNow?4:6))return true;
 // Word overlap check (helpful for English & spaced Korean)
 const words=raw.toLowerCase().replace(/[^가-힣a-z0-9\s]/g,' ').split(/\s+/).filter(w=>w.length>=2);
 if(words.length>=2){
  let wh=0;
  for(const w of words)if(s.includes(norm(w)))wh++;
  if(wh/words.length>=(speakingNow?0.6:0.72))return true;
 }
 // Character bigram overlap check
 let hit=0,tot=0;
 for(let i=0;i<t.length-1;i++){
  tot++;
  if(s.includes(t.slice(i,i+2)))hit++;
 }
 return tot>0&&(hit/tot)>=(speakingNow?0.58:0.72);
}

function startWebListenOnce(){
 if(!webVoiceLoop||webRec)return;
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){webVoiceLoop=false;updateWebVoiceBtn();note('이 브라우저는 음성 인식을 지원하지 않아요. Chrome/Edge를 사용해 주세요.');return}
 const inp=$('message');
 if(inp&&!inp.dataset.ph)inp.dataset.ph=inp.placeholder;
 const rec=webRec=new SR();
 rec.lang=SUPPORTED_LANGS[uiLang]?.bcp47||'ko-KR';rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=3;
 let handledIdx=-1;
 rec.onstart=()=>{
  if(webRec===rec&&inp&&!inp.value)inp.placeholder='🎙️ 듣고 있어요… 말하면 바로 끼어들 수 있어요';
 };
 rec.onresult=e=>{
  if(webRec!==rec)return;
  const speakingNow=webVoice.active;
  let interim='',finalText='',bestConf=1;
  for(let i=Math.max(e.resultIndex,handledIdx+1);i<e.results.length;i++){
   const res=e.results[i];
   let best=res[0];
   for(let j=1;j<res.length;j++){
    if((res[j]?.confidence||0)>(best?.confidence||0))best=res[j];
   }
   const seg=(best?.transcript||'').trim();
   if(!seg)continue;
   if(res.isFinal){
    handledIdx=i;
    finalText+=(finalText?' ':'')+seg;
    if(typeof best?.confidence==='number'&&best.confidence>0)bestConf=Math.min(bestConf,best.confidence);
   }else{
    interim+=(interim?' ':'')+seg;
   }
  }
  // Barge-in on genuine user speech while avatar TTS is still playing!
  if(interim){
   const cleanInt=interim.trim();
   const isEchoInt=speakingNow&&isEchoOfRecentTts(cleanInt,true);
   if(speakingNow&&!isEchoInt&&(cleanInt.length>=3||BARGE_IN_KEYWORDS.test(cleanInt))){
    webVoice.stop();
   }
   if(!isEchoInt&&inp&&!inp.value){
    inp.placeholder='🎙️ '+cleanInt;
   }
  }
  if(finalText){
   const clean=finalText.trim();
   if(inp&&!inp.value)inp.placeholder='🎙️ 듣고 있어요… 말하면 바로 끼어들 수 있어요';
   const minConf=speakingNow?0.42:0.25;
   const lowConf=bestConf>0&&bestConf<minConf;
   const strayChar=clean.length===1&&!/^(응|네|예|어|뭐|왜|잘|음|아|오|야|그래)$/.test(clean);
   if(lowConf||strayChar){
    return;
   }
   if(isEchoOfRecentTts(clean,speakingNow)){
    return;
   }
   // User spoke a real utterance — interrupt any ongoing avatar TTS immediately!
   if(webVoice.active)webVoice.stop();
   if(connMode==='api'){
    if(hasActiveProviderReady())send(clean);
    else{note('먼저 API 키를 입력해 주세요.');keyDialog()}
   }else{
    sendToWebAiBridge(clean);
   }
  }
 };
 rec.onerror=e=>{
  if(e?.error==='not-allowed'||e?.error==='service-not-allowed'){
   webVoiceLoop=false;updateWebVoiceBtn();
   note('마이크 권한을 허용해 주세요.');
  }
 };
 rec.onend=()=>{
  if(webRec===rec)webRec=null;
  if(inp&&inp.dataset.ph&&inp.placeholder.startsWith('🎙️'))inp.placeholder=inp.dataset.ph;
  if(webVoiceLoop)scheduleWebListen(200);
 };
 try{rec.start()}catch{if(webRec===rec)webRec=null}
}
function scheduleWebListen(ms=500){
 clearTimeout(webListenTimer);
 if(!webVoiceLoop)return;
 webListenTimer=setTimeout(startWebListenOnce,ms);
}
function stopWebVoiceLoop(){
 webVoiceLoop=false;
 pauseWebListen();
 updateWebVoiceBtn();
}
$('webVoiceBtn').onclick=()=>{
 if(webVoiceLoop){stopWebVoiceLoop();note('음성 듣기를 멈췄어요.');return}
 if(geminiLive.active||geminiLive.connecting){geminiLive.stop(true);activeLive=null}
 if(openaiLive.active||openaiLive.connecting){openaiLive.stop(true);activeLive=null}
 webVoice.stop();
 webVoiceLoop=true;updateWebVoiceBtn();
 note(connMode==='api'
  ?(hasActiveProviderReady()?'듣고 있어요! 말씀하시면 연결된 AI가 바로 답하고 표정·동작을 연출해요.':'먼저 API 키를 입력해 주세요.')
  :'듣고 있어요! 말씀하시면 크롬 플러그인으로 연결된 웹 AI 대화창에 자동으로 전송돼요.');
 startWebListenOnce();
};

function getLiveStateSnapshot(){
 return {current:look,looks:info.looks||[],customs:info.customs||[],publicPresets:publicPresets||[]};
}

// === Global Public Presets (appearance-only shared presets) + Share Links (?look=...) ===
let publicPresets=[];
function getPubTokens(){
 try{return JSON.parse(localStorage.getItem('momo.pubTokens')||'{}')}catch{return {}}
}
function savePubToken(id,token){
 try{const m=getPubTokens();m[id]=token;localStorage.setItem('momo.pubTokens',JSON.stringify(m))}catch{}
}
function removePubToken(id){
 try{const m=getPubTokens();delete m[id];localStorage.setItem('momo.pubTokens',JSON.stringify(m))}catch{}
}
async function fetchPublicPresets(){
 try{
  const r=await fetch('/api/public-presets',{cache:'no-store'});
  if(r.ok){
   const j=await r.json();
   if(Array.isArray(j.presets))publicPresets=j.presets;
  }
 }catch{}
 return publicPresets;
}
async function publishPublicPreset({name,author='',lookObj=look,voice=selectedVoice}){
 const cleanLook=currentFacePayload(lookObj);
 delete cleanLook.photo;
 if(voice)cleanLook.voice=voice;
 const tokens=getPubTokens();
 const existing=publicPresets.find(p=>p.name.toLowerCase()===name.toLowerCase());
 const deleteToken=existing?tokens[existing.id]:'';
 const r=await fetch('/api/public-presets',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({name,author,look:cleanLook,voice,deleteToken})
 });
 const j=await r.json().catch(()=>({}));
 if(!r.ok||!j.ok)throw new Error(j.error||('HTTP '+r.status));
 if(Array.isArray(j.presets))publicPresets=j.presets;
 if(j.preset?.id&&j.deleteToken)savePubToken(j.preset.id,j.deleteToken);
 return j.preset;
}
async function deletePublicPreset(id){
 const tok=getPubTokens()[id];
 if(!tok)throw new Error('Only the creator browser can delete this preset.');
 const r=await fetch('/api/public-presets/'+encodeURIComponent(id),{
  method:'DELETE',
  headers:{'Content-Type':'application/json','X-Delete-Token':tok},
  body:JSON.stringify({deleteToken:tok})
 });
 const j=await r.json().catch(()=>({}));
 if(!r.ok||!j.ok)throw new Error(j.error||('HTTP '+r.status));
 if(Array.isArray(j.presets))publicPresets=j.presets;
 removePubToken(id);
 return true;
}
function buildShareLookUrl(name='',src=look){
 const clean=currentFacePayload(src);
 delete clean.photo;
 if(selectedVoice)clean.voice=selectedVoice;
 const payload={name:String(name||src?.name||'').trim().slice(0,32),look:clean};
 const bytes=new TextEncoder().encode(JSON.stringify(payload));
 let bin='';for(const b of bytes)bin+=String.fromCharCode(b);
 const b64=btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const u=new URL(location.href);
 u.searchParams.set('look',b64);
 return u.toString();
}
async function applySharedLookFromUrl(){
 const raw=new URLSearchParams(location.search).get('look');
 if(!raw)return;
 try{
  const pad=raw.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((raw.length+3)%4);
  const bin=atob(pad);
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const parsed=JSON.parse(new TextDecoder().decode(bytes));
  if(parsed?.look&&typeof parsed.look==='object'){
   const cmd={face:parsed.look};
   if(parsed.name)cmd.saveFaceAs=parsed.name;
   const {cue}=await api('local',cmd);
   if(cue?.look)changeLook(cue.look,false);
   if(parsed.look.voice&&LIVE_VOICES[parsed.look.voice]){
    selectedVoice=parsed.look.voice;store.set('voice',selectedVoice);
    webVoice.setPreset(selectedVoice);geminiLive.setVoice(geminiVoiceOf(selectedVoice));
   }
   note((parsed.name?`"${parsed.name}" `:'')+'공유된 아바타 외형을 불러왔어요!');
  }
 }catch(e){console.warn('Invalid shared look URL',e)}
}
fetchPublicPresets().catch(()=>{});

let liveCallState='idle';
let activeLive=null;
const liveCallbacks={
 onStatus:(st,detail)=>{liveCallState=st;updateLiveCallUI(st,detail)},
 onCue:async(cmd)=>{
  try{
   const r=await api('local',cmd);
   if(r?.cue)applyCue(r.cue,false);
  }catch(e){console.warn('AI cue error',e)}
 },
 onVoiceChange:(v)=>{
  if(LIVE_VOICES[v]){selectedVoice=v;store.set('voice',v);webVoice.setPreset(v);geminiLive.setVoice(geminiVoiceOf(v))}
  if(OPENAI_VOICES[v]){openaiVoice=v;store.set('openaiVoice',v)}
  syncKeyPill();
  pushActionPill('AI가 목소리를 '+v+'로 바꿨어요');
 },
 onCaptureRequest:(req,src)=>requestAvatarCapture(req,src||'live'),
 onTranscript:(role,text,isFinal)=>handleLiveTranscript(role,text,isFinal),
 onActionLog:(summary)=>pushActionPill(summary),
 notify:note,
 getState:getLiveStateSnapshot
};
const geminiLive=new GeminiLiveCall(liveCallbacks);
const openaiLive=new OpenAiLiveCall(liveCallbacks);
geminiLive.setVoice(geminiVoiceOf(selectedVoice));
geminiLive.setPreferredModel(geminiLiveModel);
openaiLive.setVoice(openaiVoice);

function currentLiveEngine(){
 return activeLive||(provider==='openai'?openaiLive:geminiLive);
}
function hasActiveProviderReady(){
 if(provider==='gemini')return !!geminiKey;
 if(provider==='openai')return !!openaiKey;
 if(provider==='claude')return !!claudeKey;
 if(provider==='custom')return !!customUrl.trim();
 return false;
}

function getWebAiBridgePrompt(){return buildWebAiBridgePrompt(uiLang)}

async function copyWebPrompt(){
 try{
  await navigator.clipboard.writeText(getWebAiBridgePrompt());
  note(T('copiedPrompt'));
 }catch{
  bridgeHelpDialog();
 }
}
if($('copyPromptBtn'))$('copyPromptBtn').onclick=copyWebPrompt;
if($('downloadBridgeBtn'))$('downloadBridgeBtn').onclick=()=>bridgeHelpDialog();

function applyLanguageUI(){
 document.documentElement.lang=uiLang;
 if($('langSelect'))$('langSelect').value=uiLang;
 document.querySelectorAll('[data-i18n]').forEach(node=>{
  const key=node.dataset.i18n;
  if(key)node.textContent=T(key);
 });
 if($('modePluginBtn')?.querySelector('span'))$('modePluginBtn').querySelector('span').textContent=T('modePlugin');
 if($('modeApiBtn')?.querySelector('span'))$('modeApiBtn').querySelector('span').textContent=T('modeApi');
 if($('downloadBridgeBtn')?.querySelector('span'))$('downloadBridgeBtn').querySelector('span').textContent=T('pluginGuideBtn');
 if($('menuBtn')?.querySelector('span'))$('menuBtn').querySelector('span').textContent=T('menuBtn');
 if($('compactBtn'))$('compactBtn').title=T('compactTitle');
 const guideMore=document.querySelector('#modeGuideSummary .guideMore');
 if(guideMore)guideMore.textContent=T('guideMore');
 const stTitle=$('starters')?.querySelector('p');
 if(stTitle){
  const ico=stTitle.querySelector('svg');
  stTitle.replaceChildren(...(ico?[ico]:[]),document.createTextNode(T('startersTitle')));
 }
 const stBtns=$('starters')?.querySelectorAll('button');
 const stTexts=T('starters');
 if(stBtns&&Array.isArray(stTexts)){
  stBtns.forEach((b,i)=>{if(stTexts[i])b.textContent=stTexts[i]});
 }
 updateNameUI();
 updateWebVoiceBtn();
 applyConnModeUI();
}

function setLanguage(lang,{announce=true}={}){
 if(!Object.hasOwn(SUPPORTED_LANGS,lang))return;
 uiLang=lang;
 store.set('lang',lang);
 applyLanguageUI();
 if(!history.length){
  const firstBubble=$('messages')?.querySelector('.msg:not(.mine) .bubble');
  if(firstBubble){
   firstBubble.textContent=welcomeMessageText();
  }
 }
 if(announce)note(T('langChanged'));
}
if($('langSelect'))$('langSelect').onchange=e=>setLanguage(e.target.value);

function renderModeGuide(){
 const titleEl=$('modeGuideTitle'),bodyEl=$('modeGuideBody');
 if(!titleEl||!bodyEl)return;
 const actions=el('div','guideActions');
 const list=el('ul');
 if(connMode==='plugin'&&!isMobileClient){
  titleEl.textContent=T('guidePluginTitle');
  for(const line of T('guidePluginBullets'))list.append(el('li','',line));
  actions.append(
   btn(T('btnInstallPlugin'),()=>bridgeHelpDialog(),'primary','Download'),
   btn(T('btnCopyPrompt'),()=>copyWebPrompt(),'minor','Copy'),
   btn(T('btnSwitchToApi'),()=>setConnMode('api',{openGuide:true}),'minor','Sparkles')
  );
 }else{
  titleEl.textContent=isMobileClient?T('guideApiTitleMobile'):T('guideApiTitlePc');
  for(const line of T('guideApiBullets'))list.append(el('li','',line));
  actions.append(
   btn(hasActiveProviderReady()?T('btnEditApiKey'):T('btnEnterApiKey'),()=>keyDialog(),'primary','Sparkles')
  );
  if(!isMobileClient){
   actions.append(btn(T('btnSwitchToPlugin'),()=>setConnMode('plugin',{openGuide:true}),'minor','Cable'));
  }
 }
 bodyEl.replaceChildren(list,actions);
}

function applyConnModeUI(){
 const isPlugin=!isMobileClient&&connMode==='plugin';
 $('modePluginBtn')?.classList.toggle('active',isPlugin);
 $('modePluginBtn')?.setAttribute('aria-selected',String(isPlugin));
 $('modeApiBtn')?.classList.toggle('active',!isPlugin);
 $('modeApiBtn')?.setAttribute('aria-selected',String(!isPlugin));
 document.querySelectorAll('.pluginOnly').forEach(n=>{n.hidden=!isPlugin});
 document.querySelectorAll('.apiOnly').forEach(n=>{
  if(n.id==='muteBtn'){n.hidden=isPlugin||liveCallState!=='live';return}
  n.hidden=isPlugin;
 });
 const msgInp=$('message');
 if(msgInp){
  const ph=isPlugin?T('placeholderPlugin'):T('placeholderApi');
  msgInp.dataset.ph=ph;
  if(!webRec)msgInp.placeholder=ph;
 }
 const voiceBtn=$('webVoiceBtn');
 if(voiceBtn){
  voiceBtn.title=isPlugin?T('placeholderPlugin'):T('placeholderApi');
 }
 renderModeGuide();
 syncKeyPill();
 updateLiveCallUI(liveCallState);
}

function setConnMode(mode,{openGuide=false,announce=true}={}){
 const next=isMobileClient?'api':(mode==='api'?'api':'plugin');
 const changed=next!==connMode;
 connMode=next;
 if(!isMobileClient)store.set('connMode',connMode);
 if(connMode==='plugin'){
  if(geminiLive.active||geminiLive.connecting){geminiLive.stop(true);activeLive=null}
  if(openaiLive.active||openaiLive.connecting){openaiLive.stop(true);activeLive=null}
 }
 applyConnModeUI();
 if(openGuide&&$('modeGuide'))$('modeGuide').open=true;
 if(changed&&announce){
  note(connMode==='plugin'
   ?'대화창 연결(크롬 플러그인) 방식이에요. API 키 없이 웹 AI 탭을 연결할 수 있어요!'
   :'API 키 방식이에요. 실시간 통화 버튼과 API 설정이 표시됩니다.');
 }
}

if($('modePluginBtn'))$('modePluginBtn').onclick=()=>{
 if(connMode==='plugin'){bridgeHelpDialog();return}
 setConnMode('plugin',{openGuide:true});
};
if($('modeApiBtn'))$('modeApiBtn').onclick=()=>{
 if(connMode==='api'){keyDialog();return}
 setConnMode('api',{openGuide:true});
};

function syncKeyPill(){
 const pill=$('keyPill');
 const readyKey=hasActiveProviderReady();
 const labels={gemini:'Gemini',openai:'OpenAI',claude:'Claude',custom:'Custom AI'};
 if(pill){
  pill.classList.toggle('ready',readyKey);
  pill.querySelector('span').textContent=readyKey?T('apiConnected',{provider:labels[provider]}):T('apiKeyBtn');
 }
 if(!activeLive||!activeLive.active){
  if(connMode==='plugin'&&!isMobileClient){
   $('liveCallState').textContent=bridgeReady
    ?(T('statusPluginWait')+(bridgeRoom!=='default'?' ('+bridgeRoom+')':''))
    :T('statusPluginReady');
   $('liveCallState').classList.toggle('live',bridgeReady);
  }else if(readyKey){
   $('liveCallState').textContent=T('statusApiReady',{provider:labels[provider]});
   $('liveCallState').classList.add('live');
  }else{
   $('liveCallState').textContent=T('statusApiNone');
   $('liveCallState').classList.remove('live');
  }
 }
}
if($('keyPill'))$('keyPill').onclick=()=>keyDialog();

function updateLiveCallUI(st=liveCallState,detail=''){
 const isLive=st==='live',isConn=st==='connecting';
 const b=$('liveCallBtn');
 if(b){
  b.classList.toggle('live',isLive);
  b.classList.toggle('connecting',isConn);
  b.querySelector('span').textContent=isLive?T('liveCallEnd'):isConn?T('liveConnecting'):T('liveCall');
  b.firstElementChild.replaceWith(icon(isLive?'PhoneOff':'PhoneCall'));
  if(!isLive)b.style.setProperty('--lvl','0');
 }
 const mb=$('muteBtn');
 if(mb){
  mb.hidden=connMode!=='api'||!isLive;
  if(!isLive){
   mb.classList.remove('muted');
   mb.replaceChildren(icon('Mic'));
  }
 }
 if(!isLive){
  geminiLive.setMuted(false);openaiLive.setMuted(false);
  $('liveBadge').style.setProperty('--lvl','0');
 }
 $('nameLed').classList.toggle('connecting',isConn);
 $('liveBadge').hidden=!isLive&&!isConn;
 $('liveBadge').querySelector('span').textContent=isLive?T('liveBadge'):T('liveConnecting');
 if(isLive||isConn){
  $('liveCallState').textContent=isLive?(detail||T('liveBadge')):T('liveConnecting');
 }else if(connMode==='plugin'&&!isMobileClient){
  $('liveCallState').textContent=bridgeReady?(T('statusPluginWait')+(bridgeRoom!=='default'?' ('+bridgeRoom+')':'')):T('statusPluginReady');
 }else if(hasActiveProviderReady()){
  const labels={gemini:'Gemini',openai:'OpenAI',claude:'Claude',custom:'Custom AI'};
  $('liveCallState').textContent=T('statusApiReady',{provider:labels[provider]});
 }else{
  $('liveCallState').textContent=T('statusApiNone');
 }
 $('liveCallState').classList.toggle('live',isLive||(connMode==='api'&&hasActiveProviderReady())||(connMode==='plugin'&&!isMobileClient&&bridgeReady));
 $('liveCallState').classList.toggle('connecting',isConn);
}

async function toggleLiveCall(){
 stopWebVoiceLoop();webVoice.stop();
 if(geminiLive.active||geminiLive.connecting){geminiLive.stop();activeLive=null;return}
 if(openaiLive.active||openaiLive.connecting){openaiLive.stop();activeLive=null;return}
 if(provider==='openai'&&openaiKey){activeLive=openaiLive;if(!await openaiLive.start(openaiKey,{voice:openaiVoice}))activeLive=null;return}
 if(provider==='gemini'&&geminiKey){activeLive=geminiLive;if(!await geminiLive.start(geminiKey,{voice:geminiVoiceOf(selectedVoice),model:geminiLiveModel}))activeLive=null;return}
 if(geminiKey){activeLive=geminiLive;if(!await geminiLive.start(geminiKey,{voice:geminiVoiceOf(selectedVoice),model:geminiLiveModel}))activeLive=null;return}
 if(openaiKey){activeLive=openaiLive;if(!await openaiLive.start(openaiKey,{voice:openaiVoice}))activeLive=null;return}
 if(hasActiveProviderReady()){
  webVoiceLoop=true;updateWebVoiceBtn();
  note('연속 음성 대화를 시작했어요! 말씀하시면 AI가 답하고 목소리로 읽어줘요.');
  startWebListenOnce();
  return;
 }
 note('모바일·PC에서 확장 없이 바로 통화하려면 먼저 무료 Gemini API 키나 OpenAI 키를 입력해 주세요!');
 keyDialog('gemini');
}
if($('liveCallBtn'))$('liveCallBtn').onclick=toggleLiveCall;
if($('muteBtn'))$('muteBtn').onclick=()=>{
 const eng=currentLiveEngine();
 const m=eng.setMuted(!eng.muted);
 $('muteBtn').classList.toggle('muted',m);
 $('muteBtn').replaceChildren(icon(m?'MicOff':'Mic'));
 $('muteBtn').title=m?'음소거 해제':'마이크 음소거';
 note(m?'마이크를 음소거했어요.':'마이크 음소거를 해제했어요.');
};

function setCompact(on){
 compact=!!on;store.set('compact',compact?'1':'0');
 $('layout').classList.toggle('compact',compact);
 $('compactBtn').classList.toggle('active',compact);
 $('compactBtn').title=compact?'대화창 열기':'아바타만 보기';
 if(ready)setTimeout(()=>actor.resize(),50);
}
$('compactBtn').onclick=()=>setCompact(!compact);
setCompact(compact);

$('expand').onclick=()=>{
 if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return}
 if($('stage').requestFullscreen){$('stage').requestFullscreen().catch(()=>setCompact(!compact))}
 else setCompact(!compact);
};
document.onfullscreenchange=()=>{
 $('expand').replaceChildren(icon(document.fullscreenElement?'Minimize':'Maximize'));
 if(document.fullscreenElement&&$('modal').parentElement!==$('stage'))$('stage').append($('modal'));
 else if(!document.fullscreenElement)document.body.append($('modal'));
};

{
 const cv=$('person');const ptrs=new Map();let pinchDist=0,pinchMid=null,wasPinch=false,lastTap=0,lastTapPos=[0,0],moved=false;
 const pairDist=()=>{const [a,b]=[...ptrs.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 const pairMid=()=>{const [a,b]=[...ptrs.values()];return [(a.x+b.x)/2,(a.y+b.y)/2]};
 cv.onpointerdown=e=>{
  if(!ready)return;
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2});
  moved=false;
  if(ptrs.size===2){pinchDist=pairDist();pinchMid=pairMid();wasPinch=true}
  else if(ptrs.size===1){wasPinch=false}
  cv.classList.add('grabbing');
 };
 cv.onpointermove=e=>{
  const cur=ptrs.get(e.pointerId);if(!cur)return;
  const dx=e.clientX-cur.x,dy=e.clientY-cur.y;
  if(Math.hypot(dx,dy)>3)moved=true;
  cur.x=e.clientX;cur.y=e.clientY;
  if(ptrs.size===2){
   const d=pairDist(),mid=pairMid();
   if(pinchDist>10&&d>10)actor.orbitScale=Math.max(.45,Math.min(2.6,actor.orbitScale*(pinchDist/d)));
   if(pinchMid)actor.pan(mid[0]-pinchMid[0],mid[1]-pinchMid[1]);
   pinchDist=d;pinchMid=mid;
  }else if(ptrs.size===1&&!wasPinch){
   if(cur.pan)actor.pan(dx,dy);else actor.orbit(dx,dy);
  }
 };
 const endPtr=e=>{
  if(!ptrs.has(e.pointerId))return;
  ptrs.delete(e.pointerId);
  if(ptrs.size<2){pinchDist=0;pinchMid=null}
  if(ptrs.size===0){
   wasPinch=false;
   cv.classList.remove('grabbing');
   if(!moved&&e.type==='pointerup'){
    const now=performance.now();
    if(now-lastTap<320&&Math.hypot(e.clientX-lastTapPos[0],e.clientY-lastTapPos[1])<28){
     actor.resetOrbit();note('카메라를 정면으로 맞췄어요.');lastTap=0;
    }else{lastTap=now;lastTapPos=[e.clientX,e.clientY]}
   }
  }
 };
 cv.onpointerup=endPtr;cv.onpointercancel=endPtr;
 cv.oncontextmenu=e=>e.preventDefault();
 cv.onwheel=e=>{if(!ready)return;e.preventDefault();actor.wheelZoom(e.deltaY)};
}

function playIntroChime(){
 if(introPlayed)return;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return;
 try{
  const ac=new AC();
  const playNotes=()=>{
   if(introPlayed)return;introPlayed=true;
   const t0=ac.currentTime+.04;
   const notes=[[523.25,0,.6,.08],[659.25,.14,.62,.075],[783.99,.28,.7,.075],[1046.5,.52,1.1,.08]];
   const master=ac.createGain();master.gain.setValueAtTime(.8,t0);master.connect(ac.destination);
   for(const [freq,off,dur,vol] of notes){
    const osc=ac.createOscillator(),g=ac.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(freq,t0+off);
    g.gain.setValueAtTime(.0001,t0+off);
    g.gain.exponentialRampToValueAtTime(vol,t0+off+.025);
    g.gain.exponentialRampToValueAtTime(.0001,t0+off+dur);
    osc.connect(g);g.connect(master);osc.start(t0+off);osc.stop(t0+off+dur+.05);
   }
   setTimeout(()=>{try{ac.close()}catch{}},2200);
  };
  if(ac.state==='running')playNotes();
  else ac.resume().then(playNotes).catch(()=>{});
 }catch{}
}

function stopDanceMusic(){
 if(danceBeatTimer){clearInterval(danceBeatTimer);danceBeatTimer=null}
 if(danceAC){try{danceAC.close()}catch{}danceAC=null}
}
function toggleDanceMusic(){
 if(danceBeatTimer){stopDanceMusic();player.run({stop:true});note('음악 댄스를 멈췄어요.');return}
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return note('이 기기는 Web Audio를 지원하지 않아요.');
 try{
  const ac=danceAC=new AC();
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  danceStep=0;
  const chords=[[261.63,329.63,392,493.88],[220,261.63,329.63,392],[174.61,220,261.63,329.63],[196,246.94,293.66,392]];
  const bass=[130.81,110,87.31,98];
  const tickBeat=()=>{
   if(!danceAC)return;
   const t=ac.currentTime+.02,s=danceStep%16,bar=(danceStep>>4)%4;
   if(s%4===0){
    const o=ac.createOscillator(),g=ac.createGain();
    o.type='sine';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(46,t+.11);
    g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);
    o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.2);
   }
   if(s===0||s===6||s===10){
    const o=ac.createOscillator(),g=ac.createGain();
    o.type='triangle';o.frequency.setValueAtTime(bass[bar]*(s===10?1.5:1),t);
    g.gain.setValueAtTime(.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);
    o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.26);
   }
   if(s===0||s===8){
    for(const f of chords[bar]){
     const o=ac.createOscillator(),g=ac.createGain();
     o.type='sine';o.frequency.setValueAtTime(f,t);
     g.gain.setValueAtTime(.03,t);g.gain.exponentialRampToValueAtTime(.001,t+.4);
     o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.44);
    }
   }
   if(danceStep%64===0){
    actor.setShot('full');
    play({expression:'happy',intensity:.82,actions:['stepDance','spin','grooveFlow','jumpCheer']});
   }
   danceStep++;
  };
  tickBeat();danceBeatTimer=setInterval(tickBeat,130);
  note('음악 댄스를 시작했어요!');
 }catch{stopDanceMusic()}
}
window.addEventListener('pagehide',()=>{stopDanceMusic();geminiLive.stop(true);openaiLive.stop(true)});
let wakeLock=null;
async function keepAwake(){
 if(!('wakeLock' in navigator)||document.hidden||wakeLock)return;
 try{wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener('release',()=>{wakeLock=null})}catch{}
}
keepAwake();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)keepAwake()});
window.addEventListener('pointerdown',keepAwake,{passive:true});

function thumb(id,photoId=''){
 if(photoId){
  const localThumb=actor.engine?.people?.find?.(photoId)?.thumbURL;
  if(localThumb)return localThumb;
 }
 return id==='mei'?'./first.png':'./assets/people/'+id+'/thumb.jpg';
}
function updateNameUI(){
 const n=lookName(look);
 $('name').querySelector('span').textContent=n;
 if(uiLang==='ko'){
  $('chatName').textContent=n+((n.charCodeAt(n.length-1)-44032)%28===0?'와':'과')+'의 대화';
 }else{
  $('chatName').textContent=T('chatWith',{name:n});
 }
}

function createMessageNode(text,who='assistant',streaming=false){
 const feed=$('messages');
 if(who==='notice'){
  const n=el('div','notice',text);feed.append(n);feed.scrollTop=feed.scrollHeight;return n;
 }
 const m=el('div','msg'+(who==='user'?' mine':''));
 const bubble=el('div','bubble'+(streaming?' streaming':''),text);
 const time=el('time','',new Date().toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'}));
 if(who==='user')m.append(time,bubble);
 else{
  const block=el('div'),label=el('div','label',lookName(look)),img=el('img');
  img.alt='';img.src=thumb(look.base,look.photo);
  label.append(time);block.append(label,bubble);m.append(img,block);
 }
 feed.append(m);
 feed.scrollTop=feed.scrollHeight;
 return bubble;
}

function message(text,who='assistant',remember=true){
 const b=createMessageNode(text,who,false);
 if(remember&&(who==='user'||who==='assistant'))history.push({role:who,content:text});
 return b;
}

function pushActionPill(text){
 if(!text)return;
 const pill=el('div','aiAction');
 pill.append(icon('Sparkles'),document.createTextNode(text));
 $('messages').append(pill);
 $('messages').scrollTop=$('messages').scrollHeight;
}

function handleLiveTranscript(role,text,isFinal){
 $('starters').hidden=true;
 const clean=String(text||'').trim();
 if(!clean)return;
 let b=liveBubbles[role];
 if(!b){
  b=createMessageNode(clean,role,!isFinal);
  if(!isFinal)liveBubbles[role]=b;
 }else{
  b.textContent=clean;
  if(isFinal){
   b.classList.remove('streaming');
   liveBubbles[role]=null;
  }
 }
 if(isFinal)history.push({role,content:clean});
 $('messages').scrollTop=$('messages').scrollHeight;
}

function welcomeMessageText(){
 const n=lookName(look);
 if(connMode==='plugin'&&!isMobileClient)return T('welcomePlugin',{name:n});
 return hasActiveProviderReady()?T('welcomeApiReady',{name:n}):T('welcomeApiEmpty',{name:n});
}

function startChat(){
 stopMotion();
 clearTimelineTimers();
 captureAutoAllow=false;
 player.run({expression:'soft',intensity:.75});
 history=[];
 liveBubbles.user=null;liveBubbles.assistant=null;
 $('messages').replaceChildren();
 message(welcomeMessageText(),'assistant',false);
 $('starters').hidden=false;
}
$('restart').onclick=()=>dialog(T('newChatTitle'),hint(T('newChatHint')),btn(T('newChatBtn'),()=>{startChat();close()},'primary'));

function stopMotion(){manual=null;stopDanceMusic();player.run({stop:true})}

function applyCue(cue,show=true){
 if(!ready){queued.push(()=>applyCue(cue,show));return}
 if(cue.stop)stopMotion();
 if(cue.expression==='wink'&&cue.clips.some(c=>c.id==='wink'||c.id==='winkLeft'))cue.expression='soft';
 if(cue.look){
  const switchedBase=cue.look.base&&cue.look.base!==look?.base;
  changeLook(cue.look,false);
  if(switchedBase&&!cue.expression){
   const m=cue.look.mood||look?.mood||'happy';
   cue={...cue,expression:m==='soft'?'happy':m,intensity:.78};
  }
 }
 if(cue.shot&&shots[cue.shot]){actor.setShot(cue.shot);store.set('shot',cue.shot)}
 if(cue.scene&&scenes[cue.scene]){store.set('scene',cue.scene);actor.background(cue.scene).catch(()=>{})}
 if(cue.camera){
  if(cue.camera.reset)actor.resetOrbit();
  if(cue.camera.yaw!==undefined)actor.orbitYaw=cue.camera.yaw;
  if(cue.camera.pitch!==undefined)actor.orbitPitch=cue.camera.pitch;
  if(cue.camera.zoom!==undefined)actor.orbitScale=cue.camera.zoom;
 }
 manual=null;actor.notifyAI(3.6);
 const runMotion=()=>player.run(cue);
 if(cue.look&&actor.updating&&cue.clips?.length)actor.updating.then(runMotion,runMotion);
 else runMotion();
 if(show){
  const summary=[faces[cue.expression],...(cue.clips||[]).map(c=>c.name)].filter(Boolean).join(' · ');
  if(cue.text)message(cue.text,'assistant',true);
  if(cue.look||summary)pushActionPill([cue.look?('외모: '+lookName(cue.look)):'',summary].filter(Boolean).join(' · '));
 }
}

// === Inline [MOMO] Mid-Conversation Cue Sync & Permission-Based Avatar Capture ===
let timelineTimers=[];
function clearTimelineTimers(){
 for(const id of timelineTimers)clearTimeout(id);
 timelineTimers=[];
}
function parseInlineJsonLoose(raw){
 let s=String(raw||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/：/g,':').replace(/，/g,',');
 const a=s.indexOf('{'),b=s.lastIndexOf('}');
 if(a>=0&&b>a)s=s.slice(a,b+1);
 try{return JSON.parse(s)}catch{}
 try{return JSON.parse(s.replace(/'/g,'"'))}catch{}
 try{return JSON.parse(s.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)(\s*:)/g,'$1"$2"$3').replace(/'/g,'"'))}catch{}
 return null;
}
function parseInlineMomoTimeline(rawText){
 const txt=String(rawText||'');
 const re=/(?:\[|【)\s*MOMO\s*(?:\]|】)\s*((?:(?!(?:\[|【)\s*\/?MOMO\s*(?:\]|】))[\s\S])*?)\s*(?:\[|【)\s*\/\s*MOMO\s*(?:\]|】)/gi;
 const matches=[];
 for(const m of txt.matchAll(re)){
  const obj=parseInlineJsonLoose(m[1]);
  if(obj&&typeof obj==='object'&&!Array.isArray(obj)){
   matches.push({start:m.index,end:m.index+m[0].length,command:obj});
  }
 }
 if(!matches.length)return {cleanText:txt.trim(),segments:[]};
 const segments=[];
 let cursor=0;
 for(let i=0;i<matches.length;i++){
  const m=matches[i];
  const before=txt.slice(cursor,m.start).trim();
  if(before){
   if(i===0&&matches.length===1&&!txt.slice(m.end).trim()){
    segments.push({command:m.command,text:before});
    cursor=m.end;
    continue;
   }
   if(segments.length&&!segments.at(-1).text){
    segments.at(-1).text=before;
   }else{
    segments.push({command:null,text:before});
   }
  }
  segments.push({command:m.command,text:''});
  cursor=m.end;
 }
 const tail=txt.slice(cursor).trim();
 if(tail){
  if(segments.length&&!segments.at(-1).text)segments.at(-1).text=tail;
  else segments.push({command:null,text:tail});
 }
 const cleanText=segments.map(s=>s.text).filter(Boolean).join(' ').replace(/[ \t]{2,}/g,' ').trim();
 return {cleanText,segments};
}

let captureAutoAllow=false;
let capturePending=false;
async function deliverCapturedShot(shot,reason,origin){
 const caption=reason
  ?`[현재 Momo 3D 아바타 화면 캡처] (${reason}) — 현재 모습을 보고 자연스럽게 피드백하거나 필요한 부분을 미세 조정해 줘.`
  :'[현재 Momo 3D 아바타 화면 캡처] — 지금 화면에 보이는 내 3D 아바타 모습이야. 보고 느낌이나 다듬고 싶은 점이 있으면 말해 줘!';
 if(origin==='geminiLive'&&geminiLive.active){
  geminiLive.sendImage(shot.base64,shot.mimeType,caption);
  pushActionPill('📷 아바타 화면 캡처 전달됨 (Gemini Live)');
  note('아바타 화면 캡처를 Gemini Live에 보냈어요.');
  return true;
 }
 if(origin==='openaiLive'&&openaiLive.active){
  openaiLive.sendImage(shot.dataUrl,caption);
  pushActionPill('📷 아바타 화면 캡처 전달됨 (OpenAI Live)');
  note('아바타 화면 캡처를 OpenAI 실시간 통화에 보냈어요.');
  return true;
 }
 if(connMode==='plugin'&&!isMobileClient){
  const ok=await sendToWebAiBridge(caption,{image:shot.dataUrl,imageName:'momo-avatar.jpg',bubbleLabel:'📷 현재 아바타 화면 캡처를 웹 AI에 보냈어요.'});
  if(ok)pushActionPill('📷 아바타 화면 캡처 전달됨 (웹 AI)');
  return ok;
 }
 if(activeLive&&activeLive.active){
  if(activeLive===geminiLive)geminiLive.sendImage(shot.base64,shot.mimeType,caption);
  else activeLive.sendImage(shot.dataUrl,caption);
  pushActionPill('📷 아바타 화면 캡처 전달됨');
  return true;
 }
 if(hasActiveProviderReady()){
  pushActionPill('📷 아바타 화면 캡처 전달됨');
  await send(caption,{image:shot,bubbleLabel:'📷 현재 아바타 화면 캡처를 AI에게 보냈어요.'});
  return true;
 }
 note('연결된 AI가 없어 캡처를 보내지 못했어요.');
 return false;
}

async function requestAvatarCapture(req={},origin='bridge',{manualTrigger=false}={}){
 if(!ready||capturePending)return false;
 capturePending=true;
 try{
  if(actor.updating){try{await actor.updating}catch{}}
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const shot=actor.captureSnapshot(720,.86);
  if(!shot){note('아바타 화면 캡처에 실패했어요.');return false}
  const reason=String(req?.reason||'').trim();
  if(manualTrigger){
   return await deliverCapturedShot(shot,reason||'사용자가 직접 현재 모습을 공유함',origin);
  }
  if(captureAutoAllow){
   note('📷 자동 허용됨 · 아바타 화면 캡처를 AI에게 전송합니다.');
   return await deliverCapturedShot(shot,reason,origin);
  }
  const decision=await new Promise(resolve=>{
   let settled=false;
   const finish=v=>{if(settled)return;settled=true;resolve(v)};
   const wrap=el('div');
   const img=el('img','capturePreview');img.src=shot.dataUrl;img.alt='현재 아바타 캡처 미리보기';
   const reasonBox=el('div','captureReason',reason?T('captureReasonLabel',{reason}):T('captureDefaultReason'));
   const row=el('div','toolrow');
   row.append(
    btn(T('captureAllowOnce'),()=>{close();finish('once')},'primary','Check'),
    btn(T('captureAllowSession'),()=>{close();finish('session')},'minor','CheckCheck'),
    btn(T('captureDeny'),()=>{close();finish('deny')},'minor','X')
   );
   wrap.append(
    hint(T('captureHint')),
    reasonBox,img,row
   );
   $('modal').addEventListener('close',()=>finish('deny'),{once:true});
   dialog(T('captureTitle'),wrap);
  });
  if(decision==='deny'){
   note(T('captureDeniedToast'));
   pushActionPill('화면 캡처 요청 거절됨');
   return false;
  }
  if(decision==='session'){
   captureAutoAllow=true;
   note('이번 대화 동안 AI 화면 캡처를 자동 허용했어요.');
  }
  return await deliverCapturedShot(shot,reason,origin);
 }finally{
  capturePending=false;
 }
}

async function send(messageText,{image=null,bubbleLabel=''}={}){
 const text=String(messageText||'').trim();
 if((!text&&!image)||sending)return;
 $('starters').hidden=true;

 const liveEng=activeLive;
 if(liveEng&&liveEng.active&&!image){
  $('message').value='';$('message').style.height='';
  if(!liveEng.sendText(text))note('실시간 세션으로 메시지를 보내지 못했어요.');
  return;
 }

 // Route strictly by the selected connection mode!
 if(connMode==='plugin'&&!isMobileClient){
  $('message').value='';$('message').style.height='';
  await sendToWebAiBridge(text,{image:image?.dataUrl||'',bubbleLabel});
  return;
 }
 if(!hasActiveProviderReady()){
  note('API 키 방식에서는 먼저 API 키를 입력해 주세요.');
  keyDialog();
  return;
 }
 $('message').value='';$('message').style.height='';

 sending=true;$('send').disabled=true;
 const past=history.slice(-14);
 message(bubbleLabel||text,'user',true);
 const waiting=createMessageNode('AI가 생각하고 있어요…','notice');
 let pendingCapture=null;
 try{
  await syncLook();
  const payload={provider,message:text||'현재 아바타 화면을 보고 피드백해 줘.',history:past,...(image?{image}:{})};
  if(provider==='gemini'){payload.key=geminiKey}
  else if(provider==='openai'){payload.key=openaiKey;payload.model=openaiModel}
  else if(provider==='claude'){payload.key=claudeKey;payload.model=claudeModel}
  else if(provider==='custom'){payload.key=customKey;payload.model=customModel;payload.baseUrl=customUrl}
  const cue=await api('chat',payload);
  if(cue.nextVoice&&LIVE_VOICES[cue.nextVoice]){
   selectedVoice=cue.nextVoice;store.set('voice',selectedVoice);
   geminiLive.setVoice(geminiVoiceOf(selectedVoice));webVoice.setPreset(selectedVoice);syncKeyPill();
   pushActionPill('AI가 목소리를 '+selectedVoice+'로 선택했어요');
  }
  const parsedInline=parseInlineMomoTimeline(cue.text||'');
  const displayCue=parsedInline.segments.length?{...cue,text:parsedInline.cleanText}:cue;
  applyCue(displayCue,true);
  if(parsedInline.segments.length){
   const segs=parsedInline.segments;
   const runSegCmd=seg=>{
    if(!seg?.command)return;
    window.MomoAI.design(seg.command).catch(()=>{});
    window.MomoAI.perform(seg.command).catch(()=>{});
    if(seg.command.capture===true&&!pendingCapture)pendingCapture={reason:String(seg.command.capture_reason||seg.command.captureReason||'').trim()};
   };
   clearTimelineTimers();
   if(webVoice.enabled&&(!activeLive||!activeLive.active)){
    webVoice.speakSegments(segs.map(seg=>({text:seg.text,onPlay:seg.command?()=>runSegCmd(seg):null})));
   }else{
    let delay=0;
    for(const seg of segs){
     if(seg.command){
      const d=delay;
      timelineTimers.push(setTimeout(()=>runSegCmd(seg),d));
     }
     delay+=Math.max(1100,Math.min(3600,(seg.text||'').length*45));
    }
   }
  }else if(displayCue.text&&webVoice.enabled&&(!activeLive||!activeLive.active)){
   webVoice.speak(displayCue.text);
  }
  if(cue.captureRequest&&!pendingCapture)pendingCapture=cue.captureRequest;
 }catch(e){
  createMessageNode(e.message||'오류가 발생했어요.','notice');
 }finally{
  sending=false;$('send').disabled=false;waiting.remove();
 }
 if(pendingCapture&&!image){
  requestAvatarCapture(pendingCapture,'apiChat').catch(()=>{});
 }
}

$('composer').onsubmit=e=>{e.preventDefault();send($('message').value)};
$('message').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(e.target.value)}};
$('message').oninput=e=>{e.target.style.height='';e.target.style.height=e.target.scrollHeight+'px'};
for(const b of $('starters').querySelectorAll('button'))b.onclick=()=>send(b.textContent);

function currentFacePayload(src=look){
 const out={};
 if(src?.base&&Object.hasOwn(people,src.base))out.base=src.base;
 if(src?.photo&&/^my-[a-zA-Z0-9_-]{2,40}$/.test(src.photo))out.photo=src.photo;
 else out.photo=null;
 if(src?.color&&Object.hasOwn(colors,src.color))out.color=src.color;
 if(src?.hairDye&&/^#[0-9a-fA-F]{6}$/.test(src.hairDye))out.hairDye=src.hairDye;
 if(src?.lipColor&&/^#[0-9a-fA-F]{6}$/.test(src.lipColor))out.lipColor=src.lipColor;
 if(src?.eyes&&(Object.hasOwn(eyes,src.eyes)||/^#[0-9a-fA-F]{6}$/.test(src.eyes)))out.eyes=src.eyes;
 if(src?.hair&&Object.hasOwn(hairStyles,src.hair))out.hair=src.hair;
 if(src?.beard&&Object.hasOwn(beardStyles,src.beard))out.beard=src.beard;
 if(src?.voice&&typeof src.voice==='string'&&LIVE_VOICES[src.voice])out.voice=src.voice;
 if(src?.mood&&Object.hasOwn(faces,src.mood))out.mood=src.mood;
 if(src?.shape&&typeof src.shape==='object'){
  const sh={};
  for(const [k,v] of Object.entries(src.shape)){
   if(Object.hasOwn(shapeFields,k)&&Number.isFinite(Number(v))){
    sh[k]=Math.max(shapeFields[k].min,Math.min(shapeFields[k].max,Number(v)));
   }
  }
  out.shape=sh;
 }
 if(src?.clothes&&typeof src.clothes==='object'){
  const cl={};
  if(Object.hasOwn(tops,src.clothes.top))cl.top=src.clothes.top;
  if(Object.hasOwn(bottoms,src.clothes.bottom))cl.bottom=src.clothes.bottom;
  if(Object.hasOwn(shoes,src.clothes.shoes))cl.shoes=src.clothes.shoes;
  for(const k of ['topColor','bottomColor','shoeColor']){
   if(typeof src.clothes[k]==='string'&&/^#[0-9a-fA-F]{6}$/.test(src.clothes[k]))cl[k]=src.clothes[k];
  }
  if(Object.keys(cl).length)out.clothes=cl;
 }
 if(src?.glasses&&typeof src.glasses==='object'){
  const gl={};
  if(Object.hasOwn(glassesStyles,src.glasses.style))gl.style=src.glasses.style;
  if(Object.hasOwn(glassesColors,src.glasses.color))gl.color=src.glasses.color;
  if(Object.hasOwn(lensColors,src.glasses.tintColor))gl.tintColor=src.glasses.tintColor;
  for(const [k,lim] of Object.entries(frameLimits)){
   if(Number.isFinite(Number(src.glasses[k])))gl[k]=Math.max(lim.min,Math.min(lim.max,Number(src.glasses[k])));
  }
  if(Object.keys(gl).length)out.glasses=gl;
 }
 return out;
}
function changeLook(next,sync=true){
 prevLook=structuredClone(look);
 look=structuredClone(next);
 syncRestMood(look);
 updateNameUI();
 if(ready)actor.setLook(look).catch(e=>note(e.message));
 if(sync){clearTimeout(saveTimer);saveTimer=setTimeout(syncLook,230)}
}
function syncLook(force=false){
 if(saveTimer||force){
  clearTimeout(saveTimer);saveTimer=0;
  const face=currentFacePayload(look);
  currentLookUpdate=currentLookUpdate.then(()=>api('local',{face})).catch(e=>note(e.message));
 }
 return currentLookUpdate;
}
function editLook(patch){
 const next={...look,...patch};
 if(patch.base&&patch.base!==look.base)delete next.name;
 changeLook(next,true);
}
function play({expression,actions,clips,intensity=1}){
 if(!ready){queued.push(()=>play({expression,actions,clips,intensity}));return}
 manual=null;actor.notifyAI(3.0);
 if(actions)clips=actions.map(id=>{const p=[...moves,...(info.customs||[])].find(m=>m.id===id);return p?{id,name:p.name,frames:p.frames||framesFor(id)}:null}).filter(Boolean);
 player.run({expression,clips,...(expression?{intensity}:{})});
}

// === Pulldown Sub-Dialogs ===

function keyDialog(initialTab=provider){
 let tab=initialTab;
 const wrap=el('div');
 const draft={
  geminiKey,geminiLiveModel,openaiKey,claudeKey,openaiModel,claudeModel,
  customUrl,customKey,customModel,selectedVoice,openaiVoice
 };

 const modeBar=isMobileClient?null:el('div','seg');
 if(modeBar){
  modeBar.style.gridTemplateColumns='repeat(2,1fr)';
  modeBar.append(
   btn('대화창 연결 (크롬 플러그인 · PC 전용)',()=>{setConnMode('plugin',{announce:false});close();bridgeHelpDialog()},'','Cable'),
   btn('API 키 방식 (현재)',()=>{setConnMode('api',{announce:false})},'active','Sparkles')
  );
 }
 const modeDetail=el('div','modeDetailBox');
 modeDetail.innerHTML='<strong>API 키 방식 안내</strong><ul><li><b>추천 대상</b>: 모바일 사용자 또는 크롬 플러그인 설치 없이 바로 쓰고 싶을 때</li><li><b>전용 기능</b>: 화면 오른쪽 위 <b>[실시간 통화]</b> 음성 대화 지원 (Gemini Live · OpenAI Realtime)</li><li><b>안심 보관</b>: API 키는 현재 기기 브라우저에만 저장되며 외부 서버에 남지 않습니다.</li></ul>';
 const render=()=>{
  wrap.replaceChildren(...(modeBar?[modeBar,modeDetail]:[modeDetail]));
  // Saved key status badges
  const badges=el('div','keyBadges');
  badges.append(
   el('span','keyBadge'+(draft.geminiKey?' on':''),'Gemini '+(draft.geminiKey?'✓':'미입력')),
   el('span','keyBadge'+(draft.openaiKey?' on':''),'OpenAI '+(draft.openaiKey?'✓':'미입력')),
   el('span','keyBadge'+(draft.claudeKey?' on':''),'Claude '+(draft.claudeKey?'✓':'미입력')),
   el('span','keyBadge'+(draft.customUrl&&draft.customKey?' on':''),'기타 API '+(draft.customUrl&&draft.customKey?'✓':'미설정'))
  );
  wrap.append(badges);

  const tabs=el('div','seg');
  for(const [id,label] of [['gemini','Gemini'],['openai','OpenAI'],['claude','Claude'],['custom','기타 API']]){
   tabs.append(btn(label,()=>{tab=id;render()},tab===id?'active':''));
  }
  wrap.append(tabs);

  const error=el('p','error');

  if(tab==='gemini'){
   const inp=el('input','field');inp.type='password';inp.autocomplete='off';inp.value=draft.geminiKey;inp.placeholder='Gemini API 키 (AIza…)';
   inp.oninput=()=>{draft.geminiKey=inp.value.trim()};
   const link=el('a','link','Google AI Studio 무료 키 발급 →');
   link.href='https://aistudio.google.com/apikey';link.rel='noreferrer';link.target='_blank';
   const vOpts=Object.fromEntries(Object.entries(LIVE_VOICES).map(([k,v])=>[k,v.label]));
   wrap.append(
    heading('Google Gemini (실시간 음성 통화 + 채팅 · 무료 가능)'),
    hint('gemini-4-live 우선 + 초저지연 VAD/사고 최소화 튜닝으로 빠르게 대답합니다.'),
    link,inp,
    field('실시간 모델',select(LIVE_MODEL_PRESETS,LIVE_MODEL_PRESETS[draft.geminiLiveModel]?draft.geminiLiveModel:'gemini-4-live',v=>{draft.geminiLiveModel=v})),
    field('기본 목소리',select(vOpts,draft.selectedVoice,v=>{draft.selectedVoice=v}))
   );
  }else if(tab==='openai'){
   const inp=el('input','field');inp.type='password';inp.autocomplete='off';inp.value=draft.openaiKey;inp.placeholder='OpenAI API 키 (sk-…)';
   inp.oninput=()=>{draft.openaiKey=inp.value.trim()};
   const mInp=el('input','field');mInp.value=draft.openaiModel;mInp.placeholder='gpt-4.1-mini';
   mInp.oninput=()=>{draft.openaiModel=mInp.value.trim()};
   const link=el('a','link','OpenAI API 키 발급 →');
   link.href='https://platform.openai.com/api-keys';link.rel='noreferrer';link.target='_blank';
   const vOpts=Object.fromEntries(Object.entries(OPENAI_VOICES).map(([k,v])=>[k,v.label]));
   wrap.append(
    heading('OpenAI GPT (실시간 음성 통화 WebRTC + 채팅)'),
    hint('OpenAI Realtime WebRTC로 실시간 음성 통화가 가능하며, 텍스트 채팅도 함께 지원합니다.'),
    link,inp,
    field('실시간 목소리',select(vOpts,draft.openaiVoice,v=>{draft.openaiVoice=v})),
    field('채팅 모델',mInp)
   );
  }else if(tab==='claude'){
   const inp=el('input','field');inp.type='password';inp.autocomplete='off';inp.value=draft.claudeKey;inp.placeholder='Claude API 키 (sk-ant-…)';
   inp.oninput=()=>{draft.claudeKey=inp.value.trim()};
   const mInp=el('input','field');mInp.value=draft.claudeModel;mInp.placeholder='claude-sonnet-4-20250514';
   mInp.oninput=()=>{draft.claudeModel=mInp.value.trim()};
   const link=el('a','link','Anthropic Console 키 발급 →');
   link.href='https://console.anthropic.com/settings/keys';link.rel='noreferrer';link.target='_blank';
   wrap.append(
    heading('Anthropic Claude (채팅 + 자율 아바타 제어)'),
    hint('Claude가 대화하며 스스로 아바타의 얼굴·의상·표정·동작을 제어합니다. (실시간 음성 통화는 Gemini 또는 OpenAI 키와 함께 사용 가능)'),
    link,inp,
    field('모델',mInp)
   );
  }else{
   const presets=el('div','chips');
   for(const [label,u,m] of [
    ['xAI Grok','https://api.x.ai/v1','grok-3-mini'],
    ['Groq','https://api.groq.com/openai/v1','llama-3.3-70b-versatile'],
    ['OpenRouter','https://openrouter.ai/api/v1','google/gemini-2.5-flash'],
    ['DeepSeek','https://api.deepseek.com/v1','deepseek-chat']
   ]){
    presets.append(btn(label,()=>{draft.customUrl=u;draft.customModel=m;render()}));
   }
   const uInp=el('input','field');uInp.value=draft.customUrl;uInp.placeholder='https://openrouter.ai/api/v1';
   uInp.oninput=()=>{draft.customUrl=uInp.value.trim()};
   const kInp=el('input','field');kInp.type='password';kInp.autocomplete='off';kInp.value=draft.customKey;kInp.placeholder='API 키 입력';
   kInp.oninput=()=>{draft.customKey=kInp.value.trim()};
   const mInp=el('input','field');mInp.value=draft.customModel;mInp.placeholder='모델명 (예: google/gemini-2.5-flash, grok-3-mini)';
   mInp.oninput=()=>{draft.customModel=mInp.value.trim()};
   wrap.append(
    heading('OpenAI 호환 클라우드 AI'),
    hint('Grok·Groq·OpenRouter·DeepSeek 등 표준 HTTPS API를 지원하는 AI를 바로 연결할 수 있어요.'),
    presets,
    field('API 주소',uInp),
    field('모델명',mInp),
    field('API 키',kInp)
   );
  }

  const saveBtn=btn('이 AI로 저장 · 사용',()=>{
   // Smart prefix auto-detection if pasted into wrong tab
   if(tab==='openai'&&draft.openaiKey.startsWith('AIza')){draft.geminiKey=draft.openaiKey;draft.openaiKey='';tab='gemini'}
   else if(tab==='openai'&&draft.openaiKey.startsWith('sk-ant-')){draft.claudeKey=draft.openaiKey;draft.openaiKey='';tab='claude'}
   else if(tab==='gemini'&&draft.geminiKey.startsWith('sk-ant-')){draft.claudeKey=draft.geminiKey;draft.geminiKey='';tab='claude'}
   else if(tab==='gemini'&&draft.geminiKey.startsWith('sk-')){draft.openaiKey=draft.geminiKey;draft.geminiKey='';tab='openai'}

   if(tab==='gemini'&&!draft.geminiKey){error.textContent='Gemini API 키(AIza…)를 입력해 주세요.';return}
   if(tab==='openai'&&!draft.openaiKey){error.textContent='OpenAI API 키(sk-…)를 입력해 주세요.';return}
   if(tab==='claude'&&!draft.claudeKey){error.textContent='Claude API 키(sk-ant-…)를 입력해 주세요.';return}
   if(tab==='custom'&&!draft.customUrl){error.textContent='API 엔드포인트 주소를 입력해 주세요.';return}

   provider=tab;
   geminiKey=draft.geminiKey;geminiLiveModel=draft.geminiLiveModel||'gemini-4-live';
   openaiKey=draft.openaiKey;claudeKey=draft.claudeKey;
   openaiModel=draft.openaiModel||'gpt-4.1-mini';
   claudeModel=draft.claudeModel||'claude-sonnet-4-20250514';
   customUrl=draft.customUrl||'https://openrouter.ai/api/v1';
   customKey=draft.customKey;
   customModel=draft.customModel||'google/gemini-2.5-flash';
   selectedVoice=draft.selectedVoice;
   openaiVoice=draft.openaiVoice;

   store.set('provider',provider);
   store.set('geminiKey',geminiKey);store.set('geminiLiveModel',geminiLiveModel);
   store.set('openaiKey',openaiKey);store.set('claudeKey',claudeKey);
   store.set('openaiModel',openaiModel);store.set('claudeModel',claudeModel);
   store.set('customUrl',customUrl);store.set('customKey',customKey);store.set('customModel',customModel);
   store.set('voice',selectedVoice);store.set('openaiVoice',openaiVoice);
   geminiLive.setVoice(geminiVoiceOf(selectedVoice));geminiLive.setPreferredModel(geminiLiveModel);openaiLive.setVoice(openaiVoice);webVoice.setPreset(selectedVoice);
   setConnMode('api',{announce:false});
   close();
   const names={gemini:'Gemini',openai:'OpenAI',claude:'Claude',custom:'호환 AI'};
   note(names[provider]+' 연결 설정을 저장했어요!');
  },'primary','Check');

  const clearBtn=btn('현재 탭 키 지우기',()=>{
   if(tab==='gemini'){draft.geminiKey='';geminiKey='';store.set('geminiKey','');geminiLive.stop(true)}
   else if(tab==='openai'){draft.openaiKey='';openaiKey='';store.set('openaiKey','');openaiLive.stop(true)}
   else if(tab==='claude'){draft.claudeKey='';claudeKey='';store.set('claudeKey','')}
   else{draft.customKey='';customKey='';store.set('customKey','')}
   syncKeyPill();render();note('키를 삭제했어요.');
  },'minor','Trash2');

  const row=el('div','toolrow');row.append(saveBtn,clearBtn);
  wrap.append(error,row);
 };
 render();
 dialog('AI 연결 · API 키 관리',wrap);
}

async function bridgeHelpDialog(){
 const wrap=el('div');
 const modeBar=el('div','seg');
 modeBar.style.gridTemplateColumns='repeat(2,1fr)';
 modeBar.append(
  btn('대화창 연결 · 플러그인 (추천 · 현재)',()=>{setConnMode('plugin',{announce:false})},'active','Cable'),
  btn('API 키 방식 (모바일 · 실시간 통화)',()=>{setConnMode('api',{announce:false});close();keyDialog()},'','Sparkles')
 );
 const modeDetail=el('div','modeDetailBox');
 modeDetail.innerHTML='<strong>대화창 연결(크롬 플러그인) 방식 안내</strong><ul><li><b>핵심 장점</b>: API 키 발급·결제 없이 평소 쓰는 ChatGPT · Gemini · DeepSeek · Claude · Kimi · Grok 웹 대화창을 그대로 3D 아바타와 연동합니다.</li><li><b>화면 정리</b>: API 전용 [실시간 통화] 버튼을 숨기고, 대화창 연동에 필요한 [말하기]·[TTS]·[방 코드]만 깔끔하게 표시합니다.</li><li><b>지원 환경</b>: <b>PC 크롬·엣지·Brave 전용</b> (모바일 브라우저에서는 크롬 확장이 지원되지 않아 자동으로 API 키 방식이 적용됩니다).</li></ul>';
 const infoBox=el('div','card');
 infoBox.append(hint('웹 서비스 접속 주소 확인 중…'));
 const roomInput=el('input','field');
 roomInput.placeholder='방 코드 (비워두면 기본 방 · 여러 사람/PC 동시 사용 시 구분)';
 roomInput.value=bridgeRoom==='default'?'':bridgeRoom;
 const dlBtn=btn('크롬 확장 패키지 다운로드 (.zip)',()=>{
  const a=document.createElement('a');
  a.href='/download/momo-web-ai-bridge.zip';
  a.download='momo-web-ai-bridge-v1.2.6.zip';
  a.click();
  note('크롬 확장 패키지(.zip) 다운로드를 시작했어요!');
 },'primary','Download');
 const roomRow=el('div','toolrow');
 roomRow.append(
  dlBtn,
  btn('방 코드 적용',()=>{
   const next=roomInput.value.trim().toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,24)||'default';
   bridgeRoom=next;
   store.set('bridgeRoom',next==='default'?'':next);
   connectBridge();
   note(next==='default'?'기본 방으로 연결했어요.':'방 코드 "'+next+'"(으)로 연결했어요. 크롬 확장 팝업에도 같은 방 코드를 입력해 주세요.');
  },'minor','Check')
 );
 const pre=el('pre','',getWebAiBridgePrompt());
 const row=el('div','toolrow');
 row.append(
  btn('프롬프트 복사',()=>{copyWebPrompt()},'primary','Copy'),
  btn('손 흔들기 테스트',()=>{window.MomoAI.applyBridge({source:'테스트',text:'브릿지 동작 확인 완료!',command:{expression:'happy',actions:['handWave']}});close()},'minor','Play')
 );
 wrap.append(
  modeBar,
  modeDetail,
  heading('1단계 · 크롬 플러그인 다운로드 & 1분 설치'),
  hint('① 아래 버튼으로 ZIP 다운로드 → 압축 풀기 ② 크롬/Brave 주소창에 chrome://extensions 입력 → 오른쪽 위 [개발자 모드] 켜기 ③ [압축해제된 확장 프로그램 로드]에서 압축 푼 폴더 선택 ④ 확장 팝업에서 웹 AI 탭(DeepSeek·Gemini·ChatGPT·Kimi 등) 연결!'),
  roomRow,
  heading('2단계 · 웹 서비스 주소 & 방 코드 (다른 사람과 대화 분리)'),
  infoBox,
  roomInput,
  heading('3단계 · 웹 AI 채팅창 규칙 프롬프트'),
  pre,row
 );
 dialog('크롬 확장 다운로드 · 웹 AI 연동',wrap);
 try{
  const h=await fetch('/healthz?room='+encodeURIComponent(bridgeRoom)).then(r=>r.json());
  infoBox.replaceChildren();
  const suffix=bridgeRoom&&bridgeRoom!=='default'?('/?room='+encodeURIComponent(bridgeRoom)):'';
  const publicAddr=(h.publicUrl||location.origin)+suffix;
  const line=el('div','line');
  const txt=el('span','','공개 웹 주소: '+publicAddr);
  txt.style.fontSize='12.5px';txt.style.wordBreak='break-all';
  line.append(txt,btn('복사',()=>{navigator.clipboard.writeText(publicAddr).then(()=>note('주소를 복사했어요: '+publicAddr)).catch(()=>{})},'minor','Copy'));
  infoBox.append(line);
 }catch{
  infoBox.replaceChildren(hint('현재 접속 주소: '+location.origin));
 }
}

function pickTile(id,display,selectSaved=false){
 const b=btn(display,async()=>{
  close();await syncLook();
  const {cue}=await api('local',selectSaved?{selectFace:display}:{face:{base:id,photo:null}});
  changeLook(cue.look,false);
 },'faceTile'+((selectSaved?look.name===display:id===look.base&&!look.name&&!look.photo)?' selected':''));
 const img=el('img');img.src=thumb(id);img.alt='';b.prepend(img);return b;
}

async function facePickerDialog(){
 const wrap=el('div');
 const topActions=el('div','toolrow');
 topActions.append(
  btn(T('menuSave'),()=>{close();saveFaceDialog()},'primary','Bookmark'),
  btn(T('menuPhoto'),()=>{close();photoFaceDialog()},'minor','ScanFace'),
  btn(T('menuLook'),()=>{close();lookEditorDialog()},'minor','UserRoundPen'),
  btn(uiLang==='ko'?'이름 변경':'Rename',()=>{close();renameDialog(look.name)},'minor','SquarePen')
 );
 wrap.append(topActions);

 const pubBox=el('div','chips');
 pubBox.append(hint('Loading…'));
 wrap.append(heading(T('publicGalleryHead')),pubBox);

 if(info.looks.length){
  const items=el('div','chips');
  for(const item of info.looks){
   items.append(btn((item.photo?'📷 ':'')+item.name,async()=>{
    close();await syncLook();
    const {cue}=await api('local',{selectFace:item.name});
    if(cue.look){
     changeLook(cue.look,false);
     if(cue.look.voice&&LIVE_VOICES[cue.look.voice]){
      selectedVoice=cue.look.voice;store.set('voice',selectedVoice);webVoice.setPreset(selectedVoice);geminiLive.setVoice(geminiVoiceOf(selectedVoice));
     }
    }
   },look.name===item.name?'active':''));
  }
  wrap.append(heading(T('savedLocalHead')),items);
 }

 const presetChips=el('div','chips');
 for(const [pid,pr] of Object.entries(CHARACTER_PRESETS)){
  const shortLabel=uiLang==='ko'?pr.label:(pid+' · '+pr.en);
  presetChips.append(btn(shortLabel,async()=>{
   close();
   await window.MomoAI.design({preset:pid,name:pr.label.split(' · ')[0]});
  }));
 }
 wrap.append(heading(T('curatedPresetsHead')),presetChips);

 const grid=el('div','grid');
 grid.append(...Object.entries(people).map(([k,v])=>pickTile(k,v)));
 wrap.append(heading(T('basesHead')),grid);
 dialog(T('menuFaces'),wrap);

 const renderPublic=list=>{
  pubBox.replaceChildren();
  if(!list.length){
   pubBox.append(hint(T('publicGalleryEmpty')));
   return;
  }
  const myTokens=getPubTokens();
  for(const item of list){
   const holder=el('span','pubChipWrap');
   const label=item.author?`${item.name} (${item.author})`:item.name;
   const loadBtn=btn('🌍 '+label,async()=>{
    close();await syncLook();
    const face={...item.look,photo:null};
    const {cue}=await api('local',{face});
    if(cue?.look){
     changeLook({...cue.look,name:item.name},false);
     if(item.look?.voice&&LIVE_VOICES[item.look.voice]){
      selectedVoice=item.look.voice;store.set('voice',selectedVoice);webVoice.setPreset(selectedVoice);geminiLive.setVoice(geminiVoiceOf(selectedVoice));
     }
     note('🌍 "'+item.name+'"');
    }
   },look.name===item.name?'active':'');
   holder.append(loadBtn);
   if(myTokens[item.id]){
    const del=el('button','pubDelBtn','×');
    del.type='button';del.title='Delete';
    del.onclick=async e=>{
     e.stopPropagation();
     try{await deletePublicPreset(item.id);renderPublic(publicPresets);note('Deleted "'+item.name+'"')}
     catch(err){note(err.message)}
    };
    holder.append(del);
   }
   pubBox.append(holder);
  }
 };
 renderPublic(publicPresets);
 fetchPublicPresets().then(renderPublic).catch(()=>{});
}
$('name').onclick=facePickerDialog;

const PHOTO_PHRASES={
 read:'사진을 읽고 있어요',
 find:'얼굴을 찾고 있어요',
 shape:'3D 얼굴형을 맞추고 있어요',
 skin:'피부와 눈을 만들고 있어요',
 hair:'머리와 색상을 맞추고 있어요'
};
const PHOTO_ERRORS={
 unreadable:'사진을 열 수 없어요. JPG 또는 PNG를 선택해 주세요.',
 'no-face':'얼굴을 찾지 못했어요. 밝은 정면 사진을 골라 주세요.',
 'too-small':'얼굴이 너무 작아요. 얼굴이 크게 찍힌 사진으로 시도해 주세요.',
 'too-turned':'양쪽 눈이 다 보이는 정면 사진을 골라 주세요.',
 covered:'얼굴이 가려져 있어요. 마스크나 손으로 가리지 않은 사진을 골라 주세요.',
 'cut-off':'얼굴 전체가 나온 사진을 골라 주세요.',
 model:'사진 얼굴 모델을 불러올 수 없어요. 페이지를 새로고침 후 다시 시도해 주세요.',
 memory:'메모리가 부족해요. 더 작은 사진으로 시도해 주세요.',
 failed:'얼굴을 만들지 못했어요. 다른 사진으로 시도해 주세요.'
};

function photoFaceDialog(){
 const wrap=el('div');
 let job=null;
 const fileInput=el('input');
 fileInput.type='file';fileInput.accept='image/*';fileInput.hidden=true;

 const workBox=el('div','photoWork');workBox.hidden=true;
 const statusLabel=el('p','','얼굴 모델 준비 중');
 const progress=el('progress');progress.max=1;progress.value=0;
 const choicesBox=el('div','photoChoices');
 const cancelBtn=btn('취소',()=>{job?.abort()},'minor','X');
 workBox.append(statusLabel,progress,choicesBox,cancelBtn);
 const errBox=el('p','error');

 const listBox=el('div','photoSavedList');
 const openBtn=btn('사진 파일 선택 (JPG · PNG)',()=>{
  if(!ready||actor.busy||job){note('아바타 준비가 끝나면 다시 시도해 주세요.');return}
  fileInput.click();
 },'primary','ScanFace');

 const applyPhotoEntry=async(entry)=>{
  if(!entry)return;
  const {hair,glasses,eyes:iris}=entry.params||{};
  const safeClothes={...(look.clothes||{})};
  if(!safeClothes.top){safeClothes.top='silkblouse';safeClothes.topColor=safeClothes.topColor||'#f5ebd6'}
  if(!safeClothes.bottom||safeClothes.bottom==='none'){safeClothes.bottom='jeans';safeClothes.bottomColor=safeClothes.bottomColor||'#222c43'}
  const patch={
   base:look.base||'mei',
   photo:entry.id,
   hair:Object.hasOwn(hairStyles,hair?.style)?hair.style:(look.hair||'longwavy'),
   color:'natural',
   eyes:Object.hasOwn(eyes,iris?.color)?iris.color:'darkbrown',
   glasses:Object.hasOwn(glassesStyles,glasses?.style)?{...clearFrame,style:glasses.style}:{...clearFrame},
   clothes:safeClothes,
   shape:{}
  };
  const saveName=entry.name.replace(/[^가-힣a-zA-Z0-9 _-]/g,'').trim().slice(0,22)||'사진얼굴';
  const {cue}=await api('local',{face:patch,saveFaceAs:saveName});
  if(cue.look)changeLook(cue.look,false);
 };

 const renderSaved=()=>{
  listBox.replaceChildren();
  const entries=(actor.engine?.people?.list||[]).filter(e=>e.local&&!e.baked);
  if(!entries.length){
   listBox.append(hint('아직 사진으로 만든 3D 얼굴이 없어요. 위 버튼으로 정면 사진을 고르면 브라우저 안에서 바로 3D 얼굴이 생성됩니다.'));
   return;
  }
  for(const entry of entries){
   const row=el('div','photoSavedRow');
   const nm=el('span','photoName','📷 '+entry.name);
   const useBtn=btn('적용',async()=>{
    try{await applyPhotoEntry(entry);close();note('"'+entry.name+'" 얼굴을 적용했어요.')}
    catch(e){note(e.message||'적용하지 못했어요.')}
   },look.photo===entry.id?'primary':'minor');
   const delBtn=btn('삭제',async()=>{
    if(!confirm('"'+entry.name+'" 3D 얼굴을 이 브라우저에서 삭제할까요?'))return;
    try{
     if(look.photo===entry.id){
      const {cue}=await api('local',{face:{base:look.base||'mei',photo:null}});
      if(cue.look)changeLook(cue.look,false);
      await actor.updating;
     }
     await actor.engine.people.remove(entry.id);
     renderSaved();
     note('사진 얼굴을 삭제했어요.');
    }catch(e){note(e.message||'삭제하지 못했어요.')}
   },'minor','Trash2');
   row.append(nm,useBtn,delBtn);
   listBox.append(row);
  }
 };

 const chooseFace=(facesList,photo)=>new Promise(resolve=>{
  statusLabel.textContent='사진 속 얼굴이 여러 명이에요. 만들 얼굴을 골라 주세요.';
  const pic=document.createElement('canvas');pic.width=photo.width;pic.height=photo.height;
  pic.getContext('2d').putImageData(new ImageData(photo.data,photo.width,photo.height),0,0);
  const sorted=facesList.map((f,i)=>({i,box:f.box})).sort((a,b)=>a.box[0]-b.box[0]);
  choicesBox.replaceChildren();
  sorted.forEach(({i,box:[x,y,w,h]},n)=>{
   const b=document.createElement('button');b.type='button';
   const preview=document.createElement('canvas');preview.width=preview.height=152;
   const d=Math.max(w,h)*1.65;
   preview.getContext('2d').drawImage(pic,x+w/2-d/2,y+h/2-d*.56,d,d,0,0,152,152);
   b.append(preview,document.createTextNode((n+1)+'번 얼굴'));
   b.onclick=()=>{choicesBox.replaceChildren();resolve(i)};
   choicesBox.append(b);
  });
  pic.width=0;
  job.signal.addEventListener('abort',()=>resolve(null),{once:true});
 });

 fileInput.onchange=async()=>{
  const source=fileInput.files?.[0];fileInput.value='';
  if(!source||job)return;
  errBox.textContent='';
  if(source.size>40*1024*1024){errBox.textContent='40MB 이하의 사진을 선택해 주세요.';note('40MB 이하의 사진을 선택해 주세요.');return}
  job=new AbortController();const {signal}=job;
  openBtn.disabled=true;workBox.hidden=false;progress.value=0;statusLabel.textContent='얼굴 모델 준비 중…';
  try{
   const {fromPhoto}=await import('./photohuman/photo/person.js');
   const data=await fromPhoto(actor.engine,source,{
    prepareOnly:true,group:true,signal,choose:chooseFace,
    onStep:(k,{fraction})=>{
     const idx=Object.keys(PHOTO_PHRASES).indexOf(k);
     statusLabel.textContent=PHOTO_PHRASES[k]||'마무리 중…';
     progress.value=(Math.max(0,idx)+fraction)/5;
    }
   });
   if(signal.aborted)return;
   cancelBtn.disabled=true;statusLabel.textContent='이 브라우저에 저장 중…';progress.value=1;
   const storePeople=actor.engine.people;
   const num=1+storePeople.list.filter(x=>x.local&&!x.baked).length;
   const entry=await storePeople.add({...data,name:'사진 얼굴 '+num});
   await applyPhotoEntry(entry);
   renderSaved();
   close();
   note(entry.saved?'사진 얼굴을 3D 아바타로 만들고 저장했어요! 외모 편집에서 더 다듬을 수 있어요.':'사진 얼굴을 적용했어요. (브라우저 저장공간 부족으로 이번 창에서만 유지)');
  }catch(e){
   if(!signal.aborted){
    console.warn('photo error',e);
    const msg=PHOTO_ERRORS[e?.code]||PHOTO_ERRORS.failed;
    errBox.textContent=msg+(e?.code&&!PHOTO_ERRORS[e.code]?' ('+e.code+')':'');
    note(msg);
   }
  }finally{
   choicesBox.replaceChildren();openBtn.disabled=false;cancelBtn.disabled=false;workBox.hidden=true;job=null;
  }
 };

 renderSaved();
 wrap.append(
  hint('사진은 외부 서버로 전송되지 않고 브라우저 안에서만 3D 얼굴로 변환·저장됩니다. 밝은 정면 사진일수록 닮게 나와요.'),
  fileInput,openBtn,workBox,errBox,
  heading('이 브라우저에 저장된 사진 얼굴'),
  listBox
 );
 dialog('사진으로 3D 얼굴 만들기',wrap);
}

function renameDialog(targetName=look.name){
 const input=el('input','field'),failure=el('p','error');
 input.placeholder='새 이름 (1~23자)';input.maxLength=23;input.value=targetName||lookName(look);
 const ok=btn('이름 변경',async()=>{
  try{
   clearTimeout(saveTimer);saveTimer=0;
   const to=input.value.trim();
   const face=currentFacePayload(look);
   const payload=targetName?{face,renameFace:{from:targetName,to}}:{face,renameFace:to};
   const {cue}=await api('local',payload);
   if(cue.look){look=structuredClone(cue.look);updateNameUI()}
   close();note('이름을 "'+to+'"(으)로 바꿨어요.');
  }catch(e){failure.textContent=e.message}
 },'primary','Check');
 const buttons=[ok];
 if(targetName&&info.looks.some(x=>x.name===targetName)){
  buttons.push(btn('저장 삭제',async()=>{
   try{
    const {cue}=await api('local',{deleteFace:targetName});
    if(cue.look){look=structuredClone(cue.look);updateNameUI()}
    close();note('"'+targetName+'" 저장을 삭제했어요.');
   }catch(e){failure.textContent=e.message}
  },'minor','Trash2'));
 }
 const row=el('div','toolrow');row.append(...buttons);
 dialog('캐릭터 이름 변경',input,failure,row);
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)ok.click()};input.focus();input.select();
}

function lookEditorDialog(){
 let activeGroup='얼굴형';
 const wrap=el('div');
 const render=()=>{
  wrap.replaceChildren();
  const topTools=el('div','chips');
  topTools.append(
   btn('랜덤 얼굴',()=>{changeLook(randomLook());render()},'minor','Dices'),
   btn('랜덤 의상',()=>{changeLook({...look,clothes:randomOutfit(genderOfBase(look.base))});render()},'minor','Palette'),
   btn('이전으로',()=>{if(prevLook){changeLook(prevLook);render()}else note('이전 변경이 없어요.')},'minor','Undo2'),
   btn('초기화',()=>{changeLook(defaultLook(look.base));render()},'minor','RotateCcw'),
   btn('사진으로 만들기',()=>{close();photoFaceDialog()},'minor','ScanFace'),
   btn('현재 모습 저장',()=>{close();saveFaceDialog()},'primary','Bookmark')
  );
  wrap.append(hint('평소에는 AI에게 말로 얼굴·옷 변경을 맡기면 됩니다. 직접 세밀하게 만질 때만 사용해 주세요.'),topTools);

  const moodOpts=Object.fromEntries(Object.entries(REST_MOOD_PRESETS).map(([k,v])=>[k,uiLang==='ko'?v.label:v.en]));
  const moodCard=el('div','card');
  moodCard.append(
   heading(uiLang==='ko'?'기본 인상 (평소 표정)':'Default Resting Impression'),
   field(uiLang==='ko'?'기본 인상':'Impression',select(moodOpts,look.mood||'soft',v=>{
    editLook({mood:v});
    player.setRestMood(v);
    actor.restMood=v;
    player.run({expression:v,intensity:REST_MOOD_PRESETS[v]?.strength??.75});
   }))
  );
  wrap.append(moodCard);

  const cl=look.clothes||{},orig=actor.orig?.clothes||{};
  const outfitCard=el('div','card');
  outfitCard.append(heading('의상'));
  for(const [k,label,options,val] of [
   ['top','상의 · 원피스',tops,cl.top||orig.top||'sweatshirt'],
   ['topColor','상의 색상',topColors,cl.topColor||'#e6e5e0'],
   ['bottom','하의',bottoms,cl.bottom||orig.bottom||'jeans'],
   ['bottomColor','하의 색상',bottomColors,cl.bottomColor||'#222c43'],
   ['shoes','신발',shoes,cl.shoes||orig.shoes||'sneakers'],
   ['shoeColor','신발 색상',shoeColors,cl.shoeColor||'#eeeeea']
  ]){
   outfitCard.append(field(label,select(options,val,v=>editLook({clothes:{...look.clothes,[k]:v}}))));
  }
  wrap.append(outfitCard);

  const gl={...clearFrame,...look.glasses};
  const glCard=el('div','card');
  glCard.append(heading('안경 · 선글라스'));
  glCard.append(
   field('스타일',select(glassesStyles,gl.style,v=>{editLook({glasses:{...gl,style:v}});render()})),
   field('테 색상',select(glassesColors,gl.color,v=>editLook({glasses:{...gl,color:v}}))),
   slider('선글라스 농도',frameLimits.tint,gl.tint,v=>editLook({glasses:{...gl,tint:v}}))
  );
  wrap.append(glCard);

  const groupRow=el('div','chips');
  for(const g of ['얼굴형','체형','눈','코와 입','머리','피부']){
   groupRow.append(btn(g,()=>{activeGroup=g;render()},activeGroup===g?'active':''));
  }
  wrap.append(heading('얼굴 · 체형 세부 조정'),groupRow);
  if(activeGroup==='머리'||activeGroup==='눈'){
   const list=activeGroup==='머리'?[['hair','머리 모양',hairStyles],['color','머리 색',colors],['beard','수염',beardStyles]]:[['eyes','눈동자',eyes]];
   for(const [k,label,options] of list){
    const fallback=k==='hair'?(actor.orig?.hair?.style||'bob'):k==='beard'?(actor.orig?.beard?.style||'none'):k==='eyes'?(actor.orig?.eyes?.color||'darkbrown'):'natural';
    wrap.append(field(label,select(options,look[k]||fallback,v=>editLook({[k]:v}))));
   }
  }
  for(const [k,v] of Object.entries(shapeFields)){
   if(v.category!==activeGroup)continue;
   const start=look.shape?.[k]??actor.orig?.skin?.[k]??actor.h?.sliders.face[k]??actor.h?.sliders.body[k]??v.initial;
   wrap.append(slider(v.label,v,start,n=>editLook({shape:{...look.shape,[k]:n}})));
  }
 };
 render();
 dialog('외모 · 의상 수동 편집',wrap);
}

function saveFaceDialog(){
 const input=el('input','field'),authorInp=el('input','field'),failure=el('p','error');
 input.placeholder=T('saveNamePh');input.maxLength=32;
 if(look.name)input.value=look.name;
 authorInp.placeholder=T('saveAuthorPh');authorInp.maxLength=24;
 authorInp.value=store.get('pubAuthor','');

 const saveLocal=async()=>{
  failure.textContent='';
  try{
   clearTimeout(saveTimer);saveTimer=0;
   const to=input.value.trim();
   if(!to){failure.textContent=T('saveNamePh');return}
   const face={...currentFacePayload(look),voice:selectedVoice};
   const {cue}=await api('local',{face,saveFaceAs:to});
   if(cue.look){look=structuredClone(cue.look);updateNameUI()}
   close();note(T('saveLocalOk',{name:to}));
  }catch(e){failure.textContent=e.message}
 };

 const savePublic=async()=>{
  failure.textContent='';
  try{
   clearTimeout(saveTimer);saveTimer=0;
   const to=input.value.trim();
   if(!to){failure.textContent=T('saveNamePh');return}
   const author=authorInp.value.trim();
   if(author)store.set('pubAuthor',author);
   const face={...currentFacePayload(look),voice:selectedVoice};
   const {cue}=await api('local',{face,saveFaceAs:to});
   if(cue.look){look=structuredClone(cue.look);updateNameUI()}
   await publishPublicPreset({name:to,author,lookObj:cue.look||look,voice:selectedVoice});
   close();note(T('savePublicOk',{name:to}));
  }catch(e){failure.textContent=e.message}
 };

 const copyLink=async()=>{
  const url=buildShareLookUrl(input.value.trim()||look.name,look);
  try{
   await navigator.clipboard.writeText(url);
   note(T('saveLinkOk'));
  }catch{
   failure.textContent=url;
  }
 };

 const choiceGrid=el('div','saveChoiceGrid');
 choiceGrid.append(
  btn(T('saveLocalBtn'),saveLocal,'minor','Bookmark'),
  btn(T('savePublicBtn'),savePublic,'primary','Sparkles')
 );
 const linkRow=el('div','toolrow');
 linkRow.append(btn(T('saveLinkBtn'),copyLink,'minor','Copy'));
 dialog(T('saveTitle'),hint(T('saveHint')),input,authorInp,failure,choiceGrid,linkRow);
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)saveLocal()};input.focus();input.select();
}

function motionDialog(){
 const nodes=[hint('평소에는 AI가 대화에 맞춰 자동으로 연기합니다. 스튜디오 커스텀 동작을 포함한 모든 66종 동작과 28종 표정을 미리 볼 수 있어요.')];
 const quick=el('div','chips');
 quick.append(
  btn(danceBeatTimer?'음악+댄스 중지':'음악+댄스',()=>{toggleDanceMusic();close()},danceBeatTimer?'active':'','Sparkles'),
  btn('정지',()=>{stopMotion();close()},'minor','CircleStop')
 );
 nodes.push(quick);
 if(info.customs?.length){
  const cBox=el('div','chips');
  for(const m of info.customs){
   cBox.append(btn(m.name||m.id,()=>{play({actions:[m.id]});close()}));
  }
  nodes.push(heading('스튜디오 커스텀 동작 ('+info.customs.length+'종)'),cBox);
 }
 const moodBox=el('div','chips');
 for(const [id,label] of Object.entries(faces)){
  moodBox.append(btn(label,()=>{play({expression:id});close()},player.id===id?'active':''));
 }
 nodes.push(heading('표정 ('+Object.keys(faces).length+'종)'),moodBox);
 for(const g of ['연속','제스처','대화','표정','시선']){
  const box=el('div','chips');
  for(const m of moves.filter(x=>x.group===g)){
   box.append(btn(m.name,()=>{play({actions:[m.id]});close()}));
  }
  nodes.push(heading(g+' 동작'),box);
 }
 dialog('표정 · 동작 · 스튜디오 안무',...nodes);
}

function stageDialog(){
 const perf=actor.getPerfInfo();
 const perfLine=el('p','hint',T('stagePerf',{auto:perf.quality==='auto'?T('stageAutoPrefix'):'',label:perf.label,w:perf.width,h:perf.height,fps:perf.fps}));
 const gpuLine=el('p','hint',perf.hwAccel
  ?(uiLang==='ko'?`⚡ GPU 하드웨어 가속 (WebGL2): ${perf.gpu}`:`⚡ WebGL2 GPU Hardware Acceleration: ${perf.gpu}`)
  :(uiLang==='ko'?`⚠️ 소프트웨어 렌더링 감지됨 (${perf.gpu}) — 브라우저 하드웨어 가속을 켜면 훨씬 빨라져요.`:`⚠️ Software rendering detected (${perf.gpu}) — enable browser hardware acceleration for better FPS.`));
 const moodOpts=Object.fromEntries(Object.entries(REST_MOOD_PRESETS).map(([k,v])=>[k,uiLang==='ko'?v.label:v.en]));
 dialog(T('stageTitle'),
  perfLine,
  gpuLine,
  field(uiLang==='ko'?'기본 인상 (평소 표정)':'Default Resting Impression',select(moodOpts,look.mood||'soft',v=>{
   editLook({mood:v});
   player.setRestMood(v);
   actor.restMood=v;
   player.run({expression:v,intensity:REST_MOOD_PRESETS[v]?.strength??.75});
  })),
  field(uiLang==='ko'?'배경':'Scene',select(scenes,actor.scene,id=>{store.set('scene',id);actor.background(id).catch(()=>note('배경을 불러오지 못했어요.'))})),
  field('카메라 구도',select(Object.fromEntries(Object.entries(shots).map(([k,v])=>[k,v.label])),actor.shot,v=>{actor.setShot(v);store.set('shot',v)})),
  field('그래픽 품질',select({auto:'자동 (느리면 화질 자동 조절 · 추천)',high:'최고 화질 (PC 추천)',medium:'균형 (중화질)',low:'빠르게 (모바일 추천)',ultraLow:'초고속 (저사양 기기)'},actor.quality,v=>{
   actor.setQuality(v);store.set('quality',v);
   const p=actor.getPerfInfo();
   perfLine.textContent=`현재 그래픽 상태: ${p.quality==='auto'?'자동 최적화 · ':''}${p.label} (${p.width}×${p.height} · 약 ${p.fps} FPS)`;
  })),
  field('자연스러운 움직임',select({on:'켜기',off:'끄기'},actor.life?'on':'off',v=>{actor.life=v==='on';store.set('life',actor.life?'1':'0')})),
  field('카메라 따라보기',select({on:'켜기',off:'끄기'},actor.followCam?'on':'off',v=>{actor.followCam=v==='on';store.set('followCam',actor.followCam?'1':'0')})),
  field('카메라 자동 연출',select({on:'켜기',off:'끄기'},actor.autoCam?'on':'off',v=>{actor.autoCam=v==='on';store.set('autoCam',actor.autoCam?'1':'0')})),
  slider('립싱크 민감도',{min:.3,max:2},geminiLive.gain,v=>{geminiLive.setGain(v);openaiLive.setGain(v)}),
  btn('카메라 정면 초기화',()=>{actor.resetOrbit();note('카메라를 정면으로 맞췄어요.')},'minor','RotateCcw')
 );
}

function aiBridgeDialog(){
 const sample=JSON.stringify({
  tool:'avatar_design',
  args:{gender:'female',random:true,hair:'sidebob',hair_color:'grey',top:'velvetdress',top_color:'burgundy',voice:'F2',name:'세라'}
 },null,2);
 const box=el('textarea','field');box.rows=7;box.value=sample;
 const err=el('p','error');
 const specPre=el('pre','',JSON.stringify(getPublicCatalog(getLiveStateSnapshot(),selectedVoice).tools,null,2));
 dialog('AI 연결 · 도구 규격 (window.MomoAI)',
  hint('어떤 AI든 window.MomoAI.design(...) 또는 window.MomoAI.perform(...) 호출로 자기 얼굴·머리·의상·목소리·표정·동작을 바로 제어할 수 있어요.'),
  heading('AI 도구 직접 테스트'),
  box,err,
  btn('도구 실행',async()=>{
   try{
    const {tool,args}=JSON.parse(box.value);
    if(tool==='avatar_design')await window.MomoAI.design(args);
    else await window.MomoAI.perform(args);
    close();note('AI 도구를 실행했어요.');
   }catch(e){err.textContent=e.message}
  },'primary','Play'),
  heading('제공 도구 스키마'),
  specPre
 );
}

function voiceDialog(){
 const wrap=el('div');
 const neuralIds=['F1','F2','F3','F4','F5','M1','M2','M3','M4','M5'];
 const render=()=>{
  wrap.replaceChildren();
  const presetOpts=Object.fromEntries(Object.entries(WEB_TTS_PRESETS).map(([k,v])=>[k,v.label]));
  const koVoices=webVoice.getKoreanVoices();
  const sysOpts={'':webVoice.neuralTts?'신경망 한국어 TTS (10종 자연음 추천)':'자동 추천 (Google 한국의 우선)'};
  for(const v of koVoices)sysOpts[v.name]=v.name;

  const femChips=el('div','chips');
  const maleChips=el('div','chips');
  for(const id of neuralIds){
   const meta=WEB_TTS_PRESETS[id];
   const active=selectedVoice===id||(WEB_TTS_PRESETS[selectedVoice]?.supertonic===id&&!neuralIds.includes(selectedVoice));
   const b=btn(id+' · '+meta.label.split(' · ')[1].replace(' (자연음)',''),()=>{
    selectedVoice=id;store.set('voice',id);
    webVoice.setPreset(id);geminiLive.setVoice(geminiVoiceOf(id));
    render();
    if(!webVoice.enabled){webVoice.enabled=true;store.set('webTts','1');syncTtsBtn()}
    webVoice.speak('안녕하세요! '+id+' 자연스러운 한국어 목소리예요.');
   },active?'active':'');
   (meta.gender==='female'?femChips:maleChips).append(b);
  }

  wrap.append(
   hint(webVoice.neuralTts
    ?'신경망 한국어 음성(10종)이 활성화되어 자연스러운 사람 목소리로 대화할 수 있어요! AI도 [MOMO]{"voice":"F3"}[/MOMO]로 실시간 변경할 수 있습니다.'
    :'웹 AI 답변을 읽는 TTS 목소리를 고르거나, AI가 [MOMO]{"voice":"F3"}[/MOMO]로 실시간 변경할 수 있어요.'),
   heading('여성 목소리 5종 (클릭 시 바로 미리듣기)'),
   femChips,
   heading('남성 목소리 5종 (클릭 시 바로 미리듣기)'),
   maleChips,
   field('전체 프리셋',select(presetOpts,selectedVoice,v=>{
    selectedVoice=v;store.set('voice',v);webVoice.setPreset(v);geminiLive.setVoice(geminiVoiceOf(v));render();
   })),
   field('음성 엔진 선택',select(sysOpts,sysOpts[webSystemVoice]?webSystemVoice:'',v=>{
    webSystemVoice=v;store.set('webSystemVoice',v);webVoice.setSystemVoice(v);
   })),
   slider('말하기 속도',{min:.8,max:1.25},webTtsRate,v=>{
    webTtsRate=v;store.set('webTtsRate',v);webVoice.setRate(v);
   }),
   slider('음높이 미세 조정',{min:-.2,max:.2},webTtsPitch,v=>{
    webTtsPitch=v;store.set('webTtsPitch',v);webVoice.setPitch(v);
   }),
   btn('이 목소리로 미리 듣기',()=>{
    if(!webVoice.enabled){webVoice.enabled=true;store.set('webTts','1');syncTtsBtn()}
    webVoice.speak('안녕하세요! 지금 선택한 자연스러운 목소리로 편하게 대화할게요.');
   },'primary','Volume2')
  );
 };
 render();
 dialog('음성 · TTS 목소리 설정',wrap);
}

function languageDialog(){
 const box=el('div','chips');
 for(const [code,meta] of Object.entries(SUPPORTED_LANGS)){
  box.append(btn(meta.label,()=>{setLanguage(code);close()},uiLang===code?'active':''));
 }
 dialog(T('menuLang'),hint('Choose interface, speech recognition, and AI prompt language.'),box);
}

for(const item of $('dropdown').querySelectorAll('[data-menu]')){
 item.onclick=()=>{
  setMenuOpen(false);
  const k=item.dataset.menu;
  if(k==='bridge')bridgeHelpDialog();
  else if(k==='copyPrompt')copyWebPrompt();
  else if(k==='save')saveFaceDialog();
  else if(k==='capture')requestAvatarCapture({reason:'사용자가 현재 아바타 화면을 AI에게 직접 공유했어요.'},'manual',{manualTrigger:true});
  else if(k==='lang')languageDialog();
  else if(k==='voice')voiceDialog();
  else if(k==='look')lookEditorDialog();
  else if(k==='motion')motionDialog();
  else if(k==='stage')stageDialog();
  else if(k==='photo')photoFaceDialog();
  else if(k==='faces')facePickerDialog();
  else if(k==='ai')aiBridgeDialog();
  else if(k==='key')keyDialog();
  else if(k==='restart')$('restart').click();
 };
}

let lastBridgeBubble=null;
window.MomoAI={
 getCatalog:()=>getPublicCatalog(getLiveStateSnapshot(),selectedVoice),
 getState:()=>({
  provider,name:lookName(look),look:structuredClone(look),
  voice:provider==='openai'?openaiVoice:selectedVoice,
  scene:actor.scene,shot:actor.shot,
  liveCallActive:!!(activeLive&&activeLive.active),
  model:activeLive?.connectedModel||''
 }),
 async design(args){
  const {cmd,nextVoice,summary,captureRequest,publishRequest}=translateToolCall('avatar_design',args,getLiveStateSnapshot());
  if(cmd&&Object.keys(cmd).some(k=>k!=='speak')){
   const r=await api('local',cmd);
   if(r?.cue)applyCue(r.cue,false);
  }
  const extraNotes=[];
  if(nextVoice&&LIVE_VOICES[nextVoice]){
   selectedVoice=nextVoice;store.set('voice',nextVoice);
   geminiLive.setVoice(geminiVoiceOf(nextVoice));webVoice.setPreset(nextVoice);syncKeyPill();
  }
  if(publishRequest){
   try{
    await publishPublicPreset({name:publishRequest.name,author:publishRequest.author,lookObj:look,voice:selectedVoice});
    note(T('savePublicOk',{name:publishRequest.name}));
   }catch(err){
    note(err.message||'Public preset publish failed');
   }
  }
  if(typeof args?.tts_voice==='string'){
   webSystemVoice=args.tts_voice.trim();store.set('webSystemVoice',webSystemVoice);webVoice.setSystemVoice(webSystemVoice);
   if(webSystemVoice)extraNotes.push('엔진: '+webSystemVoice);
  }
  if(args?.voice_rate!==undefined&&Number.isFinite(Number(args.voice_rate))){
   webTtsRate=Math.max(.75,Math.min(1.35,Number(args.voice_rate)));
   store.set('webTtsRate',webTtsRate);webVoice.setRate(webTtsRate);
   extraNotes.push('속도: '+webTtsRate.toFixed(2)+'x');
  }
  if(args?.voice_pitch!==undefined&&Number.isFinite(Number(args.voice_pitch))){
   webTtsPitch=Math.max(-.25,Math.min(.25,Number(args.voice_pitch)));
   store.set('webTtsPitch',webTtsPitch);webVoice.setPitch(webTtsPitch);
   webVoice.initServer().catch(()=>{});
  }
  const fullSummary=[summary,...extraNotes].filter(Boolean).join(' · ');
  if(fullSummary)pushActionPill(fullSummary);
  return {ok:true,applied:fullSummary,voice:selectedVoice,name:lookName(look),captureRequest};
 },
 async perform(args){
  if(args?.dance_music===true&&!danceBeatTimer)toggleDanceMusic();
  else if(args?.dance_music===false&&danceBeatTimer)toggleDanceMusic();
  const {cmd,summary,captureRequest}=translateToolCall('avatar_perform',args,getLiveStateSnapshot());
  if(cmd&&Object.keys(cmd).some(k=>k!=='speak')){
   const r=await api('local',cmd);
   if(r?.cue)applyCue(r.cue,false);
  }
  if(summary)pushActionPill(summary);
  return {ok:true,applied:summary,captureRequest};
 },
 async applyBridge(payload){
  if(!payload||typeof payload!=='object')return {ok:false};
  $('starters').hidden=true;
  const src=payload.source?`[${payload.source}] `:'';
  const raw=payload.command&&typeof payload.command==='object'?payload.command:payload;
  const designObj=payload.design&&typeof payload.design==='object'?payload.design:raw;
  const performObj=payload.perform&&typeof payload.perform==='object'?payload.perform:raw;
  const segs=Array.isArray(payload.segments)?payload.segments.filter(s=>s&&(s.text||s.command)):[];
  const replyText=typeof payload.text==='string'?payload.text.trim():'';
  const silent=payload.silent===true||raw?.speak===false;
  let d={applied:''},p={applied:''};
  let captureReq=null;

  // 1) Synchronized multi-beat timeline segments (mid-conversation expressions/gestures timed to speech!)
  if(segs.length){
   const joinedText=replyText||segs.map(s=>s.text||'').filter(Boolean).join(' ').trim();
   // Pre-apply voice changes from the first segment before synthesizing TTS so the voice updates right away
   const firstCmd=segs[0]?.command;
   let preAppliedVoice=false;
   if(firstCmd&&typeof firstCmd==='object'&&(firstCmd.voice||firstCmd.tts_voice||firstCmd.voice_rate!==undefined||firstCmd.voice_pitch!==undefined)){
    await this.design({voice:firstCmd.voice,tts_voice:firstCmd.tts_voice,voice_rate:firstCmd.voice_rate,voice_pitch:firstCmd.voice_pitch});
    preAppliedVoice=true;
   }
   const runSeg=async(cmdObj,isFirst=false)=>{
    if(!cmdObj||typeof cmdObj!=='object')return;
    const dCmd={...cmdObj};
    delete dCmd.capture;delete dCmd.capture_reason;delete dCmd.captureReason;
    if(isFirst&&preAppliedVoice){
     delete dCmd.voice;delete dCmd.tts_voice;delete dCmd.voice_rate;delete dCmd.voice_pitch;
    }
    const dr=await this.design(dCmd);
    const pr=await this.perform(cmdObj);
    const sum=[dr.applied,pr.applied].filter(Boolean).join(' · ');
    if(src&&sum)note(src+sum);
    const cr=dr.captureRequest||pr.captureRequest;
    if(cr)requestAvatarCapture(cr,'bridge').catch(()=>{});
   };
   if(joinedText){
    if(payload.appendText&&lastBridgeBubble&&lastBridgeBubble.isConnected){
     lastBridgeBubble.textContent=(lastBridgeBubble.textContent?lastBridgeBubble.textContent+' ':'')+joinedText;
     $('messages').scrollTop=$('messages').scrollHeight;
     const lastHist=history.at(-1);
     if(lastHist&&lastHist.role==='assistant')lastHist.content=lastBridgeBubble.textContent;
    }else{
     lastBridgeBubble=message(joinedText,'assistant',true);
    }
   }
   if(!payload.appendText)clearTimelineTimers();
   const canSpeak=!silent&&webVoice.enabled&&(!activeLive||!activeLive.active)&&segs.some(s=>s.text&&s.text.trim());
   if(canSpeak){
    webVoice.speakSegments(segs.map((seg,idx)=>({
     text:seg.text||'',
     onPlay:seg.command?()=>{runSeg(seg.command,idx===0).catch(e=>{console.warn('Seg error',e);note(e.message||'오류')})}:null
    })),{append:!!payload.appendText});
   }else{
    let delay=0;
    for(let idx=0;idx<segs.length;idx++){
     const seg=segs[idx];
     if(seg.command){
      const dMs=delay;
      if(dMs===0)await runSeg(seg.command,idx===0).catch(e=>{console.warn('Seg error',e);note(e.message||'오류')});
      else timelineTimers.push(setTimeout(()=>{runSeg(seg.command,idx===0).catch(e=>{console.warn('Seg error',e);note(e.message||'오류')})},dMs));
     }
     if(seg.text)delay+=Math.max(1100,Math.min(3600,seg.text.length*45));
    }
   }
   return {ok:true,segments:segs.length};
  }

  // 2) Standard single command + text payload
  const hasCmd=Object.keys(designObj||{}).length>0||Object.keys(performObj||{}).length>0;
  if(hasCmd){
   const cleanDesign=designObj===performObj?{...designObj}:designObj;
   if(designObj===performObj){delete cleanDesign.capture;delete cleanDesign.capture_reason;delete cleanDesign.captureReason;}
   d=await this.design(cleanDesign);
   p=await this.perform(performObj);
   captureReq=d.captureRequest||p.captureRequest||null;
   if(src&&(d.applied||p.applied))note(src+(d.applied||p.applied));
  }
  if(replyText){
   if(payload.appendText&&lastBridgeBubble&&lastBridgeBubble.isConnected){
    lastBridgeBubble.textContent=(lastBridgeBubble.textContent?lastBridgeBubble.textContent+' ':'')+replyText;
    $('messages').scrollTop=$('messages').scrollHeight;
    const lastHist=history.at(-1);
    if(lastHist&&lastHist.role==='assistant')lastHist.content=lastBridgeBubble.textContent;
    if(!silent&&(!activeLive||!activeLive.active))webVoice.speak(replyText,{append:true});
   }else{
    lastBridgeBubble=message(replyText,'assistant',true);
    if(!silent&&(!activeLive||!activeLive.active))webVoice.speak(replyText);
   }
  }
  if(captureReq){
   requestAvatarCapture(captureReq,'bridge').catch(()=>{});
  }
  return {ok:true,design:d.applied,perform:p.applied};
 },
 reset(){stopMotion();actor.resetOrbit();return {ok:true}}
};

// Connect to server SSE (/api/events) with auto-reconnect so Chrome Bridge Extension always stays connected!
let bridgeEs=null,bridgeReconnectTimer=0;
function connectBridge(){
 if(typeof EventSource==='undefined')return;
 clearTimeout(bridgeReconnectTimer);
 if(bridgeEs){try{bridgeEs.close()}catch{}bridgeEs=null}
 try{
  const es=bridgeEs=new EventSource('/api/events?room='+encodeURIComponent(bridgeRoom));
  es.addEventListener('ready',()=>{
   bridgeReady=true;
   syncKeyPill();
  });
  es.addEventListener('momo',ev=>{
   try{
    const data=JSON.parse(ev.data);
    window.MomoAI.applyBridge(data).catch(e=>console.warn('Bridge error',e));
   }catch{}
  });
  es.onerror=()=>{
   if(es.readyState===EventSource.CLOSED){
    es.close();
    if(bridgeEs===es)bridgeEs=null;
    bridgeReconnectTimer=setTimeout(connectBridge,2000);
   }
  };
 }catch{
  bridgeReconnectTimer=setTimeout(connectBridge,2500);
 }
}
connectBridge();
// Keep Render server awake & recover SSE cleanly after tab sleep or network switch
setInterval(()=>{
 if(!document.hidden){
  fetch('/healthz?room='+encodeURIComponent(bridgeRoom),{cache:'no-store'}).catch(()=>{});
 }
},240000);
window.addEventListener('online',()=>connectBridge());
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&(!bridgeEs||bridgeEs.readyState===EventSource.CLOSED))connectBridge();
});

let last=0;
function loop(now){
 requestAnimationFrame(loop);
 if(!ready||document.hidden||now-last<13)return;
 const dt=(now-last)/1000;last=now;
 const eng=activeLive;
 const callSpeech=eng&&eng.active?eng.at(dt):webVoice.at(now,dt);
 if(eng&&eng.active){
  const lvl=eng.state.level||0;
  $('liveCallBtn')?.style.setProperty('--lvl',lvl.toFixed(2));
  $('liveBadge')?.style.setProperty('--lvl',lvl.toFixed(2));
 }
 actor.draw(dt,manual||player.at(now),callSpeech,!!activeClip||!!manual);
}

function showLoad(text){$('preparing').querySelector('span:last-child').textContent=text}
applyLanguageUI();startChat();

try{
 await applySharedLookFromUrl();
 await actor.init(look,initialScene,step=>showLoad(({person:T('preparingPerson'),render:T('preparingRender')})[step]||T('preparing')));
 if(JSON.stringify(look)!==JSON.stringify(actor.look))await actor.setLook(look);
 ready=true;$('cover').hidden=true;$('preparing').hidden=true;
 new ResizeObserver(()=>actor.resize()).observe($('stage'));
 for(const run of queued)run();queued=[];
 playIntroChime();
 if(!activeClip)play({expression:'happy',intensity:.82,actions:['greetFlow']});
 requestAnimationFrame(loop);
}catch(e){
 console.error(e);
 $('preparing').replaceChildren(btn('3D 시작 실패 · 다시 시도',()=>location.reload()));
 createMessageNode('3D 화면을 시작하지 못했어요. 기기의 WebGL2 그래픽 지원을 확인해 주세요.','notice');
}
