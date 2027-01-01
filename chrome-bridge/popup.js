const MOMO_PROMPT = [
  '지금부터 너는 내 화면의 Momo 3D 아바타와 실시간으로 연결되어 있어.',
  '대화할 때마다 네가 원하는 표정·전신 동작·커스텀 안무·얼굴 세부조형·헤어·의상·목소리·배경·카메라를 답변 맨 끝에 아래 형식의 한 줄 JSON으로 함께 출력해 줘:',
  '[MOMO]{"expression":"happy","actions":["handWave"]}[/MOMO]',
  '',
  '=== 사용 가능한 모든 아바타 제어 키 (필요한 것만 자유롭게 조합) ===',
  '1) 표정(28종): expression = neutral, soft, happy, joy, shy, sad, angry, surprised, curious, wink, calm, proud, thinking, worried, afraid, excited, skeptical, tired, sleepy, pout, disgust, focused, whistle, sorry, puff, amused, touched, perplexed / intensity(0~1)',
  '2) 동작(최대 8개 연속, speed 0.4~2.0, stop:true, dance_music:true/false):',
  '   - 대화: nod, nodOnce, tilt, shake, bow, greet, listen, explain, think, shrug',
  '   - 표정연기: wink, winkLeft, smile, laugh, surprise, sigh, bashful, browLeft, browRight, brows, cheeks, pucker, scrunch, yawn, cutePose',
  '   - 시선: lookLeft, lookRight, lookUp, lookDown, glance, around, blink, doubleBlink, closeEyes, eyeRoll, eyeSweep',
  '   - 제스처·전신: swayHead, sideStepHand, handWave, hiBoth, explainHands, openArms, raiseRight, raiseLeft, chestHand, thinkPose, shrugHands, cheer, fistPump, fist, fistBoth, kneeBounce, squat, crouch, kickPlayful, jump, jumpCheer, bowDeep',
  '   - 댄스·연속: stepWalk, stepDance, spin, ballet, talkFlow, happyFlow, thinkFlow, greetFlow, grooveFlow',
  '   - 스튜디오 커스텀 동작: "눈인사", "리듬 댄스", "웃긴 표정", "가로세로 춤", "가로세로 춤 v2", "한손 가로세로 춤", "태권도 지르기", "박수"',
  '   - 직접 안무 창작: frames=[{"ms":500,"values":{"headTilt":12,"armRaiseR":60,"elbowR":90,"jumpY":0.25,"bodySpin":180,"hipSway":0.03,"tongue_out":0.8}}], save_motion("동작이름")',
  '3) 목소리(자연스러운 한국어 신경망 TTS 10종): voice = 여성 F1(차분·또렷), F2(따뜻·밝음), F3(생기·경쾌), F4(부드러움), F5(성숙·지적) / 남성 M1(밝고 친근), M2(차분한 저음), M3(힘·당당), M4(안정·따뜻), M5(젊은 캐주얼) (Aoede, Kore, Leda, Zephyr, Puck, Charon, Fenrir, Orus도 호환) / voice_rate(0.75~1.35), voice_pitch(-0.25~0.25)',
  '4) 카메라·배경: shot(closeup, portrait, bust, full) / scene(office, studio, beach, softbox, loft, forest, city, plainColor) / camera({"yaw":-85~85,"pitch":-22~36,"zoom":0.45~2.6,"reset":true})',
  '5) 외모·인물·저장: preset("엘리","지아","하린","하린 로즈","루미","엘리얼굴"), name("이름"), save_as("저장이름"), base(여성: mei,clara,freya,anjali,rosa,ingrid,helen,ellen,ruth / 남성: nico,isaac,tomas,joel,marco,samuel,paul,kenji,walter,frank), face_vibe(soft_cute,chic_sharp,warm_natural,doll_glam,cool_neutral,masculine_sharp)',
  '6) 얼굴·피부·헤어 세부조형(shape 객체 또는 평면 키, -1~1):',
  '   - 얼굴형: faceWidth, faceLength, cheeks, cheekbones, jawWidth, chinWidth, chinHeight, chinForward, foreheadHeight, foreheadSlope, masculine, earSize, earAngle',
  '   - 눈·코·입: eyeSize, eyeSpacing, eyeTilt, browHeight, browRidge, noseLength, noseWidth, noseBridge, noseTip, noseTurn, mouthWidth, upperLip, lowerLip, lipForward',
  '   - 피부·메이크업: tone, warmth, redness(-1~1) / freckles, blush, lipTint, lipGloss(0~1) / wrinkles, softness, shine, pores(0~1.5)',
  '   - 헤어 디테일: hair(bob,longwavy,long,medium,sidebob,ponytail,highpony,bun,lowbun,partbun,braids,short,sidepart,slick,fringe,curls,coils,afro,buzz,bald), hair_color(natural,black,brown,chestnut,blond,grey,wine), hairLength(0.5~1.4), hairVolume, hairCurl, hairShine, hairSoftness, hairWind(0~1), eyes(darkbrown,brown,amber,hazel,green,blue,greyblue)',
  '7) 안경·의상: glasses(none,round,rectangle,square,cateye,browline,aviator,halfrim,rimless), glasses_color(black,tortoise,brown,navy,wine,green,honey,grey,gold,silver,rose,gunmetal,blackmetal), glasses_size(0.88~1.14), glasses_height(-8~3), sunglasses(0~1), lens_color(grey,brown,green,blue,rose) / top(minidress,velvetdress,knitdress,mididress,gown,velvetgown,swimsuit,swimtop,silkblouse,shirt,turtleneck,sweatshirt,hoodie,tee,singlet), top_color(색상명/#HEX), bottom(miniskirt,denimskirt,woolskirt,midiskirt,longskirt,jeans,chinos,shorts,swimshorts), bottom_color, shoes(sneakers,flats,pumps,none), shoe_color',
  '',
  '규칙: [MOMO]...[/MOMO]는 반드시 답변 맨 마지막에 한 번만 유효한 큰따옴표 한 줄 JSON으로 적어 줘(문장 중간에 넣지 말 것). 이모지·이모티콘은 생략하고 자연스러운 구어체로 말해 줘. 먼저 반갑게 인사하면서 네가 원하는 얼굴·세부조형·옷·목소리를 직접 꾸며 봐!'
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
        ? `✅ ${res.source} 연결 + 프롬프트 자동 입력 완료! 전송(Enter)을 눌러주세요.`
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
