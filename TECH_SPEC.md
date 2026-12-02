# 꼬마 타자 (`komataja`) TECH_SPEC

> 현행화 기준일: 2026-12-02

---

## 1. 기술 스택 및 실행 환경

| 구분 | 기술 |
| :--- | :--- |
| 프레임워크 | React 19 + TypeScript |
| 빌드 도구 | Vite 6 (`@vitejs/plugin-react`, `@tailwindcss/vite`) |
| 스타일링 | Tailwind CSS v4 |
| 테스트 | Vitest 3 (`environment: 'node'`) |
| 영속화 | 브라우저 `localStorage` (`komataja:progress:v1`) |
| 사운드 | Web Audio API 합성 (`src/utils/soundSynth.ts`) |

---

## 2. 디렉터리 및 주요 모듈 구조

```text
src/
├── App.tsx                               # 메인 스테이지 컨테이너, 홈 체크인/웨이브 타이머, 모달 제어
├── App.integration.test.tsx              # jsdom + RTL 기반 UI 통합 테스트 (드롭다운 격리, 웨이브/시프트, 5세트 스토리)
├── main.tsx                              # 엔트리 (<App />)
├── constants/
│   ├── curriculum.ts                     # 20단계 커리큘럼, 그룹, 세트 설정, evaluateMasteryGate(80/90%)
│   ├── keyboardLayout.ts                 # KEYBOARD_SSOT, 5색 THEME_PALETTE, getKeyLookupByJamo
│   ├── stories.ts                        # 5종 스토리, 3세트/5세트 브레이크 패널(getStoryBreakPanel)
│   └── waveGuide.ts                      # 1~20단계 웨이브 스텝 빌더(buildStageWaveSteps) 및 타이밍 상수
├── engine/
│   └── TypingEngine.ts                   # 두벌식 타자 엔진, buildSessionQueue, guard/backspace 모드
├── components/
│   ├── hands/HandsGuide.tsx              # 1376×768 양손 SVG (엄지 포함 10손가락, 3단계 명암/후광/쐐기)
│   ├── keyboard/VirtualKeyboard.tsx      # 5색 가상 키보드, F/J 돌기, shiftPromotedKeyCodes, waveFingerLabels
│   ├── queue/SyllableQueue.tsx           # 음절/단어/실전(␣) 큐, 세트 전환 스토리 브레이크 카드
│   ├── stage/
│   │   ├── StatsBar.tsx                  # 4그룹 탭 스테이지 드롭다운, 4×3 도트 프로그레스, 도토리 주머니
│   │   ├── HomeCheckinOverlay.tsx        # F/J 홈 체크인 & 웨이브 안내 카드
│   │   ├── MasteryGateModal.tsx          # 별점·정확도·도토리 수확 연출 모달
│   │   ├── ProfileModal.tsx              # 학생 프로필 전환/생성/삭제 및 JSON 백업/복원
│   │   └── CapsLockBanner.tsx            # Caps Lock 켜짐 경고 배너
│   └── prototype/
│       ├── WavePrototypePage.tsx         # 웨이브/시프트 시연 프로토타입 (?proto=wave)
│       └── TabletPrototypePage.tsx       # 1024×768 태블릿 레이아웃 비교 프로토타입 (?proto=tablet)
├── storage/
│   └── progressStorage.ts                # v1→v2 프로필 마이그레이션, 진행도 저장/복원
└── utils/
    ├── hangul.ts                         # 두벌식 자모 분해/조합 유틸
    ├── hangulErrorClip.ts                # 오타 자모 클리핑/비교 유틸
    └── soundSynth.ts                     # 손가락별 음계(엄지 1046.5Hz 포함), Shift 홀드/콤보 효과음
```

---

## 3. 핵심 아키텍처 상세

### 3.1 `TypingEngine` & `buildSessionQueue`
- `buildSessionQueue`는 `StageDefinition.syllablePool`과 `sets` 설정(`setMode: 'syllable' | 'word' | 'item'`, `totalSets`, `perSetSize`)을 기반으로 세션 큐를 생성한다.
- 입력 판정 시 `input.code === expectedCode && Boolean(input.shiftKey) === expectedShift`를 검사하며, `ShiftLeft`/`ShiftRight` 물리 구분은 강제하지 않고 시각 안내(`targetShiftSide`)로만 대측 Shift를 유도한다.

### 3.2 `HandsGuide.tsx` (10손가락 SVG)
- `viewBox="0 0 1376 768"` 전체 스테이지 오버레이(`absolute inset-0 z-10 pointer-events-none`)로 배치된다.
- 좌/우 각 손은 `pinky`, `ring`, `middle`, `index`, `thumb` 5개 팁 타원(`grad-*` 그라데이션), 후광(`halo`), 수직 쐐기(`wedge`)를 가진다.
- 3단계 상태(`idle: 0.06`, `prepared: 0.68`, `active: 1.0`)로 명암을 구분한다.

### 3.3 `VirtualKeyboard.tsx`
- `waveFingerLabels`: 복수 말풍선(`①`, `②` 등)을 동시에 렌더링하여 19단계 2박 Shift 조합을 안내한다.
- `shiftPromotedKeyCodes`: Shift 조합 기호(`!`, `:`, `"`, `?`)의 우상단 표시를 로즈 아우라로 강조한다.

### 3.4 `waveGuide.ts`
- `WAVE_ACTIVE_MS = 850`, `WAVE_GAP_MS = 240`, `CONVERGE_REST_MS = 500`.
- `buildStageWaveSteps(stageId)`가 1~20단계의 웨이브 시퀀스를 단일 소스(SSOT)로 생성하여 `App.tsx`와 `WavePrototypePage.tsx`가 공유한다.
