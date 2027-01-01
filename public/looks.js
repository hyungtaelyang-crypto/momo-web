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
export const eyes={darkbrown:'진한 갈색',brown:'갈색',amber:'호박색',hazel:'헤이즐',green:'초록색',blue:'파란색',greyblue:'회청색'};
export const glassesStyles={none:'안경 벗기',round:'둥근 안경',rectangle:'직사각형',square:'스퀘어',cateye:'캣아이',browline:'하금테',aviator:'보잉',halfrim:'반무테',rimless:'무테'};
export const glassesColors={black:'검정 뿔테',tortoise:'호피',brown:'짙은 갈색',navy:'네이비',wine:'와인',green:'딥그린',honey:'허니',grey:'반투명 회색',gold:'골드',silver:'실버',rose:'로즈 골드',gunmetal:'건메탈',blackmetal:'블랙 메탈'};
export const lensColors={grey:'회색',brown:'갈색',green:'초록',blue:'파랑',rose:'분홍'};
export const clearFrame={style:'none',color:'black',size:1,height:0,tint:0,tintColor:'grey'};
export const frameLimits={size:{min:.88,max:1.14},height:{min:-8,max:3},tint:{min:0,max:1}};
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
group('눈',{eyeSize:'눈 크기',eyeSpacing:'눈 사이 거리',eyeTilt:'눈꼬리 각도',browHeight:'눈썹 높이',browRidge:'눈썹뼈 높이'});
group('코와 입',{noseLength:'코 길이',noseWidth:'콧방울 너비',noseBridge:'콧대 높이',noseTip:'코끝 모양',noseTurn:'코끝 각도',mouthWidth:'입 너비',upperLip:'윗입술 두께',lowerLip:'아랫입술 두께',lipForward:'입술 돌출'});
group('피부',{tone:'피부 명도',warmth:'따뜻한 색감',redness:'붉은 기'});
group('피부',{freckles:'주근깨',blush:'볼 터치',lipTint:'입술 색',lipGloss:'입술 윤기'},0,1);
group('피부',{wrinkles:'잔주름',softness:'피부 부드러움',shine:'피부 광택',pores:'피부 결'},0,1.5,1);
group('머리',{hairShine:'머릿결 윤기',hairSoftness:'머릿결 차분함',hairVolume:'머리 볼륨',hairCurl:'웨이브 · 컬',hairWind:'자연 바람결'},0,1,.5);
shapeFields.hairShine.initial=.68;
shapeFields.hairSoftness.initial=.72;
shapeFields.hairVolume.initial=.55;
shapeFields.hairWind.initial=0;
group('머리',{hairLength:'머리 길이'},.5,1.4,1);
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
export function randomOutfit(){
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 // Varied, glamorous & chic outfit pool (skirts, dresses, silk blouses, knits — excludes singlet)
 const glamTops=['velvetdress','minidress','mididress','velvetgown','gown','knitdress','silkblouse','shirt','turtleneck','sweatshirt','hoodie'];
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
