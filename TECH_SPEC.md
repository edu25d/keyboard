# [TECH_SPEC] 초등 2학년 두벌식 자리익힘 웹앱 기술 명세서

> **문서 버전**: v1.2 (공식 확정본)  
> **작성일**: 2026-11-29  
> **상태**: Final Approved  
> **참조 기획서**: [PRD.md](file:///c:/Users/USER/Documents/keyboard/keyboard/PRD.md) v1.2  
> **손 일러스트 규격**: [손_일러스트_SVG_명세서.md](file:///c:/Users/USER/Documents/keyboard/keyboard/손_일러스트_SVG_명세서.md) (시안 3-3)

---

## 1. 시스템 아키텍처 및 캔버스 좌표계

### 1.1 1376 × 768 단일 반응형 스테이지 설계
화면 크기 변화에 따라 요소들의 스케일이 틀어지는 것을 방지하기 위해, 전체 화면을 **`1376 × 768` (16:9) 고정 뷰포트 스테이지**로 선언하고 `preserveAspectRatio="xMidYMid meet"`로 반응형 스케일링합니다.

```
+-----------------------------------------------------------------------------------+
| 0,0                                      1376x768 캔버스                 1376,0   |
|   [왼손 오버레이]                                               [오른손 오버레이]   |
|   (x: 180~580)           [상단 글자 칩 큐 영역]                   (x: 795~1195)    |
|                          (x: 530~846, y: 150~300)                                 |
|                                                                                   |
|                          [두벌식 가상 키보드 영역]                                  |
|                          (x: 480~896, y: 320~660)                                 |
|                                                                                   |
| 0,768                                                                    1376,768 |
+-----------------------------------------------------------------------------------+
```

---

## 2. 기술 스택 및 라이브러리 규격

| 계층 | 선정 기술 | 기술 가이드라인 |
|---|---|---|
| **런타임/빌드** | React 18+ / Vite / TypeScript | Strict Mode, 렌더링 지연 최소화, 번들 < 500KB |
| **스타일링** | Tailwind CSS | `THEME_PALETTE` 4색 소프트 마카롱 토큰 중앙 관리 |
| **오디오** | Web Audio API (단일 AudioContext) | mp3 로딩 지연 없는 오실레이터 순수 파형 합성 (< 16ms 반응) |
| **입력 엔진** | Physical Keydown Listener | `tabIndex={0}` 기반 전역 리스너, OS 가상 키보드/IME 팝업 원천 차단 |
| **저장소** | LocalStorage Engine | `v1` 스키마 마이그레이션 및 JSON Export/Import 지원 |

---

## 3. 단일 진실 공급원(SSOT) 데이터 모델

### 3.1 손가락 식별자 및 4색 소프트 마카롱 테마 팔레트
```ts
// src/constants/keyboardLayout.ts

export type Hand = 'left' | 'right';
export type FingerType = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';
export type FingerId = `${Hand}_${FingerType}`;

export type ColorGroup = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';

// 시안 3-3 소프트 마카롱 톤
export const THEME_PALETTE = {
  skin: '#fdd9c1',          // 베이스 살구색 (opacity 0.82)
  skinStroke: '#e2b99e',    // 테두리 스트로크 (width 3.5)
  pinky: '#BDE0FE',         // 스카이 미스트 (새끼손가락)
  ring: '#B7E4C7',          // 세이지 민트 (약지손가락)
  middle: '#FFD166',        // 허니 망고 (중지손가락)
  index: '#FF9B85',         // 피치 블라썸 (검지손가락)
  thumb: '#fdd9c1'          // 기본 베이스 (스페이스바)
} as const;
```

### 3.2 물리 키 메타데이터 (`KeyConfig`) & 매핑 (발췌)
```ts
export interface KeyConfig {
  code: string;            // 'KeyF', 'KeyJ' (KeyboardEvent.code)
  charKo: string;          // 'ㄹ', 'ㅓ'
  charKoShift?: string;    // 'ㅃ', 'ㅉ' 등 쌍자음
  charEn: string;          // 'F', 'J'
  row: 1 | 2 | 3 | 4;      // 1: 숫자열, 2: 윗줄, 3: 기본줄, 4: 아랫줄
  finger: FingerId;        // 'left_index', 'right_index'
  colorGroup: ColorGroup;  // 'index'
  isHomePosition?: boolean;// F, J 돌기 여부 (true)
}

export const KEYBOARD_SSOT: Record<string, KeyConfig> = {
  // 기본 줄 (Row 3)
  KeyA: { code: 'KeyA', charKo: 'ㅁ', charEn: 'A', row: 3, finger: 'left_pinky', colorGroup: 'pinky' },
  KeyS: { code: 'KeyS', charKo: 'ㄴ', charEn: 'S', row: 3, finger: 'left_ring', colorGroup: 'ring' },
  KeyD: { code: 'KeyD', charKo: 'ㅇ', charEn: 'D', row: 3, finger: 'left_middle', colorGroup: 'middle' },
  KeyF: { code: 'KeyF', charKo: 'ㄹ', charEn: 'F', row: 3, finger: 'left_index', colorGroup: 'index', isHomePosition: true },
  KeyG: { code: 'KeyG', charKo: 'ㅎ', charEn: 'G', row: 3, finger: 'left_index', colorGroup: 'index' },
  KeyH: { code: 'KeyH', charKo: 'ㅗ', charEn: 'H', row: 3, finger: 'right_index', colorGroup: 'index' },
  KeyJ: { code: 'KeyJ', charKo: 'ㅓ', charEn: 'J', row: 3, finger: 'right_index', colorGroup: 'index', isHomePosition: true },
  KeyK: { code: 'KeyK', charKo: 'ㅏ', charEn: 'K', row: 3, finger: 'right_middle', colorGroup: 'middle' },
  KeyL: { code: 'KeyL', charKo: 'ㅣ', charEn: 'L', row: 3, finger: 'right_ring', colorGroup: 'ring' },
  Semicolon: { code: 'Semicolon', charKo: ';', charEn: ';', row: 3, finger: 'right_pinky', colorGroup: 'pinky' },
  
  // Backspace (지우개 키: 오른손 새끼 상단 확장)
  Backspace: { code: 'Backspace', charKo: '지우개', charEn: 'BS', row: 1, finger: 'right_pinky', colorGroup: 'pinky' },
  
  // 엄지 스페이스
  Space: { code: 'Space', charKo: ' ', charEn: ' ', row: 4, finger: 'right_thumb', colorGroup: 'thumb' }
};
```

---

## 4. 타이핑 엔진 상태 머신 (`TypingEngine.ts`)

### 4.1 엔진 상태 인터페이스
```ts
export type CorrectionMode = 'guard' | 'backspace';

export interface EngineSessionState {
  stageId: string;
  correctionMode: CorrectionMode; // Stage 1~2: 'guard', Stage 3~5: 'backspace'
  queue: SyllableTarget[];        // 10문제 (전반 4개 고정 + 후반 6개 셔플)
  currentSyllableIndex: number;   // 0 ~ 9
  currentStrokeIndex: number;     // 현재 음절 내 타수 (0 ~ 3)
  
  // 화면 피드백 상태
  morphingDisplayChar: string;    // 카드에 표시될 모핑 글자 ('ㅎ' -> '허' -> '헐')
  activeFinger: FingerId;         // 하이라이트할 손가락
  targetKeyCode: string;          // 키보드에 하이라이트할 키
  isErrorState: boolean;          // 현재 오타 발생 상태 (빨간 글씨 렌더링)
  isErrorShake: boolean;          // 손가락 흔들림 플래그
  isCapsLocked: boolean;          // Caps Lock 활성화 감지 여부
  isHomeCheckinActive: boolean;   // 5초 F/J 체크인 진행 중 여부

  // 세션 지표
  totalKeystrokes: number;
  correctKeystrokes: number;
  streak: number;
  streakMax: number;
  accuracy: number;
}
```

### 4.2 2단계 오타 처리 파이프라인 (Guard vs Backspace)
```
[사용자 keydown(e.code)]
         │
         ▼
[Caps Lock 검사 및 e.preventDefault()로 IME 차단]
         │
         ▼
[타깃 자모와 일치 검사]
   ├────────────────────────────────────────┐
(일치: 정타)                             (불일치: 오타)
   │                                        │
   ▼                                        ▼
- totalKeystrokes++                      - totalKeystrokes++
- correctKeystrokes++                    - streak = 0
- sound.playHit()                        - sound.playMiss()
- currentStrokeIndex++                   - isErrorShake = true
   │                                        │
   ▼                                        ▼
[음절 완주 검사]                         [현재 모드가 무엇인가?]
   ├───────────────┐                        ├──────────────────────────┐
(중간 획)       (마지막 획)             ('guard' 모드: Stage 1~2)  ('backspace' 모드: Stage 3~5)
   │               │                        │                          │
   ▼               ▼                        ▼                          ▼
- 모핑 갱신     - sound.playComplete()   - 제자리 대기              - isErrorState = true (빨간 글씨)
- 다음 손가락   - 슬라이드 큐 전이        - 정타 누르면 즉시 통과     - 오른손 새끼 & Backspace 점등
                - currentSyllableIndex++                             - [Backspace 입력 대기]
```

---

## 5. 좌우 손 SVG 컴포넌트 규격 (시안 3-3 원본 100% 무변형)

### 5.1 렌더링 구조 (무변형 원본 PNG + SVG 그라데이션 타원 오버레이)
```html
<svg viewBox="0 0 1376 768" class="w-full h-full pointer-events-none">
  <!-- 레이어 1: 100% 무변형 투명 배경 원본 손 일러스트 -->
  <image href="/assets/hands_base.png" x="0" y="0" width="1376" height="768" preserveAspectRatio="none" />

  <!-- 레이어 2: 시안 3-3 방사형 그라데이션 타원 8개 (mix-blend-mode: multiply) -->
  <g id="left-hand-group">
    <ellipse id="left-pinky-tip" class="tip-ellipse" cx="248" cy="316" rx="34" ry="76" transform="rotate(-19.6 248 316)" fill="url(#grad-pinky)" />
    <ellipse id="left-ring-tip" class="tip-ellipse" cx="314" cy="244" rx="36" ry="82" transform="rotate(-11.6 314 244)" fill="url(#grad-ring)" />
    <ellipse id="left-middle-tip" class="tip-ellipse" cx="379" cy="200" rx="38" ry="86" transform="rotate(3.0 379 200)" fill="url(#grad-middle)" />
    <ellipse id="left-index-tip" class="tip-ellipse" cx="472" cy="231" rx="38" ry="84" transform="rotate(1.8 472 231)" fill="url(#grad-index)" />
  </g>
  <g id="right-hand-group">
    <ellipse id="right-index-tip" class="tip-ellipse" cx="909" cy="231" rx="38" ry="84" transform="rotate(4.9 909 231)" fill="url(#grad-index)" />
    <ellipse id="right-middle-tip" class="tip-ellipse" cx="993" cy="199" rx="38" ry="86" transform="rotate(9.4 993 199)" fill="url(#grad-middle)" />
    <ellipse id="right-ring-tip" class="tip-ellipse" cx="1060" cy="242" rx="36" ry="82" transform="rotate(20.8 1060 242)" fill="url(#grad-ring)" />
    <ellipse id="right-pinky-tip" class="tip-ellipse" cx="1124" cy="315" rx="34" ry="76" transform="rotate(17.8 1124 315)" fill="url(#grad-pinky)" />
  </g>
</svg>
```

---

## 6. Web Audio 사운드 신디사이저 규격

* 단일 `AudioContext` 싱글톤 유지.
* **정타음 (`playHit`)**: 짧은 틱 소리 (440Hz $\to$ 180Hz, 30ms 트라이앵글 파형).
* **음절 완성음 (`playComplete`)**: 경쾌한 2화음 비프 (C5 523Hz $\to$ G5 784Hz).
* **오타음 (`playMiss`)**: 부드러운 저주파 단음 버저 (140Hz Soft Square, 아동 심리 안정용).
* **도장 완성음 (`playStamp`)**: 묵직한 베이스 팝 (120Hz $\to$ 60Hz 80ms).

---

## 7. 스토리지 스키마 (`v1`) & 복원 규격

* 키: `komataja:progress:v1`
* 필드: `schemaVersion: 1`, `profiles`, `activeProfileId`, `lastPlayedAt`
* JSON 백업 파일 규격: `{ app: "komataja", version: 1, exportedAt: "...", data: UserProgressV1 }`
