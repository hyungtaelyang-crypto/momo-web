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
  '5) 새 캐릭터 생성(고정 프리셋 없음 · 매번 새 얼굴): gender("female" 또는 "male" — 남녀만 지정해도 매번 겹치지 않는 새 얼굴·체형·스타일 자동 랜덤 생성), random(true), name("자유 이름"), save_as("저장 이름")',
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
  enabled: true,
  avatarOnly: false,
  boundTabId: null,
  boundTitle: '',
  lastLog: ''
}, (d) => {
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
    await navigator.clipboard.writeText(MOMO_PROMPT);
    $('log').textContent = '전체 아바타 제어 프롬프트를 복사했어요! AI 채팅창에 Ctrl+V 해주세요.';
  } catch {
    $('log').textContent = '복사에 실패했어요.';
  }
};

function bindSelected(insertPrompt) {
  const tabId = Number($('tabSelect').value);
  if (!tabId) {
    $('log').textContent = '연동할 웹 채팅창 탭을 먼저 열어 주세요.';
    return;
  }
  if (insertPrompt) {
    navigator.clipboard.writeText(MOMO_PROMPT).catch(() => {});
  }
  chrome.runtime.sendMessage({
    type: 'MOMO_BIND_TAB',
    tabId,
    insertPrompt,
    prompt: MOMO_PROMPT
  }, (res) => {
    if (chrome.runtime.lastError || !res?.ok) {
      $('log').textContent = '연결 실패: ' + (res?.error || chrome.runtime.lastError?.message || '탭 확인');
      return;
    }
    renderBound(res.tabId, res.title);
    loadTabs($('serverUrl').value, res.tabId);
    if (insertPrompt) {
      $('log').textContent = res.inserted
        ? `✅ ${res.source} 연결 + 프롬프트 자동 입력 · 전송 완료!`
        : `✅ ${res.source} 연결 완료! 프롬프트를 복사해 두었으니 채팅창에 Ctrl+V 후 전송해 주세요.`;
    } else {
      $('log').textContent = `✅ ${res.source} 탭과 모모 아바타를 연결했어요!`;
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
