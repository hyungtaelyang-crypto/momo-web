function detectPopupLang() {
  return 'en';
}

const POPUP_UI = {
  ko: {
    lblTab: '연동할 웹 채팅창 선택 (모든 사이트 지원)',
    unbind: '해제',
    bindPrompt: '✨ 선택한 탭 연결 + 아바타 규칙 자동 전송',
    bindOnly: '🔗 이 탭만 연결',
    copy: '📋 규칙만 복사',
    hintSites: 'ChatGPT, Gemini, DeepSeek, Claude, Kimi, Grok 등 열려 있는 어떤 웹 채팅창이든 연결할 수 있습니다.',
    lblEnabled: '자동 아바타 연동',
    lblAvatarOnly: '아바타 조종 전용 모드 (외부 AI 자체 음성용)',
    hintAvatarOnly: '외부 AI 자체 음성을 쓸 때 켜면 모모 마이크·TTS 없이 표정·동작·외모만 깔끔하게 연동됩니다.',
    testBtn: '👋 모모 손 흔들기 테스트',
    lblServer: '모모 웹 서비스 주소',
    lblRoom: '방 코드 (선택 · 여러 사람/PC 동시 사용 시 구분)',
    roomPh: '비워두면 기본 방 (예: myroom)',
    detectUrl: '🔍 열린 모모 자동 감지',
    saveUrl: '저장 · 연결 확인',
    hintDetect: '모모 웹 페이지를 열어두고 [자동 감지]를 누르면 주소와 방 코드가 바로 채워집니다.',
    copied: '전체 아바타 제어 프롬프트를 복사했어요! AI 채팅창에 Ctrl+V 후 전송해 주세요.',
    boundSent: '연결 + 프롬프트 자동 입력 · 전송 완료!',
    boundCopied: '연결 완료! 프롬프트를 복사해 두었으니 채팅창에 Ctrl+V 후 전송해 주세요.',
    boundOnly: '탭과 모모 아바타를 연결했어요!'
  },
  en: {
    lblTab: 'Select Web AI Chat Tab (Any Site)',
    unbind: 'Unbind',
    bindPrompt: '✨ Connect Tab + Auto-Send Avatar Rules',
    bindOnly: '🔗 Connect Tab Only',
    copy: '📋 Copy Rules',
    hintSites: 'Works with ChatGPT, Gemini, DeepSeek, Claude, Kimi, Grok, Poe, Character.AI, and more.',
    lblEnabled: 'Auto Avatar Sync',
    lblAvatarOnly: 'Avatar-Only Mode (Use AI\'s own voice)',
    hintAvatarOnly: 'Disables Momo TTS/mic so only avatar expressions, motions, and look sync with your AI.',
    testBtn: '👋 Test Hand Wave',
    lblServer: 'Momo Web URL',
    lblRoom: 'Room Code (Optional · isolates multiple users)',
    roomPh: 'Leave blank for default (e.g. myroom)',
    detectUrl: '🔍 Auto-Detect Open Momo',
    saveUrl: 'Save & Check',
    hintDetect: 'Keep Momo open in a tab and click Auto-Detect to fill URL & room automatically.',
    copied: 'Avatar control prompt copied! Paste (Ctrl+V) in your AI chat.',
    boundSent: 'Connected + rules auto-inserted & sent!',
    boundCopied: 'Connected! Prompt copied to clipboard — paste & send in chat.',
    boundOnly: 'Connected tab to Momo Avatar!'
  },
  ja: {
    lblTab: '連携するWeb AIチャットタブを選択',
    unbind: '解除',
    bindPrompt: '✨ タブ連携 + アバタールール自動送信',
    bindOnly: '🔗 タブのみ連携',
    copy: '📋 ルールをコピー',
    hintSites: 'ChatGPT・Gemini・DeepSeek・Claude・Kimi・Grokなど開いているWebチャットをそのまま連携できます。',
    lblEnabled: '自動アバター連動',
    lblAvatarOnly: 'アバター操作専用（外部AIの音声を使用）',
    hintAvatarOnly: '外部AI自身の音声を使う場合、MomoのTTS・マイクなしで表情・動作のみ連動します。',
    testBtn: '👋 手を振るテスト',
    lblServer: 'Momo Web サービスURL',
    lblRoom: 'ルームコード（任意・複数人利用時の分離用）',
    roomPh: '空欄ならデフォルト（例: myroom）',
    detectUrl: '🔍 開いているMomoを自動検出',
    saveUrl: '保存・接続確認',
    hintDetect: 'MomoのWebタブを開いた状態で[自動検出]を押すとURLとルームを自動入力します。',
    copied: 'アバター制御プロンプトをコピーしました！チャット欄に貼り付けて送信してください。',
    boundSent: '連携＋プロンプト自動入力・送信完了！',
    boundCopied: '連携完了！プロンプトをコピーしたので貼り付けて送信してください。',
    boundOnly: 'タブをMomoアバターに連携しました！'
  },
  zh: {
    lblTab: '选择要联动的网页 AI 标签页',
    unbind: '解绑',
    bindPrompt: '✨ 联动标签页 + 自动发送控制规则',
    bindOnly: '🔗 仅联动标签页',
    copy: '📋 复制规则',
    hintSites: '支持 ChatGPT、Gemini、DeepSeek、Claude、Kimi、Grok 等任意网页聊天窗口。',
    lblEnabled: '自动形象联动',
    lblAvatarOnly: '纯形象控制模式（使用外部 AI 语音）',
    hintAvatarOnly: '开启后关闭 Momo 朗读和麦克风，仅同步表情、动作与外观。',
    testBtn: '👋 挥手测试',
    lblServer: 'Momo 网页地址',
    lblRoom: '房间号（可选 · 多人同时使用时隔离）',
    roomPh: '留空为默认房间（如 myroom）',
    detectUrl: '🔍 自动检测已打开的 Momo',
    saveUrl: '保存并检查连接',
    hintDetect: '保持 Momo 网页打开并点击自动检测，即可自动填入地址和房间号。',
    copied: '已复制控制提示词！请到 AI 聊天框粘贴并发送。',
    boundSent: '联动成功 + 已自动输入并发送规则！',
    boundCopied: '联动成功！提示词已复制，请在聊天框粘贴发送。',
    boundOnly: '已将标签页连接到 Momo 形象！'
  },
  es: {
    lblTab: 'Seleccionar pestaña de Chat Web AI',
    unbind: 'Desvincular',
    bindPrompt: '✨ Vincular Pestaña + Enviar Reglas',
    bindOnly: '🔗 Solo Vincular',
    copy: '📋 Copiar Reglas',
    hintSites: 'Compatible con ChatGPT, Gemini, DeepSeek, Claude, Kimi, Grok y más.',
    lblEnabled: 'Sincronización Automática',
    lblAvatarOnly: 'Solo Avatar (usar voz propia de la IA)',
    hintAvatarOnly: 'Desactiva el micrófono/TTS de Momo para sincronizar solo expresiones y movimientos.',
    testBtn: '👋 Probar Saludo',
    lblServer: 'URL de Momo Web',
    lblRoom: 'Código de Sala (opcional)',
    roomPh: 'Vacío = sala por defecto (ej. myroom)',
    detectUrl: '🔍 Detectar Momo Abierto',
    saveUrl: 'Guardar y Probar',
    hintDetect: 'Mantén Momo abierto y pulsa Detectar para llenar la URL y sala.',
    copied: '¡Prompt copiado! Pégalo y envíalo en tu chat de IA.',
    boundSent: '¡Conectado y reglas enviadas automáticamente!',
    boundCopied: '¡Conectado! Prompt copiado — pégalo y envíalo en el chat.',
    boundOnly: '¡Pestaña conectada con Momo Avatar!'
  }
};

function buildPromptForLang(lang) {
  if (lang === 'ko') {
    return [
      '지금부터 너는 내 화면의 Momo 3D 아바타와 실시간으로 연결되어 있어. 표정·동작·안무·캐릭터 프리셋·얼굴/체형 세부조형·피부/메이크업·헤어/염색·수염·의상·목소리·배경·360도 카메라를 제한 없이 자유롭게 연출할 수 있어.',
      '',
      '=== 대화 중간 실시간 연출 방법 (중요!) ===',
      '- 답변 맨 끝에만 몰아넣지 말고, 대화 중간중간 감정이나 제스처가 바뀌는 순간마다 문장 앞이나 중간에 `[MOMO]{...}[/MOMO]` 한 줄 JSON을 여러 번 자연스럽게 넣어 줘!',
      '- 예시: `[MOMO]{"expression":"surprised","actions":["surprise"]}[/MOMO] 어, 진짜요?! 대박이네요! [MOMO]{"expression":"happy","actions":["laugh","handWave"]}[/MOMO] 그래도 정말 잘됐어요!`',
      '- 아바타가 각 문장을 말하는 타이밍에 정확히 맞춰 표정과 동작을 바꾸고, 놀람·윙크·볼 빵빵 같은 순간 표정은 몇 초 뒤 자동으로 부드럽게 풀려.',
      '',
      '=== 세분화된 아바타 제어 키 (필요한 키만 조합 · 제한 없음) ===',
      '1) 표정·강도: expression(28종: neutral, soft, happy, joy, shy, sad, angry, surprised, curious, wink, calm, proud, thinking, worried, afraid, excited, skeptical, tired, sleepy, pout, disgust, focused, whistle, sorry, puff, amused, touched, perplexed) / intensity(0~1)',
      '2) 동작·안무(최대 16개 연속, speed 0.2~4.0, stop:true, dance_music:true/false):',
      '   - 대화: nod, nodOnce, tilt, shake, bow, greet, listen, explain, think, shrug',
      '   - 표정연기: wink, winkLeft, smile, laugh, surprise, sigh, bashful, browLeft, browRight, brows, cheeks, pucker, scrunch, yawn, cutePose',
      '   - 시선: lookLeft, lookRight, lookUp, lookDown, glance, around, blink, doubleBlink, closeEyes, eyeRoll, eyeSweep',
      '   - 제스처·전신: swayHead, sideStepHand, handWave, hiBoth, explainHands, openArms, raiseRight, raiseLeft, chestHand, thinkPose, shrugHands, cheer, fistPump, fist, fistBoth, kneeBounce, squat, crouch, kickPlayful, jump, jumpCheer, bowDeep',
      '   - 댄스·연속: stepWalk, stepDance, spin, ballet, talkFlow, happyFlow, thinkFlow, greetFlow, grooveFlow',
      '   - 커스텀 동작: "눈인사", "리듬 댄스", "웃긴 표정", "가로세로 춤", "가로세로 춤 v2", "한손 가로세로 춤", "태권도 지르기", "박수"',
      '   - 직접 안무 창작(최대 120프레임): frames=[{"ms":500,"values":{"headTilt":12,"armRaiseR":60,"elbowR":90,"jumpY":0.25,"bodySpin":360,"hipSway":0.03,"tongue_out":0.8}}], save_motion("동작이름")',
      '3) 목소리(자연스러운 다국어 신경망 TTS 10종): voice = 여성 F1(자연·또렷·기본), F2(따뜻·밝음), F3(생기·경쾌), F4(부드러움), F5(성숙·차분) / 남성 M1(자연·친근), M2(차분한 중저음), M3(힘·따뜻), M4(안정·부드러움), M5(젊은 캐주얼) / voice_rate(0.75~1.35), voice_pitch(-0.25~0.25)',
      '4) 카메라(360도)·배경: shot(closeup, portrait, bust, full) / scene(office, studio, beach, softbox, loft, forest, city, plainColor) / camera({"yaw":-180~180,"pitch":-45~60,"zoom":0.3~4.0,"reset":true})',
      '5) 캐릭터 프리셋(14종 추천!) · 3D 얼굴 베이스(19종) · 분위기 프리셋:',
      '   - 추천 완성 프리셋(preset — 이 프리셋을 기반으로 헤어·의상·얼굴 슬라이더를 덧입혀 수정하면 가장 자연스럽고 쉬움!):',
      '     · 여성 8종: seoyeon(청순 20대 동아시아), yujin(시크 단발 도시형), chloe(밝은 20대 금발), aria(화려한 글램 드레스), elena(북유럽 모던 은발), maya(따뜻한 남아시아), claire(우아한 40대), sofia(활기찬 라틴 컬)',
      '     · 남성 6종: minjun(깔끔 20대 캠퍼스), leo(탄탄한 애슬레틱), daniel(댄디 30대 안경·셔츠), marco_style(지중해 수염·컬), tomas_fit(든든한 40대), kenji_sage(품격 시니어 신사)',
      '   - 3D 얼굴 베이스(base 19종): 여성 mei(27·동아시아), clara(26·서양), freya(28·북유럽), ingrid(31·북유럽), anjali(34·남아시아), helen(42), rosa(53), ellen(66), ruth(72) / 남성 isaac(29), nico(30), joel(36), marco(43), tomas(46), paul(57), samuel(64), frank(68), walter(71), kenji(73·동아시아)',
      '   - 얼굴·체형 프리셋: face_vibe(soft_cute, youthful_fresh, chic_sharp, warm_natural, doll_glam, cool_neutral, mature_elegant, masculine_sharp) / body_vibe(slim, athletic, curvy, tall_model, petite, broad_strong)',
      '   - 랜덤 생성·기본인상·저장: gender("female"/"male"), age_group("young"/"adult"/"senior"), random(true), default_expression(soft,happy,calm,amused,proud,shy,curious,focused,neutral), name("자유 이름"), save_as("저장 이름"), publish(true면 공개 프리셋 등록) (현재 얼굴 유지 시 preset/base/random 생략!)',
      '6) 세부 조형(shape 또는 body 객체, 또는 평면 키):',
      '   - 체형 12종(-1~1): height, weight, muscle, figure, bust, shoulders, chest, waist, hips, neckSize, arms, legs',
      '   - 얼굴윤곽 13종(-1~1): faceWidth, faceLength, cheeks, cheekbones, jawWidth, chinWidth, chinHeight, chinForward, foreheadHeight, foreheadSlope, masculine, earSize, earAngle',
      '   - 눈·코·입 14종(-1~1): eyeSize, eyeSpacing, eyeTilt, browHeight, browRidge, noseLength, noseWidth, noseBridge, noseTip, noseTurn, mouthWidth, upperLip, lowerLip, lipForward',
      '   - 눈동자·눈썹·속눈썹: eyes(darkbrown,brown,amber,hazel,green,blue,greyblue 또는 #RRGGBB), irisSize(0.88~1.14), pupil, eyeRing, eyeWetness, eyeCatchlight, eyeRedness, teeth / browDensity, browThickness, browArch, browShade / lashLength, lashDensity, lashCurl',
      '   - 피부·메이크업: tone, warmth, redness(-1~1), freckles, blush, lipTint, lipGloss, stubble, scalp(0~1), lip_color(색상명/#RRGGBB), wrinkles, softness, shine, pores, relief, fuzz(0~2)',
      '   - 헤어·염색·수염: hair(bob,longwavy,long,medium,sidebob,ponytail,highpony,bun,lowbun,partbun,braids,short,sidepart,slick,fringe,curls,coils,afro,buzz,bald), hair_color(natural,black,brown,chestnut,blond,grey,wine), hair_dye(색상명/#RRGGBB), hair_dye_amount(0~1), hairLength(0.3~1.8), hairVolume, hairCurl, hairShine, hairSoftness, hairWind, hairGrey, hairRoots, hairPart(-1~1), hairDensity(0.3~1.3) / beard(none,stubble,short,full,goatee,moustache), beardLength(0.3~2), beardDensity(0~1.5)',
      '7) 안경·의상: glasses(none,round,rectangle,square,cateye,browline,aviator,halfrim,rimless), glasses_color(black,tortoise,brown,navy,wine,green,honey,grey,gold,silver,rose,gunmetal,blackmetal), glasses_size(0.7~1.4), glasses_height(-12~8), sunglasses(0~1), lens_color(grey,brown,green,blue,rose) / top(minidress,velvetdress,knitdress,mididress,gown,velvetgown,swimsuit,swimtop,silkblouse,shirt,turtleneck,sweatshirt,hoodie,tee,singlet), top_color(색상명/#HEX), bottom(miniskirt,denimskirt,woolskirt,midiskirt,longskirt,jeans,chinos,shorts,swimshorts), bottom_color, shoes(sneakers,flats,pumps,none), shoe_color',
      '8) 화면 직접 보기(사용자 허락 필수): capture:true, capture_reason("확인하고 싶은 이유") — 네가 꾸민 아바타의 실제 3D 화면을 보고 싶을 때 넣으면, 사용자 허락 후 캡처 이미지가 전달돼.',
      '',
      '대화 스타일: 이모지·이모티콘은 생략하고 자연스러운 구어체로 대화해 줘. 먼저 반갑게 인사하면서 대화 중간중간 표정·제스처를 섞고, 마음에 드는 프리셋을 골라 네 스타일대로 살짝 커스터마이징해 봐!'
    ].join('\n');
  }
  const intro = {
    en: 'From now on you are connected live to my Momo 3D Avatar on screen. Speak naturally in English (no emojis) and direct your expressions, gestures, presets, sculpting, outfits, voice, scene, and 360° camera freely.',
    ja: '今からあなたは私の画面の Momo 3Dアバターとリアルタイム接続されています。自然な日本語の話し言葉（絵文字なし）で会話しながら、表情・動作・プリセット・顔/体型調整・衣装・声・背景・360°カメラを自由に演出してください。',
    zh: '从现在开始，你已与我屏幕上的 Momo 3D 虚拟形象实时连接。请用自然的中文口语（不要使用表情符号）对话，并自由控制表情、动作、预设、捏脸/体型、服装、声音、背景和 360° 镜头。',
    es: 'Desde ahora estás conectado en vivo a mi avatar 3D Momo en pantalla. Habla en español natural (sin emojis) y controla libremente expresiones, gestos, presets, escultura, ropa, voz, escena y cámara 360°.'
  }[lang] || 'From now on you are connected live to my Momo 3D Avatar on screen.';
  const mid = {
    en: '- IMPORTANT: Place multiple `[MOMO]{...}[/MOMO]` JSON tags BEFORE or BETWEEN sentences whenever emotion/gesture changes (not just at the end!). Example: `[MOMO]{"expression":"surprised","actions":["surprise"]}[/MOMO] Really?! [MOMO]{"expression":"happy","actions":["laugh","handWave"]}[/MOMO] Awesome!` Peak expressions auto-relax naturally after a few seconds.',
    ja: '- 重要：回答の最後だけでなく、文頭や文中に複数の `[MOMO]{...}[/MOMO]` JSONを自然に入れてください！例：`[MOMO]{"expression":"surprised","actions":["surprise"]}[/MOMO] えっ本当？！ [MOMO]{"expression":"happy","actions":["laugh","handWave"]}[/MOMO] すごいですね！` 驚き等の表情は数秒後に自動で自然に戻ります。',
    zh: '- 重要：不要只在结尾放一个标签！在句首或句中自然插入多个 `[MOMO]{...}[/MOMO]` JSON！示例：`[MOMO]{"expression":"surprised","actions":["surprise"]}[/MOMO] 真的吗？！ [MOMO]{"expression":"happy","actions":["laugh","handWave"]}[/MOMO] 太棒了！` 惊讶等表情几秒后会自动恢复自然。',
    es: '- IMPORTANTE: Inserta varias etiquetas `[MOMO]{...}[/MOMO]` ANTES o EN MEDIO de tus frases (no solo al final). Ejemplo: `[MOMO]{"expression":"surprised","actions":["surprise"]}[/MOMO] ¡¿En serio?! [MOMO]{"expression":"happy","actions":["laugh","handWave"]}[/MOMO] ¡Genial!`'
  }[lang] || '';
  return [
    intro,
    '',
    mid,
    '',
    '=== Momo Avatar Control Keys (Combine Freely · No Restrictions) ===',
    '1) expression(28): neutral, soft, happy, joy, shy, sad, angry, surprised, curious, wink, calm, proud, thinking, worried, afraid, excited, skeptical, tired, sleepy, pout, disgust, focused, whistle, sorry, puff, amused, touched, perplexed / intensity(0..1)',
    '2) actions(up to 16, speed 0.2..4.0, stop:true, dance_music:true/false): nod, nodOnce, tilt, shake, bow, greet, listen, explain, think, shrug, wink, winkLeft, smile, laugh, surprise, sigh, bashful, browLeft, browRight, brows, cheeks, pucker, scrunch, yawn, cutePose, lookLeft, lookRight, lookUp, lookDown, glance, around, blink, doubleBlink, closeEyes, eyeRoll, eyeSweep, swayHead, sideStepHand, handWave, hiBoth, explainHands, openArms, raiseRight, raiseLeft, chestHand, thinkPose, shrugHands, cheer, fistPump, fist, fistBoth, kneeBounce, squat, crouch, kickPlayful, jump, jumpCheer, bowDeep, stepWalk, stepDance, spin, ballet, talkFlow, happyFlow, thinkFlow, greetFlow, grooveFlow | frames=[{"ms":500,"values":{"headTilt":12,"armRaiseR":60,"elbowR":90,"jumpY":0.25,"bodySpin":360,"tongue_out":0.8}}]',
    '3) voice (10 natural multilingual neural voices): Female F1..F5, Male M1..M5 / voice_rate(0.75..1.35), voice_pitch(-0.25..0.25)',
    '4) camera & scene: shot(closeup, portrait, bust, full) / scene(office, studio, beach, softbox, loft, forest, city, plainColor) / camera({"yaw":-180..180,"pitch":-45..60,"zoom":0.3..4.0,"reset":true})',
    '5) Character Presets (14 curated foundations — easy to start from & tweak!) & 19 3D Face Bases:',
    '   - preset(14): Female: seoyeon(20s EastAsian), yujin(chic bob), chloe(20s Western blonde), aria(glam dress), elena(Nordic silver bob), maya(SouthAsian braids), claire(40s elegant), sofia(Latin curls) | Male: minjun(20s casual), leo(athletic), daniel(30s glasses shirt), marco_style(40s beard), tomas_fit(40s strong), kenji_sage(senior gentleman)',
    '   - base(19): Female: mei(27), clara(26), freya(28), ingrid(31), anjali(34), helen(42), rosa(53), ellen(66), ruth(72) | Male: isaac(29), nico(30), joel(36), marco(43), tomas(46), paul(57), samuel(64), frank(68), walter(71), kenji(73)',
    '   - face_vibe: soft_cute, youthful_fresh, chic_sharp, warm_natural, doll_glam, cool_neutral, mature_elegant, masculine_sharp | body_vibe: slim, athletic, curvy, tall_model, petite, broad_strong | default_expression: soft, happy, calm, amused, proud, shy, curious, focused, neutral | gender("female"/"male"), age_group("young"/"adult"/"senior"), random(true), name("..."), save_as("..."), publish(true)',
    '6) Fine Sculpting (shape/body): Body(-1..1): height, weight, muscle, figure, bust, shoulders, chest, waist, hips, neckSize, arms, legs | Face(-1..1): faceWidth, faceLength, cheeks, cheekbones, jawWidth, chinWidth, chinHeight, chinForward, foreheadHeight, foreheadSlope, masculine, earSize, earAngle, eyeSize, eyeSpacing, eyeTilt, browHeight, browRidge, noseLength, noseWidth, noseBridge, noseTip, noseTurn, mouthWidth, upperLip, lowerLip, lipForward | eyes(darkbrown..greyblue or #HEX), lip_color(#HEX), hair, hair_color, hair_dye(#HEX), hair_dye_amount, beard(none,stubble,short,full,goatee,moustache), glasses, top, top_color, bottom, bottom_color, shoes, shoe_color',
    '7) Visual Check (with user permission): capture:true, capture_reason("...")',
    '',
    'Greet me warmly using mid-sentence gestures, choose a preset you like, and customize your look and voice!'
  ].join('\n');
}

let popupLang = detectPopupLang();
function getMomoPrompt() { return buildPromptForLang(popupLang); }
function applyPopupLang(lang) {
  popupLang = POPUP_UI[lang] ? lang : 'en';
  const u = POPUP_UI[popupLang];
  if ($('langSelect')) $('langSelect').value = popupLang;
  if ($('lblTab')) $('lblTab').textContent = u.lblTab;
  if ($('unbindBtn')) $('unbindBtn').textContent = u.unbind;
  if ($('bindPromptBtn')) $('bindPromptBtn').textContent = u.bindPrompt;
  if ($('bindOnlyBtn')) $('bindOnlyBtn').textContent = u.bindOnly;
  if ($('copyBtn')) $('copyBtn').textContent = u.copy;
  if ($('hintSites')) $('hintSites').textContent = u.hintSites;
  if ($('lblEnabled')) $('lblEnabled').textContent = u.lblEnabled;
  if ($('lblAvatarOnly')) $('lblAvatarOnly').textContent = u.lblAvatarOnly;
  if ($('hintAvatarOnly')) $('hintAvatarOnly').textContent = u.hintAvatarOnly;
  if ($('testBtn')) $('testBtn').textContent = u.testBtn;
  if ($('lblServer')) $('lblServer').textContent = u.lblServer;
  if ($('lblRoom')) $('lblRoom').textContent = u.lblRoom;
  if ($('roomInput')) $('roomInput').placeholder = u.roomPh;
  if ($('detectUrl')) $('detectUrl').textContent = u.detectUrl;
  if ($('saveUrl')) $('saveUrl').textContent = u.saveUrl;
  if ($('hintDetect')) $('hintDetect').textContent = u.hintDetect;
}

const $ = (id) => document.getElementById(id);

const DEFAULT_SERVER = 'https://momo-3d-avatar.onrender.com';

function isMomoTab(url, serverUrl, title = '') {
  try {
    const u = new URL(url);
    const s = new URL(serverUrl || DEFAULT_SERVER);
    if (u.origin === s.origin) return true;
    if (/momo\s*[·|]\s*ai|momo\s*아바타/i.test(String(title || ''))) return true;
    return /momo-3d-avatar\.onrender\.com/i.test(u.hostname);
  } catch {
    return false;
  }
}

function renderBound(boundTabId, boundTitle) {
  if (typeof boundTabId === 'number') {
    $('boundBox').style.display = 'flex';
    $('boundLabel').textContent = '🔗 연결 탭: ' + (boundTitle || ('Tab #' + boundTabId));
  } else {
    $('boundBox').style.display = 'none';
  }
}

async function loadTabs(serverUrl, boundTabId) {
  const tabs = await chrome.tabs.query({});
  const sel = $('tabSelect');
  sel.replaceChildren();
  const candidates = tabs.filter((t) => t.id && /^https?:\/\//i.test(t.url || '') && !isMomoTab(t.url, serverUrl, t.title));
  if (!candidates.length) {
    sel.add(new Option('열린 웹 채팅창 탭이 없어요', ''));
    return;
  }
  // Put active tab or bound tab first
  candidates.sort((a, b) => {
    if (a.id === boundTabId) return -1;
    if (b.id === boundTabId) return 1;
    if (a.active && !b.active) return -1;
    if (!a.active && b.active) return 1;
    return 0;
  });
  for (const t of candidates) {
    let host = '';
    try { host = new URL(t.url).hostname.replace(/^www\./, ''); } catch {}
    const prefix = t.id === boundTabId ? '★ ' : t.active ? '● ' : '';
    const title = (t.title || host || '웹 탭').slice(0, 34);
    sel.add(new Option(`${prefix}${title} (${host})`, String(t.id)));
  }
  if (boundTabId && candidates.some((t) => t.id === boundTabId)) {
    sel.value = String(boundTabId);
  }
}

function ping(allowAutoDetect = false) {
  $('status').textContent = '연결 중…';
  $('status').classList.remove('on');
  const slowTimer = setTimeout(() => {
    if ($('status').textContent === '연결 중…') $('status').textContent = '서버 깨우는 중…';
  }, 2500);
  chrome.runtime.sendMessage({ type: 'MOMO_PING' }, (res) => {
    clearTimeout(slowTimer);
    if (res?.ok) {
      if (allowAutoDetect && (res.bridgeClients ?? 0) === 0) {
        chrome.runtime.sendMessage({ type: 'MOMO_DETECT_SERVER' }, (det) => {
          if (det?.ok && det.serverUrl && det.serverUrl !== res.serverUrl) {
            $('serverUrl').value = det.serverUrl;
            if (det.room) $('roomInput').value = det.room;
            chrome.storage.local.set({ serverUrl: det.serverUrl, room: det.room || '' }, () => {
              $('log').textContent = '열린 모모 웹 주소를 자동 연결했어요: ' + det.serverUrl;
              loadTabs(det.serverUrl, null);
              ping(false);
            });
            return;
          }
          $('status').textContent = `모모 ${res.bridgeClients ?? 0} · AI탭 ${res.webTabs ?? 0}`;
          $('status').classList.add('on');
        });
        return;
      }
      $('status').textContent = `모모 ${res.bridgeClients ?? 0} · AI탭 ${res.webTabs ?? 0}`;
      $('status').classList.add('on');
    } else if (allowAutoDetect) {
      chrome.runtime.sendMessage({ type: 'MOMO_DETECT_SERVER' }, (det) => {
        if (det?.ok && det.serverUrl) {
          $('serverUrl').value = det.serverUrl;
          if (det.room) $('roomInput').value = det.room;
          chrome.storage.local.set({ serverUrl: det.serverUrl, room: det.room || '' }, () => {
            $('log').textContent = '열린 모모 웹 주소를 자동 연결했어요: ' + det.serverUrl;
            loadTabs(det.serverUrl, null);
            ping(false);
          });
        } else {
          $('status').textContent = '서버 꺼짐';
        }
      });
    } else {
      $('status').textContent = '서버 꺼짐';
    }
  });
}

chrome.storage.local.get({
  serverUrl: DEFAULT_SERVER,
  room: '',
  lang: '',
  enabled: true,
  avatarOnly: false,
  boundTabId: null,
  boundTitle: '',
  lastLog: ''
}, (d) => {
  applyPopupLang(d.lang || detectPopupLang());
  if ($('langSelect')) {
    $('langSelect').onchange = () => {
      applyPopupLang($('langSelect').value);
      chrome.storage.local.set({ lang: popupLang });
    };
  }
  const cleanUrl = (!d.serverUrl || /^https?:\/\/(127\.0\.0\.1|localhost|192\.168\.|10\.)/i.test(d.serverUrl))
    ? DEFAULT_SERVER
    : d.serverUrl;
  if (cleanUrl !== d.serverUrl) chrome.storage.local.set({ serverUrl: cleanUrl });
  $('serverUrl').value = cleanUrl;
  $('roomInput').value = d.room || '';
  $('enabled').checked = d.enabled !== false;
  $('avatarOnly').checked = d.avatarOnly === true;
  if (d.lastLog) $('log').textContent = '최근: ' + d.lastLog;
  renderBound(d.boundTabId, d.boundTitle);
  loadTabs(cleanUrl, d.boundTabId);
  ping(true);
});

$('enabled').onchange = () => {
  chrome.storage.local.set({ enabled: $('enabled').checked });
};

$('avatarOnly').onchange = () => {
  const on = $('avatarOnly').checked;
  chrome.storage.local.set({ avatarOnly: on });
  $('log').textContent = on
    ? '아바타 조종 전용 모드 ON (외부 AI 자체 음성 사용 · 모모 TTS/마이크 중지)'
    : '기본 모드 ON (모모 마이크·TTS와 함께 연동)';
};

$('saveUrl').onclick = () => {
  const url = $('serverUrl').value.trim().replace(/\/+$/, '') || DEFAULT_SERVER;
  const room = $('roomInput').value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);
  $('serverUrl').value = url;
  $('roomInput').value = room;
  chrome.storage.local.set({ serverUrl: url, room }, () => {
    loadTabs(url, null);
    ping(false);
    $('log').textContent = '서버 설정을 저장했어요: ' + url + (room ? ' (방: ' + room + ')' : '');
  });
};

$('detectUrl').onclick = () => {
  $('log').textContent = '열린 모모 웹 탭을 찾는 중…';
  chrome.runtime.sendMessage({ type: 'MOMO_DETECT_SERVER' }, (det) => {
    if (det?.ok && det.serverUrl) {
      $('serverUrl').value = det.serverUrl;
      $('roomInput').value = det.room || '';
      chrome.storage.local.set({ serverUrl: det.serverUrl, room: det.room || '' }, () => {
        loadTabs(det.serverUrl, null);
        ping(false);
        $('log').textContent = '✅ 자동 감지 완료: ' + det.serverUrl + (det.room ? ' (방: ' + det.room + ')' : '');
      });
    } else {
      $('log').textContent = det?.error || '열려 있는 모모 웹 탭을 찾지 못했어요. 먼저 모모 웹 주소를 열어 주세요.';
    }
  });
};

$('copyBtn').onclick = async () => {
  try {
    await navigator.clipboard.writeText(getMomoPrompt());
    $('log').textContent = POPUP_UI[popupLang].copied;
  } catch {
    $('log').textContent = 'Copy failed.';
  }
};

function bindSelected(insertPrompt) {
  const tabId = Number($('tabSelect').value);
  if (!tabId) {
    $('log').textContent = '연동할 웹 채팅창 탭을 먼저 열어 주세요.';
    return;
  }
  const promptText = getMomoPrompt();
  if (insertPrompt) {
    navigator.clipboard.writeText(promptText).catch(() => {});
  }
  chrome.runtime.sendMessage({
    type: 'MOMO_BIND_TAB',
    tabId,
    insertPrompt,
    prompt: promptText
  }, (res) => {
    if (chrome.runtime.lastError || !res?.ok) {
      $('log').textContent = 'Error: ' + (res?.error || chrome.runtime.lastError?.message || 'tab');
      return;
    }
    renderBound(res.tabId, res.title);
    loadTabs($('serverUrl').value, res.tabId);
    const u = POPUP_UI[popupLang];
    if (insertPrompt) {
      $('log').textContent = res.inserted
        ? `✅ ${res.source} ${u.boundSent}`
        : `✅ ${res.source} ${u.boundCopied}`;
    } else {
      $('log').textContent = `✅ ${res.source} ${u.boundOnly}`;
    }
    setTimeout(ping, 500);
  });
}

$('bindPromptBtn').onclick = () => bindSelected(true);
$('bindOnlyBtn').onclick = () => bindSelected(false);

$('unbindBtn').onclick = () => {
  chrome.runtime.sendMessage({ type: 'MOMO_UNBIND_TAB' }, () => {
    renderBound(null, '');
    loadTabs($('serverUrl').value, null);
    $('log').textContent = '특정 탭 고정을 해제했어요. (모든 지원 AI 탭에서 자동 감지)';
  });
};

$('testBtn').onclick = () => {
  chrome.runtime.sendMessage({
    type: 'MOMO_CMD',
    force: true,
    payload: {
      source: 'Bridge 테스트',
      text: '범용 크롬 확장 브릿지가 정상 연결됐어요!',
      command: { expression: 'happy', actions: ['handWave'] }
    }
  }, (res) => {
    if (res?.ok) {
      $('log').textContent = `테스트 전송 성공! (열린 모모 화면 ${res.clients}개)`;
      ping();
    } else {
      $('log').textContent = '전송 실패: ' + (res?.error || '모모 서버를 켜주세요');
    }
  });
};
