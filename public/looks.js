// The renderer starts with invented adult identities. A saved look is only
// coefficients and style choices. No photo, voice or conversation is stored.
export const people={
 mei:'유나', nico:'레오', clara:'클라라', freya:'프레야', isaac:'아이작',
 anjali:'안나', tomas:'토마스', rosa:'로사', ingrid:'린', joel:'조엘',
 helen:'헬렌', marco:'마르코', samuel:'사무엘', paul:'폴', kenji:'켄',
 ellen:'엘렌', walter:'월터', ruth:'루스', frank:'프랭크'
};
export const hairStyles={
 bob:'단발',longwavy:'긴 웨이브',long:'긴 생머리',medium:'중간 웨이브',sidebob:'옆 가르마 단발',
 ponytail:'포니테일',highpony:'높은 포니테일',bun:'올림머리',lowbun:'낮은 올림머리',partbun:'가르마 번',
 braids:'땋은 머리',short:'짧은 머리',sidepart:'가르마',slick:'넘긴 머리',fringe:'앞머리',curls:'컬',coils:'짧은 컬',afro:'아프로',buzz:'스포츠',bald:'삭발'
};
export const beardStyles={none:'없음',stubble:'수염 자국',short:'짧은 수염',full:'풍성한 수염',goatee:'턱수염',moustache:'콧수염'};
export const eyes={darkbrown:'진한 갈색',brown:'갈색',amber:'호박색',hazel:'헤이즐',green:'초록색',blue:'파란색',greyblue:'회청색'};
export const glassesStyles={none:'안경 벗기',round:'둥근 안경',rectangle:'직사각형',square:'스퀘어',cateye:'캣아이',browline:'하금테',aviator:'보잉',halfrim:'반무테',rimless:'무테'};
export const glassesColors={black:'검정 뿔테',tortoise:'호피',brown:'짙은 갈색',navy:'네이비',wine:'와인',green:'딥그린',honey:'허니',grey:'반투명 회색',gold:'골드',silver:'실버',rose:'로즈 골드',gunmetal:'건메탈',blackmetal:'블랙 메탈'};
export const lensColors={grey:'회색',brown:'갈색',green:'초록',blue:'파랑',rose:'분홍'};
export const clearFrame={style:'none',color:'black',size:1,height:0,tint:0,tintColor:'grey'};
export const frameLimits={size:{min:.7,max:1.4},height:{min:-12,max:8},tint:{min:0,max:1}};
export const colors={natural:'자연색',black:'흑발',brown:'갈색',chestnut:'밤색',blond:'금발',grey:'은발',wine:'와인색'};
export const tops={
 minidress:'새틴 미니 드레스',velvetdress:'벨벳 미니 드레스',knitdress:'니트 미니 원피스',
 mididress:'새틴 미디 원피스',gown:'새틴 롱 드레스',velvetgown:'벨벳 파티 롱드레스',
 swimsuit:'원피스 수영복',swimtop:'투피스 비치탑 (수영복 상의)',
 silkblouse:'실크 블라우스',shirt:'셔츠',turtleneck:'터틀넥 니트',
 sweatshirt:'맨투맨',hoodie:'후드티',tee:'반팔 티셔츠',singlet:'민소매 탑'
};
export const bottoms={
 miniskirt:'새틴 미니 스커트',denimskirt:'데님 미니스커트',woolskirt:'트위드·니트 스커트',
 midiskirt:'미디 스커트',longskirt:'새틴 롱 스커트',
 jeans:'청바지',chinos:'치노 팬츠',shorts:'반바지',swimshorts:'비치 숏팬츠 (수영복 하의)'
};
export const shoes={sneakers:'스니커즈',flats:'플랫 슈즈',pumps:'하이힐',none:'맨발'};
export const topColors={
 '#c92a48':'로즈 레드','#e04882':'로즈 핑크','#8e3b8e':'로열 퍼플','#1d5fa7':'사파이어 블루',
 '#0f766e':'에메랄드','#d4a017':'샴페인 골드','#e97451':'코랄 오렌지','#9aa8e8':'라벤더 블루',
 '#f5ebd6':'아이보리 실크','#e6e5e0':'오프화이트','#f1f1ee':'화이트','#1b1b1d':'블랙',
 '#3a3c3f':'차콜','#28324a':'네이비','#7d92a8':'더스티 블루','#d3a9a0':'블러시 핑크',
 '#5e2430':'버건디','#7b846a':'올리브','#2f4a3a':'포레스트 그린','#c3ae8d':'샌드 베이지',
 '#bd8f3c':'머스타드','#a4583a':'러스트'
};
export const bottomColors={
 '#1b1b1d':'블랙','#c92a48':'로즈 레드','#5e2430':'버건디','#8e3b8e':'로열 퍼플',
 '#1d5fa7':'사파이어 블루','#0f766e':'에메랄드','#d4a017':'샴페인 골드','#f5ebd6':'아이보리 크림',
 '#d3a9a0':'블러시 핑크','#222c43':'다크 인디고','#5a7290':'미드 블루','#93a6b8':'라이트 워시',
 '#33353a':'워시드 블랙','#28303f':'네이비','#a28d6d':'카키','#c4b8a2':'스톤 베이지','#5f6048':'올리브'
};
export const shoeColors={'#eeeeea':'화이트','#1d1d1f':'블랙','#c92a48':'로즈 레드','#d4a017':'샴페인 골드','#8d9092':'그레이','#2a3550':'네이비','#a57c52':'탠 브라운','#6d7257':'올리브'};
export const colorMix={
 black:{melanin:.99,redness:.1,grey:0,dyeAmount:0},brown:{melanin:.68,redness:.35,grey:0,dyeAmount:0},
 chestnut:{melanin:.54,redness:.72,grey:0,dyeAmount:0},blond:{melanin:.18,redness:.18,grey:0,dyeAmount:0},
 grey:{melanin:.62,redness:.09,grey:.84,dyeAmount:0},wine:{melanin:.46,redness:.61,grey:0,dye:'#892644',dyeAmount:.63}
};
export const shapeFields={};
const group=(category,keys,min=-1,max=1,initial=0)=>{
 for(const [id,label] of Object.entries(keys)) shapeFields[id]={label,category,min,max,initial};
};
group('얼굴형',{faceWidth:'얼굴 너비',faceLength:'얼굴 길이',cheeks:'볼 살',cheekbones:'광대',jawWidth:'턱 너비',chinWidth:'턱끝 너비',chinHeight:'턱끝 길이',chinForward:'턱 돌출',foreheadHeight:'이마 높이',foreheadSlope:'이마 기울기',masculine:'골격의 각도',earSize:'귀 크기',earAngle:'귀 각도'});
group('체형',{height:'키',weight:'체중',muscle:'근육량',figure:'체형 곡선',bust:'가슴 볼륨',shoulders:'어깨 너비',chest:'흉곽',waist:'허리 둘레',hips:'골반 너비',neckSize:'목 굵기',arms:'팔 굵기',legs:'다리 굵기'});
group('눈',{eyeSize:'눈 크기',eyeSpacing:'눈 사이 거리',eyeTilt:'눈꼬리 각도',browHeight:'눈썹 높이',browRidge:'눈썹뼈 높이',browArch:'눈썹 아치',browShade:'눈썹 진하기'});
group('눈',{browDensity:'눈썹 숱',browThickness:'눈썹 두께',lashLength:'속눈썹 길이',lashDensity:'속눈썹 숱'},0,1.6,1);
group('눈',{lashCurl:'속눈썹 컬',pupil:'동공 크기',eyeRing:'써클라인',eyeWetness:'눈 촉촉함',eyeCatchlight:'눈빛 반사',eyeRedness:'충혈'},0,1,.5);
shapeFields.irisSize={label:'홍채 크기',category:'눈',min:.88,max:1.14,initial:1};
shapeFields.eyeWetness.initial=.9;
shapeFields.eyeCatchlight.initial=.82;
shapeFields.eyeRedness.initial=.2;
shapeFields.pupil.initial=.38;
shapeFields.eyeRing.initial=.45;
shapeFields.browThickness.min=.2;
shapeFields.browThickness.initial=.75;
group('코와 입',{noseLength:'코 길이',noseWidth:'콧방울 너비',noseBridge:'콧대 높이',noseTip:'코끝 모양',noseTurn:'코끝 각도',mouthWidth:'입 너비',upperLip:'윗입술 두께',lowerLip:'아랫입술 두께',lipForward:'입술 돌출'});
shapeFields.teeth={label:'치아 밝기',category:'코와 입',min:0,max:1,initial:.55};
group('피부',{tone:'피부 명도',warmth:'따뜻한 색감',redness:'붉은 기'});
group('피부',{freckles:'주근깨',blush:'볼 터치',lipTint:'입술 색',lipGloss:'입술 윤기',stubble:'수염 그림자',scalp:'두피 그림자'},0,1);
group('피부',{wrinkles:'잔주름',softness:'피부 부드러움',shine:'피부 광택',pores:'피부 결',relief:'윤곽선 깊이',fuzz:'피부 솜털'},0,2,1);
group('머리',{hairShine:'머릿결 윤기',hairSoftness:'머릿결 차분함',hairVolume:'머리 볼륨',hairCurl:'웨이브 · 컬',hairWind:'자연 바람결',hairGrey:'새치 · 은발 비율',hairRoots:'뿌리 음영',hairDyeAmount:'염색 농도'},0,1,.5);
shapeFields.hairShine.initial=.68;
shapeFields.hairSoftness.initial=.72;
shapeFields.hairVolume.initial=.55;
shapeFields.hairWind.initial=0;
shapeFields.hairGrey.initial=0;
shapeFields.hairRoots.initial=.25;
shapeFields.hairDyeAmount.initial=0;
shapeFields.hairPart={label:'가르마 위치',category:'머리',min:-1,max:1,initial:0};
shapeFields.hairLength={label:'머리 길이',category:'머리',min:.3,max:1.8,initial:1};
shapeFields.hairDensity={label:'머리 숱',category:'머리',min:.3,max:1.3,initial:1.15};
shapeFields.beardLength={label:'수염 길이',category:'머리',min:.3,max:2,initial:1};
shapeFields.beardDensity={label:'수염 숱',category:'머리',min:0,max:1.5,initial:1};
export const defaults={
 mei:{hair:'longwavy',color:'black',eyes:'darkbrown',shape:{eyeSize:.13,faceWidth:-.07,cheeks:.1,jawWidth:-.16,chinWidth:-.12,upperLip:.09,lipTint:.22,lipGloss:.22,blush:.1,shine:.8}},
 nico:{hair:'curls',shape:{browHeight:.09,jawWidth:-.08}},
 clara:{hair:'long',shape:{cheeks:.16,chinWidth:-.09,eyeSize:.15,lipTint:.17}},
 freya:{hair:'ponytail',shape:{browHeight:.08,upperLip:.08}},isaac:{hair:'short',shape:{browHeight:.08}}
};
export function defaultLook(base='mei'){
 return {base,color:'natural',...defaults[base],shape:{...defaults[base]?.shape}};
}
export function lookName(look){return look.name || people[look.base];}
export function mergeLook(old, patch) {
 const sameBase = !patch.base || patch.base === old?.base;
 const d = sameBase ? (old || defaultLook(patch.base || 'mei')) : defaultLook(patch.base);
 const out = { ...d, ...patch, shape: { ...(d?.shape || {}), ...(patch.shape || {}) } };
 if (!sameBase && !('photo' in patch)) delete out.photo;
 if (patch.photo === null || patch.photo === '') delete out.photo;
 if (d?.clothes || patch.clothes) out.clothes = { ...(d?.clothes || {}), ...(patch.clothes || {}) };
 if (d?.glasses || patch.glasses) out.glasses = { ...clearFrame, ...(d?.glasses || {}), ...(patch.glasses || {}) };
 return out;
}
export function randomLook(base){
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 const look=defaultLook(base||pick(Object.keys(people)));
 for(const k of ['eyeTilt','eyeSize','jawWidth','cheeks','mouthWidth','noseLength','browHeight','faceWidth','chinHeight'])
   look.shape[k]=Math.round((Math.random()-.5)*88)/100;
 look.hair=pick(['bob','sidebob','short','medium','sidepart','longwavy','ponytail','slick','curls','long']);
 look.eyes=pick(Object.keys(eyes));look.color=pick(Object.keys(colors));
 return look;
}
export const FEMALE_BASES=['mei','clara','freya','anjali','rosa','ingrid','helen','ellen','ruth'];
export const MALE_BASES=['nico','isaac','tomas','joel','marco','samuel','paul','kenji','walter','frank'];
export function genderOfBase(base){return MALE_BASES.includes(base)?'male':'female';}
export function parseGender(val){
 if(typeof val!=='string')return '';
 const s=val.trim().toLowerCase();
 if(/^(f|female|woman|girl|여|여자|여성)$/.test(s))return 'female';
 if(/^(m|male|man|boy|남|남자|남성)$/.test(s))return 'male';
 if(/^(random|any|랜덤|무작위|아무거나)$/.test(s))return 'random';
 return '';
}
export function randomOutfit(gender='female'){
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 if(gender==='male'){
  const top=pick(['shirt','turtleneck','sweatshirt','hoodie','tee']);
  const bottom=pick(['jeans','chinos','shorts']);
  const maleTopColors=['#1b1b1d','#3a3c3f','#28324a','#f1f1ee','#e6e5e0','#7d92a8','#7b846a','#2f4a3a','#c3ae8d','#5e2430','#a4583a','#1d5fa7','#0f766e'];
  const maleBotColors=['#1b1b1d','#222c43','#33353a','#28303f','#5a7290','#a28d6d','#c4b8a2','#5f6048'];
  return {
   top,
   topColor:pick(maleTopColors),
   bottom,
   bottomColor:pick(maleBotColors),
   shoes:'sneakers',
   shoeColor:pick(['#eeeeea','#1d1d1f','#8d9092','#2a3550','#a57c52'])
  };
 }
 // Varied, glamorous & chic female outfit pool (skirts, dresses, silk blouses, knits — excludes singlet)
 const glamTops=['velvetdress','minidress','mididress','velvetgown','gown','knitdress','silkblouse','shirt','turtleneck','sweatshirt','hoodie','tee'];
 const top=pick(glamTops);
 const dress=['minidress','velvetdress','knitdress','mididress','gown','velvetgown'].includes(top);
 const glamColors=['#c92a48','#e04882','#8e3b8e','#1d5fa7','#0f766e','#d4a017','#e97451','#9aa8e8','#f5ebd6','#5e2430','#28324a','#1b1b1d'];
 const skirtBot=pick(['miniskirt','denimskirt','woolskirt','midiskirt','longskirt','jeans','chinos']);
 const isSkirt=skirtBot.includes('skirt');
 return {
  top,
  topColor:pick(dress||top==='silkblouse'?glamColors:Object.keys(topColors)),
  bottom:skirtBot,
  bottomColor:pick(isSkirt?['#1b1b1d','#c92a48','#5e2430','#1d5fa7','#0f766e','#f5ebd6','#222c43','#d3a9a0']:Object.keys(bottomColors)),
  shoes:pick(dress||isSkirt?['pumps','flats']:['sneakers','flats','pumps']),
  shoeColor:pick(dress||isSkirt?['#1d1d1f','#c92a48','#d4a017','#eeeeea']:Object.keys(shoeColors))
 };
}
export function randomCharacter({gender='',excludeBase=''}={}){
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 const rr=(a,b)=>Math.round((a+Math.random()*(b-a))*100)/100;
 const resolvedGender=gender==='female'||gender==='male'?gender:(Math.random()<.5?'female':'male');
 const pool=resolvedGender==='male'?MALE_BASES:FEMALE_BASES;
 const filtered=pool.filter(b=>b!==excludeBase);
 const base=pick(filtered.length?filtered:pool);
 const isMale=resolvedGender==='male';
 const shape={
  faceWidth:rr(isMale?-.14:-.22,isMale?.22:.12),
  faceLength:rr(-.20,.20),
  cheeks:rr(isMale?-.20:-.12,isMale?.14:.26),
  cheekbones:rr(-.16,.28),
  jawWidth:rr(isMale?-.06:-.28,isMale?.28:.06),
  chinWidth:rr(isMale?-.06:-.24,isMale?.24:.08),
  chinHeight:rr(-.18,.18),
  chinForward:rr(-.16,.16),
  foreheadHeight:rr(-.18,.18),
  masculine:rr(isMale?.14:-.34,isMale?.52:-.04),
  eyeSize:rr(isMale?-.14:.02,isMale?.12:.30),
  eyeSpacing:rr(-.16,.16),
  eyeTilt:rr(-.16,.22),
  browHeight:rr(-.16,.22),
  browRidge:rr(isMale?.02:-.18,isMale?.28:.06),
  noseLength:rr(-.18,.18),
  noseWidth:rr(-.20,.18),
  noseBridge:rr(-.14,.26),
  noseTip:rr(-.18,.18),
  noseTurn:rr(-.16,.18),
  mouthWidth:rr(-.18,.20),
  upperLip:rr(isMale?-.12:-.06,isMale?.14:.24),
  lowerLip:rr(isMale?-.12:-.06,isMale?.14:.24),
  tone:rr(-.26,.26),
  warmth:rr(-.22,.22),
  freckles:Math.random()<.28?rr(.06,.38):0,
  blush:isMale?0:rr(.03,.24),
  lipTint:isMale?rr(.02,.10):rr(.10,.42),
  lipGloss:isMale?rr(.02,.08):rr(.10,.40),
  wrinkles:rr(.14,.45),
  softness:rr(.95,1.18),
  shine:rr(.72,1.05),
  hairLength:rr(isMale?.65:.70,isMale?1.18:1.38),
  hairVolume:rr(.32,.80),
  hairCurl:rr(.18,.82),
  hairShine:rr(.52,.92),
  hairSoftness:rr(.50,.90),
  height:rr(-.25,.30),
  weight:rr(-.22,.22),
  muscle:rr(isMale?-.05:-.25,isMale?.40:.18),
  shoulders:rr(isMale?-.05:-.22,isMale?.28:.12),
  waist:rr(-.22,.16),
  hips:rr(isMale?-.18:-.10,isMale?.12:.25)
 };
 const hairPool=isMale
  ? ['short','sidepart','slick','fringe','curls','coils','medium','buzz','ponytail']
  : ['bob','longwavy','long','medium','sidebob','ponytail','highpony','bun','lowbun','partbun','braids','fringe','curls'];
 const colorPool=['natural','black','black','brown','brown','chestnut','blond','wine','grey'];
 const glasses=Math.random()<.22
  ? {...clearFrame,style:pick(isMale?['round','rectangle','square','browline','halfrim','rimless']:['round','rectangle','cateye','browline','halfrim','rimless']),color:pick(Object.keys(glassesColors))}
  : {...clearFrame};
 return {
  gender:resolvedGender,
  base,
  hair:pick(hairPool),
  color:pick(colorPool),
  eyes:pick(Object.keys(eyes)),
  shape,
  glasses,
  clothes:randomOutfit(resolvedGender),
  voice:pick(isMale?['M1','M2','M3','M4','M5']:['F1','F2','F3','F4','F5'])
 };
}
