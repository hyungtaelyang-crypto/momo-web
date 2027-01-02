# Momo · 3D AI Avatar (Chrome Extension Web AI Bridge)

[![Live Demo](https://img.shields.io/badge/Live_Demo-momo--3d--avatar.onrender.com-7252e8?style=for-the-badge)](https://momo-3d-avatar.onrender.com)
[![Chrome Extension](https://img.shields.io/badge/Chrome_Plugin-v1.2.5_ZIP-18a06a?style=for-the-badge)](https://momo-3d-avatar.onrender.com/download/momo-web-ai-bridge.zip)
[![WebGL2](https://img.shields.io/badge/3D_Engine-WebGL2_Photoreal_Avatar-262836?style=for-the-badge)](#)

> **API 키 발급도, 유료 API 과금도 필요 없습니다.**  
> 평소 브라우저에서 쓰던 **ChatGPT · Gemini · DeepSeek · Claude · Kimi · Grok · Qwen · Perplexity** 웹 채팅창에 **크롬 플러그인(확장 프로그램)** 하나만 연결하면, 웹 AI가 실시간 3D 실사 아바타의 표정·전신 동작·헤어·의상·목소리까지 스스로 연출하며 대화합니다.

---

## 왜 Momo인가요? (핵심 차별점)

대부분의 3D AI 아바타 프로젝트는 사용자가 직접 유료 API 키를 발급받아 입력해야 합니다.  
**Momo**는 드물게 **독립 크롬 확장 플러그인(Web AI Bridge)** 방식을 지원해, 누구나 이미 쓰고 있는 무료/구독 웹 AI 탭을 그대로 3D 아바타에 연결할 수 있습니다.

- **🔌 크롬 플러그인 방식 (API 키 불필요 · 원클릭 자동 전송)**: ChatGPT, Gemini, DeepSeek, Claude, Kimi, Grok 등 어떤 웹 AI 탭이든 원클릭 연결 + 아바타 제어 규칙 자동 입력·전송까지 한 번에 완료
- **🎭 대화 중간 실시간 표정·제스처 & 자동 표정 완화**: 문장 중간중간 여러 개의 `[MOMO]{...}[/MOMO]`를 넣으면 말하는 타이밍에 정확히 맞춰 표정과 동작이 전환되며, 놀람·윙크 같은 순간 표정은 몇 초 뒤 자연스럽게 풀림
- **🎲 14종 완성 캐릭터 프리셋 + 19종 3D 얼굴 베이스 + 제한 없는 자유 조형**: AI가 처음부터 27개 슬라이더를 막막하게 맞추지 않도록 14종 추천 프리셋(여성 8종·남성 6종)과 19종 3D 베이스·8종 얼굴 프리셋·6종 체형 프리셋을 제공하고, 그 위에 헤어·커스텀 HEX 염색·수염·의상·얼굴/체형을 자유롭게 커스터마이징
- **🌐 다국어 UI & 다국어 신경망 TTS (한국어 · English · 日本語 · 中文 · Español)**: 상단 메뉴에서 5개 언어를 즉시 전환할 수 있고, 웹 AI 프롬프트·음성 인식·다국어 신경망 TTS까지 선택한 언어에 자동 대응 (왜곡 없는 자연스러운 기본 목소리 `F1` 적용)
- **📷 사용자 허락 기반 AI 화면 캡처 (`capture: true`)**: AI가 자신이 꾸민 3D 아바타를 직접 보고 피드백하고 싶을 때 사용자 승인 팝업을 거쳐 현재 렌더링 화면을 캡처해 전달 (허락 없이 자동 전송 불가)
- **⚡ 모바일 자동 속도 최적화 (6단계 Auto-LOD)**: 고사양 PC에서는 최고 화질로, 모바일이나 저사양 기기에서는 프레임 속도가 떨어지면 자동으로 해상도·그림자·헤어 MSAA·후처리를 조절해 부드러운 속도 유지
- **🎙️ 한국어 신경망 TTS 10종 + 실시간 립싱크**: 여성 5종(`F1`~`F5`), 남성 5종(`M1`~`M5`) 자연음 한국어 음성과 음절 단위 입 모양 동기화
- **🚪 다중 방 코드(`?room=`) & PC/모바일 맞춤 UI**: PC에서는 `대화창 연결(플러그인)`과 `API 키` 방식을 깔끔히 분리하고, 모바일에서는 크롬 확장 메뉴를 자동 숨김 처리해 API 키·실시간 통화에 집중

---

## 1분 시작하기 (크롬 플러그인 추천)

### 1) 공개 웹 서비스 열기
별도 서버 설치 없이 바로 접속할 수 있습니다:  
👉 **https://momo-3d-avatar.onrender.com**

### 2) 크롬 플러그인 다운로드 & 설치
1. 상단의 **[플러그인 안내]** 버튼 클릭 (또는 [직접 다운로드](https://momo-3d-avatar.onrender.com/download/momo-web-ai-bridge.zip)) 후 압축 해제
2. 크롬 / 엣지 / Brave 주소창에 `chrome://extensions` 입력
3. 오른쪽 위 **[개발자 모드]** 켜기
4. 왼쪽 위 **[압축해제된 확장 프로그램을 로드합니다]** → 압축을 푼 `momo-web-ai-bridge` 폴더 선택

### 3) 원하는 웹 AI 탭과 연결
1. ChatGPT, Gemini, DeepSeek, Claude, Kimi 등 평소 쓰는 웹 AI 탭 열기
2. 브라우저 오른쪽 위 확장 아이콘에서 **Momo Web AI Bridge** 실행
3. 연동할 웹 AI 탭을 고르고 **[선택한 탭 연결 + 아바타 규칙 넣기]** 클릭하면 규칙이 자동 입력·전송되어 즉시 시작!

---

## AI가 제어할 수 있는 아바타 기능

AI는 대화 중간중간 필요한 순간마다 한 줄 JSON(`[MOMO]{...}[/MOMO]`)을 넣어 자신의 모습과 연기를 실시간으로 제어합니다.

| 영역 | 지원 내용 |
|---|---|
| **캐릭터 생성 · 세부조형** | `gender` (`female`/`male`), `random: true`, `name`, 얼굴 27종 + 체형 12종 + 피부/메이크업/립컬러(`#HEX`) + 눈동자(`#HEX`)·눈썹·속눈썹 세부 조형 |
| **헤어 · 염색 · 수염 · 의상** | 20종 헤어, 커스텀 HEX 염색(`hair_dye`), 6종 수염(`beard`), 9종 안경/선글라스, 15종 상의·원피스, 9종 하의, 4종 신발 + 자유 HEX 색상 |
| **표정 & 전신 동작** | 28종 표정(순간 표정 자동 완화), 최대 16연속 전신 제스처/댄스/점프/회전, 최대 120프레임 직접 안무 창작(`frames`) |
| **음성 · 무대 · 화면 확인** | 한국어 신경망 TTS 10종(`F1`~`F5`, `M1`~`M5`), 8종 3D 배경, 360° 카메라 회전/줌, 사용자 허락 기반 화면 캡처(`capture: true`) |

예시 (대화 중간 표정·제스처 전환):
```text
[MOMO]{"expression":"surprised","actions":["surprise"]}[/MOMO] 어, 진짜요?! 대박이네요! [MOMO]{"expression":"happy","actions":["laugh","handWave"]}[/MOMO] 그래도 정말 잘됐어요!
```

---

## 모바일·저사양 자동 속도 최적화

- **기기 자동 감지**: PC 고사양 GPU는 `최고 화질`로 시작하고, 모바일/저사양 기기는 가벼운 프로파일로 빠르게 시작합니다.
- **실시간 프레임 기반 자동 화질 조절 (`자동` 모드 기본 적용)**: 렌더링 속도가 기준 이하로 떨어지면 약 1초 내에 해상도, 그림자 맵 크기/갱신 주기, 헤어 멀티샘플링(4x→2x→1x), AO/SSS/DOF/Bloom 패스를 단계적으로 자동 경량화해 속도를 회복합니다.
- **서버 전송 최적화**: Brotli / Gzip 압축 및 ETag 캐싱으로 초기 3D 모델·스크립트 다운로드 용량을 대폭 줄였습니다.
- 메뉴 → **카메라 · 배경 설정** → **그래픽 품질**에서 현재 FPS/해상도를 확인하거나 수동(`최고 화질` / `균형` / `빠르게` / `초고속`)으로 고정할 수 있습니다.

---

## 로컬 실행 (직접 호스팅)

Node.js 20 이상이 필요합니다.

```bash
npm install
npm run build   # 크롬 플러그인 ZIP 패키지 빌드 (dist/)
npm start       # 기본 포트 10000 (PORT 환경변수로 변경 가능)
```

---

## English Overview

**Momo** is a free, open-source WebGL2 photorealistic 3D AI avatar platform featuring a **Chrome Extension Web AI Bridge** — letting anyone connect their existing **ChatGPT, Gemini, DeepSeek, Claude, Kimi, or Grok** web chat tabs directly to a live 3D avatar **without paying for API keys**.

- **Zero-API Chrome Plugin Bridge**: Connect any web AI tab in 1 minute via the bundled Manifest V3 extension.
- **Adaptive Mobile Auto-LOD Engine**: Dynamically scales internal resolution, shadow passes, single-sample fast hair, AO/SSS/DOF/Bloom passes, and shader complexity whenever FPS drops.
- **Non-Repetitive AI Character Generation**: Gender-only (`female` / `male`) randomized sculpting so AI creates a fresh, distinct look every time instead of repeating fixed presets.
- **Try it live**: [https://momo-3d-avatar.onrender.com](https://momo-3d-avatar.onrender.com)
