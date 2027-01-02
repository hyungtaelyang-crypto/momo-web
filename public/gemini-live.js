import {analyzeSpeechFrame,createLiveState} from './speech.js';
import {AI_TOOL_DECLARATIONS,LIVE_VOICES,buildAiSystemPrompt,translateToolCall} from './ai-avatar.js';

const EXCLUDE_LIVE_RE=/(translate|transcribe|embedding|imagen|veo|tts)/i;
const discoveredCache=new Map();

export const LIVE_MODEL_PRESETS={
 'gemini-4-live':'gemini-4-live (최우선 · 초고속)',
 'gemini-live-1':'gemini-live-1 (안정)',
 'gemini-2.5-flash-native-audio-latest':'gemini-2.5-flash-native-audio-latest',
 'auto':'자동 선택 (gemini-4-live 우선)'
};

function scoreLiveModel(id){
 const low=id.toLowerCase();
 if(!low.startsWith('gemini-'))return -1000;
 if(EXCLUDE_LIVE_RE.test(low))return -1000;
 if(low==='gemini-2.0-flash-live-001')return -1000;
 let s=0;
 if(low==='gemini-4-live')s+=1200;
 else if(low.includes('4')&&low.includes('live'))s+=1100;
 else if(low==='gemini-live-1')s+=950;
 if(low.includes('native-audio'))s+=820;
 if(low.includes('live'))s+=600;
 const m=low.match(/^gemini-(\d+)(?:\.(\d+))?/);
 if(m)s+=(Number(m[1])||0)*45+(Number(m[2])||0)*5;
 if(low.includes('flash'))s+=35;
 if(low.includes('latest'))s+=25;
 if(low.includes('preview')||low.includes('exp'))s-=8;
 return s;
}

async function discoverLiveModels(key,preferred='gemini-4-live'){
 const seeds=[
  'gemini-4-live',
  'gemini-live-1',
  'gemini-2.5-flash-native-audio-latest',
  'gemini-2.5-flash-native-audio-preview-12-2025',
  'gemini-2.5-flash-native-audio-preview-09-2025'
 ];
 const pref=preferred&&preferred!=='auto'?[preferred]:[];
 const cached=discoveredCache.get(key);
 if(cached&&Date.now()-cached.at<300_000){
  return {models:[...new Set([...pref,...cached.models,...seeds])],fatalError:''};
 }
 const ctrl=typeof AbortController!=='undefined'?new AbortController():null;
 const timer=ctrl?setTimeout(()=>ctrl.abort(),5500):0;
 try{
  const url='https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key='+encodeURIComponent(key);
  const r=await fetch(url,{method:'GET',...(ctrl?{signal:ctrl.signal}:{})});
  if(r.status===400||r.status===401||r.status===403){
   let detail='';
   try{const j=await r.json();detail=j?.error?.message||''}catch{}
   return {models:[],fatalError:'Gemini API 키 오류 ('+r.status+'): '+(detail||'AIza… 키가 유효한지 확인해 주세요.')};
  }
  if(r.ok){
   const data=await r.json();
   const live=(data.models||[])
    .filter(m=>Array.isArray(m.supportedGenerationMethods)&&m.supportedGenerationMethods.includes('bidiGenerateContent'))
    .map(m=>String(m.name||'').replace(/^models\//,''))
    .filter(id=>scoreLiveModel(id)>0)
    .sort((a,b)=>scoreLiveModel(b)-scoreLiveModel(a));
   discoveredCache.set(key,{at:Date.now(),models:live});
   return {models:[...new Set([...pref,...live,...seeds])],fatalError:''};
  }
 }catch{}finally{if(timer)clearTimeout(timer)}
 return {models:[...new Set([...pref,...seeds])],fatalError:''};
}

function pcm16ToBase64(int16){
 const bytes=new Uint8Array(int16.buffer,int16.byteOffset,int16.byteLength);
 let bin='';
 for(let i=0;i<bytes.length;i+=0x4000){
  bin+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+0x4000,bytes.length)));
 }
 return btoa(bin);
}

function base64ToFloat32(b64){
 const bin=atob(b64);
 const len=bin.length;
 const bytes=new Uint8Array(len);
 for(let i=0;i<len;i++)bytes[i]=bin.charCodeAt(i);
 const view=new DataView(bytes.buffer);
 const count=Math.floor(len/2);
 const out=new Float32Array(count);
 for(let i=0;i<count;i++)out[i]=view.getInt16(i*2,true)/32768;
 return out;
}

function downsampleTo16k(input,inRate){
 if(inRate===16000){
  const out=new Int16Array(input.length);
  for(let i=0;i<input.length;i++)out[i]=Math.max(-32768,Math.min(32767,Math.round(input[i]*32767)));
  return out;
 }
 const ratio=inRate/16000;
 const outLen=Math.max(1,Math.floor(input.length/ratio));
 const out=new Int16Array(outLen);
 for(let i=0;i<outLen;i++){
  const pos=i*ratio;
  const i0=Math.floor(pos),i1=Math.min(input.length-1,i0+1),f=pos-i0;
  const v=input[i0]*(1-f)+input[i1]*f;
  out[i]=Math.max(-32768,Math.min(32767,Math.round(v*32767)));
 }
 return out;
}

export class GeminiLiveCall {
 constructor({onStatus,onCue,onVoiceChange,onTranscript,onActionLog,onCaptureRequest,notify,getState}){
  this.onStatus=onStatus||(()=>{});
  this.onCue=onCue||(()=>{});
  this.onVoiceChange=onVoiceChange||(()=>{});
  this.onTranscript=onTranscript||(()=>{});
  this.onActionLog=onActionLog||(()=>{});
  this.onCaptureRequest=onCaptureRequest||(()=>{});
  this.notify=notify||(()=>{});
  this.getState=getState||(()=>({current:{base:'ingrid',name:'엘리'},looks:[],customs:[]}));
  this.active=false;
  this.connecting=false;
  this.muted=false;
  this.toolPending=false;
  this.connectedModel='';
  this.preferredModel='gemini-4-live';
  this.voice='Aoede';
  this.apiKey='';
  this.state=createLiveState();
  this.gain=1.15;
  this.sources=new Set();
  this.nextPlayTime=0;
  this.ws=null;
  this.stream=null;
  this.inCtx=null;
  this.outCtx=null;
  this.proc=null;
  this.analyser=null;
  this.sessionId=0;
  this.outBuf='';
  this.inBuf='';
  this.voiceSwitchTimer=0;
 }

 setGain(g){this.gain=Math.min(2,Math.max(.3,Number(g)||1.15))}
 setVoice(v){
  const mapped=LIVE_VOICES[v]?.gemini;
  if(mapped)this.voice=mapped;
 }
 setPreferredModel(m){this.preferredModel=String(m||'gemini-4-live').trim()||'gemini-4-live'}
 setMuted(m){this.muted=!!m;return this.muted}

 clearPlayback(){
  for(const src of this.sources){try{src.stop()}catch{}}
  this.sources.clear();
  this.nextPlayTime=0;
 }

 async start(apiKey,{voice,model,introHint='',reuseMedia=false}={}){
  const key=String(apiKey||this.apiKey||'').trim();
  if(!key){this.notify('먼저 Gemini API 키(AIza…)를 입력해 주세요.');return false}
  this.apiKey=key;
  if(voice){
   const mapped=LIVE_VOICES[voice]?.gemini;
   if(mapped)this.voice=mapped;
  }
  if(model)this.setPreferredModel(model);

  const savedMedia=reuseMedia&&this.stream&&this.inCtx&&this.outCtx&&this.analyser
   ? {stream:this.stream,inCtx:this.inCtx,outCtx:this.outCtx,analyser:this.analyser}
   : null;
  if(savedMedia){
   this.stream=null;this.inCtx=null;this.outCtx=null;this.analyser=null;
  }
  this.stop(true);
  const sid=++this.sessionId;
  this.connecting=true;
  this.toolPending=false;
  this.onStatus('connecting','연결 중…');

  let stream,inCtx,outCtx,analyser;
  if(savedMedia){
   ({stream,inCtx,outCtx,analyser}=savedMedia);
   if(inCtx.state==='suspended')await inCtx.resume().catch(()=>{});
   if(outCtx.state==='suspended')await outCtx.resume().catch(()=>{});
  }else{
   try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('이 환경에서는 마이크를 사용할 수 없어요. (HTTPS 또는 앱 권한 확인)');
    stream=await navigator.mediaDevices.getUserMedia({
     audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}
    });
    const AC=window.AudioContext||window.webkitAudioContext;
    inCtx=new AC();
    outCtx=new AC();
    if(inCtx.state==='suspended')await inCtx.resume();
    if(outCtx.state==='suspended')await outCtx.resume();
    analyser=outCtx.createAnalyser();
    analyser.fftSize=1024;
    analyser.minDecibels=-85;
    analyser.maxDecibels=-18;
    analyser.smoothingTimeConstant=.42;
    analyser.connect(outCtx.destination);
   }catch(e){
    this.connecting=false;
    this.onStatus('idle','');
    this.notify('마이크 권한을 허용해 주세요. ('+(e?.message||'권한 오류')+')');
    return false;
   }
  }

  if(sid!==this.sessionId){
   stream.getTracks().forEach(t=>t.stop());
   inCtx.close().catch(()=>{});outCtx.close().catch(()=>{});
   return false;
  }

  this.stream=stream;this.inCtx=inCtx;this.outCtx=outCtx;this.analyser=analyser;
  this.timeData=new Uint8Array(analyser.fftSize);
  this.freqData=new Uint8Array(analyser.frequencyBinCount);
  this.state=createLiveState();

  const disc=await discoverLiveModels(key,this.preferredModel);
  if(sid!==this.sessionId){this.stop(true);return false}
  if(disc.fatalError){
   this.stop(true);
   this.notify(disc.fatalError);
   return false;
  }

  // Always prioritize setups WITH avatar control tools before falling back to voice-only
  const attempts=[];
  for(const m of disc.models.slice(0,5)){
   attempts.push({model:m,apiVersion:'v1beta',withTools:true,withTranscription:true,fastTuning:true,voice:this.voice});
   attempts.push({model:m,apiVersion:'v1beta',withTools:true,withTranscription:true,fastTuning:false,voice:this.voice});
   attempts.push({model:m,apiVersion:'v1beta',withTools:true,withTranscription:false,fastTuning:false,voice:this.voice});
   attempts.push({model:m,apiVersion:'v1beta',withTools:true,withTranscription:false,fastTuning:false,voice:''});
  }
  for(const m of disc.models.slice(0,3)){
   attempts.push({model:m,apiVersion:'v1alpha',withTools:true,withTranscription:false,fastTuning:false,voice:this.voice});
   attempts.push({model:m,apiVersion:'v1beta',withTools:false,withTranscription:false,fastTuning:false,voice:this.voice});
   attempts.push({model:m,apiVersion:'v1beta',withTools:false,withTranscription:false,fastTuning:false,voice:''});
  }

  let lastReason='';
  const skipModel=new Set();
  const failLog=[];
  for(const att of attempts){
   if(sid!==this.sessionId){this.stop(true);return false}
   if(skipModel.has(att.apiVersion+':'+att.model))continue;
   const res=await this._tryConnect(key,att,sid);
   if(res.ok){
    this.connectedModel=att.model;
    this.connecting=false;
    this.active=true;
    this._startMicStreaming(sid);
    this.onStatus('live',att.model+(att.withTools?' · 아바타 제어':' · 음성 전용'));
    if(!att.withTools)this.onActionLog('참고: 이 모델은 음성 전용으로 연결됐어요. 얼굴·동작 제어는 채팅창이나 말하기 버튼을 함께 써 보세요.');
    if(!reuseMedia){
     if(this.preferredModel!=='auto'&&att.model!==this.preferredModel){
      const why=failLog.slice(0,2).join(' / ');
      this.onActionLog(`모델 전환: ${this.preferredModel} → ${att.model}`+(why?' ('+why+')':''));
      this.notify(`${this.preferredModel} 미연결(${why||'미지원'}) → ${att.model}로 연결했어요.`);
     }else{
      this.notify(`실시간 음성 통화가 연결됐어요! (${att.model})`);
     }
    }
    if(introHint)this.sendText(introHint,true);
    return true;
   }
   lastReason=res.reason||lastReason;
   if(!failLog.some(x=>x.startsWith(att.model+':'))){
    failLog.push(att.model+': '+lastReason);
   }
   if(/api[_ ]?key|invalid.*key|unauthorized|unauthenticated|permission|quota|billing/i.test(lastReason))break;
   if(res.code===1008&&/not found|not supported|not implemented/i.test(lastReason)){
    skipModel.add(att.apiVersion+':'+att.model);
   }
  }

  this.stop(true);
  this.notify('실시간 통화 연결 실패: '+(lastReason||'사용 가능한 Gemini Live 모델을 찾지 못했어요.'));
  return false;
 }

 sendText(text,silentSystem=false){
  const clean=String(text||'').trim();
  if(!clean||!this.active||!this.ws||this.ws.readyState!==1)return false;
  try{
   this.ws.send(JSON.stringify({
    clientContent:{
     turns:[{role:'user',parts:[{text:clean}]}],
     turnComplete:true
    }
   }));
   if(!silentSystem)this.onTranscript('user',clean,true);
   return true;
  }catch{return false}
 }
 sendImage(base64,mimeType='image/jpeg',caption=''){
  if(!base64||!this.active||!this.ws||this.ws.readyState!==1)return false;
  try{
   this.ws.send(JSON.stringify({
    realtimeInput:{mediaChunks:[{mimeType,data:base64}]}
   }));
   if(caption)this.sendText(caption,true);
   return true;
  }catch{return false}
 }

 _buildSetup({model,withTools,withTranscription,fastTuning,voice}){
  const state=this.getState();
  const genCfg={
   responseModalities:['AUDIO']
  };
  if(voice){
   genCfg.speechConfig={voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}}};
  }
  if(fastTuning){
   // Minimize / disable hidden thinking tokens so voice replies start immediately!
   if(/2\.5/.test(model)){
    genCfg.thinkingConfig={thinkingBudget:0};
   }else{
    genCfg.thinkingConfig={thinkingLevel:'MINIMAL'};
   }
  }
  const setup={
   model:'models/'+model,
   generationConfig:genCfg,
   systemInstruction:{
    parts:[{text:buildAiSystemPrompt({state,voice,withTools})+'\n답변은 전화 통화처럼 1~2문장으로 즉각 짧고 자연스럽게 답해.'}]
   }
  };
  if(fastTuning){
   // Faster end-of-speech detection (~320ms silence instead of ~1s default)
   setup.realtimeInputConfig={
    automaticActivityDetection:{
     startOfSpeechSensitivity:'START_SENSITIVITY_HIGH',
     endOfSpeechSensitivity:'END_SENSITIVITY_HIGH',
     silenceDurationMs:320
    }
   };
  }
  if(withTranscription){
   setup.outputAudioTranscription={};
   setup.inputAudioTranscription={};
  }
  if(withTools){
   setup.tools=[{functionDeclarations:AI_TOOL_DECLARATIONS}];
  }
  return {setup};
 }

 _tryConnect(key,att,sid){
  return new Promise(resolve=>{
   let settled=false,opened=false,sawError=false;
   const done=(ok,reason='',code=0)=>{
    if(settled)return;
    settled=true;
    clearTimeout(to);
    resolve({ok,reason,code});
   };
   const ver=att.apiVersion||'v1beta';
   const wsUrl=`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.${ver}.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(key)}`;
   let ws;
   try{ws=new WebSocket(wsUrl)}catch(e){return done(false,e?.message||'WebSocket 생성 실패')}
   this.ws=ws;
   const to=setTimeout(()=>{try{ws.close()}catch{};done(false,'연결 시간 초과 ('+att.model+')',408)},6500);

   ws.onopen=()=>{
    opened=true;
    if(sid!==this.sessionId){try{ws.close()}catch{};return done(false,'cancelled')}
    try{ws.send(JSON.stringify(this._buildSetup(att)))}catch(e){done(false,e?.message||'setup 전송 실패')}
   };

   ws.onmessage=async(ev)=>{
    if(sid!==this.sessionId)return;
    let raw='';
    try{raw=typeof ev.data==='string'?ev.data:await ev.data.text()}catch{return}
    let msg;
    try{msg=JSON.parse(raw)}catch{return}
    if(msg.setupComplete!==undefined){
     done(true);
     return;
    }
    this._handleMessage(msg,ws,sid);
   };

   ws.onerror=()=>{sawError=true};

   ws.onclose=(ev)=>{
    const code=ev.code||0;
    const rawReason=String(ev.reason||'').trim();
    const detail=rawReason
     ? rawReason+' (코드 '+code+' · '+att.model+')'
     : (code===1006||sawError
        ? (opened?'설정 거절 또는 연결 끊김':'WebSocket 핸드셰이크 실패')+' (코드 '+code+' · '+att.model+')'
        : '연결 종료 (코드 '+code+' · '+att.model+')');
    if(!settled){
     done(false,detail,code);
    }else if(sid===this.sessionId&&this.active){
     this.stop(true);
     this.notify('실시간 통화가 종료됐어요.'+(rawReason?' ('+rawReason+')':''));
    }
   };
  });
 }

 _handleMessage(msg,ws,sid){
  const sc=msg.serverContent;
  if(sc){
   if(sc.interrupted){
    this.clearPlayback();
    this._flushTranscripts();
   }
   if(sc.inputTranscription?.text){
    this.inBuf+=sc.inputTranscription.text;
    this.onTranscript('user',this.inBuf,false);
   }
   const parts=sc.modelTurn?.parts||[];
   for(const p of parts){
    if(p.inlineData?.data&&String(p.inlineData.mimeType||'').startsWith('audio/pcm')){
     const m=String(p.inlineData.mimeType).match(/rate=(\d+)/);
     const sr=m?Number(m[1]):24000;
     this._enqueuePcm(p.inlineData.data,sr);
    }
    if(p.text&&!p.thought){
     this.outBuf+=p.text;
     this.onTranscript('assistant',this.outBuf,false);
    }
   }
   if(sc.outputTranscription?.text){
    this.outBuf+=sc.outputTranscription.text;
    this.onTranscript('assistant',this.outBuf,false);
   }
   if(sc.turnComplete){
    this._flushTranscripts();
   }
  }

  const calls=msg.toolCall?.functionCalls;
  if(Array.isArray(calls)&&calls.length){
   // Non-blocking tool execution: send toolResponse immediately so voice NEVER stalls waiting for 3D re-assembly!
   this.toolPending=true;
   const responses=[];
   let pendingVoice='';
   try{
    const curState=this.getState();
    for(const fc of calls){
     const {cmd,nextVoice,summary,captureRequest}=translateToolCall(fc.name,fc.args,curState);
     if(cmd&&Object.keys(cmd).some(k=>k!=='speak')){
      Promise.resolve().then(()=>this.onCue(cmd)).catch(()=>{});
     }
     if(captureRequest){
      Promise.resolve().then(()=>this.onCaptureRequest(captureRequest)).catch(()=>{});
     }
     if(summary)this.onActionLog(summary);
     if(nextVoice){
      const gemV=LIVE_VOICES[nextVoice]?.gemini||nextVoice;
      if(gemV!==this.voice)pendingVoice=nextVoice;
     }
     responses.push({
      id:fc.id,
      name:fc.name,
      response:{result:{ok:true,applied:summary||'ok',voice:pendingVoice||this.voice}}
     });
    }
    if(sid===this.sessionId&&ws.readyState===1){
     ws.send(JSON.stringify({toolResponse:{functionResponses:responses}}));
    }
   }catch{}finally{
    this.toolPending=false;
   }
   if(pendingVoice&&sid===this.sessionId){
    clearTimeout(this.voiceSwitchTimer);
    this.voiceSwitchTimer=setTimeout(()=>{
     if(sid!==this.sessionId||!this.active)return;
     const gemV=LIVE_VOICES[pendingVoice]?.gemini||this.voice;
     this.voice=gemV;
     this.onVoiceChange(pendingVoice);
     this.start(this.apiKey,{
      voice:gemV,
      reuseMedia:true,
      introHint:`방금 내 목소리를 ${pendingVoice}로 바꿨어. 새 목소리로 짧고 자연스럽게 인사해 줘.`
     });
    },600);
   }
  }
 }

 _flushTranscripts(){
  if(this.inBuf.trim())this.onTranscript('user',this.inBuf.trim(),true);
  if(this.outBuf.trim())this.onTranscript('assistant',this.outBuf.trim(),true);
  this.inBuf='';
  this.outBuf='';
 }

 _enqueuePcm(b64,sr){
  const ctx=this.outCtx,an=this.analyser;
  if(!ctx||!an)return;
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const samples=base64ToFloat32(b64);
  if(!samples.length)return;
  const buf=ctx.createBuffer(1,samples.length,sr||24000);
  buf.getChannelData(0).set(samples);
  const src=ctx.createBufferSource();
  src.buffer=buf;
  src.connect(an);
  const now=ctx.currentTime;
  const startAt=Math.max(now+.012,this.nextPlayTime||0);
  this.nextPlayTime=startAt+buf.duration;
  this.sources.add(src);
  src.onended=()=>{this.sources.delete(src)};
  src.start(startAt);
 }

 _startMicStreaming(sid){
  if(!this.inCtx||!this.stream)return;
  const src=this.inCtx.createMediaStreamSource(this.stream);
  const proc=this.inCtx.createScriptProcessor(1024,1,1);
  const silentGain=this.inCtx.createGain();
  silentGain.gain.value=0;
  this.inSrc=src;this.proc=proc;this.silentGain=silentGain;
  const inRate=this.inCtx.sampleRate;
  proc.onaudioprocess=(e)=>{
   if(sid!==this.sessionId||!this.active||this.muted||this.toolPending||!this.ws||this.ws.readyState!==1)return;
   const ch=e.inputBuffer.getChannelData(0);
   const pcm=downsampleTo16k(ch,inRate);
   const data=pcm16ToBase64(pcm);
   try{
    this.ws.send(JSON.stringify({realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data}}}));
   }catch{}
  };
  src.connect(proc);
  proc.connect(silentGain);
  silentGain.connect(this.inCtx.destination);
 }

 at(dt=1/60){
  if(!this.active||!this.analyser||!this.outCtx)return null;
  this.analyser.getByteTimeDomainData(this.timeData);
  this.analyser.getByteFrequencyData(this.freqData);
  this.state=analyzeSpeechFrame(this.timeData,this.freqData,this.outCtx.sampleRate,this.state,dt,this.gain);
  const s=this.state;
  if(!s.speaking)return null;
  return {open:s.open,round:s.round,wide:s.wide,seal:s.seal,speaking:true,emphasis:s.emphasis,level:s.level};
 }

 stop(silent=false){
  const was=this.active||this.connecting;
  clearTimeout(this.voiceSwitchTimer);
  this._flushTranscripts();
  this.sessionId++;
  this.active=false;
  this.connecting=false;
  this.toolPending=false;
  this.clearPlayback();
  if(this.proc){try{this.proc.disconnect()}catch{};this.proc.onaudioprocess=null;this.proc=null}
  if(this.inSrc){try{this.inSrc.disconnect()}catch{};this.inSrc=null}
  if(this.silentGain){try{this.silentGain.disconnect()}catch{};this.silentGain=null}
  if(this.ws){try{this.ws.close()}catch{};this.ws=null}
  if(this.stream){for(const t of this.stream.getTracks())try{t.stop()}catch{};this.stream=null}
  if(this.inCtx){this.inCtx.close().catch(()=>{});this.inCtx=null}
  if(this.outCtx){this.outCtx.close().catch(()=>{});this.outCtx=null}
  this.analyser=null;
  this.state=createLiveState();
  if(was){
   this.onStatus('idle','');
   if(!silent)this.notify('실시간 음성 통화를 종료했어요.');
  }
 }
}
