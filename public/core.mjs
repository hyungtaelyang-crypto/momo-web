import {moves,faces,framesFor,channels,limits} from './motion.js';
import {glassesStyles,glassesColors,lensColors,frameLimits,people,defaultLook,mergeLook,shapeFields,hairStyles,beardStyles,colors,eyes,tops,bottoms,shoes,topColors,bottomColors,shoeColors,lookName} from './looks.js';
export class InputError extends Error{}
const insist=(v,msg='입력 형식이 올바르지 않아요.')=>{if(!v)throw new InputError(msg)};
const obj=d=>!!d&&typeof d==='object'&&!Array.isArray(d);
const has=(d,k)=>typeof k==='string'&&Object.hasOwn(d,k);
const only=(d,keys)=>insist(obj(d)&&Object.keys(d).every(k=>keys.includes(k)),'알 수 없는 명령이 있어요. 사용 가능한 항목을 확인해 주세요.');
const numeric=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
function values(items,spec){
 insist(obj(items));
 for(const [k,v] of Object.entries(items))insist(has(spec,k)&&numeric(v,spec[k].min,spec[k].max),'허용 범위를 벗어난 항목이 있어요. '+k.slice(0,45));
}
function validateName(s){
 insist(typeof s==='string'&&s.trim().length>=1&&s.trim().length<=32&&!has(Object.prototype,s),'이름은 1~32자까지 가능해요.');
}
export const fresh=()=>({looks:[],customs:[],current:defaultLook()});
export function catalog(state){
 return {glassesStyles,glassesColors,lensColors,frameLimits,people,faces,moves,channels,limits,shapeFields,hairStyles,beardStyles,colors,eyes,tops,bottoms,shoes,topColors,bottomColors,shoeColors,shots:shotNames,scenes:sceneNames,...state};
}
function checkClothes(c){
 only(c,['top','topColor','bottom','bottomColor','shoes','shoeColor']);
 if('top' in c)insist(has(tops,c.top),'지원하지 않는 상의예요.');
 if('bottom' in c)insist(has(bottoms,c.bottom),'지원하지 않는 하의예요.');
 if('shoes' in c)insist(has(shoes,c.shoes),'지원하지 않는 신발이에요.');
 for(const k of ['topColor','bottomColor','shoeColor'])if(k in c)insist(typeof c[k]==='string'&&/^#[0-9a-fA-F]{6}$/.test(c[k]),'의상 색상은 #RRGGBB 형식으로 입력해 주세요.');
}
export function checkLook(patch) {
 only(patch,['shape','base','photo','color','eyes','hair','beard','hairDye','lipColor','clothes','glasses','voice','mood']);
 if('photo' in patch){
  insist(patch.photo===null||patch.photo===''||(typeof patch.photo==='string'&&/^my-[a-zA-Z0-9_-]{2,40}$/.test(patch.photo)),'잘못된 사진 얼굴 ID예요.');
 }
 if('voice' in patch){
  insist(patch.voice===''||patch.voice===null||(typeof patch.voice==='string'&&patch.voice.length<=24),'지원하지 않는 목소리 형식이에요.');
 }
 if('mood' in patch){
  insist(patch.mood===''||patch.mood===null||has(faces,patch.mood),'지원하지 않는 기본 인상이에요.');
 }
 if('glasses' in patch){
  const g=patch.glasses;
  only(g,['style','color','size','height','tint','tintColor']);
  for(const [k,table] of Object.entries({style:glassesStyles,color:glassesColors,tintColor:lensColors}))
   if(k in g)insist(has(table,g[k]),'지원하지 않는 안경 옵션이에요. '+k);
  for(const [k,v] of Object.entries(frameLimits))if(k in g)insist(numeric(g[k],v.min,v.max),'안경 조절 범위를 확인해 주세요. '+k);
 }
 for(const [k,table] of Object.entries({base:people,color:colors,hair:hairStyles,beard:beardStyles}))if(k in patch)insist(has(table,patch[k]),'사용할 수 없는 외모 항목이에요. '+k);
 if('eyes' in patch)insist(has(eyes,patch.eyes)||(typeof patch.eyes==='string'&&/^#[0-9a-fA-F]{6}$/.test(patch.eyes)),'지원하지 않는 눈 색상이에요.');
 if('hairDye' in patch)insist(patch.hairDye===''||patch.hairDye===null||(typeof patch.hairDye==='string'&&/^#[0-9a-fA-F]{6}$/.test(patch.hairDye)),'염색 색상은 #RRGGBB 형식으로 입력해 주세요.');
 if('lipColor' in patch)insist(patch.lipColor===''||patch.lipColor===null||(typeof patch.lipColor==='string'&&/^#[0-9a-fA-F]{6}$/.test(patch.lipColor)),'입술 색상은 #RRGGBB 형식으로 입력해 주세요.');
 if('shape' in patch)values(patch.shape,shapeFields);
 if('clothes' in patch)checkClothes(patch.clothes);
}
export function checkFrames(list){
 insist(Array.isArray(list)&&list.length>=1&&list.length<=120,'표정은 1~120단계로 만들 수 있어요.');
 let time=-1;
 for(const f of list){
  only(f,['ms','values']);
  insist(Number.isInteger(f.ms)&&f.ms>time&&f.ms<=120000,'ms는 0~120000 사이에서 시간 순으로 증가해야 해요.');
  values(f.values,channels);time=f.ms;
 }
 insist(list.some(f=>Object.keys(f.values).length),'조절할 항목을 하나 이상 선택해 주세요.');
}
export const shotNames=['closeup','portrait','bust','full'];
export const sceneNames=['office','studio','beach','softbox','loft','forest','city','plainColor'];
// Validation is transactional. No input programs, file paths or source code are evaluated.
export function command(data,state) {
 only(data,['text','expression','intensity','actions','frames','speed','stop','speak','face','saveFaceAs','saveAs','selectFace','shot','scene','camera','renameFace','deleteFace']);
 const {text='',expression,intensity,actions=[],frames,speed=1,stop=false,speak=true,face,saveFaceAs,saveAs,selectFace,shot,scene,camera,renameFace,deleteFace}=data;
 insist(typeof text==='string'&&text.length<=4000&&typeof stop==='boolean'&&typeof speak==='boolean');
 insist(expression===undefined||has(faces,expression),'지원하지 않는 표정이에요.');
 insist(shot===undefined||shotNames.includes(shot),'지원하지 않는 카메라 구도예요.');
 insist(scene===undefined||sceneNames.includes(scene),'지원하지 않는 배경이에요.');
 if(camera!==undefined){
  only(camera,['yaw','pitch','zoom','reset']);
  if('yaw' in camera)insist(numeric(camera.yaw,-180,180),'카메라 좌우 각도는 -180~180° 사이로 입력해 주세요.');
  if('pitch' in camera)insist(numeric(camera.pitch,-45,60),'카메라 상하 각도는 -45~60° 사이로 입력해 주세요.');
  if('zoom' in camera)insist(numeric(camera.zoom,.3,4),'카메라 배율은 0.3~4.0 사이로 입력해 주세요.');
  if('reset' in camera)insist(typeof camera.reset==='boolean');
 }
 insist(intensity===undefined||numeric(intensity,0,1),'표정 강도는 0~1 사이로 입력해 주세요.');
 insist(numeric(speed,.2,4)&&Array.isArray(actions)&&actions.length<=16,'동작은 최대 16개, 속도는 0.2~4배까지 가능해요.');
 const clips=actions.map(id=>{
   const m=moves.find(a=>a.id===id||a.name===id)||state.customs.find(a=>a.id===id);
   insist(m,'등록되지 않은 동작이에요.');
   return {id:m.id,name:m.name,frames:m.frames||framesFor(m.id)};
 });
 if(frames!==undefined) {checkFrames(frames);clips.push({name:saveAs||'직접 만든 표정',frames})}
 const next={...state};
 if(saveAs!==undefined){
  validateName(saveAs);insist(frames&&state.customs.length<200,'표정 단계가 필요해요. 최대 200개까지 저장할 수 있어요.');
  insist(![...moves,...state.customs].some(m=>[m.id,m.name].includes(saveAs)),'같은 이름의 동작이 있어요. 다른 이름으로 저장해 주세요.');
  next.customs=[...state.customs,{id:saveAs,name:saveAs,frames}];
 }
 if(selectFace!==undefined){
  const item=state.looks.find(x=>x.name===selectFace);
  insist(item,'저장된 얼굴을 찾을 수 없어요.');next.current=item;
 }
 if(face!==undefined){
  checkLook(face);
  const prevBase=next.current?.base;
  const prevName=next.current?.name;
  next.current=mergeLook(next.current,face);
  if(face.base&&face.base!==prevBase&&!selectFace&&!saveFaceAs&&!renameFace){
   delete next.current.name;
  }else if(prevName&&!selectFace&&!saveFaceAs&&!renameFace){
   next.current.name=prevName;
   const savedIdx=next.looks.findIndex(x=>x.name===prevName);
   if(savedIdx>=0)next.looks=next.looks.map((x,i)=>i===savedIdx?{...next.current}:x);
  }
 }
 if(saveFaceAs!==undefined){
  validateName(saveFaceAs);
  const saved={...next.current,name:saveFaceAs};
  const idx=next.looks.findIndex(x=>x.name===saveFaceAs);
  if(idx>=0){
   next.looks=next.looks.map((x,i)=>i===idx?saved:x);
  }else{
   insist(next.looks.length<200,'얼굴은 최대 200개까지 저장할 수 있어요.');
   next.looks=[...next.looks,saved];
  }
  next.current=saved;
 }
 if(renameFace!==undefined){
  const from=typeof renameFace==='string'?next.current.name:renameFace?.from;
  const to=typeof renameFace==='string'?renameFace:renameFace?.to;
  validateName(to);
  insist(!next.looks.some(x=>x.name===to&&x.name!==from),'같은 이름의 얼굴이 이미 있어요.');
  const updated={...next.current,name:to};
  if(from&&next.looks.some(x=>x.name===from)){
   next.looks=next.looks.map(x=>x.name===from?updated:x);
   next.current=updated;
  }else{
   insist(next.looks.length<200,'얼굴은 최대 200개까지 저장할 수 있어요.');
   next.current=updated;next.looks=[...next.looks,updated];
  }
 }
 if(deleteFace!==undefined){
  insist(typeof deleteFace==='string'&&next.looks.some(x=>x.name===deleteFace),'삭제할 저장 얼굴을 찾을 수 없어요.');
  next.looks=next.looks.filter(x=>x.name!==deleteFace);
  if(next.current.name===deleteFace){const {name:_,...rest}=next.current;next.current=rest;}
 }
 const look=next.current!==state.current?next.current:undefined;
 insist(look||expression||clips.length||text.trim()||stop||intensity!==undefined||saveFaceAs||shot||scene||camera||renameFace!==undefined||deleteFace!==undefined,'동작, 표정, 대사, 배경, 카메라 또는 얼굴 변경을 입력해 주세요.');
 return {next,cue:{text:text.trim(),expression,intensity,clips,speed,stop,speak,look,shot,scene,camera}};
}
