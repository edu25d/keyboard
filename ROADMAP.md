# [ROADMAP] 초등 2학년 두벌식 자리익힘 웹앱 구현 로드맵 & 태스크 트래커

> **문서 버전**: v1.2 (공식 확정본)  
> **작성일**: 2026-11-29  
> **문서 성격**: 실행 계획 및 작업 체크리스트 (Action Plan & Progress Tracker)  
> **연관 문서**: [PRD.md](file:///c:/Users/USER/Documents/keyboard/keyboard/PRD.md) v1.2 | [TECH_SPEC.md](file:///c:/Users/USER/Documents/keyboard/keyboard/TECH_SPEC.md) v1.2

---

## 🧭 전체 마일스톤 개요

```
[Phase 1] 뼈대 세팅 & 핵심 유틸 ──> [Phase 2] 코어 엔진 & 사운드 ──> [Phase 3] 1376x768 UI 스테이지
                                                                             │
[Phase 6] 배포 및 사용성 테스트 <── [Phase 5] 커리큘럼 & 게이트 <─── [Phase 4] 전체 시스템 결합
```

---

## 📋 세부 단계별 체크리스트

### Phase 1. 프로젝트 초기화 및 기반 도메인 모델 구축
> **목표**: Vite + React + TypeScript + Tailwind 뼈대를 구축하고, 단일 진실 공급원(SSOT) 매핑과 한글 유틸을 완성한다.

- [x] **1.1 프로젝트 환경 세팅**
  - [x] Vite + React + TypeScript 프로젝트 구성
  - [x] Tailwind CSS 세팅 및 4색 소프트 마카롱 톤 팔레트 디자인 토큰 정의
  - [x] Vitest 테스트 환경 구성
- [x] **1.2 한글 분해/합성 유틸리티 구현 (`src/utils/hangul.ts`)**
  - [x] `sc_taja` 유니코드 분해 알고리즘(`decomposeHangulChar`) TypeScript로 이식
  - [x] 실시간 모핑 결합 함수(`assembleHangul`, `getMorphingDisplayChar`) 구현
  - [x] 자모 분해 및 합성 단위 테스트(Unit Test) 작성 및 100% 통과
- [x] **1.3 키보드-손가락 SSOT 매핑 테이블 작성 (`src/constants/keyboardLayout.ts`)**
  - [x] 물리 키(`e.code`) ↔ 한글 자모 ↔ 손가락 10개(`FingerId`) ↔ 4색 토큰 매핑 완료
  - [x] Backspace(오른손 새끼 윗줄 확장) 매핑 추가
  - [x] F/J 홈 포지션 돌기 플래그 지정
- [x] **1.4 에셋 정리**
  - [x] 100% 무변형 투명 배경 원본 손 그래픽(`hands_base.png`)을 `src/assets/`에 정식 등록

---

### Phase 2. 헤드리스 타이핑 엔진 및 Web Audio 구축
> **목표**: 화면 UI 없이도 키보드 1타 입력, 2단계 오타 모드(Guard vs Backspace), 모핑 상태 전이, 사운드가 완벽히 동작하는 순수 엔진을 완성한다.

- [x] **2.1 저지연 Web Audio 신디사이저 구현 (`src/utils/soundSynth.ts`)**
  - [x] AudioContext 단일 인스턴스 싱글톤 구조
  - [x] 낱자 정타 팝 소리 (Woodblock click)
  - [x] 음절 완성 2화음 비프 (Ding-dong)
  - [x] 부드러운 저주파 오타음 (Soft low buzz)
- [x] **2.2 모핑 조립형 타이핑 엔진 클래스 구현 (`src/engine/TypingEngine.ts`)**
  - [x] 1세션 10글자 출제 알고리즘 (전반 4개 고정 + 후반 6개 셔플)
  - [x] 2단계 오타 모드 분기 (`guard` 모드 vs `backspace` 모드)
  - [x] 1타마다의 모핑 글자 상태(`ㅎ` ➔ `허` ➔ `헐`) 갱신
  - [x] 정확도(%), 연속 정답(Streak), 음절 완주 이벤트 디스패치
  - [x] 타이핑 엔진 라이프사이클 단위 테스트 작성

---

### Phase 3. 1376 × 768 일체형 스테이지 UI 컴포넌트 제작
> **목표**: 시안 3-3 원본 그래픽과 일체화된 1376x768 반응형 스테이지 컴포넌트를 독립 구현한다.

- [x] **3.1 손가락 가이드 컴포넌트 (`src/components/hands/HandsGuide.tsx`)**
  - [x] 100% 무변형 `hands_base.png` 베이스 + 시안 3-3 방사형 그라데이션 타원 8개 오버레이
  - [x] `opacity: 0.65` $\to$ 타깃 손가락 `opacity: 1.0` + `scale(1.08)` 펄스 트랜지션
  - [x] 오타 시 타깃 손가락 흔들림(Shake) CSS 애니메이션 연결
- [x] **3.2 상단 글자 칩 큐 컴포넌트 (`src/components/queue/SyllableQueue.tsx`)**
  - [x] 중앙 활성 모핑 카드 (배경 연한 워터마크 + 중앙 모핑 글자 + 도트 바)
  - [x] 좌측 완료 축소 칩 및 우측 대기 칩 큐 레이아웃
  - [x] 음절 완성 도장 쾅(`완료✓`) 바운스 애니메이션
  - [x] 큐 슬라이드 좌우 전이 트랜지션
- [x] **3.3 하단 두벌식 컬러 가상 키보드 (`src/components/keyboard/VirtualKeyboard.tsx`)**
  - [x] 4색 소프트 마카롱 톤 키캡 컬러 코딩 및 F/J 돌기 언더라인
  - [x] 현재 코스 미사용 키 50% Dimmed 처리 및 타깃 키 펄스 링
  - [x] Stage 3 이상에서 오타 발생 시 Backspace 키 점등 안내

---

### Phase 4. 전체 시스템 통합 및 엣지케이스 방어
> **목표**: 엔진과 UI를 연결하고, 태블릿 가상키보드 차단, Caps Lock 등 예외 상황을 완벽 방어한다.

- [x] **4.1 `useTypingEngine` 커스텀 훅으로 React 상태 동기화**
  - [x] 최상위 컨테이너 `tabIndex={0}` 기반 전역 키다운 리스너 (OS 가상 키보드 방지)
  - [x] `e.preventDefault()` 적용으로 브라우저 한글 IME 조합창 차단
  - [x] 키 입력 시 손가락 점등 + 키보드 하이라이트 + 카드 모핑 100% 싱크
- [x] **4.2 홈 포지션 체크인 및 특수 키 감지 배너**
  - [x] 세션 시작 전 5초 F/J 홈 포지션 체크인 온보딩 팝업
  - [x] Caps Lock 활성화 감지 경고 배너 렌더링
  - [x] 세션 진행 바 및 지표 헤더 (`StatsBar.tsx`) 연결

---

### Phase 5. 손가락 제약 커리큘럼 및 숙련 게이트 구현
> **목표**: 검지 집중부터 시작하는 5단계 손가락 코스를 프로그래밍적으로 강제한다.

- [x] **5.1 커리큘럼 및 허용 키 집합 데이터 정의 (`src/constants/curriculum.ts`)**
  - [x] Stage 1-A: 검지 기본 2타 (`로, 러, 호, 허`) - Guard 모드
  - [x] Stage 1-B: 검지 핑퐁 3타 받침 (`롤, 헐, 홀, 럴`) - Guard 모드
  - [x] Stage 2: 약지/중지 결합 및 받침 (`나, 너, 라, 날, 널...`) - Guard 모드
  - [x] Stage 3: 홈 자리 10키 완전 정복 및 **Backspace 지우개 키 해금** - Backspace 모드
  - [x] Stage 4~5: 윗줄/복합모음/받침 확장 (`외, 왜, 왕, 원...`) - Backspace 모드
- [x] **5.2 95% 정확도 숙련 게이트(Mastery Gate)**
  - [x] 95% 이상 달성 시 다음 스테이지 해금 축하 연출
  - [x] 95% 미달 시 격려 메시지와 함께 재도전 유도

---

### Phase 6. 로컬 스토리지 진도 저장 및 배포
> **목표**: 서버 없이 공용 PC에서도 진도를 안전하게 보존하고 웹에 배포한다.

- [x] **6.1 로컬 스토리지 영속화 (`src/storage/`)**
  - [x] v1 스키마 기반 진도 자동 저장
  - [x] 간단한 학생 이름 선택 (다중 사용자 지원)
  - [x] JSON 내보내기/가져오기 백업 기능
- [x] **6.2 반응형/접근성 최종 점검 및 정적 배포**
  - [x] 노트북(16:9) 및 태블릿(가로 모드) 뷰포트 점검
  - [x] `prefers-reduced-motion` 모션 감축 모드 검증
  - [x] GitHub Pages / Cloudflare Pages 정적 빌드 및 배포

---

## 📌 현재 진행 상태
* **현재 상태**: **Phase 1~6 전체 구현 완료 (정적 빌드 및 단위 테스트 통과)**
* **다음 실행 작업**: `GitHub Pages / Cloudflare Pages 배포 및 실기기 테스트`
