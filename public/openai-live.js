import {analyzeSpeechFrame,createLiveState} from './speech.js';
import {AI_TOOL_DECLARATIONS,buildAiSystemPrompt,translateToolCall} from './ai-avatar.js';

export const OPENAI_VOICES={
 coral:{label:'coral · 따뜻하고 밝은 여성',gender:'female'},
 shimmer:{label:'shimmer · 부드러운 여성',gender:'female'},
 sage:{label:'sage · 차분한 여성',gender:'female'},
 marin:{label:'marin · 자연스러운 여성',gender:'female'},
 alloy:{label:'alloy · 중성적 기본',gender:'neutral'},
 ash:{label:'ash · 또렷한 남성',gender:'male'},
 ballad:{label:'ballad · 감성적 남성',gender:'male'},
 echo:{label:'echo · 부드러운 남성',gender:'male'},
 verse:{label:'verse · 경쾌한 남성',gender:'male'}
};

function toLowerSchema(node){
 if(!node||typeof node!=='object')return node;
 if(Array.isArray(node))return node.map(toLowerSchema);
 const out={};
 for(const [k,v] of Object.entries(node)){
  if(k==='type'&&typeof v==='string')out[k]=v.toLowerCase();
  else out[k]=toLowerSchema(v);
 }
 return out;
}

function buildOpenAiTools(){
 return AI_TOOL_DECLARATIONS.map(fd=>({
  type:'function',
  name:fd.name,
  description:fd.description,
  parameters:toLowerSchema(fd.parameters)
 }));
}

export class OpenAiLiveCall {
 constructor({onStatus,onCue,onVoiceChange,onCaptureRequest,onTranscript,onActionLog,notify,getState}){
  this.onStatus=onStatus||(()=>{});
  this.onCue=onCue||(()=>{});
  this.onVoiceChange=onVoiceChange||(()=>{});
  this.onCaptureRequest=onCaptureRequest||null;
  this.onTranscript=onTranscript||(()=>{});
  this.onActionLog=onActionLog||(()=>{});
  this.notify=notify||(()=>{});
  this.getState=getState||(()=>({current:{base:'ingrid',name:'엘리'},looks:[],customs:[]}));
  this.active=false;
  this.connecting=false;
  this.muted=false;
  this.connectedModel='';
  this.voice='coral';
  this.apiKey='';
  this.state=createLiveState();
  this.gain=1.15;
  this.pc=null;
  this.dc=null;
  this.stream=null;
  this.audioEl=null;
  this.outCtx=null;
  this.analyser=null;
  this.sessionId=0;
  this.outBuf='';
 }

 setGain(g){this.gain=Math.min(2,Math.max(.3,Number(g)||1.15))}
 setVoice(v){if(OPENAI_VOICES[v])this.voice=v}
 setMuted(m){
  this.muted=!!m;
  if(this.stream){
   for(const t of this.stream.getAudioTracks())t.enabled=!this.muted;
  }
  return this.muted;
 }

 async start(apiKey,{voice}={}){
  const key=String(apiKey||this.apiKey||'').trim();
  if(!key){this.notify('먼저 OpenAI API 키(sk-…)를 입력해 주세요.');return false}
  this.apiKey=key;
  if(voice&&OPENAI_VOICES[voice])this.voice=voice;
  this.stop(true);
  const sid=++this.sessionId;
  this.connecting=true;
  this.onStatus('connecting','OpenAI 연결 중…');

  let stream;
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw new Error('마이크 캡처를 지원하지 않는 환경이에요.');
   stream=await navigator.mediaDevices.getUserMedia({
    audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}
   });
  }catch(e){
   this.connecting=false;this.onStatus('idle','');
   this.notify('마이크 권한을 허용해 주세요. ('+(e?.message||'권한 오류')+')');
   return false;
  }
  if(sid!==this.sessionId){stream.getTracks().forEach(t=>t.stop());return false}
  this.stream=stream;

  // 1. Mint ephemeral session token directly with user's OpenAI key
  const models=['gpt-realtime','gpt-4o-realtime-preview'];
  let token='',usedModel='',lastErr='';
  for(const m of models){
   try{
    const r=await fetch('https://api.openai.com/v1/realtime/sessions',{
     method:'POST',
     headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
     body:JSON.stringify({model:m,voice:this.voice})
    });
    if(r.ok){
     const j=await r.json();
     token=j?.client_secret?.value||'';
     usedModel=m;
     if(token)break;
    }else{
     let msg='';try{const ej=await r.json();msg=ej?.error?.message||''}catch{}
     lastErr=msg||('HTTP '+r.status);
     if(r.status===401||r.status===403)break;
    }
   }catch(e){
    lastErr=e?.message||'네트워크 오류';
   }
  }
  if(sid!==this.sessionId){this.stop(true);return false}
  if(!token){
   this.stop(true);
   this.notify('OpenAI 실시간 통화 실패: '+(lastErr||'세션 토큰을 발급받지 못했어요.'));
   return false;
  }

  // 2. Establish WebRTC PeerConnection + oai-events DataChannel
  try{
   const pc=new RTCPeerConnection();
   this.pc=pc;
   const AC=window.AudioContext||window.webkitAudioContext;
   const outCtx=new AC();
   if(outCtx.state==='suspended')await outCtx.resume();
   const analyser=outCtx.createAnalyser();
   analyser.fftSize=1024;analyser.minDecibels=-85;analyser.maxDecibels=-18;analyser.smoothingTimeConstant=.42;
   this.outCtx=outCtx;this.analyser=analyser;
   this.timeData=new Uint8Array(analyser.fftSize);
   this.freqData=new Uint8Array(analyser.frequencyBinCount);
   this.state=createLiveState();

   const audioEl=document.createElement('audio');
   audioEl.autoplay=true;
   this.audioEl=audioEl;

   pc.ontrack=(ev)=>{
    const remoteStream=ev.streams[0];
    audioEl.srcObject=remoteStream;
    try{
     const src=outCtx.createMediaStreamSource(remoteStream);
     src.connect(analyser);
    }catch{}
   };

   for(const t of stream.getAudioTracks())pc.addTrack(t,stream);
   const dc=pc.createDataChannel('oai-events');
   this.dc=dc;

   dc.onopen=()=>{
    if(sid!==this.sessionId)return;
    const prompt=buildAiSystemPrompt({state:this.getState(),voice:this.voice,withTools:true});
    this._sendEvent({
     type:'session.update',
     session:{
      instructions:prompt,
      voice:this.voice,
      modalities:['audio','text'],
      input_audio_transcription:{model:'whisper-1'},
      tools:buildOpenAiTools(),
      tool_choice:'auto'
     }
    });
   };
   dc.onmessage=(ev)=>this._handleEvent(ev.data,sid);
   pc.onconnectionstatechange=()=>{
    if(sid===this.sessionId&&this.active&&['failed','disconnected','closed'].includes(pc.connectionState)){
     this.stop(true);
     this.notify('OpenAI 실시간 통화가 종료됐어요.');
    }
   };

   const offer=await pc.createOffer();
   await pc.setLocalDescription(offer);

   let sdpRes=await fetch('https://api.openai.com/v1/realtime/calls',{
    method:'POST',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/sdp'},
    body:offer.sdp
   });
   if(!sdpRes.ok){
    sdpRes=await fetch('https://api.openai.com/v1/realtime?model='+encodeURIComponent(usedModel),{
     method:'POST',
     headers:{Authorization:'Bearer '+token,'Content-Type':'application/sdp'},
     body:offer.sdp
    });
   }
   if(!sdpRes.ok){
    throw new Error('WebRTC SDP 응답 오류 ('+sdpRes.status+')');
   }
   const answerSdp=await sdpRes.text();
   await pc.setRemoteDescription({type:'answer',sdp:answerSdp});

   if(sid!==this.sessionId){this.stop(true);return false}
   this.connectedModel=usedModel;
   this.connecting=false;
   this.active=true;
   this.onStatus('live',usedModel+' · '+this.voice);
   this.notify('OpenAI 실시간 음성 통화가 연결됐어요! 편하게 말 걸어 보세요.');
   return true;
  }catch(e){
   this.stop(true);
   this.notify('OpenAI 실시간 통화 실패: '+(e?.message||'WebRTC 연결 오류'));
   return false;
  }
 }

 _sendEvent(obj){
  if(this.dc&&this.dc.readyState==='open'){
   try{this.dc.send(JSON.stringify(obj));return true}catch{}
  }
  return false;
 }

 sendText(text){
  const clean=String(text||'').trim();
  if(!clean||!this.active)return false;
  const ok=this._sendEvent({
   type:'conversation.item.create',
   item:{type:'message',role:'user',content:[{type:'input_text',text:clean}]}
  });
  if(ok){
   this._sendEvent({type:'response.create'});
   this.onTranscript('user',clean,true);
  }
  return ok;
 }

 sendImage(dataUrl,caption='현재 3D 아바타 화면 캡처입니다.'){
  if(!dataUrl||!this.active)return false;
  const content=[{type:'input_image',image_url:dataUrl}];
  if(caption)content.unshift({type:'input_text',text:caption});
  const ok=this._sendEvent({
   type:'conversation.item.create',
   item:{type:'message',role:'user',content}
  });
  if(ok)this._sendEvent({type:'response.create'});
  return ok;
 }

 async _handleEvent(raw,sid){
  if(sid!==this.sessionId)return;
  let ev;try{ev=JSON.parse(raw)}catch{return}
  if(ev.type==='conversation.item.input_audio_transcription.completed'&&ev.transcript){
   this.onTranscript('user',ev.transcript.trim(),true);
  }else if(ev.type==='response.audio_transcript.delta'&&ev.delta){
   this.outBuf+=ev.delta;
   this.onTranscript('assistant',this.outBuf,false);
  }else if(ev.type==='response.audio_transcript.done'){
   const finalTxt=(ev.transcript||this.outBuf).trim();
   if(finalTxt)this.onTranscript('assistant',finalTxt,true);
   this.outBuf='';
  }else if(ev.type==='response.function_call_arguments.done'){
   let args={};
   try{args=JSON.parse(ev.arguments||'{}')}catch{}
   const {cmd,summary,captureRequest}=translateToolCall(ev.name,args,this.getState());
   if(cmd&&Object.keys(cmd).some(k=>k!=='speak')){
    try{await this.onCue(cmd)}catch{}
   }
   let captureApproved=false;
   if(captureRequest&&this.onCaptureRequest){
    try{captureApproved=!!(await this.onCaptureRequest(captureRequest,'openaiLive'))}catch{}
   }
   if(summary)this.onActionLog(summary);
   this._sendEvent({
    type:'conversation.item.create',
    item:{type:'function_call_output',call_id:ev.call_id,output:JSON.stringify({ok:true,applied:summary||'ok',...(captureRequest?{capture:captureApproved?'approved_and_sent':'denied_by_user'}:{})})}
   });
   this._sendEvent({type:'response.create'});
  }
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
  this.sessionId++;
  this.active=false;
  this.connecting=false;
  this.outBuf='';
  if(this.dc){try{this.dc.close()}catch{};this.dc=null}
  if(this.pc){try{this.pc.close()}catch{};this.pc=null}
  if(this.stream){for(const t of this.stream.getTracks())try{t.stop()}catch{};this.stream=null}
  if(this.audioEl){try{this.audioEl.srcObject=null}catch{};this.audioEl=null}
  if(this.outCtx){this.outCtx.close().catch(()=>{});this.outCtx=null}
  this.analyser=null;
  this.state=createLiveState();
  if(was){
   this.onStatus('idle','');
   if(!silent)this.notify('OpenAI 실시간 통화를 종료했어요.');
  }
 }
}
