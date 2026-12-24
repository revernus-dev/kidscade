# 학생 업적 동기화 · 2026-12-14

이전 공통 achievement-sync 로그 없음. main d757a5d와 [PR #810](https://github.com/binyoun-cberi/kidscade/pull/810)의 누적 기록 보호를 기반으로 feat/student-goal-history에서 분리했다.

1. 공통 업적과 카탈로그, 게임 결과 프로필을 실행해 활성 ID와 목표 560개를 추출했다. node scripts/build-student-goals.cjs --check로 Worker 목록 일치 확인. 카탈로그 수정 시 같은 명령에서 --check를 빼고 재생성한다.
2. 학생 상태에 ID별 [달성 시각, 진행값]을 넣고 기존 저장의 최초 달성일과 가장 높은 진행값을 보존한다. 목표 상한, 잘못된 ID·날짜·형식, 이전 클라이언트의 필드 누락을 검사한다. 클라이언트가 제출한 개인 기록은 검증된 경기 실적이 아니다. 재화와 경쟁 점수에 사용하지 않으며 기존 의상 판정을 유지한다.
3. node --test tests/{student-recovery,student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,class-teacher-accounts,avatar-wardrobe,ui-information-architecture,ci-scope,profile-history,game-launcher,achievement-state,achievement-system,index-base-achievement,rich-achievements-batch}.test.* 143건 통과. 분리한 JS 환경에서 달성일·진행률 복원과 다른 학생 분리를 확인했다. npm run build, npm run health:strict, node scripts/storage-audit.cjs --strict, node scripts/deployment-audit.cjs --strict, node scripts/architecture-ratchet.cjs, git diff --check 통과.

서로 다른 기기의 업적 진행량을 이벤트별로 더하는 처리, 세부 gameStats·playedGames 및 통합 보상 검증은 남았다. 전체 학생 상태는 기존 96KiB 한도를 유지한다. 실기기, 실제 서버 및 전체 CI 미실행. 브라우저 실행 파일 설치가 네트워크 정책으로 차단되어 이번 검증은 Node와 모의 환경이다. 병합·배포·원격 DB 변경 없음.

[PR #812](https://github.com/binyoun-cberi/kidscade/pull/812) · #810 선행 필요.

## 2026-12-14 · 3차 프로필 확장

feat/student-goal-history [PR #812](https://github.com/binyoun-cberi/kidscade/pull/812). main d757a5d 및 #810 ca61c3a 기반.

- 최신 저장에서 즐겨찾기 삭제가 복구되지 않도록 기준 목록 대비 추가·삭제를 반영한다. 최근 게임 4개, 출석일 최근 90개, 마지막 일일 보상 수령일과 당일 미션 진행 3종을 학생 상태에 추가했다. 과거 로컬 출석은 저장된 마지막 날짜만 이전 가능하다.
- 보상 금액과 미션 제목은 입력으로 받지 않는다. 화면 상태를 복구할 때 보상 함수를 호출하지 않는다. 날짜와 진행 상한을 검증한다. 동시 기기의 재화 지급에 대한 원자적 거래 처리는 미완료다.
- node --test tests/{student-recovery,student-revision,accounts,profile-history,daily-progress,daily-ui,index-base-daily-progress,earned-wardrobe,achievement-state}.test.* 72건 통과. git diff --check 통과. 모의 계정 및 저장소에서 삭제 병합, 계정 교체와 수령 표시 복원을 확인했다. 실제 브라우저·운영 서버·전체 CI 미검증. 다음 작업은 동시 지급 및 세부 누적 통계 검증이다. 미병합·미배포.
