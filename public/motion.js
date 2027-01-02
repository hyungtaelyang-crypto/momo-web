// 68 GNM expression units, plus three head angles and two gaze angles.
// IDs here are also the public, model-independent command contract.
export const channels={};
function axis(id,label,category,min=0,max=1,unit=''){
  channels[id]={label,category,min,max,unit};
}
for(const [id,label,max] of [
 ['headYaw','고개 좌우',52],['headPitch','고개 위아래',32],['headTilt','고개 기울기',30],['gazeX','시선 좌우',26],['gazeY','시선 위아래',19]
])axis(id,label,'고개와 시선',-max,max,'°');
function singles(cat,names){ for(const [id,label] of Object.entries(names))axis(id,label,cat) }
function twins(cat,names){
 for(const [id,label] of Object.entries(names)){
  axis(id+'_l',label+' · 왼쪽',cat);axis(id+'_r',label+' · 오른쪽',cat);
 }
}
twins('눈과 눈썹',{eyes_closed:'눈 감기',upper_lid_raiser:'눈 크게 뜨기',lid_tightener:'눈 가늘게 뜨기',inner_brow_raiser:'눈썹 안쪽 올림',outer_brow_raiser:'눈썹 바깥 올림',brow_lowerer:'눈썹 내림'});
twins('눈꺼풀',{eyes_look_up:'위를 볼 때',eyes_look_down:'아래를 볼 때',eyes_look_left:'왼쪽을 볼 때',eyes_look_right:'오른쪽을 볼 때'});
twins('볼과 코',{cheek_raiser:'볼 올림',dimpler:'보조개',cheek_puff:'볼 부풀림',cheek_suck:'볼 안으로',nose_wrinkler:'콧등 찡그림'});
twins('입술',{lip_corner_puller:'입꼬리 올림',lip_corner_depressor:'입꼬리 내림',lip_pucker:'입술 모음',lip_pressor:'입술 누름',lip_stretcher:'입 옆으로',lip_tightener:'입술 긴장',upper_lip_raiser:'윗입술 올림',lower_lip_depressor:'아랫입술 내림'});
singles('입술',{mouth_left:'입 왼쪽',mouth_right:'입 오른쪽',lips_toward:'입술 밀착'});
for(const [k,s] of [['lip_funneler','내밀기'],['lip_suck','말아 넣기']]){
 for(const [side,a] of [['l','왼쪽'],['r','오른쪽']])for(const [q,b] of [['t','윗입술'],['b','아랫입술']])
  axis(k+'_'+side+q,b+' '+s+' · '+a,'입술');
}
singles('턱과 혀',{jaw_drop:'입 벌림',jaw_sideways_left:'턱 왼쪽',jaw_sideways_right:'턱 오른쪽',jaw_thrust:'턱 내밀기',chin_raiser_t:'윗턱 올림',chin_raiser_b:'아랫턱 올림',tongue_out:'혀 내밀기',tongue_left:'혀 왼쪽',tongue_right:'혀 오른쪽',tongue_up:'혀 위로',tongue_down:'혀 아래로'});
for(const [id,label,min,max] of [
 ['torsoPitch','상체 숙이기',-20,25],['torsoYaw','상체 좌우',-30,30],['torsoTilt','상체 기울기',-20,20],
 ['shoulderL','어깨 올림 · 왼쪽',-10,25],['shoulderR','어깨 올림 · 오른쪽',-10,25],
 ['armRaiseL','팔 앞/위로 · 왼쪽',-25,145],['armRaiseR','팔 앞/위로 · 오른쪽',-25,145],
 ['armOutL','팔 옆으로 · 왼쪽',-35,115],['armOutR','팔 옆으로 · 오른쪽',-35,115],
 ['armTwistL','팔 회전 · 왼쪽',-75,75],['armTwistR','팔 회전 · 오른쪽',-75,75],
 ['elbowL','팔꿈치 굽힘 · 왼쪽',0,135],['elbowR','팔꿈치 굽힘 · 오른쪽',0,135],
 ['wristBendL','손목 굽힘 · 왼쪽',-60,60],['wristBendR','손목 굽힘 · 오른쪽',-60,60],
 ['wristWaveL','손목 흔들기 · 왼쪽',-45,45],['wristWaveR','손목 흔들기 · 오른쪽',-45,45],
 ['wristTwistL','손바닥 회전 · 왼쪽',-90,90],['wristTwistR','손바닥 회전 · 오른쪽',-90,90]
])axis(id,label,'상체와 팔',min,max,'°');
for(const [id,label] of [['fingersL','손가락 펴기/쥐기 · 왼쪽'],['fingersR','손가락 펴기/쥐기 · 오른쪽']])axis(id,label,'손과 손가락',-1,1,'');
for(const [id,label,min,max] of [
 ['legRaiseL','허벅지 들기 · 왼쪽',-35,95],['legRaiseR','허벅지 들기 · 오른쪽',-35,95],
 ['legOutL','다리 벌리기 · 왼쪽',-15,55],['legOutR','다리 벌리기 · 오른쪽',-15,55],
 ['kneeL','무릎 굽힘 · 왼쪽',0,115],['kneeR','무릎 굽힘 · 오른쪽',0,115],
 ['ankleL','발목 상하 · 왼쪽',-45,45],['ankleR','발목 상하 · 오른쪽',-45,45]
])axis(id,label,'하체와 다리',min,max,'°');
axis('jumpY','점프 높이','하체와 다리',0,.45,'');
axis('bodySpin','전신 360° 회전','하체와 다리',-360,360,'°');
axis('hipSway','골반 좌우 흔들기','상체와 팔',-.06,.06,'');
axis('hipBounce','상하 리듬 바운스','상체와 팔',-.045,.02,'');
export const channelNames=Object.keys(channels);
export const limits='좌우는 인물 기준. headYaw, headTilt, gazeX, torsoYaw, torsoTilt는 양수일 때 인물 왼쪽(화면 오른쪽). headPitch, torsoPitch 양수는 숙이기. gazeY 양수는 위. armRaise 양수는 팔을 앞으로 들기, armOut 양수는 옆으로 벌리기, elbow 양수는 팔꿈치 굽히기. legRaise 양수는 다리 앞으로 들기, legOut 양수는 옆으로 벌리기, knee 양수는 무릎 굽히기, ankle 음수는 발끝 들기/양수는 발끝 내리기, jumpY는 공중 점프 높이(0~0.45m). 각도는 도 단위. fingersL/R는 -1(활짝 펴기)~0(편안함)~1(주먹 꽉 쥐기). 나머지 표정은 0~1. _l/L은 인물 왼쪽, _r/R은 오른쪽. ms는 시작부터 누적 시간. 다음 프레임에 쓰지 않은 값은 유지. 마지막 포즈 후 자연스럽게 복귀.';
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const pair=(name,v)=>({[name+'_l']:v,[name+'_r']:v});
const squint=v=>pair('lid_tightener',v),raise=v=>pair('outer_brow_raiser',v),closed=v=>pair('eyes_closed',v),wide=v=>pair('upper_lid_raiser',v),inner=v=>pair('inner_brow_raiser',v),lower=v=>pair('brow_lowerer',v),lift=v=>pair('cheek_raiser',v),smile=v=>pair('lip_corner_puller',v),frown=v=>pair('lip_corner_depressor',v),dimples=v=>pair('dimpler',v),press=v=>pair('lip_pressor',v),pucker=v=>pair('lip_pucker',v),sneer=v=>pair('nose_wrinkler',v),puff=v=>pair('cheek_puff',v);
const funnel=v=>({lip_funneler_lt:v,lip_funneler_lb:v,lip_funneler_rt:v,lip_funneler_rb:v});
const moods={
 neutral:['기본',{}],
 soft:['잔잔한 미소',{...smile(.35),...lift(.14),...dimples(.08),...wide(.05)}],
 happy:['미소',{...smile(.72),...lift(.36),...dimples(.15),...raise(.1),jaw_drop:.058}],
 joy:['활짝 웃음',{...smile(.91),...lift(.63),...dimples(.18),...squint(.21),...pair('upper_lip_raiser',.18),jaw_drop:.21}],
 shy:['수줍음',{...smile(.49),...press(.14),...closed(.18),...inner(.19),...lift(.25)}],
 sad:['슬픔',{...frown(.63),...inner(.86),...lower(.16),...closed(.18),...press(.11),chin_raiser_b:.34}],
 angry:['화남',{...lower(.93),...squint(.39),...frown(.43),...press(.49),...sneer(.32),...wide(.15)}],
 surprised:['놀람',{...wide(.84),...raise(.81),...inner(.72),jaw_drop:.56,...funnel(.25)}],
 curious:['궁금',{...raise(.46),...inner(.36),...wide(.24),...smile(.22),...pucker(.06)}],
 wink:['윙크',{eyes_closed_r:1,cheek_raiser_r:.54,brow_lowerer_r:.41,outer_brow_raiser_l:.34,...smile(.42)}],
 calm:['편안함',{...closed(.16),...smile(.24),...inner(.09),...lift(.08)}],
 proud:['뿌듯함',{...raise(.22),...smile(.52),...squint(.2),...lift(.24),...dimples(.12)}],
 thinking:['생각 중',{...lower(.22),...inner(.18),...squint(.16),...press(.22),...pucker(.16)}],
 worried:['걱정',{...inner(.84),...lower(.38),...wide(.23),...frown(.33),...press(.24)}],
 afraid:['두려움',{...inner(.77),...wide(.72),...raise(.27),...pair('lip_stretcher',.46),jaw_drop:.24,...frown(.26)}],
 excited:['신남',{...raise(.55),...wide(.4),...inner(.27),jaw_drop:.33,...smile(.83),...lift(.29)}],
 skeptical:['의심',{...lower(.34),...squint(.36),...press(.26),...frown(.14)}],
 tired:['피곤함',{...closed(.49),...inner(.22),...frown(.17),jaw_drop:.07}],
 sleepy:['눈 감기',{...closed(1),...smile(.17)}],
 pout:['삐침',{...lower(.43),...frown(.41),...pucker(.51),...puff(.26),chin_raiser_b:.4}],
 disgust:['싫음',{...sneer(.72),...squint(.33),...lower(.47),...pair('upper_lip_raiser',.4),...frown(.2)}],
 focused:['집중',{...lower(.44),...squint(.31),...press(.24)}],
 whistle:['휘파람',{...funnel(.62),...pucker(.56),jaw_drop:.19,...raise(.32)}],
 sorry:['미안함',{...inner(.59),...frown(.28),...closed(.24),...pucker(.12)}],
 puff:['볼 빵빵',{...puff(.97),...press(.34),...raise(.21)}],
 amused:['장난기',{...raise(.26),...smile(.52),...lift(.32),...squint(.18),...dimples(.16)}],
 touched:['감동',{...inner(.53),...smile(.52),...lift(.38),...press(.08),...closed(.09)}],
 perplexed:['난감함',{...inner(.52),...lower(.26),...frown(.28),...pair('lip_stretcher',.24),...closed(.12)}],
};
export const faces=Object.fromEntries(Object.entries(moods).map(([id,[name]])=>[id,name]));
export function emotion(id,intensity=1){
 return Object.fromEntries(Object.entries(moods[id][1]).map(([k,v])=>[k,v*intensity]));
}
const motions={};
function add(id,name,group,keys,description=name) {
 const frames=keys.map(([ms,values])=>({ms,values}));
 motions[id]={id,name,group,description,frames,duration:frames.at(-1).ms+390};
}
const chat='대화',emote='표정',look='시선',body='제스처',flow='연속';
add('nod','끄덕임',chat,[[141,{headPitch:-4}],[379,{headPitch:15}],[612,{headPitch:-3}],[842,{headPitch:12}],[1095,{headPitch:1}]],'고개를 두 번 끄덕여요');
add('nodOnce','한 번 끄덕임',chat,[[130,{headPitch:-4}],[381,{headPitch:16}],[552,{headPitch:8}]]);
add('tilt','갸우뚱',chat,[[475,{headTilt:16,headYaw:-7}],[1220,{headTilt:12,headPitch:3}]]);
add('shake','도리도리',chat,[[251,{headYaw:19}],[583,{headYaw:-19}],[895,{headYaw:17}],[1205,{headYaw:-13}],[1440,{headYaw:2}]]);
add('bow','고개 숙여 인사',chat,[[399,{headPitch:22,gazeY:-8}],[744,{headPitch:28,...closed(.53)}],[1121,{headPitch:10,gazeY:0,...closed(.02)}]]);
add('greet','반갑게 인사',chat,[[271,{...raise(.44),...inner(.27),headPitch:-5}],[609,{headPitch:14,headTilt:5}],[975,{headPitch:1,headTilt:3,...raise(.12)}]]);
add('listen','귀 기울이기',chat,[[441,{headPitch:2,headTilt:10,headYaw:-13,outer_brow_raiser_r:.26}],[1540,{headPitch:6,headTilt:7,headYaw:-8}]]);
add('explain','설명하기',chat,[[325,{headYaw:8,headPitch:-4,...raise(.31)}],[791,{headPitch:6}],[1210,{headYaw:-7,headPitch:-3,...raise(.09)}],[1704,{headPitch:5,headTilt:4}],[2110,{headYaw:-2,headPitch:0}]]);
add('think','생각하기',chat,[[236,{gazeX:-11,gazeY:8}],[596,{headYaw:-12,headTilt:-6,headPitch:-8}],[1445,{headTilt:-2,gazeX:-7}],[1969,{headTilt:3,headYaw:-4,gazeX:2,gazeY:1}]]);
add('shrug','글쎄',chat,[[447,{headTilt:12,...raise(.67),...inner(.4),mouth_right:.28,...pucker(.25)}],[1120,{headTilt:7,...raise(.36)}]]);
for(const side of ['l','r']) {
 const s=side==='l'?1:-1;
 add(side==='r'?'wink':'winkLeft',side==='r'?'윙크':'왼쪽 윙크',emote,[
   [224,{headTilt:s*9,...smile(.45)}],[407,{['eyes_closed_'+side]:1,['brow_lowerer_'+side]:.36,['cheek_raiser_'+side]:.67}],
   [706,{['eyes_closed_'+side]:1}],[907,{['eyes_closed_'+side]:0,['cheek_raiser_'+side]:.12,['brow_lowerer_'+side]:0}]
 ]);
}
add('smile','씩 웃기',emote,[[510,{...emotion('happy'),headTilt:4}],[1460,{...smile(.62)}]]);
add('laugh','웃음 터뜨리기',emote,[[385,{...emotion('joy'),headPitch:-10}],[556,{jaw_drop:.38,headPitch:4}],[747,{jaw_drop:.12,headPitch:-4}],[926,{jaw_drop:.36,headPitch:3}],[1215,{jaw_drop:.11,headPitch:-5}],[1570,{jaw_drop:.04}]]);
add('surprise','깜짝 놀람',emote,[[251,{...emotion('surprised'),headPitch:-11}],[660,{headPitch:5}],[1112,{jaw_drop:.14,headPitch:0}]]);
add('sigh','한숨',emote,[[568,{headPitch:-9,...closed(.88)}],[1046,{headPitch:13,jaw_drop:.32,...funnel(.37)}],[1820,{jaw_drop:.03,headPitch:8,...closed(.35)}]]);
add('bashful','수줍게',emote,[[479,{headPitch:14,headYaw:22,headTilt:-11,gazeY:-9}],[1232,{headYaw:15,gazeX:-8,gazeY:6}],[1812,{headPitch:6,headYaw:9}]]);
add('browLeft','왼쪽 눈썹 올림',emote,[[242,{outer_brow_raiser_l:.88,inner_brow_raiser_l:.68,headTilt:-4}],[1130,{outer_brow_raiser_l:.61}]]);
add('browRight','오른쪽 눈썹 올림',emote,[[242,{outer_brow_raiser_r:.88,inner_brow_raiser_r:.68,headTilt:4}],[1130,{outer_brow_raiser_r:.61}]]);
add('brows','눈썹 들썩',emote,[[160,{...raise(.72),...inner(.68)}],[340,{...raise(.05),...inner(.09)}],[523,{...raise(.72),...inner(.68)}],[801,{...raise(.14),...inner(.09)}]]);
add('cheeks','볼 부풀리기',emote,[[370,{...press(.33),...puff(.98)}],[1330,{...puff(.83)}],[1590,{...puff(.05),...press(0),jaw_drop:.1}]]);
add('pucker','입술 오므리기',emote,[[431,{...pucker(.81),...funnel(.23)}],[1171,{...pucker(.7)}]]);
add('scrunch','코 찡그리기',emote,[[286,{...sneer(.68),...squint(.46),...lift(.52)}],[714,{...sneer(.45)}]]);
add('yawn','하품',emote,[[507,{...closed(.62),headPitch:-7,jaw_drop:.2}],[1073,{...closed(.95),headPitch:-17,jaw_drop:.84,...funnel(.34)}],[1660,{jaw_drop:.72}],[2185,{headPitch:5,jaw_drop:.01,...closed(.26)}]]);
for(const [id,name,yaw,pitch,x,y] of [
 ['lookLeft','왼쪽 보기',28,0,19,0],['lookRight','오른쪽 보기',-28,0,-19,0],
 ['lookUp','위 보기',0,-18,0,13],['lookDown','아래 보기',0,19,0,-13]
])add(id,name,look,[[141,{gazeX:x,gazeY:y}],[508,{headYaw:yaw,headPitch:pitch}],[1432,{headYaw:yaw*.85,headPitch:pitch*.85}]]);
add('glance','곁눈질',look,[[121,{gazeX:18}],[741,{gazeX:15,headYaw:5}],[982,{gazeX:0}]]);
add('around','두리번거리기',look,[[475,{headYaw:-31,gazeX:-18}],[922,{headYaw:-27}],[1590,{headYaw:34,gazeX:19}],[1981,{headYaw:31}]]);
add('blink','눈 깜빡임',look,[[93,closed(1)],[163,closed(1)],[305,closed(0)]]);
add('doubleBlink','두 번 깜빡임',look,[[96,closed(1)],[249,closed(0)],[421,closed(1)],[607,closed(0)]]);
add('closeEyes','잠시 눈 감기',look,[[322,closed(1)],[1693,closed(1)],[2031,closed(0)]]);
add('swayHead','살랑살랑',body,[-11,13,-14,13,-12,11,-9,0].map((a,i)=>[450*(i+1),{
 headTilt:a,headYaw:a*.72,headPitch:Math.abs(a)*.23,torsoTilt:a*.15,...smile(.68)
}]),'고개를 천천히 좌우로 흔들어요');
add('sideStepHand','한 손 옆으로',body,Array.from({length:8},(_,n)=>[410*(n+1),{
 armRaiseL:0,armOutL:1,elbowL:3,armRaiseR:18,armOutR:n%2?44:78,elbowR:n%2?69:24,
 wristBendR:9,wristWaveR:n%2?12:-10,fingersR:-.88,headYaw:n%2?0:-10,torsoTilt:n%2?3:-5
}]),'한 손만 옆으로 뻗었다가 접는 춤');
add('handWave','손 흔들어 인사',body,[
 [360,{shoulderR:8,armRaiseR:44,armOutR:44,armTwistR:16,elbowR:98,wristTwistR:-12,wristWaveR:16,fingersR:-.85,headTilt:7,...smile(.55)}],
 [650,{armOutR:34,wristWaveR:-22,headTilt:4}],
 [940,{armOutR:50,wristWaveR:24,headTilt:9}],
 [1230,{armOutR:36,wristWaveR:-20,headTilt:5}],
 [1540,{armOutR:46,wristWaveR:14,fingersR:-.55,headTilt:4}]
],'오른손을 들어 반갑게 흔들어요');
add('hiBoth','양손 인사',body,[
 [380,{shoulderL:9,shoulderR:9,armRaiseL:46,armRaiseR:46,armOutL:44,armOutR:44,armTwistL:14,armTwistR:14,elbowL:95,elbowR:95,wristWaveL:18,wristWaveR:18,fingersL:-.85,fingersR:-.85,...smile(.7),...raise(.22)}],
 [720,{armOutL:34,armOutR:34,wristWaveL:-22,wristWaveR:-22,torsoTilt:4}],
 [1080,{armOutL:50,armOutR:50,wristWaveL:22,wristWaveR:22,torsoTilt:-4}],
 [1460,{armOutL:38,armOutR:38,wristWaveL:-14,wristWaveR:-14,torsoTilt:0}]
],'양손을 함께 흔들며 인사해요');
add('explainHands','양손 설명 제스처',body,[
 [420,{torsoPitch:3,armRaiseL:24,armRaiseR:26,armOutL:14,armOutR:14,armTwistL:-16,armTwistR:-14,elbowL:88,elbowR:90,wristTwistL:38,wristTwistR:38,fingersL:-.5,fingersR:-.5,headYaw:6}],
 [980,{torsoYaw:-5,armOutL:26,armOutR:22,armTwistL:10,armTwistR:8,elbowL:76,elbowR:80,wristBendL:14,wristBendR:10,fingersL:-.75,fingersR:-.65,headYaw:-6,headPitch:3}],
 [1620,{torsoYaw:4,armRaiseL:30,armRaiseR:22,armOutL:12,armOutR:24,elbowL:92,elbowR:78,fingersL:-.4,fingersR:-.7,headYaw:5,headTilt:4}],
 [2200,{torsoPitch:1,torsoYaw:0,armRaiseL:20,armRaiseR:20,armOutL:10,armOutR:10,elbowL:80,elbowR:80,fingersL:-.25,fingersR:-.25}]
],'양손을 자연스럽게 움직이며 설명해요');
add('openArms','양팔 벌리기',body,[
 [460,{torsoPitch:-3,shoulderL:6,shoulderR:6,armRaiseL:32,armRaiseR:32,armOutL:38,armOutR:38,armTwistL:26,armTwistR:26,elbowL:62,elbowR:62,wristTwistL:45,wristTwistR:45,fingersL:-.85,fingersR:-.85,...smile(.72)}],
 [1320,{armOutL:46,armOutR:46,elbowL:52,elbowR:52,headTilt:5}],
 [1840,{armOutL:26,armOutR:26,elbowL:66,elbowR:66,fingersL:-.4,fingersR:-.4}]
],'반갑고 열린 느낌으로 양팔을 펼쳐요');
add('raiseRight','오른손 들기',body,[
 [420,{shoulderR:12,armRaiseR:92,armOutR:24,armTwistR:8,elbowR:48,wristBendR:8,fingersR:-.88,headTilt:-5,...raise(.28)}],
 [1280,{armRaiseR:102,armOutR:28,elbowR:36,fingersR:-.92}],
 [1760,{armRaiseR:72,elbowR:52,fingersR:-.4}]
],'오른손을 번쩍 들어 올려요');
add('raiseLeft','왼손 들기',body,[
 [420,{shoulderL:12,armRaiseL:92,armOutL:24,armTwistL:8,elbowL:48,wristBendL:8,fingersL:-.88,headTilt:5,...raise(.28)}],
 [1280,{armRaiseL:102,armOutL:28,elbowL:36,fingersL:-.92}],
 [1760,{armRaiseL:72,elbowL:52,fingersL:-.4}]
],'왼손을 번쩍 들어 올려요');
add('chestHand','가슴에 손 얹기',body,[
 [520,{torsoPitch:4,shoulderR:4,armRaiseR:38,armOutR:-10,armTwistR:-42,elbowR:108,wristBendR:12,fingersR:-.35,headPitch:5,headTilt:6,...smile(.46),...inner(.28)}],
 [1480,{torsoPitch:5,headPitch:7,headTilt:5,fingersR:-.2}],
 [1980,{torsoPitch:2,armRaiseR:22,elbowR:74}]
],'진심을 담아 가슴에 손을 얹어요');
add('thinkPose','턱 괴고 생각하기',body,[
 [520,{torsoYaw:-5,shoulderR:6,armRaiseR:56,armOutR:-6,armTwistR:-28,elbowR:118,wristBendR:14,fingersR:.35,headTilt:-7,headPitch:-4,gazeX:-10,gazeY:8}],
 [1560,{headTilt:-9,gazeX:-7,gazeY:6,fingersR:.45}],
 [2100,{headTilt:-3,armRaiseR:34,elbowR:78,fingersR:0}]
],'손을 턱 근처로 올리고 골똘히 생각해요');
add('shrugHands','어깨·양손 으쓱',body,[
 [360,{shoulderL:18,shoulderR:18,armRaiseL:16,armRaiseR:16,armOutL:22,armOutR:22,armTwistL:36,armTwistR:36,elbowL:94,elbowR:94,wristTwistL:72,wristTwistR:72,wristBendL:-16,wristBendR:-16,fingersL:-.8,fingersR:-.8,headTilt:10,...raise(.55),...inner(.3)}],
 [1120,{shoulderL:15,shoulderR:15,headTilt:8}],
 [1560,{shoulderL:4,shoulderR:4,elbowL:62,elbowR:62,fingersL:-.2,fingersR:-.2}]
],'어깨와 양손을 함께 으쓱해요');
add('cheer','양손 번쩍 환호',body,[
 [380,{torsoPitch:-4,shoulderL:16,shoulderR:16,armRaiseL:112,armRaiseR:112,armOutL:36,armOutR:36,elbowL:34,elbowR:34,fingersL:-.9,fingersR:-.9,headPitch:-6,...emotion('joy')}],
 [760,{armRaiseL:122,armRaiseR:122,armOutL:44,armOutR:44,elbowL:22,elbowR:22,fingersL:.45,fingersR:.45}],
 [1140,{armRaiseL:110,armRaiseR:110,armOutL:34,armOutR:34,elbowL:38,elbowR:38,fingersL:-.9,fingersR:-.9}],
 [1580,{armRaiseL:95,armRaiseR:95,elbowL:44,elbowR:44,fingersL:-.5,fingersR:-.5}]
],'양팔을 높이 들어 신나게 환호해요');
add('fistPump','주먹 불끈 응원',body,[
 [340,{torsoYaw:6,shoulderR:10,armRaiseR:52,armOutR:20,armTwistR:10,elbowR:108,wristBendR:10,fingersR:1,headPitch:-4,...smile(.68)}],
 [660,{armRaiseR:68,elbowR:96,torsoPitch:-3,fingersR:1}],
 [1020,{armRaiseR:44,elbowR:116,torsoPitch:2,fingersR:1}],
 [1460,{armRaiseR:56,elbowR:100,fingersR:.7}]
],'주먹을 쥐고 힘차게 응원해요');
add('fist','주먹 쥐기',body,[
 [340,{torsoYaw:4,shoulderR:6,armRaiseR:46,armOutR:18,armTwistR:-12,elbowR:106,wristTwistR:18,wristBendR:8,fingersR:1,headTilt:5,...smile(.62)}],
 [1120,{armRaiseR:52,elbowR:102,wristTwistR:32,fingersR:1,headPitch:-2}],
 [1840,{armRaiseR:46,elbowR:106,wristTwistR:10,fingersR:1}],
 [2340,{armRaiseR:24,elbowR:56,fingersR:.25}]
],'오른손을 들어 주먹을 꽉 쥐어 보여요');
add('fistBoth','양손 주먹 파이팅',body,[
 [360,{torsoPitch:-2,shoulderL:8,shoulderR:8,armRaiseL:48,armRaiseR:48,armOutL:22,armOutR:22,elbowL:104,elbowR:104,wristTwistL:18,wristTwistR:18,fingersL:1,fingersR:1,legRaiseL:14,legRaiseR:14,kneeL:26,kneeR:26,ankleL:-12,ankleR:-12,...smile(.76)}],
 [760,{armRaiseL:60,armRaiseR:60,elbowL:94,elbowR:94,legRaiseL:6,legRaiseR:6,kneeL:10,kneeR:10,ankleL:-4,ankleR:-4,headPitch:-4}],
 [1180,{armRaiseL:44,armRaiseR:44,elbowL:112,elbowR:112,legRaiseL:18,legRaiseR:18,kneeL:32,kneeR:32,ankleL:-14,ankleR:-14}],
 [1680,{armRaiseL:54,armRaiseR:54,elbowL:98,elbowR:98,legRaiseL:0,legRaiseR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,fingersL:.8,fingersR:.8}]
],'양손 주먹을 꽉 쥐고 무릎 반동과 함께 파이팅해요');
add('cutePose','귀여운 애교 표정',emote,[
 [340,{headTilt:12,headYaw:-6,headPitch:4,shoulderL:6,shoulderR:6,armRaiseL:38,armRaiseR:38,armOutL:16,armOutR:16,armTwistL:-18,armTwistR:-18,elbowL:114,elbowR:114,wristBendL:14,wristBendR:14,fingersL:.9,fingersR:.9,...smile(.8),...lift(.45),...dimples(.22),...raise(.25)}],
 [920,{headTilt:-11,headYaw:6,eyes_closed_r:.95,cheek_raiser_r:.62,outer_brow_raiser_l:.42,armRaiseL:42,armRaiseR:44,fingersL:.85,fingersR:.85}],
 [1580,{headTilt:9,headYaw:-4,eyes_closed_r:0,...smile(.86),...lift(.5),jaw_drop:.14,armRaiseL:34,armRaiseR:34,fingersL:-.4,fingersR:-.4}],
 [2300,{headTilt:4,headYaw:0,armRaiseL:16,armRaiseR:16,elbowL:48,elbowR:48,...smile(.62)}]
],'고개를 갸우뚱하며 양손 주먹을 얼굴 근처로 올리고 귀엽게 윙크해요');
add('kneeBounce','무릎 리듬 바운스',body,[
 [380,{legRaiseL:20,legRaiseR:20,kneeL:38,kneeR:38,ankleL:-18,ankleR:-18,torsoPitch:5,hipSway:.025,armRaiseL:24,armRaiseR:28,armOutL:18,armOutR:18,elbowL:82,elbowR:86,headTilt:5,...smile(.65)}],
 [760,{legRaiseL:4,legRaiseR:4,kneeL:8,kneeR:8,ankleL:-4,ankleR:-4,torsoPitch:0,hipSway:-.022,armRaiseL:32,armRaiseR:22,headTilt:-5}],
 [1140,{legRaiseL:22,legRaiseR:22,kneeL:42,kneeR:42,ankleL:-20,ankleR:-20,torsoPitch:6,hipSway:.028,armRaiseL:24,armRaiseR:34,elbowL:86,elbowR:80,headTilt:6}],
 [1520,{legRaiseL:4,legRaiseR:4,kneeL:8,kneeR:8,ankleL:-4,ankleR:-4,torsoPitch:0,hipSway:-.024,armRaiseL:34,armRaiseR:24,headTilt:-6}],
 [1900,{legRaiseL:20,legRaiseR:20,kneeL:38,kneeR:38,ankleL:-18,ankleR:-18,torsoPitch:5,hipSway:.02,armRaiseL:26,armRaiseR:26,headTilt:4}],
 [2360,{legRaiseL:0,legRaiseR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,torsoPitch:0,hipSway:0,armRaiseL:12,armRaiseR:12,elbowL:36,elbowR:36}]
],'발을 바닥에 붙인 채 실제 무릎을 굽혔다 펴며 리듬을 타요');
add('squat','가벼운 스쿼트',body,[
 [580,{legRaiseL:46,legRaiseR:46,legOutL:8,legOutR:8,kneeL:84,kneeR:84,ankleL:-36,ankleR:-36,torsoPitch:14,armRaiseL:58,armRaiseR:58,armOutL:12,armOutR:12,elbowL:26,elbowR:26,fingersL:-.4,fingersR:-.4,headPitch:-6,...smile(.62)}],
 [1340,{legRaiseL:50,legRaiseR:50,legOutL:9,legOutR:9,kneeL:90,kneeR:90,ankleL:-38,ankleR:-38,torsoPitch:16,armRaiseL:64,armRaiseR:64,elbowL:22,elbowR:22}],
 [2100,{legRaiseL:6,legRaiseR:6,legOutL:2,legOutR:2,kneeL:12,kneeR:12,ankleL:-6,ankleR:-6,torsoPitch:2,armRaiseL:18,armRaiseR:18,elbowL:34,elbowR:34,headPitch:0,...smile(.74)}],
 [2840,{legRaiseL:48,legRaiseR:48,legOutL:8,legOutR:8,kneeL:86,kneeR:86,ankleL:-36,ankleR:-36,torsoPitch:15,armRaiseL:60,armRaiseR:60,elbowL:24,elbowR:24}],
 [3640,{legRaiseL:0,legRaiseR:0,legOutL:0,legOutR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,torsoPitch:0,armRaiseL:10,armRaiseR:10,elbowL:26,elbowR:26}]
],'골반과 무릎을 자연스럽게 굽히며 균형을 잡아 스쿼트를 해요');
add('crouch','살짝 쪼그려 앉기',body,[
 [620,{legRaiseL:44,legRaiseR:44,legOutL:7,legOutR:7,kneeL:82,kneeR:82,ankleL:-36,ankleR:-36,torsoPitch:14,armRaiseL:28,armRaiseR:28,armOutL:10,armOutR:10,elbowL:54,elbowR:54,fingersL:-.3,fingersR:-.3,headPitch:-5,headTilt:5,...smile(.74)}],
 [2100,{legRaiseL:48,legRaiseR:48,legOutL:8,legOutR:8,kneeL:88,kneeR:88,ankleL:-38,ankleR:-38,torsoPitch:15,armRaiseL:32,armRaiseR:32,armOutL:12,armOutR:12,elbowL:58,elbowR:58,headPitch:-6,headTilt:-4,...smile(.8)}],
 [2980,{legRaiseL:14,legRaiseR:14,legOutL:3,legOutR:3,kneeL:24,kneeR:24,ankleL:-10,ankleR:-10,torsoPitch:4,armRaiseL:16,armRaiseR:16,elbowL:34,elbowR:34,headTilt:2}],
 [3560,{legRaiseL:0,legRaiseR:0,legOutL:0,legOutR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,torsoPitch:0,armRaiseL:8,armRaiseR:8,elbowL:22,elbowR:22,headPitch:0,headTilt:0}]
],'무릎과 골반을 부드럽게 굽혀 살짝 쪼그려 앉았다가 일어서요');
add('stepWalk','제자리 걷기',flow,[
 [420,{legRaiseR:34,kneeR:52,ankleR:12,legRaiseL:6,kneeL:10,ankleL:-4,hipSway:.026,torsoYaw:6,armRaiseL:24,elbowL:46,armRaiseR:-10,elbowR:22,headTilt:3,...smile(.58)}],
 [840,{legRaiseR:4,kneeR:8,ankleR:-4,legRaiseL:6,kneeL:10,ankleL:-4,hipSway:0,torsoYaw:0,armRaiseL:6,armRaiseR:6,elbowL:28,elbowR:28}],
 [1260,{legRaiseL:34,kneeL:52,ankleL:12,legRaiseR:6,kneeR:10,ankleR:-4,hipSway:-.026,torsoYaw:-6,armRaiseR:24,elbowR:46,armRaiseL:-10,elbowL:22,headTilt:-3}],
 [1680,{legRaiseL:4,kneeL:8,ankleL:-4,legRaiseR:6,kneeR:10,ankleR:-4,hipSway:0,torsoYaw:0,armRaiseL:6,armRaiseR:6,elbowL:28,elbowR:28}],
 [2100,{legRaiseR:36,kneeR:54,ankleR:14,legRaiseL:6,kneeL:10,ankleL:-4,hipSway:.028,torsoYaw:6,armRaiseL:26,elbowL:48,armRaiseR:-10,elbowR:24,headTilt:3}],
 [2520,{legRaiseR:4,kneeR:8,ankleR:-4,legRaiseL:6,kneeL:10,ankleL:-4,hipSway:0,torsoYaw:0,armRaiseL:6,armRaiseR:6}],
 [2940,{legRaiseL:36,kneeL:54,ankleL:14,legRaiseR:6,kneeR:10,ankleR:-4,hipSway:-.028,torsoYaw:-6,armRaiseR:26,elbowR:48,armRaiseL:-10,elbowL:24,headTilt:-3}],
 [3420,{legRaiseL:0,legRaiseR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,hipSway:0,torsoYaw:0,armRaiseL:6,armRaiseR:6,elbowL:22,elbowR:22,headTilt:0}]
],'양발을 번갈아 들고 팔을 자연스럽게 흔들며 제자리 걸음을 걸어요');
add('stepDance','전신 스텝 댄스',flow,[
 [420,{legRaiseR:28,legOutR:14,kneeR:44,ankleR:10,legRaiseL:14,kneeL:24,ankleL:-10,hipSway:.035,torsoTilt:-6,torsoYaw:8,armRaiseL:44,armRaiseR:30,armOutL:28,armOutR:22,elbowL:82,elbowR:90,fingersL:-.8,fingersR:-.6,headTilt:7,...smile(.75)}],
 [880,{legRaiseL:28,legOutL:14,kneeL:44,ankleL:10,legRaiseR:14,kneeR:24,ankleR:-10,hipSway:-.035,torsoTilt:6,torsoYaw:-8,armRaiseL:30,armRaiseR:48,armOutL:22,armOutR:32,elbowL:90,elbowR:78,fingersL:-.6,fingersR:-.85,headTilt:-7}],
 [1340,{legRaiseL:24,legRaiseR:24,legOutL:8,legOutR:8,kneeL:44,kneeR:44,ankleL:-18,ankleR:-18,torsoPitch:5,hipSway:.025,armRaiseL:68,armRaiseR:68,armOutL:34,armOutR:34,elbowL:54,elbowR:54,wristWaveL:18,wristWaveR:18,...emotion('joy')}],
 [1820,{legRaiseR:32,legOutR:16,kneeR:48,ankleR:12,legRaiseL:12,kneeL:22,ankleL:-10,hipSway:.036,torsoTilt:-7,torsoYaw:9,armRaiseL:52,armRaiseR:34,armOutL:32,armOutR:24,elbowL:78,elbowR:88,headTilt:8}],
 [2300,{legRaiseL:32,legOutL:16,kneeL:48,ankleL:12,legRaiseR:12,kneeR:22,ankleR:-10,hipSway:-.036,torsoTilt:7,torsoYaw:-9,armRaiseL:34,armRaiseR:52,armOutL:24,armOutR:32,elbowL:88,elbowR:78,headTilt:-8}],
 [2820,{legRaiseL:20,legRaiseR:20,kneeL:38,kneeR:38,ankleL:-16,ankleR:-16,hipSway:0,torsoTilt:0,torsoYaw:0,armRaiseL:44,armRaiseR:44,armOutL:26,armOutR:26,elbowL:82,elbowR:82,fingersL:1,fingersR:1}],
 [3360,{legRaiseL:0,legRaiseR:0,legOutL:0,legOutR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,torsoPitch:0,armRaiseL:14,armRaiseR:14,elbowL:36,elbowR:36,fingersL:-.2,fingersR:-.2,...smile(.68)}]
],'무릎 바운스와 발 스텝, 양팔 리듬을 함께 맞추는 전신 스텝 댄스');
add('kickPlayful','발 가볍게 차기',body,[
 [360,{legRaiseR:34,kneeR:52,ankleR:10,legRaiseL:6,kneeL:12,ankleL:-6,hipSway:.03,armOutL:26,armOutR:22,armRaiseL:24,armRaiseR:20,elbowL:46,elbowR:50,torsoTilt:-5,headTilt:6,...smile(.72)}],
 [680,{legRaiseR:44,kneeR:12,ankleR:18,torsoPitch:-3,armOutL:32,armOutR:26,elbowL:36,elbowR:42}],
 [1080,{legRaiseR:16,kneeR:28,ankleR:4,legRaiseL:4,kneeL:8,ankleL:-4,hipSway:0,torsoPitch:0,torsoTilt:0}],
 [1500,{legRaiseL:34,kneeL:52,ankleL:10,legRaiseR:6,kneeR:12,ankleR:-6,hipSway:-.03,armOutL:22,armOutR:26,armRaiseL:20,armRaiseR:24,elbowL:50,elbowR:46,torsoTilt:5,headTilt:-6}],
 [1820,{legRaiseL:44,kneeL:12,ankleL:18,torsoPitch:-3,armOutL:26,armOutR:32,elbowL:42,elbowR:36}],
 [2300,{legRaiseL:0,legRaiseR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,hipSway:0,torsoPitch:0,torsoTilt:0,armOutL:6,armOutR:6,armRaiseL:10,armRaiseR:10,elbowL:24,elbowR:24}]
],'균형을 잡고 오른발과 왼발을 번갈아 경쾌하게 톡 차 보여요');
add('jump','제자리 점프',body,[
 [340,{jumpY:0,legRaiseL:44,legRaiseR:44,kneeL:80,kneeR:80,ankleL:-34,ankleR:-34,torsoPitch:15,armRaiseL:-16,armRaiseR:-16,armOutL:14,armOutR:14,elbowL:42,elbowR:42,headPitch:-5,...smile(.65)}],
 [640,{jumpY:.34,legRaiseL:26,legRaiseR:26,legOutL:6,legOutR:6,kneeL:56,kneeR:56,ankleL:26,ankleR:26,torsoPitch:-4,shoulderL:14,shoulderR:14,armRaiseL:108,armRaiseR:108,armOutL:32,armOutR:32,elbowL:32,elbowR:32,fingersL:-.85,fingersR:-.85,headPitch:-8,...emotion('joy')}],
 [960,{jumpY:0,legRaiseL:38,legRaiseR:38,legOutL:4,legOutR:4,kneeL:68,kneeR:68,ankleL:-28,ankleR:-28,torsoPitch:12,shoulderL:2,shoulderR:2,armRaiseL:24,armRaiseR:24,armOutL:18,armOutR:18,elbowL:62,elbowR:62,headPitch:3}],
 [1320,{jumpY:.24,legRaiseL:20,legRaiseR:20,kneeL:42,kneeR:42,ankleL:20,ankleR:20,torsoPitch:-2,shoulderL:10,shoulderR:10,armRaiseL:88,armRaiseR:88,armOutL:28,armOutR:28,elbowL:44,elbowR:44,fingersL:1,fingersR:1,headPitch:-5}],
 [1660,{jumpY:0,legRaiseL:24,legRaiseR:24,kneeL:44,kneeR:44,ankleL:-18,ankleR:-18,torsoPitch:6,armRaiseL:20,armRaiseR:20,elbowL:48,elbowR:48,fingersL:-.2,fingersR:-.2}],
 [2080,{jumpY:0,legRaiseL:0,legRaiseR:0,legOutL:0,legOutR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,torsoPitch:0,shoulderL:0,shoulderR:0,armRaiseL:10,armRaiseR:10,armOutL:6,armOutR:6,elbowL:24,elbowR:24,headPitch:0,...smile(.72)}]
],'무릎을 굽혔다 공중으로 가볍게 두 번 점프한 뒤 부드럽게 착지해요');
add('jumpCheer','만세 점프 환호',body,[
 [340,{jumpY:0,legRaiseL:42,legRaiseR:42,kneeL:76,kneeR:76,ankleL:-32,ankleR:-32,torsoPitch:14,armRaiseL:18,armRaiseR:18,elbowL:82,elbowR:82,fingersL:1,fingersR:1,...smile(.78)}],
 [660,{jumpY:.36,legRaiseL:30,legRaiseR:30,legOutL:10,legOutR:10,kneeL:64,kneeR:64,ankleL:28,ankleR:28,torsoPitch:-5,shoulderL:16,shoulderR:16,armRaiseL:124,armRaiseR:124,armOutL:40,armOutR:40,elbowL:24,elbowR:24,fingersL:1,fingersR:1,headPitch:-8,...emotion('joy')}],
 [1000,{jumpY:0,legRaiseL:36,legRaiseR:36,kneeL:64,kneeR:64,ankleL:-26,ankleR:-26,torsoPitch:10,armRaiseL:48,armRaiseR:48,elbowL:94,elbowR:94,fingersL:1,fingersR:1}],
 [1380,{jumpY:.32,legRaiseL:28,legRaiseR:28,legOutL:10,legOutR:10,kneeL:58,kneeR:58,ankleL:26,ankleR:26,torsoPitch:-4,armRaiseL:120,armRaiseR:120,armOutL:38,armOutR:38,elbowL:26,elbowR:26,fingersL:-.9,fingersR:-.9}],
 [1740,{jumpY:0,legRaiseL:22,legRaiseR:22,kneeL:40,kneeR:40,ankleL:-16,ankleR:-16,torsoPitch:5,armRaiseL:32,armRaiseR:32,elbowL:62,elbowR:62}],
 [2180,{jumpY:0,legRaiseL:0,legRaiseR:0,legOutL:0,legOutR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,torsoPitch:0,shoulderL:0,shoulderR:0,armRaiseL:12,armRaiseR:12,elbowL:28,elbowR:28,fingersL:-.2,fingersR:-.2,...smile(.76)}]
],'양손 주먹을 쥐고 공중으로 신나게 점프하며 만세 환호해요');
add('spin','우아하게 한 바퀴 돌기',flow,[
 [320,{bodySpin:35,legRaiseR:14,kneeR:24,ankleR:6,armOutL:26,armOutR:26,armRaiseL:22,armRaiseR:22,elbowL:46,elbowR:46,fingersL:-.6,fingersR:-.6,headTilt:5,...smile(.74)}],
 [920,{bodySpin:145,legRaiseR:6,kneeR:10,ankleR:-4,legRaiseL:16,kneeL:26,ankleL:8,armOutL:34,armOutR:34,armRaiseL:28,armRaiseR:28,elbowL:38,elbowR:38,torsoTilt:-4}],
 [1580,{bodySpin:260,legRaiseL:6,kneeL:10,ankleL:-4,legRaiseR:14,kneeR:22,ankleR:6,armOutL:30,armOutR:30,armRaiseL:24,armRaiseR:24,elbowL:42,elbowR:42,torsoTilt:4}],
 [2240,{bodySpin:360,legRaiseL:0,legRaiseR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,armOutL:18,armOutR:18,armRaiseL:20,armRaiseR:20,elbowL:54,elbowR:54,torsoTilt:0,headTilt:6,...emotion('happy')}],
 [2720,{bodySpin:360,armOutL:8,armOutR:8,armRaiseL:12,armRaiseR:12,elbowL:28,elbowR:28,fingersL:-.2,fingersR:-.2}]
],'양팔을 우아하게 펼치고 발 스텝을 맞추며 제자리에서 360도 한 바퀴 빙글 돌아요');
add('ballet','발레 피루엣 · 아라베스크',flow,[
 [460,{legRaiseL:22,legRaiseR:22,legOutL:14,legOutR:14,kneeL:44,kneeR:44,ankleL:-18,ankleR:-18,armRaiseL:38,armRaiseR:38,armOutL:28,armOutR:28,elbowL:62,elbowR:62,fingersL:-.75,fingersR:-.75,headTilt:6,...smile(.72)}],
 [1080,{legRaiseL:6,kneeL:10,ankleL:-4,legRaiseR:-26,kneeR:12,ankleR:24,legOutR:10,torsoPitch:10,armRaiseL:96,armRaiseR:36,armOutL:22,armOutR:44,elbowL:44,elbowR:24,headPitch:-5,headTilt:-5}],
 [1720,{legRaiseL:0,legRaiseR:28,kneeR:68,ankleR:22,legOutR:12,torsoPitch:0,bodySpin:110,armRaiseL:112,armRaiseR:112,armOutL:24,armOutR:24,elbowL:64,elbowR:64,headTilt:4}],
 [2420,{bodySpin:255,legRaiseR:24,kneeR:60,ankleR:20,armRaiseL:114,armRaiseR:114,armOutL:22,armOutR:22,elbowL:66,elbowR:66}],
 [3100,{bodySpin:360,legRaiseR:0,kneeR:0,ankleR:0,legOutR:0,armRaiseL:36,armRaiseR:36,armOutL:48,armOutR:48,elbowL:24,elbowR:24,torsoPitch:0,headTilt:7,...emotion('happy')}],
 [3720,{bodySpin:360,legRaiseL:20,legRaiseR:20,legOutL:10,legOutR:10,kneeL:38,kneeR:38,ankleL:-16,ankleR:-16,torsoPitch:14,headPitch:12,armRaiseL:24,armRaiseR:24,armOutL:36,armOutR:36,elbowL:36,elbowR:36}],
 [4320,{bodySpin:360,legRaiseL:0,legRaiseR:0,legOutL:0,legOutR:0,kneeL:0,kneeR:0,ankleL:0,ankleR:0,torsoPitch:0,headPitch:0,armRaiseL:10,armRaiseR:10,armOutL:8,armOutR:8,elbowL:24,elbowR:24,...smile(.68)}]
],'플리에 → 아라베스크 → 360도 발레 피루엣 회전 → 우아한 커튼콜 인사까지 이어지는 발레 공연');
add('bowDeep','정중히 상체 인사',body,[
 [520,{torsoPitch:18,headPitch:16,armRaiseL:10,armRaiseR:10,elbowL:24,elbowR:24,gazeY:-8,...closed(.45),...smile(.38)}],
 [1120,{torsoPitch:22,headPitch:20,...closed(.55)}],
 [1720,{torsoPitch:6,headPitch:4,gazeY:0,...closed(0),...smile(.55)}]
],'상체와 고개를 숙여 정중히 인사해요');
add('eyeRoll','눈동자 굴리기',look,[
 [340,{gazeX:20,gazeY:0}],
 [680,{gazeX:14,gazeY:15}],
 [1020,{gazeX:0,gazeY:17}],
 [1360,{gazeX:-15,gazeY:14}],
 [1700,{gazeX:-20,gazeY:-2}],
 [2040,{gazeX:-10,gazeY:-14}],
 [2360,{gazeX:0,gazeY:0}]
],'눈동자를 부드럽게 한 바퀴 굴려요');
add('eyeSweep','시선 좌우·위아래',look,[
 [360,{gazeX:22,gazeY:0,headYaw:6}],
 [860,{gazeX:-22,gazeY:0,headYaw:-6}],
 [1360,{gazeX:0,gazeY:16,headYaw:0,headPitch:-4}],
 [1860,{gazeX:0,gazeY:-15,headPitch:5}],
 [2360,{gazeX:0,gazeY:0,headPitch:0}]
],'시선을 좌우와 위아래로 또렷하게 움직여요');
add('talkFlow','자연스러운 대화 흐름',flow,[
 [520,{headPitch:4,headTilt:5,torsoYaw:4,armRaiseR:26,armOutR:18,elbowR:84,wristTwistR:35,fingersR:-.55,...smile(.42)}],
 [1350,{headPitch:-2,headYaw:-6,headTilt:-3,torsoYaw:-5,armRaiseL:28,armOutL:20,elbowL:86,wristTwistL:38,fingersL:-.65,armRaiseR:22,armOutR:16,elbowR:78,...raise(.18)}],
 [2300,{headPitch:5,headYaw:5,headTilt:6,torsoYaw:4,torsoPitch:3,armRaiseL:24,armRaiseR:32,armOutL:24,armOutR:26,elbowL:76,elbowR:82,fingersL:-.75,fingersR:-.75,...smile(.6)}],
 [3300,{headPitch:0,headYaw:-4,headTilt:-4,torsoYaw:-3,torsoPitch:1,armRaiseL:18,armRaiseR:24,armOutL:14,armOutR:18,elbowL:72,elbowR:86,wristBendR:10,fingersR:-.5}],
 [4350,{headPitch:4,headYaw:0,headTilt:4,torsoYaw:0,torsoPitch:0,armRaiseL:12,armRaiseR:14,elbowL:46,elbowR:48,fingersL:-.2,fingersR:-.2,...smile(.48)}]
],'말할 때 텀 없이 이어지는 자연스러운 상체·양손 대화 제스처');
add('happyFlow','신나는 리액션 흐름',flow,[
 [420,{hipBounce:-.018,hipSway:.022,headPitch:-4,headTilt:7,shoulderL:8,shoulderR:8,armRaiseL:42,armRaiseR:46,armOutL:28,armOutR:30,elbowL:82,elbowR:86,fingersL:-.8,fingersR:-.8,...emotion('excited')}],
 [1150,{hipBounce:.006,hipSway:-.025,headPitch:3,headTilt:-7,torsoYaw:-6,armRaiseL:54,armRaiseR:38,armOutL:32,armOutR:26,elbowL:76,elbowR:90,wristWaveL:18}],
 [1980,{hipBounce:-.022,hipSway:.028,headPitch:-2,headTilt:8,torsoYaw:6,armRaiseL:38,armRaiseR:58,armOutL:24,armOutR:36,elbowL:88,elbowR:84,wristWaveR:20,...emotion('joy')}],
 [2860,{hipBounce:.005,hipSway:-.015,headPitch:4,headTilt:-4,torsoYaw:-3,armRaiseL:28,armRaiseR:44,armOutL:20,armOutR:28,elbowL:76,elbowR:88,wristWaveR:-14}],
 [3720,{hipBounce:0,hipSway:0,headPitch:3,headTilt:4,torsoYaw:0,armRaiseL:14,armRaiseR:18,elbowL:44,elbowR:52,fingersL:-.3,fingersR:-.3,...smile(.65)}]
],'기분 좋을 때 끊김 없이 이어지는 밝은 반응 흐름');
add('thinkFlow','생각 후 설명 흐름',flow,[
 [520,{gazeX:-14,gazeY:12,headYaw:-10,headTilt:-7,headPitch:-4,torsoYaw:-5,armRaiseR:44,armOutR:22,armTwistR:-12,elbowR:104,fingersR:.3}],
 [1480,{gazeX:10,gazeY:10,headYaw:6,headTilt:5,headPitch:-2,armRaiseR:46,armOutR:24,elbowR:100,fingersR:.15}],
 [2360,{gazeX:0,gazeY:0,headYaw:0,headTilt:4,headPitch:-3,shoulderL:6,shoulderR:6,armRaiseL:28,armRaiseR:34,armOutL:22,armOutR:26,armTwistR:10,elbowL:84,elbowR:82,wristTwistL:40,wristTwistR:40,fingersL:-.75,fingersR:-.75,...raise(.38),...smile(.58)}],
 [3420,{headPitch:4,headYaw:5,torsoPitch:3,armRaiseL:32,armRaiseR:28,armOutL:28,armOutR:24,elbowL:76,elbowR:80,fingersL:-.65,fingersR:-.6}],
 [4320,{headPitch:2,headYaw:0,headTilt:2,torsoPitch:0,armRaiseL:14,armRaiseR:14,elbowL:44,elbowR:44,fingersL:-.25,fingersR:-.25,...smile(.46)}]
],'눈을 굴리며 생각하다가 아이디어가 떠올라 설명하는 연속 흐름');
add('greetFlow','반가운 인사 흐름',flow,[
 [520,{torsoPitch:12,headPitch:12,armRaiseL:12,armRaiseR:12,elbowL:32,elbowR:32,...smile(.52)}],
 [1260,{torsoPitch:0,torsoTilt:-4,headPitch:1,headTilt:8,shoulderR:8,armRaiseR:50,armOutR:38,armTwistR:12,elbowR:94,wristWaveR:20,fingersR:-.88,...emotion('happy')}],
 [1880,{armOutR:30,wristWaveR:-20,headTilt:4}],
 [2520,{armOutR:42,wristWaveR:20,headTilt:9}],
 [3320,{torsoPitch:3,torsoTilt:0,shoulderR:3,armRaiseR:34,armOutR:14,armTwistR:-20,elbowR:100,wristWaveR:0,fingersR:-.35,headTilt:4,headPitch:5,...smile(.62)}]
],'고개 인사 → 손 흔들기 → 가슴에 손으로 이어지는 반가운 인사');
add('grooveFlow','리듬 바운스 흐름',flow,[
 [480,{hipSway:.038,hipBounce:-.026,torsoTilt:-6,torsoYaw:7,headTilt:6,headPitch:4,shoulderL:10,shoulderR:2,armRaiseL:36,armRaiseR:26,armOutL:26,armOutR:22,elbowL:88,elbowR:96,fingersL:-.65,fingersR:-.45,...smile(.62)}],
 [1080,{hipSway:-.038,hipBounce:.006,torsoTilt:6,torsoYaw:-7,headTilt:-6,headPitch:-1,shoulderL:2,shoulderR:10,armRaiseL:26,armRaiseR:38,armOutL:22,armOutR:28,elbowL:96,elbowR:86,fingersL:-.45,fingersR:-.65}],
 [1680,{hipSway:.042,hipBounce:-.028,torsoTilt:-7,torsoYaw:8,headTilt:7,headPitch:5,shoulderL:12,shoulderR:4,armRaiseL:48,armRaiseR:30,armOutL:30,armOutR:24,elbowL:82,elbowR:94,wristWaveL:18}],
 [2280,{hipSway:-.042,hipBounce:.008,torsoTilt:7,torsoYaw:-8,headTilt:-7,headPitch:-1,shoulderL:4,shoulderR:12,armRaiseL:30,armRaiseR:48,armOutL:24,armOutR:30,elbowL:94,elbowR:82,wristWaveR:18}],
 [2880,{hipSway:.036,hipBounce:-.024,torsoTilt:-5,torsoYaw:6,headTilt:6,headPitch:4,armRaiseL:42,armRaiseR:42,armOutL:28,armOutR:28,elbowL:84,elbowR:84,fingersL:-.8,fingersR:-.8}],
 [3480,{hipSway:-.03,hipBounce:.004,torsoTilt:4,torsoYaw:-5,headTilt:-5,headPitch:1,armRaiseL:28,armRaiseR:34,armOutL:22,armOutR:24,elbowL:82,elbowR:86}],
 [4120,{hipSway:0,hipBounce:0,torsoTilt:0,torsoYaw:0,headTilt:4,headPitch:3,shoulderL:0,shoulderR:0,armRaiseL:14,armRaiseR:14,elbowL:46,elbowR:46,fingersL:-.3,fingersR:-.3}]
],'발을 고정한 채 골반 좌우 흔들기와 상하 리듬 바운스로 그루브를 타요');
export const moves=Object.values(motions).map(({frames,...move})=>move);
export const framesFor=id=>motions[id]?.frames;

export const ease=x=>{const a=clamp(x);return a*a*(3-2*a);};
export function blend(a,b,t) {
 const r={};
 for(const k in a)r[k]=a[k]*(1-t);
 for(const k in b)r[k]=(r[k]||0)+b[k]*t;
 return r;
}
// Each sparse keyframe is a change to the preceding pose. A channel that
// first appears late starts moving at the preceding key, not at time zero.
export function sample(frames,ms,base={},returnMs=390,entry=base) {
 let before=entry,time=0;
 for(const f of frames){
   const next={...before,...f.values};
   if(ms<f.ms)return blend(before,next,ease((ms-time)/(f.ms-time)));
   before=next; time=f.ms;
 }
 return returnMs ? blend(before,base,ease((ms-time)/returnMs)) : before;
}
// Natural per-expression hold & smooth release timings (ms): [holdMs, releaseMs]
// Expressive emotions hold clearly so they never feel cut short, then smoothly relax back to a warm smiling baseline.
const EXPR_DECAY={
 wink:[3600,2400],
 surprised:[6500,3500],puff:[6500,3500],whistle:[6500,3500],
 afraid:[7000,3500],disgust:[7000,3500],perplexed:[7500,3500],skeptical:[7500,3500],
 amused:[9500,4000],joy:[11000,4500],excited:[11000,4500],angry:[9000,4000],
 sad:[9500,4000],worried:[9000,4000],pout:[8500,3800],sorry:[9000,4000],
 shy:[10000,4000],touched:[11000,4500],proud:[11000,4500],curious:[9000,4000],
 thinking:[9000,4000],focused:[9500,4000],tired:[9500,4000],sleepy:[10000,4000],
 happy:[18000,5000]
};
export const REST_MOOD_PRESETS={
 soft:{label:'잔잔한 미소 (기본)',en:'Gentle Smile (Default)',strength:.78},
 happy:{label:'환한 웃는 인상',en:'Warm Bright Smile',strength:.66},
 calm:{label:'편안하고 온화한 인상',en:'Calm & Serene',strength:.85},
 amused:{label:'살짝 장난기 있는 인상',en:'Playful Smirk',strength:.62},
 proud:{label:'당당하고 자신감 있는 인상',en:'Confident & Proud',strength:.62},
 shy:{label:'수줍고 부드러운 인상',en:'Shy & Sweet',strength:.65},
 curious:{label:'호기심 어린 인상',en:'Curious & Attentive',strength:.58},
 focused:{label:'시크·진지한 인상',en:'Chic & Focused',strength:.55},
 neutral:{label:'차분한 무표정',en:'Neutral / Plain',strength:0}
};

export class Player {
 constructor(notify=()=>{}) {
   this.notify=notify;this.sequence=[];this.from={};this.target={};this.t0=0;this.id='soft';this.strength=.78;
   this.restId='soft';this.restTarget=emotion('soft',.78);
   this.holdMs=0;this.releaseMs=0;this.entry=null;this.lastPose={};
 }
 setRestMood(id='soft',strength) {
   const key=Object.hasOwn(moods,id)?id:'soft';
   const str=Number.isFinite(Number(strength))?clamp(Number(strength),0,1):(REST_MOOD_PRESETS[key]?.strength??.7);
   this.restId=key;
   this.restTarget=emotion(key,str);
 }
 moodAt(now) {
   const elapsed=Math.max(0,now-this.t0);
   const attack=310;
   if(elapsed<attack)return blend(this.from,this.target,ease(elapsed/attack));
   if(this.holdMs>0&&this.releaseMs>0){
     const after=elapsed-attack-this.holdMs;
     if(after>0)return blend(this.target,this.restTarget,ease(after/this.releaseMs));
   }
   return this.target;
 }
 run(cue,now=performance.now()) {
   if(cue.stop){this.sequence=[];this.from=this.moodAt(now);this.t0=now;this.id=this.restId;this.strength=1;this.target=this.restTarget;this.holdMs=0;this.releaseMs=0;this.entry=null;this.lastPose={};this.notify(null)}
   if(cue.expression || cue.intensity!==undefined) {
     this.from=this.moodAt(now);this.t0=now;
     this.id=cue.expression||this.id;this.strength=cue.intensity??1;
     this.target=emotion(this.id,this.strength);
     const decay=EXPR_DECAY[this.id];
     const isRest=this.id===this.restId;
     this.holdMs=Number.isFinite(Number(cue.holdMs))?Math.max(0,Number(cue.holdMs)):(isRest?0:(decay?decay[0]:0));
     this.releaseMs=isRest?0:(decay?decay[1]:(this.holdMs>0?3200:0));
   }
   if(cue.clips?.length) {
     this.entry=this.sequence.length?{...this.lastPose}:null;
     this.sequence=cue.clips;this.start=now;this.speed=cue.speed||1;
     this.notify(this.sequence[0]);
   }
 }
 at(now) {
   const base=this.moodAt(now);
   while(this.sequence.length){
     const clip=this.sequence[0],hasMore=this.sequence.length>1;
     const pos=(now-this.start)*this.speed,end=clip.frames.at(-1).ms;
     const returnMs=hasMore?0:390,duration=end+returnMs;
     const entry=this.entry?{...base,...this.entry}:base;
     if(pos<duration){
       const out=sample(clip.frames,pos,base,returnMs,entry);
       this.lastPose=out;
       return out;
     }
     // Seamless zero-gap handoff: carry final pose of clip N directly into clip N+1!
     this.entry=hasMore?sample(clip.frames,end,base,0,entry):null;
     this.start+=duration/this.speed;this.sequence=this.sequence.slice(1);
     this.notify(this.sequence[0]||null);
   }
   this.entry=null;this.lastPose=base;
   return base;
 }
}
