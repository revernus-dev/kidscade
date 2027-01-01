# 스펠링 프로그 — 개선 이력

- 게임 ID: spelling_frog · 기존 게임별 로그 없음. 기준 781294b.

## 작업 기록

### 2026-12-13 — 11차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 수박 핀 — 영어 단어 3콤보 달성. 성공 지점에 milestone 추가. 공통 정의·후보표·검사 갱신.
- 경로: games/spelling_frog/스펠링 프로그.html, games/spelling_frog/spelling-frog-runtime.js
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.

### 2027-01-01 철자 회상과 오답 복습 [PR #902](https://github.com/revernus-dev/kidscade/pull/902)
- 요청. 영어를 떠올릴 기회와 진행 속도 개선. 기존 5줄 간격과 전 모드 정답 노출, 같은 발판 재채점 확인.
- 1차. 3줄마다 철자 선택, 바로 앞 열린 풀밭에서 황새 대기 해제. 연습 95개, 기본 교차 빈칸, 도전 전체 숨김. 발음·힌트·오답 복습과 다음 판 우선 출제. 체크포인트 재채점 방지.
- node --check spelling-frog-runtime.js 및 node --test tests/spelling-frog-recall.test.cjs 3/3 통과. 임시 frogtest.cjs, frogflow.cjs로 Chromium 및 Three 0.160.0 사용. 연습 MONKEY 시작 및 키보드 이동, 360×740 기본 STAGE 터치 2회, 힌트와 재시도, 도전 REPEAT 숨김 확인. 오답 착지, 재채점, 종료는 직접 함수 호출. 원본 모델·텍스처·SDK 제외.
- 다음은 실제 수업에서 단어 난도와 장애물 밀도 확인, 실기기 발음·보상 검수. 미병합·미배포.
