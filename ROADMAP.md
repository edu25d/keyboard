# 꼬마 타자 (`komataja`) ROADMAP

> 현행화 기준일: 2026-12-05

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
- [x] `jsdom` + `@testing-library/react` 기반 UI 통합 테스트(`App.integration.test.tsx`) 추가 (총 9개 파일 53개 테스트 운영)
- [x] GitHub `main` 푸시 기반 Vercel 자동 빌드·배포 연동 운영 중

### M6. 공개 배포 고도화 & 선택적 교사 구글 시트 연동 (완료)
> **전략 방향:** 기본 접속은 로그인 없는 무료 공개 타자 연습기(Zero-Friction)로 유지하고, 학급 기록 관리가 필요한 교사만 `?sheet=` 전용 링크(BYOS)를 통해 본인 Google Sheets로 결과를 수집한다.

#### M6-1. 학생 프로필 UX 단순화 (`ProfileModal`)
- [x] `progressStorage.ts`: `renameStudentProfile`, `deleteStudentProfile` (최소 1개 유지 가드) 구현 및 단위 테스트 추가
- [x] `ProfileModal.tsx`: JSON 내보내기/가져오기 UI 제거, 프로필 인라인 이름 수정(✏️) 및 삭제(🗑️) 추가
- [x] `App.tsx`: 이름 수정/삭제 핸들러 연동 및 `App.integration.test.tsx` 통합 테스트 보강

#### M6-2. 선택적 교사 구글 시트 연동 (`?sheet=` BYOS)
- [x] 앱 진입 시 `?sheet=` URL 파라미터 파싱 및 `localStorage` 저장 후 주소창 정리(`history.replaceState`)
- [x] 시트 연결 상태 시각화: `StatsBar.tsx` 학생 버튼 연결 배지(`🟢`) 및 `ProfileModal.tsx` 읽기 전용 연결 안내 표시 (학생 오조작 방지를 위해 앱 내 교사 설정·해제 UI는 미노출)
- [x] 이름 입력 유도: 시트 연결 상태에서 이름이 `'기본 학생'`일 경우 스테이지 완료 직후 `"이름 또는 별명을 알려주세요."` 입력 유도(예: `5번 민준`)
- [x] 백그라운드 비동기 전송: 스테이지 완료 시 `studentId(profile.id)`, `studentName`, `stageId`, `accuracy`, `passed`, `acorns`를 교사 Apps Script 웹앱 URL로 전송 (실패해도 로컬 진도/보상은 정상 진행)
- [x] 교사용 구글 시트 템플릿(`Code.gs` + 2탭 구조) 제작:
  - `안내 및 링크 생성` 탭: 웹앱 URL 입력 시 `?sheet=` 학생 배포용 링크 자동 생성 수식
  - `기록_원본` 탭: `'기본 학생'` 미입력 시 `studentId` 기준 `기본 학생 A, B, C` 자동 배정, 이후 이름 입력 시 동일 `studentId` 과거 행 일괄 치환
  - `학생별_현황` 탭: `studentName` 기준 자동 집계(브라우저 초기화 후 재접속 시에도 동일 이름이면 기록 합산)

### M7. 도토리 상점(테마·글꼴·무대 배경) 및 20단계 완주 도감·왕관 시스템 (완료)
- [x] **도토리 상점(`KeyboardThemeModal.tsx`)**: 수확한 도토리로 키보드 테마 4종(`macaron`, `acorn-forest`, `starry-night`, `strawberry-jelly`), 연습 글꼴 4종(`nanum`, `singleday`, `okdandan`, `badasseugi`), 무대 배경 4종(`default`, `cozy`, `cyber`, `lofi`) 해금 및 적용
- [x] **무대 배경 연출(`StageBackdrop.tsx`)**: 코지 서재·네온 워프(캔버스 하이퍼드라이브)·클럽 비트(이퀄라이저/조명) 및 타자 파티클·콜아웃 연동
- [x] **20단계 완주 도감 & 왕관(`Stage20CompletionModal.tsx`, `progressStorage.ts`)**: 20단계 완주 시 도감 모달 및 칭호 제공, 전 단계 90%+ 달성 시 왕관 획득(`claimCrownForActiveProfile`) 및 라운드 별 초기화 순환 구조 구현
- [x] **에셋 경량화 및 프로토타입 정리**: 대용량 테마 에셋 WebP 변환(`club-stage-bg.webp`, `royal_crown.webp`, `wood_texture.webp`, `squirrel_sticker.webp`) 및 실험용 `prototypes/` 폴더 정리
