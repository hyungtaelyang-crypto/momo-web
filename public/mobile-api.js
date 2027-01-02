import {catalog,fresh,command,InputError} from './core.mjs';
import {gemini} from './gemini.mjs';
import {openaiCompatibleChat,claudeChat} from './providers.js';

const STATE_KEY='momo.web.studio.v1';
let state=null;

function saveState(next){
 state=next;
 try{localStorage.setItem(STATE_KEY,JSON.stringify(next))}catch{}
}

async function ensureState(){
 if(state)return state;
 let seeded=null;
 try{const r=await fetch('./seed-studio.json');if(r.ok)seeded=await r.json();}catch{}
 try{
  const raw=localStorage.getItem(STATE_KEY);
  if(raw){
   const parsed=JSON.parse(raw);
   if(parsed&&parsed.current&&Array.isArray(parsed.looks)&&Array.isArray(parsed.customs)){
    const migKey='momo.web.studio.full.v1';
    if(seeded&&!localStorage.getItem(migKey)){
     for(const sl of seeded.looks||[])if(!parsed.looks.some(x=>x.name===sl.name))parsed.looks.push(sl);
     for(const sc of seeded.customs||[])if(!parsed.customs.some(x=>x.id===sc.id))parsed.customs.push(sc);
     try{localStorage.setItem(migKey,'1')}catch{}
     saveState(parsed);
     return state;
    }
    state=parsed;return state;
   }
  }
 }catch{}
 if(seeded&&seeded.current){
  try{localStorage.setItem('momo.mobile.ellie.v311','1')}catch{}
  saveState(seeded);return state;
 }
 state=fresh();
 return state;
}

export async function mobileApi(path,body){
 const cur=await ensureState();
 if(path==='info'){
  return {app:'momo-web',version:'4.1.0',geminiModel:'Gemini Live 자동 선택',...catalog(cur)};
 }
 if(path==='state'){
  return cur;
 }
 if(path==='local'||path==='perform'){
  const {next,cue}=command(body,cur);
  saveState(next);
  return {ok:true,displays:1,cue,looks:next.looks,customs:next.customs,current:next.current};
 }
 if(path==='chat'){
  const {provider='gemini',message,history=[],key='',model='',baseUrl='',image=null}=body||{};
  if(typeof message!=='string'||!message.trim()||message.length>1500){
   throw new InputError('메시지를 입력해 주세요.');
  }
  let res;
  if(provider==='openai'){
   res=await openaiCompatibleChat({message,history,key,model:model||'gpt-4.1-mini',baseUrl:'https://api.openai.com/v1',requireKey:true,state:cur,image});
  }else if(provider==='claude'){
   res=await claudeChat({message,history,key,model:model||'claude-sonnet-4-20250514',state:cur,image});
  }else if(provider==='custom'){
   res=await openaiCompatibleChat({message,history,key,model:model||'google/gemini-2.5-flash',baseUrl:baseUrl||'https://openrouter.ai/api/v1',requireKey:true,state:cur,image});
  }else{
   res=await gemini({message,history,key,model:'auto',state:cur,image});
  }
  const {next,cue}=command(res.cmd,cur);
  saveState(next);
  return {...cue,nextVoice:res.nextVoice||'',captureRequest:res.captureRequest||null,looks:next.looks,customs:next.customs,current:next.current};
 }
 throw new Error('지원하지 않는 요청이에요: '+path);
}
