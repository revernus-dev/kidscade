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

### 2027-01-01 점프·지역·터치 조작 개선 및 병합 요청 [PR #902](https://github.com/revernus-dev/kidscade/pull/902)
- 점프 가감속과 착지 탄성, 안전 구간으로 이어지는 늦은 입력 1회 예약, 75m마다 들판·숲·마을 순환, 지역과 남은 칸 안내, 방향키 반응을 추가했다.
- 1차. 실제 frog.glb와 Three r160으로 로컬 Chromium에서 360px 터치 이동과 기본 모드 오답·힌트·재도전 확인. 키 반복으로 안전 칸을 지나칠 가능성이 있어 2차에서 안전 칸 자동 반복을 막았다.
- 2차. node --test tests/spelling-frog-recall.test.cjs 5/5. 임시 frogbuffer.cjs에서 hopT=.7로 늦은 입력 2회 모의 후 2행 정지. 360×740, 740×360, 1024×768 방향 버튼 4개와 듣기 버튼 중앙 가림 0개. OFFER 오답 후 재도전, 도전 EXERCISE 숨김 확인. 착지 및 종료는 함수 호출로 점검.
- 개구리 외 모델과 이미지, 실기기 소리·보상, 전체 CI 및 운영 배포 미확인. 다음은 전체 자산으로 교실 플레이 점검. 사용자 병합 승인, 실제 상태는 PR 참조.


### 2027-01-02 배포 복구 [PR #909](https://github.com/revernus-dev/kidscade/pull/909)

로더와 런타임의 구버전 기대값 2건 실패. 실제 20270101-2로 동기화. 로컬 dist는 기존 빌드 복사 함수로 관련 파일만 준비. node --test --test-name-pattern 대상 6/6 통과. 브라우저 미실행. fix/restore-cloudflare-gate-908 기록 시점 병합 전, 사용자 병합 및 자동 배포 승인. 다음은 Actions 전체 검사와 배포 결과 확인. 수동 배포 및 DB 변경 없음.
