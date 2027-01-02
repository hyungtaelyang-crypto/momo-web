(() => {
  if (window.__MOMO_BRIDGE_LOADED__) return;
  window.__MOMO_BRIDGE_LOADED__ = true;

  const MOMO_PROMPT = [
    '지금부터 너는 내 화면의 Momo 3D 아바타와 실시간으로 연결되어 있어. 표정·동작·안무·얼굴/체형 세부조형·피부/메이크업·헤어/염색·수염·의상·목소리·배경·360도 카메라에 제한 없이 자유롭게 연출할 수 있어.',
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
    '   - 스튜디오 커스텀 동작: "눈인사", "리듬 댄스", "웃긴 표정", "가로세로 춤", "가로세로 춤 v2", "한손 가로세로 춤", "태권도 지르기", "박수"',
    '   - 직접 안무 창작(최대 120프레임, 120초): frames=[{"ms":500,"values":{"headYaw":15,"headPitch":10,"headTilt":12,"gazeX":10,"gazeY":5,"torsoPitch":10,"torsoYaw":15,"torsoTilt":8,"shoulderL":10,"shoulderR":10,"armRaiseL":60,"armRaiseR":60,"armOutL":30,"armOutR":30,"armTwistL":20,"armTwistR":20,"elbowL":90,"elbowR":90,"wristBendL":20,"wristWaveR":25,"wristTwistR":40,"fingersL":-0.8,"fingersR":1,"legRaiseL":30,"legOutR":15,"kneeL":50,"ankleL":-15,"jumpY":0.25,"bodySpin":360,"hipSway":0.03,"hipBounce":-0.02,"tongue_out":0.8}}], save_motion("동작이름")',
    '3) 목소리(자연스러운 한국어 신경망 TTS 10종): voice = 여성 F1(차분·또렷), F2(따뜻·밝음), F3(생기·경쾌), F4(부드러움), F5(성숙·지적) / 남성 M1(밝고 친근), M2(차분한 저음), M3(힘·당당), M4(안정·따뜻), M5(젊은 캐주얼) (Aoede, Kore, Leda, Zephyr, Puck, Charon, Fenrir, Orus 호환) / voice_rate(0.75~1.35), voice_pitch(-0.25~0.25)',
    '4) 카메라(360도)·배경: shot(closeup, portrait, bust, full) / scene(office, studio, beach, softbox, loft, forest, city, plainColor) / camera({"yaw":-180~180,"pitch":-45~60,"zoom":0.3~4.0,"reset":true})',
    '5) 캐릭터 프리셋(14종 추천!) · 3D 얼굴 베이스(19종) · 분위기 프리셋:',
    '   - 추천 완성 프리셋(preset — 이 프리셋을 기반으로 헤어·의상·얼굴 슬라이더를 덧입혀 수정하면 가장 자연스럽고 쉬움!):',
    '     · 여성 8종: seoyeon(청순 20대 동아시아), yujin(시크 단발 도시형), chloe(밝은 20대 금발), aria(화려한 글램 드레스), elena(북유럽 모던 은발), maya(따뜻한 남아시아), claire(우아한 40대), sofia(활기찬 라틴 컬)',
    '     · 남성 6종: minjun(깔끔 20대 캠퍼스), leo(탄탄한 애슬레틱), daniel(댄디 30대 안경·셔츠), marco_style(지중해 수염·컬), tomas_fit(든든한 40대), kenji_sage(품격 시니어 신사)',
    '   - 3D 얼굴 베이스(base 19종): 여성 mei(27·동아시아), clara(26·서양), freya(28·북유럽), ingrid(31·북유럽), anjali(34·남아시아), helen(42), rosa(53), ellen(66), ruth(72) / 남성 isaac(29), nico(30), joel(36), marco(43), tomas(46), paul(57), samuel(64), frank(68), walter(71), kenji(73·동아시아)',
    '   - 얼굴·체형 프리셋: face_vibe(soft_cute, youthful_fresh, chic_sharp, warm_natural, doll_glam, cool_neutral, mature_elegant, masculine_sharp) / body_vibe(slim, athletic, curvy, tall_model, petite, broad_strong)',
    '   - 랜덤 생성·기본인상·저장: gender("female"/"male"), age_group("young"/"adult"/"senior"), random(true), default_expression(soft,happy,calm,amused,proud,shy,curious,focused,neutral), name("자유 이름"), save_as("저장 이름"), publish(true면 공개 프리셋 등록) (현재 얼굴 유지 시 preset/base/random 생략!)',
    '6) 세부 조형(shape 또는 body 객체, 또는 평면 키로 바로 지정 가능):',
    '   - 체형 12종(-1~1): height(키), weight(체중), muscle(근육), figure(체형곡선), bust(가슴), shoulders(어깨), chest(가슴통), waist(허리), hips(골반), neckSize(목굵기), arms(팔), legs(다리)',
    '   - 얼굴윤곽 13종(-1~1): faceWidth, faceLength, cheeks, cheekbones, jawWidth, chinWidth, chinHeight, chinForward, foreheadHeight, foreheadSlope, masculine, earSize, earAngle',
    '   - 눈·코·입 14종(-1~1): eyeSize, eyeSpacing, eyeTilt, browHeight, browRidge, noseLength, noseWidth, noseBridge, noseTip, noseTurn, mouthWidth, upperLip, lowerLip, lipForward',
    '   - 눈동자·눈썹·속눈썹: eyes(darkbrown,brown,amber,hazel,green,blue,greyblue 또는 #RRGGBB 헥스색), irisSize(0.88~1.14), pupil, eyeRing, eyeWetness, eyeCatchlight, eyeRedness, teeth(0~1) / browDensity, browThickness, browArch(-1~1), browShade(-1~1) / lashLength, lashDensity(0~1.6), lashCurl(0~1)',
    '   - 피부·메이크업: tone, warmth, redness(-1~1), freckles, blush, lipTint, lipGloss, stubble, scalp(0~1), lip_color(색상명/#RRGGBB), wrinkles, softness, shine, pores, relief, fuzz(0~2)',
    '   - 헤어·염색·수염: hair(bob,longwavy,long,medium,sidebob,ponytail,highpony,bun,lowbun,partbun,braids,short,sidepart,slick,fringe,curls,coils,afro,buzz,bald), hair_color(natural,black,brown,chestnut,blond,grey,wine), hair_dye(색상명/#RRGGBB 커스텀 염색), hair_dye_amount(0~1), hairLength(0.3~1.8), hairVolume, hairCurl, hairShine, hairSoftness, hairWind, hairGrey, hairRoots(0~1), hairPart(-1~1), hairDensity(0.3~1.3) / beard(none,stubble,short,full,goatee,moustache), beardLength(0.3~2), beardDensity(0~1.5)',
    '7) 안경·의상: glasses(none,round,rectangle,square,cateye,browline,aviator,halfrim,rimless), glasses_color(black,tortoise,brown,navy,wine,green,honey,grey,gold,silver,rose,gunmetal,blackmetal), glasses_size(0.7~1.4), glasses_height(-12~8), sunglasses(0~1), lens_color(grey,brown,green,blue,rose) / top(minidress,velvetdress,knitdress,mididress,gown,velvetgown,swimsuit,swimtop,silkblouse,shirt,turtleneck,sweatshirt,hoodie,tee,singlet), top_color(색상명/#HEX), bottom(miniskirt,denimskirt,woolskirt,midiskirt,longskirt,jeans,chinos,shorts,swimshorts), bottom_color, shoes(sneakers,flats,pumps,none), shoe_color',
    '8) 화면 직접 보기(사용자 허락 필수): capture:true, capture_reason("확인하고 싶은 이유") — 네가 꾸민 아바타의 실제 3D 화면을 보고 싶거나 피드백이 필요할 때 넣으면, 사용자 허락 후 현재 화면 캡처 이미지가 이 대화창으로 첨부돼.',
    '',
    '대화 스타일: 이모지·이모티콘은 생략하고 자연스러운 구어체로 대화해 줘. 먼저 반갑게 인사하면서 대화 중간중간 표정·제스처를 섞고, 네가 원하는 성별·얼굴·체형·헤어·의상·목소리도 직접 꾸며 봐!'
  ].join('\n');

  const SAMPLE_JSON = '{"expression":"happy","actions":["handWave"]}';
  const PROMPT_MARKERS = [
    '지금부터 너는 내 화면의 Momo 3D 아바타와 실시간으로 연결되어 있어',
    'From now on you are connected live to my Momo 3D Avatar',
    '今からあなたは私の画面の Momo 3Dアバターとリアルタイム接続されています',
    '从现在开始，你已与我屏幕上的 Momo 3D 虚拟形象实时连接',
    'Desde ahora estás conectado en vivo a mi avatar 3D Momo'
  ];
  const isPromptInstructionText = (s) => PROMPT_MARKERS.some((m) => s.includes(m));
  const MOMO_TAG_PATTERN = '(?:\\[|【)\\s*MOMO\\s*(?:\\]|】)\\s*((?:(?!(?:\\[|【)\\s*\\/?MOMO\\s*(?:\\]|】))[\\s\\S])*?)\\s*(?:\\[|【)\\s*\\/\\s*MOMO\\s*(?:\\]|】)';
  const MOMO_OPEN_ONLY_PATTERN = '(?:\\[|【)\\s*MOMO\\s*(?:\\]|】)\\s*(\\{[\\s\\S]*?\\})(?=\\s*(?:$|\\n))';
  const MOMO_KNOWN_KEYS = new Set([
    'expression', 'intensity', 'actions', 'action', 'frames', 'speed', 'stop', 'dance_music',
    'voice', 'voice_rate', 'voice_pitch', 'shot', 'scene', 'camera', 'gender', 'random', 'randomize',
    'preset', 'style_preset', 'character', 'base', 'face_vibe', 'faceVibe', 'body_vibe', 'bodyVibe', 'age_group', 'ageGroup', 'hair', 'hair_color', 'hair_dye', 'hairDye', 'hair_dye_amount',
    'beard', 'eyes', 'lip_color', 'lipColor', 'glasses', 'top', 'top_color', 'bottom', 'bottom_color',
    'shoes', 'shoe_color', 'shape', 'body', 'name', 'save_as', 'saveFaceAs', 'save_name', 'publish', 'save_public', 'default_expression', 'impression', 'mood', 'save_motion', 'capture', 'capture_reason'
  ]);
  const MAX_SEEN = 500;

  const host = location.hostname;
  const source = host.includes('deepseek') ? 'DeepSeek'
    : host.includes('kimi') || host.includes('moonshot') ? 'Kimi'
    : host.includes('chatgpt') || host.includes('openai') ? 'ChatGPT'
    : host.includes('claude') ? 'Claude'
    : host.includes('gemini') ? 'Gemini'
    : host.includes('grok') ? 'Grok'
    : host.includes('qwen') ? 'Qwen'
    : host.includes('perplexity') ? 'Perplexity'
    : host.includes('poe') ? 'Poe'
    : host.includes('character.ai') ? 'CharacterAI'
    : host.replace(/^www\./, '') || 'WebAI';

  const MSG_SELECTOR = host.includes('deepseek')
    ? '.ds-markdown'
    : host.includes('kimi') || host.includes('moonshot')
      ? '[class*="segment-assistant"] [class*="markdown"], [class*="chat-content-item-assistant"] [class*="markdown"], .segment-content-box, .markdown-container, .markdown-body, .markdown'
      : host.includes('chatgpt') || host.includes('openai')
        ? '[data-message-author-role="assistant"]'
        : host.includes('claude')
          ? '.font-claude-message, [data-is-streaming]'
          : host.includes('gemini')
            ? 'model-response .markdown, model-response message-content, .model-response-text'
            : '.markdown, .markdown-body, .prose, [class*="markdown"], [class*="assistant"], [class*="bot-message"], [class*="ai-message"], [class*="model-response"]';

  const seen = new Set();
  const sentFromMomo = new Set();
  let enabled = true;
  let avatarOnly = false;
  let boundTabId = null;
  let myTabId = null;
  let initialized = false;

  chrome.storage.local.get({ enabled: true, avatarOnly: false, boundTabId: null }, (d) => {
    enabled = d.enabled !== false;
    avatarOnly = d.avatarOnly === true;
    boundTabId = typeof d.boundTabId === 'number' ? d.boundTabId : null;
  });
  chrome.storage.onChanged.addListener((ch) => {
    if (ch.enabled) enabled = ch.enabled.newValue !== false;
    if (ch.avatarOnly) avatarOnly = ch.avatarOnly.newValue === true;
    if (ch.boundTabId) boundTabId = typeof ch.boundTabId.newValue === 'number' ? ch.boundTabId.newValue : null;
  });

  function isThisTabActiveTarget() {
    if (boundTabId === null || myTabId === null) return true;
    return boundTabId === myTabId;
  }

  function showToast(msg, ok = true) {
    let el = document.getElementById('__momo_bridge_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = '__momo_bridge_toast';
      Object.assign(el.style, {
        position: 'fixed', bottom: '20px', right: '20px', zIndex: '2147483647',
        padding: '9px 14px', borderRadius: '999px', fontSize: '12.5px', fontWeight: '600',
        fontFamily: 'system-ui, -apple-system, sans-serif', color: '#fff',
        boxShadow: '0 8px 24px rgba(24,18,52,0.28)', transition: 'opacity .2s',
        pointerEvents: 'none'
      });
      document.body.appendChild(el);
    }
    el.style.background = ok ? '#5f42d4' : '#c03956';
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = '0'; }, 2800);
  }

  function normalizeJson(raw) {
    let s = String(raw || '').trim()
      .replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
      .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
      .replace(/：/g, ':').replace(/，/g, ',');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) s = s.slice(a, b + 1);
    try { return JSON.parse(s); } catch {}
    try { return JSON.parse(s.replace(/'/g, '"')); } catch {}
    try {
      // Tolerate unquoted keys like {expression:"happy"}
      const quotedKeys = s.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)(\s*:)/g, '$1"$2"$3').replace(/'/g, '"');
      return JSON.parse(quotedKeys);
    } catch {}
    return null;
  }

  function isMomoCommandObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    return Object.keys(obj).some((k) => MOMO_KNOWN_KEYS.has(k));
  }

  function rememberSeen(key) {
    if (seen.size >= MAX_SEEN) {
      const oldest = seen.values().next().value;
      if (oldest !== undefined) seen.delete(oldest);
    }
    seen.add(key);
  }

  function safeSendMessage(msg, cb) {
    if (!chrome?.runtime?.id) {
      if (cb) cb(null);
      return false;
    }
    try {
      chrome.runtime.sendMessage(msg, (res) => {
        if (cb) cb(chrome.runtime.lastError ? null : res);
      });
      return true;
    } catch {
      if (cb) cb(null);
      return false;
    }
  }

  safeSendMessage({ type: 'MOMO_GET_TAB_ID' }, (res) => {
    if (typeof res?.tabId === 'number') myTabId = res.tabId;
  });

  let scanTimer = null;
  const boxState = new WeakMap();
  const spokenHistory = new Set();
  let lastSpokenReply = '';

  function rememberSpoken(text) {
    if (!text) return;
    if (spokenHistory.size >= MAX_SEEN) {
      const oldest = spokenHistory.values().next().value;
      if (oldest !== undefined) spokenHistory.delete(oldest);
    }
    spokenHistory.add(text);
    lastSpokenReply = text;
  }

  function extractCommands(txt) {
    const commands = [];
    const seenInner = new Set();
    const pushIfValid = (inner, requireKnownKey = false) => {
      const s = String(inner || '').trim();
      if (!s || s === SAMPLE_JSON || seenInner.has(s)) return;
      const parsed = normalizeJson(s);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
      if (requireKnownKey && !isMomoCommandObject(parsed)) return;
      seenInner.add(s);
      commands.push({ inner: s, command: parsed });
    };

    // 1. Standard [MOMO]...[/MOMO] or fullwidth 【MOMO】...【/MOMO】
    const tagRe = new RegExp(MOMO_TAG_PATTERN, 'gi');
    for (const m of txt.matchAll(tagRe)) pushIfValid(m[1], false);

    // 2. Unclosed [MOMO]{...} or 【MOMO】{...} at end of message
    if (!commands.length) {
      const openRe = new RegExp(MOMO_OPEN_ONLY_PATTERN, 'gi');
      for (const m of txt.matchAll(openRe)) pushIfValid(m[1], false);
    }

    // 3. Bare JSON object or code block at end containing known Momo keys (when AI omitted [MOMO] wrapper)
    if (!commands.length) {
      const trimmed = txt.trim();
      const tailMatch = trimmed.match(/(?:```(?:json)?\s*)?(\{[^{}\n]{4,1200}\})(?:\s*```)?\s*$/);
      if (tailMatch) pushIfValid(tailMatch[1], true);
    }
    return commands;
  }

  function extractTimelineSegments(txt, commands = []) {
    const tagRe = new RegExp(MOMO_TAG_PATTERN, 'gi');
    const matches = [];
    for (const m of String(txt || '').matchAll(tagRe)) {
      const inner = String(m[1] || '').trim();
      if (!inner || inner === SAMPLE_JSON) continue;
      const parsed = normalizeJson(inner);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      matches.push({ start: m.index, end: m.index + m[0].length, inner, command: parsed });
    }
    if (!matches.length) {
      if (commands.length) {
        const clean = stripMomoTags(txt, commands);
        return commands.map((c, idx) => ({ command: c.command, inner: c.inner, text: idx === 0 ? clean : '' }));
      }
      return [];
    }
    const cleanPart = (s) => stripMomoTags(s, []).trim();
    const segments = [];
    let cursor = 0;
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      const before = cleanPart(txt.slice(cursor, m.start));
      if (before) {
        // Classic single end-tag: bind command to the spoken sentence before it!
        if (i === 0 && matches.length === 1 && !cleanPart(txt.slice(m.end))) {
          segments.push({ command: m.command, inner: m.inner, text: before });
          cursor = m.end;
          continue;
        }
        if (segments.length && !segments.at(-1).text) segments.at(-1).text = before;
        else segments.push({ command: null, inner: '', text: before });
      }
      segments.push({ command: m.command, inner: m.inner, text: '' });
      cursor = m.end;
    }
    const tail = cleanPart(txt.slice(cursor));
    if (tail) {
      if (segments.length && !segments.at(-1).text) segments.at(-1).text = tail;
      else segments.push({ command: null, inner: '', text: tail });
    }
    return segments;
  }

  function stripMomoTags(txt, commands = []) {
    const stripRe = new RegExp(MOMO_TAG_PATTERN, 'gi');
    let out = String(txt || '')
      .replace(stripRe, (_all, inner) => {
        const s = String(inner || '').replace(/```(?:json)?[\s\S]*?```/gi, ' ');
        const a = s.indexOf('{'), b = s.lastIndexOf('}');
        const leftover = (a >= 0 && b > a ? (s.slice(0, a) + ' ' + s.slice(b + 1)) : s).trim();
        return leftover ? ` ${leftover} ` : ' ';
      })
      .replace(/(?:\[|【)\s*MOMO\s*(?:\]|】)\s*\{[\s\S]*$/gi, ' ')
      .replace(/(?:\[|【)\s*\/?\s*MOMO\s*(?:\]|】)/gi, ' ');

    // Also strip trailing bare JSON block if it was parsed as a Momo command
    for (const c of commands) {
      if (c.inner && out.includes(c.inner)) {
        out = out.replace(c.inner, ' ');
      }
    }
    return out
      .replace(/```(?:json)?\s*```/gi, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 3000);
  }

  const LIST_WRAPPER_RE = /(?:^|[\s_-])(list|container|wrapper|scroll|history|sidebar|layout|page|main|root|app)(?:$|[\s_-])/i;
  const THINK_BLOCK_RE = /(?:^|[\s_-])(?:ds-think(?:ing)?|model-thoughts?|thoughts-content|thoughts-container|thoughts-wrapper|thought-content|thought-container|thinking-content|thinking-container|reasoning-content|chain-of-thought|tool-call-container|search-result-card|sources-carousel|source-footnote|response-footer|message-actions|feedback-buttons|code-block-decoration|cdk-visually-hidden|sr-only|visually-hidden)(?:$|[\s_-])/i;
  const THINK_TAGS = new Set(['MODEL-THOUGHTS', 'THOUGHT-PROCESS', 'THINKING-BLOCK', 'SOURCES-CAROUSEL', 'SOURCE-FOOTNOTE', 'MESSAGE-ACTIONS', 'RESPONSE-FOOTER', 'TTS-CONTROL', 'BARD-AVATAR', 'MAT-ICON', 'GOOGLE-SYMBOLS']);
  const USER_BUBBLE_RE = /(?:segment-user|item-user|user-message|message-user|human-message|user-bubble|query-bubble|question-box|role-user|user-query|query-text|query-content)/i;
  const LOADING_TEXT_RE = /^(?:생각\s*중|검색\s*중|답변\s*생성\s*중|생성\s*중|로딩|생각\s*과정\s*표시|show\s*thinking|thinking|searching|generating|loading|copy|복사|재생성|공유|gemini의\s*대답|just\s*a\s*sec)[.…\s]*$/i;

  function isThinkingNode(el) {
    let cur = el;
    for (let d = 0; d < 8 && cur && cur !== document.body; d++) {
      if (THINK_TAGS.has(cur.tagName)) return true;
      if (cur.hidden || cur.getAttribute?.('aria-hidden') === 'true') return true;
      const cls = String(cur.className || '');
      if (THINK_BLOCK_RE.test(cls)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function isUserBubble(el) {
    let cur = el;
    for (let d = 0; d < 6 && cur && cur !== document.body; d++) {
      if (cur.tagName === 'USER-QUERY') return true;
      const role = cur.getAttribute?.('data-message-author-role') || cur.getAttribute?.('data-role') || '';
      if (/^user$/i.test(role)) return true;
      const cls = String(cur.className || '');
      if (USER_BUBBLE_RE.test(cls)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function isElementHidden(el, root, cache) {
    let cur = el;
    const chain = [];
    while (cur && cur !== root && cur !== document.body) {
      if (cache.has(cur)) {
        const res = cache.get(cur);
        for (const c of chain) cache.set(c, res);
        return res;
      }
      chain.push(cur);
      if (cur.hidden || cur.getAttribute?.('aria-hidden') === 'true' || THINK_TAGS.has(cur.tagName)) {
        for (const c of chain) cache.set(c, true);
        return true;
      }
      const cls = String(cur.className || '');
      if (THINK_BLOCK_RE.test(cls)) {
        for (const c of chain) cache.set(c, true);
        return true;
      }
      const st = getComputedStyle(cur);
      if (st.display === 'none' || st.visibility === 'hidden') {
        for (const c of chain) cache.set(c, true);
        return true;
      }
      cur = cur.parentElement;
    }
    for (const c of chain) cache.set(c, false);
    return false;
  }

  function extractVisibleText(el) {
    // Fast visible-only text extraction excluding hidden/collapsed thoughts, icons, citations, code headers, and UI chrome
    let text = '';
    let lastBlock = null;
    const hiddenCache = new Map();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    let guard = 0;
    while ((node = walker.nextNode()) && guard < 4000) {
      guard++;
      const p = node.parentElement;
      if (!p) continue;
      if (p.closest('button, script, style, noscript, template, svg, nav, header, footer, mat-icon, google-symbols, model-thoughts, sources-carousel, source-footnote, message-actions, response-footer, tts-control, bard-avatar, .code-block-decoration, [role="button"], [aria-hidden="true"], [hidden]')) continue;
      if (p !== el && isElementHidden(p, el, hiddenCache)) continue;
      const val = node.nodeValue || '';
      if (!val) continue;
      const block = p.closest('p, li, div, h1, h2, h3, h4, h5, h6, blockquote, pre');
      if (lastBlock && block && block !== lastBlock && text && !/\s$/.test(text) && !/^\s/.test(val)) {
        text += '\n';
      }
      lastBlock = block || lastBlock;
      text += val;
    }
    return text
      .replace(/^(?:\s*(?:Gemini의\s*대답|생각\s*과정\s*표시|Show\s*thinking)\s*\n?)+/i, '')
      .trim();
  }

  function dedupeInnermostMarkdown(nodes) {
    if (nodes.length <= 1) return nodes;
    // Prefer inner clean .markdown node over wrapping message-content when both matched
    const nodeSet = new Set(nodes);
    return nodes.filter((n) => {
      if (n.classList?.contains('markdown')) return true;
      for (const other of nodeSet) {
        if (other !== n && n.contains(other) && other.classList?.contains('markdown')) return false;
      }
      return true;
    });
  }

  function dedupeOuterNodes(nodes) {
    if (nodes.length <= 1) return nodes;
    const nodeSet = new Set(nodes);
    return nodes.filter((n) => {
      let p = n.parentElement;
      while (p) {
        if (nodeSet.has(p)) return false;
        p = p.parentElement;
      }
      return true;
    });
  }

  // Universal single-turn finder: finds any element containing [MOMO] / 【MOMO】 (even split across spans/code blocks)
  function findUniversalMomoContainers() {
    const found = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    let count = 0;
    while ((node = walker.nextNode()) && count < 9000) {
      count++;
      const v = node.nodeValue || '';
      if (!/momo/i.test(v)) continue;
      let el = node.parentElement;
      if (!el || el.id === '__momo_bridge_toast') continue;
      if (el.closest('textarea, input, script, style, [contenteditable="true"], [role="textbox"]')) continue;
      if (isThinkingNode(el) || isUserBubble(el)) continue;

      let cur = el;
      let matchEl = null;
      for (let d = 0; d < 7 && cur && cur !== document.body && cur !== document.documentElement; d++) {
        if (cur.tagName === 'MODEL-RESPONSE' || cur.tagName === 'RESPONSE-CONTAINER') break;
        const t = cur.textContent || '';
        if (t.length > 30000 || isPromptInstructionText(t)) break;
        if (/(?:\[|【)\s*momo\s*(?:\]|】)/i.test(t) && /\{[\s\S]*\}/.test(t)) {
          matchEl = cur;
          const tag = cur.tagName;
          const cls = String(cur.className || '');
          const isSmallInline = /^(SPAN|CODE|PRE|STRONG|EM|B|I|A|P)$/.test(tag);
          if (!isSmallInline && /markdown|prose|model-response-text|ds-markdown|segment-content/i.test(cls)) {
            break;
          }
          if (!isSmallInline && !LIST_WRAPPER_RE.test(cls) && /segment|message|bubble|turn|reply|content|assistant|answer/i.test(cls)) {
            break;
          }
          const parent = cur.parentElement;
          if (!parent || parent === document.body || parent.tagName === 'MODEL-RESPONSE' || parent.tagName === 'RESPONSE-CONTAINER') break;
          if (parent.querySelector('model-thoughts, [class*="thought"]')) break;
          const pt = parent.textContent || '';
          const pcls = String(parent.className || '');
          if (pt.length > 30000 || isPromptInstructionText(pt) || LIST_WRAPPER_RE.test(pcls) || isUserBubble(parent)) break;
          if (!isSmallInline && pt.length > t.length * 2.5 && t.length > 40) break;
        }
        cur = cur.parentElement;
      }
      if (matchEl) found.add(matchEl);
    }
    return dedupeOuterNodes([...found]);
  }

  function findAssistantCandidates() {
    let nodes = [];
    try {
      nodes = [...document.querySelectorAll(MSG_SELECTOR)].filter((el) => {
        if (!el || el.id === '__momo_bridge_toast') return false;
        if (el.closest('textarea, input, [contenteditable="true"], [role="textbox"], header, nav, aside, footer, model-thoughts')) return false;
        if (isThinkingNode(el) || isUserBubble(el)) return false;
        const cls = String(el.className || '');
        if (LIST_WRAPPER_RE.test(cls) && !/markdown|prose|segment-content|model-response-text/i.test(cls)) return false;
        const t = el.textContent || '';
        if (!t.trim() || t.length > 40000 || isPromptInstructionText(t)) return false;
        return true;
      });
    } catch {}
    nodes = dedupeOuterNodes(dedupeInnermostMarkdown(nodes));

    // Merge universal [MOMO] containers ONLY when they do not wrap or duplicate an already-matched clean bubble
    const uni = findUniversalMomoContainers().filter((u) => !nodes.some((n) => u === n || u.contains(n) || n.contains(u)));
    if (uni.length) {
      nodes = dedupeOuterNodes([...nodes, ...uni]);
    }
    return nodes.slice(-6);
  }

  // Lightweight polling scan (every 450ms, ZERO innerText reflow!)
  function scanMessages() {
    if (!chrome?.runtime?.id) {
      if (scanTimer) clearInterval(scanTimer);
      return;
    }
    if (!document.body) return;
    if (!isThisTabActiveTarget()) return;

    const recent = findAssistantCandidates();

    for (const box of recent) {
      if (!box || box.id === '__momo_bridge_toast') continue;
      if (box.closest('textarea, input, [contenteditable="true"], [role="textbox"]')) continue;
      if (isThinkingNode(box) || isUserBubble(box)) continue;

      const txt = extractVisibleText(box);
      if (!txt || txt.length > 80000 || isPromptInstructionText(txt)) continue;
      if (sentFromMomo.has(txt.trim())) continue;

      const commands = extractCommands(txt);
      const cleanReply = stripMomoTags(txt, commands)
        || commands.map((c) => (typeof c.command.speak === 'string' ? c.command.speak : typeof c.command.text === 'string' ? c.command.text : '')).filter(Boolean).join(' ').trim();

      if (!commands.length && (!cleanReply || cleanReply.length < 2 || LOADING_TEXT_RE.test(cleanReply))) {
        continue;
      }

      const openCount = (txt.match(/(?:\[|【)\s*momo\s*(?:\]|】)/gi) || []).length;
      const closeCount = (txt.match(/(?:\[|【)\s*\/\s*momo\s*(?:\]|】)/gi) || []).length;
      const hasUnclosedTag = openCount > closeCount && !commands.length;

      let st = boxState.get(box);
      if (!st) {
        st = { lastText: '', stableCount: 0, changedAt: Date.now(), sentCommands: new Set(), spokenText: '' };
        boxState.set(box, st);
      }

      if (!initialized) {
        for (const c of commands) {
          st.sentCommands.add(c.inner);
          rememberSeen(`${c.inner}|${cleanReply.slice(0, 48)}`);
        }
        st.spokenText = cleanReply;
        st.lastText = txt;
        st.stableCount = 3;
        st.changedAt = Date.now() - 5000;
        if (cleanReply) rememberSpoken(cleanReply);
        continue;
      }

      if (!hasUnclosedTag && txt === st.lastText) st.stableCount++;
      else {
        st.lastText = txt;
        st.stableCount = 0;
        st.changedAt = Date.now();
      }

      if (!enabled) continue;

      const hasClosedTag = openCount > 0 && closeCount >= openCount && commands.length > 0;
      const idleMs = Date.now() - (st.changedAt || 0);
      const isStable = hasClosedTag
        ? (st.stableCount >= 1 || idleMs >= 450)
        : commands.length
          ? (st.stableCount >= 2 || idleMs >= 800)
          : (st.stableCount >= 2 && idleMs >= 1100);

      // Avatar-only mode (external AI voice) OR pure-command reply with no spoken text:
      // fire each [MOMO] tag immediately as it completes!
      if (avatarOnly || (!cleanReply && commands.length)) {
        for (const c of commands) {
          if (st.sentCommands.has(c.inner)) continue;
          const cmdKey = `${c.inner}|${cleanReply.slice(0, 48)}`;
          st.sentCommands.add(c.inner);
          if (seen.has(cmdKey)) continue;
          rememberSeen(cmdKey);
          safeSendMessage({
            type: 'MOMO_CMD',
            payload: { source, command: c.command, text: '', silent: avatarOnly }
          }, (res) => {
            if (!res) return;
            if (res.ok) {
              showToast(`✨ Momo 반영됨 (${source}${avatarOnly ? ' · 조종전용' : ''}${res.clients ? '' : ' · 모모 창을 열어두세요'})`, true);
            } else if (!res.skipped) {
              showToast(`Momo 연결 실패: ${res.error || '서버 확인'}`, false);
            }
          });
        }
      }

      // Synchronized speech + inline [MOMO] segments (triggers each mid-conversation expression/gesture on cue!)
      const hasNewCmds = !avatarOnly && commands.some((c) => !st.sentCommands.has(c.inner));
      if (isStable && ((cleanReply && cleanReply !== st.spokenText) || hasNewCmds)) {
        if (!st.spokenText && !hasNewCmds && spokenHistory.has(cleanReply)) {
          st.spokenText = cleanReply;
          continue;
        }
        let toSpeak = cleanReply;
        let appendText = false;
        const prevSpoken = st.spokenText || (lastSpokenReply && cleanReply.startsWith(lastSpokenReply) ? lastSpokenReply : '');
        if (prevSpoken && cleanReply.startsWith(prevSpoken)) {
          toSpeak = cleanReply.slice(prevSpoken.length).trim();
          appendText = true;
        }

        const timeline = !avatarOnly ? extractTimelineSegments(txt, commands) : [];
        let segsToSend = [];
        if (timeline.length) {
          // Send only segments not yet spoken/sent so mid-stream updates append cleanly without duplicates
          let skipChars = appendText ? prevSpoken.length : 0;
          for (const seg of timeline) {
            const cmdFresh = seg.command && !st.sentCommands.has(seg.inner);
            let segText = seg.text || '';
            if (skipChars > 0 && segText) {
              if (segText.length <= skipChars) {
                skipChars = Math.max(0, skipChars - segText.length - 1);
                segText = '';
              } else {
                segText = segText.slice(skipChars).trim();
                skipChars = 0;
              }
            }
            if (cmdFresh) {
              st.sentCommands.add(seg.inner);
              rememberSeen(`${seg.inner}|${cleanReply.slice(0, 48)}`);
            }
            if (cmdFresh || segText) {
              segsToSend.push({ command: cmdFresh ? seg.command : null, text: segText });
            }
          }
        }

        st.spokenText = cleanReply;
        if (cleanReply) rememberSpoken(cleanReply);

        if (segsToSend.length) {
          safeSendMessage({
            type: 'MOMO_CMD',
            payload: { source, command: {}, segments: segsToSend, text: toSpeak, appendText, silent: avatarOnly }
          }, (res) => {
            if (!res) return;
            if (res.ok) {
              showToast(`✨ Momo 연출·대화 연동됨 (${source}${res.clients ? '' : ' · 모모 창을 열어두세요'})`, true);
            } else if (!res.skipped) {
              showToast(`Momo 연결 실패: ${res.error || '서버 확인'}`, false);
            }
          });
        } else if (toSpeak) {
          safeSendMessage({
            type: 'MOMO_CMD',
            payload: { source, command: {}, text: toSpeak, appendText, silent: avatarOnly }
          }, (res) => {
            if (!res) return;
            if (!commands.length && res.ok) {
              showToast(`💬 Momo 대화 전달됨 (${source}${res.clients ? '' : ' · 모모 창을 열어두세요'})`, true);
            } else if (!res.ok && !res.skipped) {
              showToast(`Momo 연결 실패: ${res.error || '서버 확인'}`, false);
            }
          });
        }
      }
    }

    if (!initialized) {
      initialized = true;
    }
  }

  // Snapshot existing messages immediately on load/injection so a newly generated reply is never swallowed
  scanMessages();
  scanTimer = setInterval(scanMessages, 450);

  // Also observe DOM mutations lightly when tab is in the background so background-tab streaming isn't delayed
  let mutQueued = false;
  if (typeof MutationObserver !== 'undefined' && document.body) {
    const bgObs = new MutationObserver(() => {
      if (!document.hidden || mutQueued) return;
      mutQueued = true;
      setTimeout(() => { mutQueued = false; scanMessages(); }, 400);
    });
    try { bgObs.observe(document.body, { childList: true, subtree: true, characterData: true }); } catch {}
  }

  function isVisibleRect(el) {
    const r = el.getBoundingClientRect();
    return r.width > 40 && r.height > 14;
  }

  function findChatInput() {
    // 1. Prefer known rich chat editors first (works for Gemini Quill, ChatGPT, Claude even in background tabs)
    const prioritySelectors = [
      'rich-textarea .ql-editor[contenteditable="true"]',
      '.ql-editor[contenteditable="true"]',
      '#prompt-textarea',
      '[data-testid="prompt-textarea"]',
      'div[contenteditable="true"][role="textbox"]'
    ];
    for (const sel of prioritySelectors) {
      const matches = [...document.querySelectorAll(sel)].filter((el) => !el.disabled && !el.readOnly);
      if (matches.length) {
        return matches.find(isVisibleRect) || matches.at(-1);
      }
    }

    // 2. Standard textareas (DeepSeek, Kimi, etc.)
    const allTextareas = [...document.querySelectorAll('textarea:not([disabled]):not([readonly])')];
    const visTextareas = allTextareas.filter(isVisibleRect);
    const taPool = visTextareas.length ? visTextareas : allTextareas;
    if (taPool.length) {
      return taPool.find((el) => /chat|prompt|message|ask|입력|질문|메시지/i.test(`${el.id} ${el.placeholder} ${el.className}`)) || taPool.at(-1);
    }

    // 3. Any contenteditable input
    const allEditables = [...document.querySelectorAll('[contenteditable="true"][role="textbox"], div[contenteditable="true"], p[contenteditable="true"]')];
    const visEditables = allEditables.filter(isVisibleRect);
    const edPool = visEditables.length ? visEditables : allEditables;
    if (edPool.length) return edPool.at(-1);

    // 4. Text input fallback
    const allInputs = [...document.querySelectorAll('input[type="text"]:not([disabled]):not([readonly]), input:not([type]):not([disabled]):not([readonly])')];
    const visInputs = allInputs.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 100 && r.height > 20;
    });
    return (visInputs.length ? visInputs : allInputs).at(-1) || null;
  }

  function normText(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  function getInputText(el) {
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return el.value || '';
    return el.textContent || '';
  }

  function insertPromptIntoChat(text) {
    const el = findChatInput();
    if (!el) return false;
    const str = String(text || '');
    const want = normText(str);
    try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }

    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const prevVal = el.value;
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(el, str);
      else el.value = str;
      const tracker = el._valueTracker;
      if (tracker) tracker.setValue(prevVal === str ? '' : prevVal);
      try { el.setSelectionRange(str.length, str.length); } catch {}
      el.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: str }));
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: str }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    // Contenteditable editors (Gemini Quill .ql-editor, ChatGPT/Claude ProseMirror, etc.)
    // 1. Try execCommand ONLY when document has focus (execCommand fails silently in background tabs!)
    if (document.hasFocus()) {
      try {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        if (sel) { sel.removeAllRanges(); sel.addRange(range); }
        document.execCommand('insertText', false, str);
      } catch {}
    }

    // 2. If background tab or execCommand didn't populate the exact text, try synthetic paste (works in unfocused Quill/ProseMirror/Lexical)
    if (normText(getInputText(el)) !== want) {
      try {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        if (sel) { sel.removeAllRanges(); sel.addRange(range); }
        const dt = new DataTransfer();
        dt.setData('text/plain', str);
        const pasteEv = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
        el.dispatchEvent(pasteEv);
      } catch {}
    }

    // 3. Direct DOM update fallback (guaranteed to work in background tabs on Gemini's Quill .ql-editor!)
    if (normText(getInputText(el)) !== want) {
      const isQuill = el.classList.contains('ql-editor') || !!el.closest('rich-textarea');
      el.classList.remove('ql-blank');
      const lines = str.split(/\r?\n/);
      if (isQuill || el.querySelector('p')) {
        const nodes = lines.map((line) => {
          const p = document.createElement('p');
          if (line) p.textContent = line;
          else p.appendChild(document.createElement('br'));
          return p;
        });
        el.replaceChildren(...nodes);
        try {
          const last = nodes.at(-1) || el;
          const r = document.createRange();
          r.selectNodeContents(last);
          r.collapse(false);
          const sel = window.getSelection();
          if (sel) { sel.removeAllRanges(); sel.addRange(r); }
        } catch {}
      } else {
        el.textContent = str;
      }
      el.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, composed: true, cancelable: true, inputType: 'insertText', data: str }));
      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: str }));
      el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, composed: true, key: ' ' }));
      const rich = el.closest('rich-textarea');
      if (rich) {
        rich.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        rich.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      }
    }
    return true;
  }

  function isButtonEnabled(b) {
    if (!b || b.disabled) return false;
    if (b.getAttribute('aria-disabled') === 'true') return false;
    if (b.classList?.contains('disabled')) return false;
    const style = getComputedStyle(b);
    if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none' || Number(style.opacity) === 0) return false;
    const r = b.getBoundingClientRect();
    if (r.width < 6 || r.height < 6) return false;
    return true;
  }

  function findStopButton() {
    const selectors = [
      'button[data-testid="stop-button"]',
      'button[aria-label*="stop" i]',
      'button[aria-label*="중지"]',
      'button[aria-label*="정지"]',
      'button[aria-label*="생성 중지"]',
      'button[aria-label*="cancel" i]',
      'div[role="button"][aria-label*="stop" i]',
      'div[role="button"][aria-label*="중지"]'
    ];
    for (const sel of selectors) {
      const btn = [...document.querySelectorAll(sel)].filter(isButtonEnabled).at(-1);
      if (btn) return btn;
    }
    return null;
  }

  function findSendButton(cur) {
    const badRe = /stop|cancel|abort|pause|attach|upload|file|image|photo|mic|voice|record|audio|live|menu|more|plus|add|copy|edit|close|search|deep|reason|think|중지|취소|정지|첨부|마이크|음성|추가|메뉴|복사|검색/;
    const selectors = [
      'button#composer-submit-button',
      'button[data-testid="send-button"]',
      'button[data-testid*="send" i]',
      'button.send-button',
      'button[aria-label*="프롬프트 보내기"]',
      'button[aria-label*="send message" i]',
      'button[aria-label*="send prompt" i]',
      'button[aria-label*="send" i]',
      'button[aria-label*="submit" i]',
      'button[aria-label*="전송"]',
      'button[aria-label*="보내기"]',
      'button[mattooltip*="보내기"]',
      'button[mattooltip*="전송"]',
      'button[mattooltip*="send" i]',
      'div[role="button"][aria-label*="send" i]',
      'div[role="button"][aria-label*="전송"]',
      'div[role="button"][aria-label*="보내기"]',
      '[class*="send-button" i]',
      '[class*="sendButton" i]',
      'button[type="submit"]'
    ];
    for (const sel of selectors) {
      let nodes;
      try { nodes = [...document.querySelectorAll(sel)]; } catch { continue; }
      const btn = nodes
        .filter((b) => {
          if (!isButtonEnabled(b)) return false;
          const label = (b.getAttribute('aria-label') || b.getAttribute('title') || b.getAttribute('mattooltip') || '').toLowerCase();
          if (badRe.test(label)) return false;
          return true;
        })
        .at(-1);
      if (btn) return btn;
    }

    const composer = cur?.closest('form, input-area-v2, rich-textarea, [class*="input-area"], [class*="chat-input"], [class*="input"], [class*="composer"], [class*="editor"]') || cur?.parentElement?.parentElement?.parentElement;
    if (composer) {
      const divBtns = [...composer.querySelectorAll('button, div[role="button"]')]
        .filter((b) => {
          if (!isButtonEnabled(b)) return false;
          const txt = (b.textContent || '').trim().toLowerCase();
          if (txt.length > 0 && !/^(send|arrow_upward|north|publish|submit|전송|보내기)$/.test(txt)) return false;
          const label = (b.getAttribute('aria-label') || b.getAttribute('title') || b.getAttribute('mattooltip') || '').toLowerCase();
          if (badRe.test(label)) return false;
          return true;
        });
      return divBtns.at(-1) || null;
    }
    return null;
  }

  function clickButtonFully(btn) {
    try { btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, isPrimary: true })); } catch {}
    try { btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true })); } catch {}
    try { btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, composed: true, isPrimary: true })); } catch {}
    try { btn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, composed: true })); } catch {}
    try { btn.click(); } catch {}
  }

  function dispatchEnterKey(el, withCtrl = false) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }
    try {
      if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
        const len = (el.value || '').length;
        el.setSelectionRange(len, len);
      } else {
        const r = document.createRange();
        r.selectNodeContents(el);
        r.collapse(false);
        const sel = window.getSelection();
        if (sel) { sel.removeAllRanges(); sel.addRange(r); }
      }
    } catch {}
    const evInit = {
      key: 'Enter', code: 'Enter', keyCode: 13, which: 13, charCode: 13,
      shiftKey: false, ctrlKey: !!withCtrl, metaKey: false, altKey: false,
      bubbles: true, cancelable: true, composed: true
    };
    try { el.dispatchEvent(new KeyboardEvent('keydown', evInit)); } catch {}
    try { el.dispatchEvent(new KeyboardEvent('keypress', evInit)); } catch {}
    try { el.dispatchEvent(new KeyboardEvent('keyup', evInit)); } catch {}
    if (!withCtrl) {
      const form = el.closest?.('form');
      if (form && typeof form.requestSubmit === 'function') {
        try { form.requestSubmit(); } catch {}
      }
    }
  }

  function submitChatInput({ initialPrompt = false } = {}) {
    const ta = findChatInput();
    if (!ta) return false;
    const isGemini = host.includes('gemini');
    const initialLen = normText(getInputText(ta)).length;
    let submitted = false;
    let lastActionAt = 0;
    let obs = null;
    const timers = [];

    const cleanup = () => {
      submitted = true;
      if (obs) { try { obs.disconnect(); } catch {} obs = null; }
      for (const id of timers) clearTimeout(id);
    };

    const hasInput = () => {
      const cur = findChatInput() || ta;
      const len = normText(getInputText(cur)).length;
      if (len === 0) return false;
      if (initialLen >= 40 && len < Math.min(20, initialLen * 0.2)) return false;
      return true;
    };

    const runStep = (mode) => {
      if (submitted) return true;
      if (!hasInput()) { cleanup(); return true; }
      const cur = findChatInput() || ta;
      lastActionAt = Date.now();
      if (mode === 'btn') {
        const btn = findSendButton(cur);
        if (btn) {
          clickButtonFully(btn);
          setTimeout(() => { if (!hasInput()) cleanup(); }, 120);
          return true;
        }
        if (!isGemini) {
          dispatchEnterKey(cur, false);
          setTimeout(() => { if (!hasInput()) cleanup(); }, 120);
        }
        return false;
      }
      if (mode === 'enter') {
        dispatchEnterKey(cur, false);
        setTimeout(() => { if (!hasInput()) cleanup(); }, 120);
        return true;
      }
      if (mode === 'both') {
        const btn = findSendButton(cur);
        if (btn) clickButtonFully(btn);
        setTimeout(() => {
          if (!submitted && hasInput()) {
            dispatchEnterKey(findChatInput() || cur, false);
          }
        }, 120);
        setTimeout(() => { if (!hasInput()) cleanup(); }, 260);
        return true;
      }
      if (mode === 'ctrlEnter') {
        dispatchEnterKey(cur, true);
        const btn = findSendButton(cur);
        if (btn) clickButtonFully(btn);
        setTimeout(() => { if (!hasInput()) cleanup(); }, 150);
        return true;
      }
      return false;
    };

    // Always watch composer DOM so the moment Send button enables/appears (Gemini/ChatGPT/Claude), we click it!
    const scope = ta.closest('input-area-v2, .input-area-container, form, [class*="input-area"], [class*="composer"]') || ta.parentElement?.parentElement?.parentElement || document.body;
    if (typeof MutationObserver !== 'undefined' && scope) {
      obs = new MutationObserver(() => {
        if (submitted || Date.now() - lastActionAt < 420) return;
        if (!hasInput()) { cleanup(); return; }
        const btn = findSendButton(findChatInput() || ta);
        if (btn) {
          lastActionAt = Date.now();
          clickButtonFully(btn);
          setTimeout(() => { if (!hasInput()) cleanup(); }, 120);
        }
      });
      try { obs.observe(scope, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'class'] }); } catch {}
    }

    // Staggered multi-strategy schedule: guarantees BOTH Send button click AND Enter key fire if input hasn't cleared!
    // For the long initial prompt, wait 180ms first so React/ProseMirror/Quill finishes syncing the text before submitting.
    const schedule = initialPrompt
      ? [[180, 'btn'], [520, 'enter'], [980, 'both'], [1550, 'ctrlEnter'], [2300, 'both']]
      : [[30, 'btn'], [320, 'enter'], [780, 'both'], [1450, 'ctrlEnter'], [2100, 'both']];

    for (const [ms, mode] of schedule) {
      timers.push(setTimeout(() => { runStep(mode); }, ms));
    }
    timers.push(setTimeout(cleanup, 3800));
    return true;
  }

  function dataUrlToFile(dataUrl, filename = 'momo-avatar.jpg') {
    const m = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/);
    if (!m) return null;
    const mime = m[1] || 'image/jpeg';
    const bin = atob(m[2]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new File([arr], filename, { type: mime });
  }

  function attachImageToChat(dataUrl, filename = 'momo-avatar.jpg') {
    const file = dataUrlToFile(dataUrl, filename);
    if (!file) return false;
    const el = findChatInput();
    // 1. Try synthetic clipboard paste (works on ChatGPT, Gemini, Claude, DeepSeek, Grok, Kimi)
    if (el) {
      try {
        el.focus({ preventScroll: true });
        const dt = new DataTransfer();
        dt.items.add(file);
        const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
        el.dispatchEvent(ev);
      } catch {}
    }
    // 2. Also try hidden file input if present in composer
    try {
      const inputs = [...document.querySelectorAll('input[type="file"]')].filter((inp) => {
        const acc = (inp.accept || '').toLowerCase();
        return !acc || acc.includes('image') || acc.includes('*') || acc.includes('.jpg') || acc.includes('.png');
      });
      const fileInp = inputs.at(-1);
      if (fileInp) {
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInp.files = dt.files;
        fileInp.dispatchEvent(new Event('input', { bubbles: true }));
        fileInp.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } catch {}
    return true;
  }

  function deliverIncomingPrompt(text, image = '', imageName = 'momo-avatar.jpg') {
    const clean = String(text || '').trim();
    if (!clean && !image) return false;
    if (clean) {
      sentFromMomo.add(clean);
      if (sentFromMomo.size > 100) sentFromMomo.delete(sentFromMomo.values().next().value);
    }
    const doDeliver = () => {
      let attached = false;
      if (image) attached = attachImageToChat(image, imageName);
      const inserted = clean ? insertPromptIntoChat(clean) : true;
      if (inserted || attached) {
        if (attached) {
          setTimeout(() => { submitChatInput(); }, 750);
          showToast('📷 모모 화면 캡처 → ' + source + ' 전송 중…', true);
        } else {
          submitChatInput();
          showToast('🎙️ 모모 → ' + source + ' 전송됨', true);
        }
        return true;
      }
      return false;
    };
    // If the Web AI is currently streaming a previous reply (Stop button visible), interrupt it first so barge-in works smoothly!
    const stopBtn = findStopButton();
    if (stopBtn) {
      clickButtonFully(stopBtn);
      setTimeout(doDeliver, 280);
      return true;
    }
    return doDeliver();
  }

  function sendMessageWithTimeout(msg, timeoutMs = 25000) {
    return new Promise((resolve) => {
      let settled = false;
      const done = (v) => {
        if (settled) return;
        settled = true;
        clearTimeout(t);
        resolve(v);
      };
      const t = setTimeout(() => done(null), timeoutMs);
      safeSendMessage(msg, done);
    });
  }

  let lastOutboxId = -1;
  let polling = false;
  async function pollOutbox() {
    if (!chrome?.runtime?.id) return;
    if (polling) return;
    // When a specific tab is bound, background.js handles outbox polling directly (immune to background-tab throttling!)
    if (boundTabId !== null) {
      if (enabled && !avatarOnly && myTabId !== null && boundTabId === myTabId) {
        safeSendMessage({ type: 'MOMO_KEEPALIVE' });
      }
      setTimeout(pollOutbox, 16000);
      return;
    }
    if (!enabled || avatarOnly || !isThisTabActiveTarget()) {
      setTimeout(pollOutbox, 2000);
      return;
    }
    polling = true;
    try {
      if (lastOutboxId < 0) {
        const ping = await sendMessageWithTimeout({ type: 'MOMO_PING' }, 8000);
        if (ping?.ok && typeof ping.outboxSeq === 'number') lastOutboxId = ping.outboxSeq;
        else { polling = false; setTimeout(pollOutbox, 2500); return; }
      }
      const res = await sendMessageWithTimeout({ type: 'MOMO_WAIT_OUTBOX', after: lastOutboxId }, 25000);
      if (res?.ok) {
        if (typeof res.latestId === 'number') {
          lastOutboxId = res.latestId < lastOutboxId ? res.latestId : Math.max(lastOutboxId, res.latestId);
        }
        if (Array.isArray(res.items) && res.items.length && enabled && !avatarOnly && isThisTabActiveTarget() && boundTabId === null) {
          for (const it of res.items) {
            if (it?.text || it?.image) deliverIncomingPrompt(it.text || '', it.image || '', it.imageName || 'momo-avatar.jpg');
          }
        }
        polling = false;
        setTimeout(pollOutbox, 180);
        return;
      }
      if (!res || !res.skipped) lastOutboxId = -1;
    } catch {
      lastOutboxId = -1;
    }
    polling = false;
    setTimeout(pollOutbox, 2500);
  }
  setTimeout(pollOutbox, 600);

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'MOMO_SCAN_NOW') {
      scanMessages();
      sendResponse({ ok: true });
      return false;
    }
    if (msg?.type === 'MOMO_SUBMIT_TEXT') {
      const inserted = enabled && !avatarOnly ? deliverIncomingPrompt(msg.text || '', msg.image || '', msg.imageName || 'momo-avatar.jpg') : false;
      sendResponse({ ok: true, inserted, source });
      return false;
    }
    if (msg?.type === 'MOMO_INSERT_PROMPT') {
      const promptText = msg.prompt || MOMO_PROMPT;
      sentFromMomo.add(String(promptText).trim());
      const inserted = insertPromptIntoChat(promptText);
      if (inserted) {
        submitChatInput({ initialPrompt: true });
        showToast('✨ 전체 아바타 제어 규칙을 입력하고 자동 전송했어요!', true);
      }
      sendResponse({ ok: true, inserted, submitted: inserted, source });
      return false;
    }
    if (msg?.type === 'MOMO_BOUND_NOTIFY') {
      showToast(`🔗 이 탭(${source})이 모모 아바타와 연결됐어요!`, true);
      sendResponse({ ok: true, source });
      return false;
    }
    return false;
  });
})();
