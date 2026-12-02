# 꼬마 타자 (`komataja`) ROADMAP

> 현행화 기준일: 2026-12-02

---

## 완료된 마일스톤

### M1. 핵심 엔진 및 20단계 커리큘럼 구축 (완료)
- 두벌식 자모 분해/조합 유틸(`hangul.ts`) 및 `TypingEngine` 구현
- 4그룹 20단계 커리큘럼(`curriculum.ts`) 및 `80% 통과 / 90% 별 3개` 마스터리 게이트 적용
- 5종 다람쥐 스토리(`stories.ts`) 및 세트 전환 브레이크 카드 연동

### M2. 시각·청각 가이드 고도화 (완료)
- `HandsGuide.tsx` 엄지 포함 10손가락 SVG 및 3단계 명암/후광/쐐기 구현
- `VirtualKeyboard.tsx` 5색 컬러 그룹, F/J 물리 돌기, 상단 Shift 아우라, 다중 말풍선(`waveFingerLabels`) 구현
- `soundSynth.ts` 손가락별 음계(엄지 C6 `1046.5Hz` 포함) 및 Shift 홀드/콤보 효과음 추가

### M3. 웨이브 정책 및 프로필/보상 정교화 (완료)
- 다중 프로필 + `localStorage` v1→v2 마이그레이션 + JSON 백업(`progressStorage.ts`)
- 도토리 수확 보상 연출(`MasteryGateModal.tsx`, `StatsBar.tsx`)
- 18단계(`Space , .`) 순차 시연 & 엄지 대기, 19단계(`? ! " ' :`) 2박 Shift 동시 라벨 시연, 단어/실전(6·12·16·17·20) 웨이브 생략 정책 본 앱 이식
- 5세트 단어 스테이지(6·12·16·17) 스토리 브레이크 멘트·이미지 분기(`getStoryBreakPanel`) 및 미사용 레거시 에셋 정리

---

## 진행 중 및 예정 작업

### M4. 태블릿(`1024×768`) 레이아웃 확정 및 UX 보완 (완료)
- [x] `?proto=tablet` 비교 프로토타입 검증 후 개발용 프로토타입 라우트 정리 완료
- [x] 방안 A-2 (외곽 4:3 확장 + 헤더 100% 고정 + 핵심 영역 `1120×660` 등비율 스케일) 본 앱(`App.tsx`) 반영
- [x] `StatsBar` 스테이지 드롭다운 열림 상태에서 배경 키보드 입력 격리 및 `Escape` 닫기 지원

### M5. 테스트 확장 및 배포 (완료)
- [x] `jsdom` + `@testing-library/react` 기반 UI 통합 테스트(`App.integration.test.tsx`) 추가 (총 8개 파일 45개 테스트 운영)
- [x] GitHub `main` 푸시 기반 Vercel 자동 빌드·배포 연동 운영 중
