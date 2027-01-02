// Real-time Web Audio formant-aware lip-sync analyzer + Cloud Neural Korean TTS (F1-F5, M1-M5) + Browser fallback.
const clamp01=v=>v<0?0:v>1?1:v;
const smoothTo=(cur,target,dt,attack,release)=>{
 const tau=target>cur?attack:release;
 return cur+(target-cur)*(1-Math.exp(-dt/Math.max(.004,tau)));
};

export function createLiveState(){
 return {noiseFloor:.02,energy:0,open:0,round:0,wide:0,seal:0,emphasis:0,silentFor:1,speaking:false,level:0};
}

export function analyzeFeatures(rms,f1,f2Low,f2High,sib,prev=createLiveState(),dt=1/60,gain=.85){
 const step=Math.min(.1,Math.max(.004,dt));
 const voiceSpec=f1*.46+f2Low*.3+f2High*.24;
 const rawLevel=Math.min(1.4,(rms*4.6*.64+voiceSpec*.82*.36)*gain);
 const floorAlpha=rawLevel<prev.noiseFloor+.035?1-Math.exp(-step*1.5):1-Math.exp(-step*.07);
 const noiseFloor=Math.min(.14,Math.max(.008,prev.noiseFloor+(rawLevel-prev.noiseFloor)*floorAlpha));
 const gate=noiseFloor+.032;
 const above=Math.max(0,(rawLevel-gate)/(.52+noiseFloor));
 const energy=clamp01(Math.pow(above,.9));
 const onset=Math.max(0,energy-prev.energy);
 const openTarget=Math.min(.42,energy*.34+onset*.2+(energy>.06?f1*.06:0));
 const open=smoothTo(prev.open,openTarget,step,.024,.065);
 const tot=f1+f2Low+f2High+.001;
 const colorScale=Math.min(1,energy*1.5);
 const roundTarget=energy>.04?clamp01(((f2Low*1.2+f1*.32)-f2High*1.05)/tot*1.4)*colorScale*.72:0;
 const wideTarget=energy>.04?clamp01(((f2High*1.25+sib*.5)-f2Low*.72)/tot*1.45)*colorScale*.68:0;
 const round=smoothTo(prev.round,roundTarget,step,.032,.085);
 const wide=smoothTo(prev.wide,wideTarget,step,.032,.085);
 const silentFor=energy>.04||open>.03?0:prev.silentFor+step;
 const speaking=silentFor<.28;
 const sealTarget=energy<.05&&silentFor<.22?.52*(1-silentFor/.22):0;
 const seal=smoothTo(prev.seal,sealTarget,step,.028,.09);
 const emphTarget=clamp01((energy-.18)*1.35+onset*.55);
 const emphasis=smoothTo(prev.emphasis,emphTarget,step,.075,.34);
 const level=smoothTo(prev.level,energy,step,.03,.12);
 return {noiseFloor,energy,open,round,wide,seal,emphasis,silentFor,speaking,level};
}

export function analyzeSpeechFrame(timeData,freqData,sampleRate,prev=createLiveState(),dt=1/60,gain=.85){
 let sumSq=0;
 for(let i=0;i<timeData.length;i++){const x=(timeData[i]-128)/128;sumSq+=x*x}
 const rms=Math.sqrt(sumSq/Math.max(1,timeData.length));
 const hzPerBin=sampleRate/(freqData.length*2);
 const band=(lo,hi)=>{
  const a=Math.max(1,Math.floor(lo/hzPerBin)),b=Math.min(freqData.length-1,Math.ceil(hi/hzPerBin));
  if(b<a)return 0;
  let s=0;for(let i=a;i<=b;i++)s+=freqData[i];
  return s/((b-a+1)*255);
 };
 return analyzeFeatures(rms,band(220,760),band(760,1450),band(1750,3400),band(3800,7600),prev,dt,gain);
}

// 10 natural multilingual neural voice presets + 8 Gemini-compatible character aliases
export const WEB_TTS_PRESETS={
 F1:{label:'F1 · 자연스럽고 또렷한 여성 (기본 · SunHi)',gender:'female',supertonic:'F1',gemini:'Kore',pitch:1.00,rate:1.00},
 F2:{label:'F2 · 따뜻하고 밝은 다국어 여성 (Ava)',gender:'female',supertonic:'F2',gemini:'Aoede',pitch:1.02,rate:1.01},
 F3:{label:'F3 · 생기 있고 경쾌한 여성',gender:'female',supertonic:'F3',gemini:'Zephyr',pitch:1.06,rate:1.03},
 F4:{label:'F4 · 부드럽고 포근한 다국어 여성 (Emma)',gender:'female',supertonic:'F4',gemini:'Leda',pitch:.98,rate:.98},
 F5:{label:'F5 · 성숙하고 차분한 여성',gender:'female',supertonic:'F5',gemini:'Kore',pitch:.94,rate:.97},
 M1:{label:'M1 · 자연스럽고 친근한 남성 (InJoon)',gender:'male',supertonic:'M1',gemini:'Puck',pitch:1.00,rate:1.00},
 M2:{label:'M2 · 차분한 중저음 다국어 남성 (Hyunsu)',gender:'male',supertonic:'M2',gemini:'Charon',pitch:.94,rate:.97},
 M3:{label:'M3 · 힘 있고 따뜻한 다국어 남성 (Andrew)',gender:'male',supertonic:'M3',gemini:'Fenrir',pitch:.98,rate:1.00},
 M4:{label:'M4 · 안정적이고 부드러운 남성 (Brian)',gender:'male',supertonic:'M4',gemini:'Orus',pitch:.96,rate:.98},
 M5:{label:'M5 · 젊은 캐주얼 남성',gender:'male',supertonic:'M5',gemini:'Puck',pitch:1.04,rate:1.02},
 Aoede:{label:'Aoede · 따뜻하고 밝은 여성 (F2)',gender:'female',supertonic:'F2',gemini:'Aoede',pitch:1.02,rate:1.01},
 Kore:{label:'Kore · 자연스럽고 또렷한 여성 (F1)',gender:'female',supertonic:'F1',gemini:'Kore',pitch:1.00,rate:1.00},
 Leda:{label:'Leda · 부드럽고 포근한 여성 (F4)',gender:'female',supertonic:'F4',gemini:'Leda',pitch:.98,rate:.98},
 Zephyr:{label:'Zephyr · 발랄하고 경쾌한 여성 (F3)',gender:'female',supertonic:'F3',gemini:'Zephyr',pitch:1.06,rate:1.03},
 Puck:{label:'Puck · 친근한 남성 (M1)',gender:'male',supertonic:'M1',gemini:'Puck',pitch:1.00,rate:1.00},
 Charon:{label:'Charon · 차분한 저음 남성 (M2)',gender:'male',supertonic:'M2',gemini:'Charon',pitch:.94,rate:.97},
 Fenrir:{label:'Fenrir · 힘 있는 남성 (M3)',gender:'male',supertonic:'M3',gemini:'Fenrir',pitch:.98,rate:1.00},
 Orus:{label:'Orus · 안정적인 남성 (M4)',gender:'male',supertonic:'M4',gemini:'Orus',pitch:.96,rate:.98}
};

function detectSpeechLang(text){
 const s=String(text||'');
 if(/[가-힣]/.test(s))return 'ko-KR';
 if(/[\u3040-\u30ff]/.test(s))return 'ja-JP';
 if(/[\u4e00-\u9fff]/.test(s))return 'zh-CN';
 if(/[áéíóúñ¿¡]/i.test(s))return 'es-ES';
 return 'en-US';
}

export function cleanForSpeech(text){
 return String(text||'')
  .replace(/(?:\[|【)\s*MOMO\s*(?:\]|】)\s*((?:(?!(?:\[|【)\s*\/?MOMO\s*(?:\]|】))[\s\S])*?)\s*(?:\[|【)\s*\/\s*MOMO\s*(?:\]|】)/gi,(_,inner)=>{
   const s=String(inner||'').replace(/```(?:json)?[\s\S]*?```/gi,' ');
   const a=s.indexOf('{'),b=s.lastIndexOf('}');
   const leftover=(a>=0&&b>a?(s.slice(0,a)+' '+s.slice(b+1)):s).trim();
   return leftover?(' '+leftover+' '):' ';
  })
  .replace(/(?:\[|【)\s*MOMO\s*(?:\]|】)\s*\{[\s\S]*$/gi,' ')
  .replace(/(?:\[|【)\s*\/?\s*MOMO\s*(?:\]|】)/gi,' ')
  .replace(/\[([^\]]+)\]\((?:https?:\/\/|www\.)[^)]+\)/gi,'$1')
  .replace(/https?:\/\/\S+/gi,' ')
  .replace(/\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Emoji_Modifier}/gu,' ')
  .replace(/[\u2600-\u27BF\u{1F000}-\u{1FAFF}\uFE0E\uFE0F\u200D\u20E3]/gu,' ')
  .replace(/[★☆♥♡♪♫♬♩✦✧✩✪✫✬✭✮✯✿❀❁❂❃❄◆◇■□●○▲△▼▽◀◁▶▷※→←↑↓↔↕⇒⇐⇑⇓]/g,' ')
  .replace(/(?:\^\^+|[\^>][_\-.~]?[\^<]|[:;=]-?[)D(Pp]|<3|\([\s^_~\-><♥♡*]*[\^><♥♡][^\w가-힣()]*\))/g,' ')
  .replace(/[#*_`~>\[\]]+/g,' ')
  .replace(/[ \t]+/g,' ')
  .replace(/\n+/g,'\n')
  .trim();
}

export function splitSpeechChunks(text,maxLen=100){
 const clean=cleanForSpeech(text);
 if(!clean)return [];
 const raw=clean.match(/[^.!?\n…]+(?:[.!?\n…]+|$)/g)||[clean];
 const chunks=[];
 let buf='';
 for(const part of raw){
  const s=part.replace(/\s+/g,' ').trim();
  if(!s)continue;
  if(buf&&(buf.length+1+s.length)>maxLen){chunks.push(buf);buf=''}
  if(s.length>maxLen){
   if(buf){chunks.push(buf);buf=''}
   let rest=s;
   while(rest.length>maxLen){
    let cut=rest.lastIndexOf(',',maxLen);
    if(cut<maxLen*.4)cut=rest.lastIndexOf(' ',maxLen);
    if(cut<maxLen*.4)cut=maxLen;
    chunks.push(rest.slice(0,cut+1).trim());
    rest=rest.slice(cut+1).trim();
   }
   if(rest)buf=rest;
  }else{
   buf=buf?(buf+' '+s):s;
  }
 }
 if(buf)chunks.push(buf);
 return chunks;
}

export class WebVoice {
 constructor(onDone,onStart){
  this.onDone=onDone||(()=>{});
  this.onStart=onStart||(()=>{});
  this.enabled=true;
  this.neuralTts=true;
  this.token=0;
  this.current=null;
  this.utterance=null;
  this.player=null;
  this.src=null;
  this.audioCtx=null;
  this.analyser=null;
  this.timeData=null;
  this.freqData=null;
  this.liveState=createLiveState();
  this.queue=[];
  this.lastSpokenText='';
  this.lastEndedAt=0;
  this.preset='F1';
  this.systemVoice='';
  this.rateScale=1;
  this.pitchOffset=0;
  this.synth=typeof window!=='undefined'?window.speechSynthesis:null;
  this.synth?.getVoices();
  this.synth?.addEventListener?.('voiceschanged',()=>{this.synth?.getVoices()});
 }
 get active(){
  return !!(this.player||this.utterance||this.current||this.queue.length);
 }
 async initServer(){
  if(typeof fetch==='undefined')return false;
  try{
   const r=await fetch('/healthz');
   if(r.ok){
    const j=await r.json();
    this.neuralTts=j.neuralTts!==false;
    return this.neuralTts;
   }
  }catch{}
  return this.neuralTts;
 }
 setPreset(name){
  if(WEB_TTS_PRESETS[name])this.preset=name;
 }
 setSystemVoice(name){
  this.systemVoice=String(name||'').trim();
 }
 setRate(scale){
  const n=Number(scale);
  if(Number.isFinite(n))this.rateScale=Math.max(.75,Math.min(1.35,n));
 }
 setPitch(offset){
  const n=Number(offset);
  if(Number.isFinite(n))this.pitchOffset=Math.max(-.25,Math.min(.25,n));
 }
 getKoreanVoices(){
  return (this.synth?.getVoices()||[]).filter(v=>v.lang.replace('_','-').toLowerCase().startsWith('ko'));
 }
 _pickBrowserVoice(preset,lang='ko-KR'){
  const all=this.synth?.getVoices()||[];
  const prefix=lang.split('-')[0].toLowerCase();
  const voices=all.filter(v=>v.lang.replace('_','-').toLowerCase().startsWith(prefix));
  const pool=voices.length?voices:all;
  if(!pool.length)return null;
  if(this.systemVoice){
   const exact=all.find(v=>v.name===this.systemVoice)||all.find(v=>v.name.toLowerCase().includes(this.systemVoice.toLowerCase()));
   if(exact)return exact;
  }
  if(preset.gender==='male'){
   return pool.find(v=>/injoon|hyunsu|andrew|brian|daniel|male|남성/i.test(v.name))
    ||pool.find(v=>/google|natural|online/i.test(v.name))
    ||pool[0];
  }
  return pool.find(v=>/sunhi|ava|emma|samantha|nanami|xiaoxiao|natural|online|google/i.test(v.name))
   ||pool[0];
 }
 stop(){
  const wasActive=this.active;
  this.token++;
  if(this.player){try{this.player.pause()}catch{};this.player=null}
  if(this.src){try{URL.revokeObjectURL(this.src)}catch{};this.src=null}
  if(this.utterance){try{this.synth?.cancel()}catch{};this.utterance=null}
  this.liveState=createLiveState();
  this.current=null;
  this.queue=[];
  if(wasActive)this.lastEndedAt=performance.now();
 }
 _prefetchNeural(chunk,preset){
  const voice=preset.supertonic||'F2';
  const rate=Math.min(1.25,Math.max(.8,(preset.rate||1)*this.rateScale));
  return fetch('/api/synthesize',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({text:chunk,voice,rate})
  }).then(r=>r.ok?r.blob():null).catch(()=>null);
 }
 speak(text,opts={}){
  return this.speakSegments([{text,onPlay:opts?.onPlay||null}],opts);
 }
 speakSegments(segments,opts={}){
  const append=!!opts?.append;
  const preset=WEB_TTS_PRESETS[this.preset]||WEB_TTS_PRESETS.F2;
  const useNeural=this.neuralTts&&!this.systemVoice&&typeof fetch!=='undefined';
  const items=[];
  const allTexts=[];
  for(const seg of (Array.isArray(segments)?segments:[])){
   const chunks=splitSpeechChunks(seg?.text||'',100);
   const onPlay=typeof seg?.onPlay==='function'?seg.onPlay:null;
   if(chunks.length){
    allTexts.push(...chunks);
    chunks.forEach((chunk,idx)=>{
     items.push({text:chunk,preset,useNeural,prepared:null,onPlay:idx===0?onPlay:null});
    });
   }else if(onPlay){
    items.push({text:'',preset,useNeural:false,prepared:null,onPlay});
   }
  }
  if(!items.length||!this.enabled){
   if(!append)this.stop();
   return false;
  }
  const joined=allTexts.join(' ');
  if(joined)this.lastSpokenText=((append&&this.lastSpokenText?this.lastSpokenText+' ':'')+joined).slice(-360);
  this.onStart();
  if(!append){
   this.stop();
   if(joined)this.lastSpokenText=joined.slice(-360);
   this.queue=items;
   this._prefetchAhead();
   this._pump(this.token);
  }else{
   this.queue.push(...items);
   this._prefetchAhead();
   if(!this.current&&!this.player&&!this.utterance)this._pump(this.token);
  }
  return true;
 }
 _prefetchAhead(){
  // Keep at most 2 upcoming spoken chunks prefetched so long replies play smoothly without flooding TTS requests
  let prefetched=0;
  for(let i=0;i<this.queue.length&&prefetched<2;i++){
   const it=this.queue[i];
   if(!it||!it.text)continue;
   if(it.useNeural&&!it.prepared)it.prepared=this._prefetchNeural(it.text,it.preset);
   prefetched++;
  }
 }
 async _pump(tag){
  if(tag!==this.token||!this.enabled)return;
  if(this.player){try{this.player.pause()}catch{};this.player=null}
  if(this.src){try{URL.revokeObjectURL(this.src)}catch{};this.src=null}
  this.utterance=null;

  const item=this.queue.shift();
  if(!item){
   this.current=null;
   this.lastEndedAt=performance.now();
   this.onDone();
   return;
  }
  this._prefetchAhead();
  let firedCue=false;
  const fireCue=()=>{
   if(firedCue||tag!==this.token)return;
   firedCue=true;
   if(item.onPlay){try{item.onPlay()}catch{}}
  };
  if(!item.text){
   fireCue();
   this._pump(tag);
   return;
  }
  const {text,preset}=item;
  const prepared=item.prepared||(item.useNeural?this._prefetchNeural(text,preset):null);
  const rate=Math.max(.75,Math.min(1.35,(preset.rate||1)*this.rateScale));
  const c=this.current={text,index:0,anchor:performance.now(),step:158/rate,waiting:true,track:null};

  if(prepared){
   const blob=await prepared;
   if(tag!==this.token)return;
   if(blob&&blob.size>256){
    const url=this.src=URL.createObjectURL(blob);
    const audio=this.player=new Audio(url);
    audio.crossOrigin='anonymous';
    const synthRate=Math.min(1.25,Math.max(.8,rate));
    const pitchScale=Math.min(1.22,Math.max(.82,1+this.pitchOffset));
    audio.preservesPitch=Math.abs(this.pitchOffset)<.01;
    audio.playbackRate=Math.min(1.4,Math.max(.75,pitchScale*(rate/synthRate)));
    // Route TTS audio through Web Audio AnalyserNode so lip-sync strictly tracks real audible sound!
    let hasAnalyser=false;
    try{
     const AC=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
     if(AC){
      if(!this.audioCtx||this.audioCtx.state==='closed'){
       this.audioCtx=new AC();
       this.analyser=this.audioCtx.createAnalyser();
       this.analyser.fftSize=1024;
       this.analyser.minDecibels=-85;
       this.analyser.maxDecibels=-18;
       this.analyser.smoothingTimeConstant=.38;
       this.analyser.connect(this.audioCtx.destination);
       this.timeData=new Uint8Array(this.analyser.fftSize);
       this.freqData=new Uint8Array(this.analyser.frequencyBinCount);
      }
      if(this.audioCtx.state==='suspended')await this.audioCtx.resume().catch(()=>{});
      const srcNode=this.audioCtx.createMediaElementSource(audio);
      srcNode.connect(this.analyser);
      c.srcNode=srcNode;
      hasAnalyser=true;
     }
    }catch{}
    const cleanupNode=()=>{try{c.srcNode?.disconnect()}catch{};c.srcNode=null};
    const finish=()=>{cleanupNode();if(tag===this.token&&this.current===c)this._pump(tag)};
    audio.onended=finish;
    audio.onerror=finish;
    audio.onplaying=()=>{
     if(tag!==this.token||this.current!==c)return;
     fireCue();
     c.waiting=false;
     c.anchor=performance.now();
    };
    try{
     this.liveState=createLiveState();
     await audio.play();
     if(tag!==this.token){cleanupNode();return}
     c.track=audio;
     c.hasAnalyser=hasAnalyser;
     if(!audio.paused&&audio.readyState>=2){
      fireCue();
      c.waiting=false;
      c.anchor=performance.now();
     }
     return;
    }catch{
     cleanupNode();
     if(tag!==this.token)return;
     try{audio.pause()}catch{}
     this.player=null;
    }
   }
  }

  // Fallback: Browser Web Speech API (prioritizing Google 한국의 / Natural online voices, never Heami first)
  if(!this.synth){
   fireCue();
   this._pump(tag);
   return;
  }
  const speechLang=detectSpeechLang(text);
  const voice=this._pickBrowserVoice(preset,speechLang);
  const u=this.utterance=new SpeechSynthesisUtterance(text);
  u.lang=speechLang;
  u.rate=Math.max(.65,Math.min(1.6,rate));
  u.pitch=Math.max(.65,Math.min(1.45,(preset.pitch||1)+this.pitchOffset));
  if(voice)u.voice=voice;
  u.onstart=()=>{if(tag===this.token){fireCue();c.startedAt=performance.now();c.anchor=performance.now()+150;c.waiting=false}};
  u.onboundary=e=>{
   if(tag!==this.token)return;
   fireCue();
   if(e.charIndex>0&&e.elapsedTime>0)c.step=Math.min(250,Math.max(85,e.elapsedTime*1000/e.charIndex));
   c.index=e.charIndex;c.anchor=performance.now();c.waiting=false;
  };
  const advance=()=>{if(tag===this.token&&this.current===c)this._pump(tag)};
  u.onend=advance;
  u.onerror=()=>{fireCue();advance()};
  try{this.synth.speak(u)}catch{fireCue();advance()}
 }
 at(now,dt=1/60){
  const c=this.current;if(!c)return null;
  // Strictly NEVER move the mouth while audio is still fetching/buffering!
  if(c.waiting)return null;
  if(c.track){
   if(c.track.paused||c.track.ended||c.track.currentTime<=.015)return null;
   // Primary path: real-time Web Audio waveform analysis of actual TTS speaker output (zero early lip movement!)
   if(c.hasAnalyser&&this.analyser&&this.audioCtx){
    this.analyser.getByteTimeDomainData(this.timeData);
    this.analyser.getByteFrequencyData(this.freqData);
    this.liveState=analyzeSpeechFrame(this.timeData,this.freqData,this.audioCtx.sampleRate,this.liveState,dt,1.05);
    const s=this.liveState;
    if(!s.speaking)return null;
    return {open:s.open,round:s.round,wide:s.wide,seal:s.seal,speaking:true,emphasis:s.emphasis,level:s.level};
   }
  }
  // Browser SpeechSynthesis fallback: wait past OS synth audio pipeline lead latency
  if(now<c.anchor)return null;
  let pos=c.index+(now-c.anchor)/c.step;
  if(c.track&&c.track.duration&&Number.isFinite(c.track.duration)){
   const adj=Math.max(0,c.track.currentTime-.08);
   pos=c.text.length*(adj/c.track.duration);
  }
  if(pos>=c.text.length){
   if(!this.player&&!this.utterance){this.current=null;return null}
   if(pos>c.text.length+24){this.current=null;return null}
   pos=Math.max(0,c.text.length-3)+(pos%3);
  }
  const ch=c.text[Math.floor(pos)]||' ',code=ch.charCodeAt(0)-44032;
  const v=code>=0&&code<11172?Math.floor(code/28)%21:-1;
  const round=[8,9,10,11,12,13,14,15,16,17].includes(v)||/[ou]/i.test(ch);
  const wide=[1,3,5,7,11,15,16,19,20].includes(v)||/[ei]/i.test(ch);
  const phase=pos%1,pulse=.22+.78*Math.sin(phase*Math.PI);
  const seal=/[\s.,!?…]/.test(ch)?1:code>=0&&code<11172&&[6,7,8,17].includes(Math.floor(code/588))?Math.max(0,1-phase*3):0;
  return {open:(round?.24:wide?.18:.40)*pulse*(1-seal),round:round?.72*pulse:0,wide:wide?.56*pulse:0,seal,speaking:true};
 }
}
