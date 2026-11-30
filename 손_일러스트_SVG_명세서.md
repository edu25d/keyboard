# 초등학생용 타자 연습 손 일러스트 SVG 구현 명세서 (시안 3-3)

이 문서는 초등학생용 타자 연습 프로그램의 운지법 안내에 사용되는 **시안 3-3 (소프트 마카롱 톤 · 엄지 제외)** SVG 그래픽의 구조, 색상 규격, 그라데이션 렌더링 및 인터랙션 연동 방식을 정의합니다.

---

## 1. 기본 캔버스 및 베이스 레이어 규격

* **뷰포트 크기:** `viewBox="0 0 1376 768"` (`width="1376"`, `height="768"`)
* **배경:** 투명 (`transparent`) — 키보드 UI 레이어 위에 오버레이로 배치
* **손 모양 자세:** 손가락 끝이 상단(`Y`축 위쪽)을 향하는 양손 형태
* **기본 베이스 스타일 (살구색 반투명):**
  * **채우기(Fill):** `#fdd9c1` (`fill-opacity="0.82"`)
  * **테두리(Stroke):** `#e2b99e` (`stroke-width="3.5"`, `stroke-linejoin="round"`)

---

## 2. 컬러 팔레트 (소프트 마카롱 톤 · 엄지 제외)

시각적 피로도를 낮추고 인접 손가락 간 변별력을 높이기 위해 한색(스카이·민트)과 난색(망고·피치)을 대칭 배치합니다. 엄지손가락에는 별도의 포인트 색상을 적용하지 않습니다.

| 손가락 위치 | 역할 | 컬러명 | HEX 코드 | 키보드 자판 매칭 (참고) |
| :--- | :--- | :--- | :--- | :--- |
| **새끼손가락** (Pinky) | 외곽 보조 | 스카이 미스트 (Sky Mist) | `#BDE0FE` | `1`, `Q`, `A`, `Z` / `0`, `P`, `;`, `/` |
| **약지** (Ring) | 외곽 보조 | 세이지 민트 (Sage Mint) | `#B7E4C7` | `2`, `W`, `S`, `X` / `9`, `O`, `L`, `.` |
| **중지** (Middle) | 중앙 기준 | 허니 망고 (Honey Mango) | `#FFD166` | `3`, `E`, `D`, `C` / `8`, `I`, `K`, `,` |
| **검지** (Index) | 핵심 강조 | 피치 블라썸 (Peach Blossom) | `#FF9B85` | `4~5`, `R~T`, `F~G`, `V~B` / `6~7`, `Y~U`, `H~J`, `N~M` |
| **엄지** (Thumb) | 스페이스바 | 기본 베이스 유지 | `#fdd9c1` | `Spacebar` (별도 그라데이션 없음) |

---

## 3. SVG 렌더링 및 레이어 구조 (클리핑 마스크 방식)

외곽선 밖으로 그라데이션이 번지지 않도록 손 외곽선 `<path>`를 `<clipPath>`로 지정하고, 내부에 방사형 그라데이션(`<radialGradient>`)이 적용된 타원(`<ellipse>`)을 배치합니다.

### 3.1 레이어 렌더링 순서 (하단 → 상단)
1. **베이스 채우기:** `<use href="#left-hand-shape" fill="#fdd9c1" fill-opacity="0.82"/>`
2. **클리핑 그룹 (`clip-path="url(#clip-left)"`):** 4개 손가락 끝 좌표에 맞춘 `<ellipse>` 요소 배치
3. **외곽선 스트로크:** `<use href="#left-hand-shape" fill="none" stroke="#e2b99e" stroke-width="3.5" stroke-linejoin="round"/>` *(그라데이션 경계면을 깔끔하게 덮기 위해 최상단에 배치)*

### 3.2 방사형 그라데이션(`<radialGradient>`) 스톱 설정
각 손가락 색상(`{COLOR_HEX}`)은 손톱 끝에서 시작해 손가락 첫째·둘째 마디 방향으로 자연스럽게 살구색 바탕에 스며들도록 설정합니다.

```xml
<radialGradient id="grad-index" cx="50%" cy="22%" r="68%">
  <stop offset="0%" stop-color="#FF9B85" stop-opacity="0.96"/>
  <stop offset="55%" stop-color="#FF9B85" stop-opacity="0.45"/>
  <stop offset="100%" stop-color="#fdd9c1" stop-opacity="0"/>
</radialGradient>
```

### 3.3 손가락별 그라데이션 타원 좌표 (`1376 × 768` 기준)

* **왼손 (`#left-hand-group`)**
  * 새끼 (`#left-pinky-tip`): `cx="248" cy="316" rx="34" ry="76" transform="rotate(-19.6 248 316)"`
  * 약지 (`#left-ring-tip`): `cx="314" cy="244" rx="36" ry="82" transform="rotate(-11.6 314 244)"`
  * 중지 (`#left-middle-tip`): `cx="379" cy="200" rx="38" ry="86" transform="rotate(3.0 379 200)"`
  * 검지 (`#left-index-tip`): `cx="472" cy="231" rx="38" ry="84" transform="rotate(1.8 472 231)"`
* **오른손 (`#right-hand-group`)**
  * 검지 (`#right-index-tip`): `cx="909" cy="231" rx="38" ry="84" transform="rotate(4.9 909 231)"`
  * 중지 (`#right-middle-tip`): `cx="993" cy="199" rx="38" ry="86" transform="rotate(9.4 993 199)"`
  * 약지 (`#right-ring-tip`): `cx="1060" cy="242" rx="36" ry="82" transform="rotate(20.8 1060 242)"`
  * 새끼 (`#right-pinky-tip`): `cx="1124" cy="315" rx="34" ry="76" transform="rotate(17.8 1124 315)"`

---

## 4. 타자 연습 프로그램 인터랙션 연동 가이드

* **DOM 요소 ID 규칙:**
  * 양손 그룹: `#left-hand-group`, `#right-hand-group`
  * 개별 손가락 포인트: `#{left|right}-{pinky|ring|middle|index}-tip`
* **동적 강조(Highlight) 처리:**
  * 특정 자판 입력 대기 시, 평상시 모든 `-tip` 요소의 `opacity`를 `0.65`로 유지하다가 현재 눌러야 할 손가락의 `-tip` 요소만 `opacity: 1.0` 및 `transform: scale(1.08)`(중심점 기준)로 전환하면 직관적인 시각 피드백을 제공할 수 있습니다.
* **키보드 UI 컬러 싱크:**
  * 화면 하단의 가상 키보드 키캡에도 동일한 4색 팔레트(`#BDE0FE`, `#B7E4C7`, `#FFD166`, `#FF9B85`)를 저채도 배경으로 적용하면 손가락과 자판 간 매핑 인지율을 극대화할 수 있습니다.
