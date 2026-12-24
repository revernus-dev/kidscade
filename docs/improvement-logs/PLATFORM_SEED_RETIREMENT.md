# 로비 씨앗 퇴역 · 2026-12-16

공통 플랫폼 PLATFORM_SEED_RETIREMENT. 기존 전용 로그 없음(404). seasons, game-result-ui 및 PLATFORM_AVATAR_REWARDS 참고.
기준 main 68615555, codex/retire-lobby-seeds-1216 [PR #857](https://github.com/revernus-dev/kidscade/pull/857). 부분 검증, 미병합·미배포.

- 요청: 기존 씨앗 결과·지급·구매 중단 및 출석 SP 전환.
- 1차: 종료·미션·최고 등급의 이중 지급과 활동 기록 잔여 문구 확인. 새싹력 유지, 기존 보유품 장착 유지. 출석은 시즌 상점 활성 학생에게 하루 3 SP로 설정. 랭크에는 미반영. 로컬 검증 복사본에서 모듈 두 개 누락으로 36/39, 의존 파일 보충 후 45/45.
- 2차: 로컬 출석과 서버 지급 알림 중복 가능성을 발견해 같은 날짜 알림을 교체. 출처·계정 검증 테스트 추가. Node 24.24.0 별도 작업 폴더에서 node --test tests/*.cjs tests/*.mjs (activity-feed, daily-ui, game-launcher, index-base-seed-wallet, shop-ui, season-shop, sprout-power) 47/47 통과. 인라인 JS 파싱 및 node --check (sprout-power.js, account-profile-gate.js, app/platform/skill-profile.js) 통과.
- 브라우저 플레이, 전체 CI, 원격 D1 확인 안 함. 기존 잔액·지갑 호환 코드 및 월드 내 별도 경제 유지. 운영 데이터 변경 없음.
- 다음: 승인 후 0026 적용, 시즌 상점 활성 환경에서 로그인·기기 전환·출석 및 게임 종료 화면 확인. 기존 테이블만 있으면 조회는 유지되고 출석 SP는 지급되지 않음.

변경 파일
- game-launcher.js
- daily-ui.js
- activity-feed.js
- index_base.html
- shop-ui.js
- account-profile-gate.js
- sprout-power.js
- migrations/0026_season_attendance.sql
- worker/season-shop.mjs
- worker/game-records.mjs
- app/platform/skill-profile.js
- tests/game-launcher.test.cjs
- tests/daily-ui.test.cjs
- tests/shop-ui.test.cjs
- tests/sprout-power.test.mjs
- tests/activity-feed.test.cjs
- tests/season-shop.test.mjs
- docs/improvement-logs/INDEX.md

## 2026-12-16 추가 요청 · 기존 보유품과 기록까지 퇴역

사용자가 씨앗 상품과 이전 기록 삭제를 요청해 위 보유품 유지 결정을 변경했다. 같은 [PR #857](https://github.com/revernus-dev/kidscade/pull/857), main 68615555, 미병합·미배포. 기존 SP 구매, V4, 게임 내부 경제는 정리 대상에서 제외한다.

- 로비 구 상점·지갑·폴링·상품 목록·스킨·랭킹 모듈 삭제. 학생 및 교사 동기화와 CSV, 복구 충돌 처리에서 제외. 저장 키는 정리용으로만 식별. 씨앗 보상 단독 활동은 삭제하고 혼합 기록은 게임명·시간·새싹력 유지.
- 0027은 유효한 계정 JSON에 한해 최상위 지갑, 상품 보유 및 착용, 구 출석 외 일일 상품 수령 플래그를 제거하고 변경된 행의 revision만 올린다. student_seed_weekly 삭제. 유효하지 않은 JSON은 보존. 0003은 기존 배포 이력으로 유지.
- 1차 검증: 검증 폴더의 Worker 모듈과 자산 누락으로 138/142, 의존 파일 보충 후 142/142. 월드 펫 GLB 존재 확인에는 기존 로컬 체크아웃 사용.
- 2차 검증: 삭제된 알림으로 인한 읽음 위치 유실 방지, 옛 CSS 제거, CI 목록에서 사라진 파일 참조 수정. 저장 키 검사에서 정리 대상 이름을 인식하도록 분리. Node 24에서 node --test --test-reporter=tap tests/*.cjs tests/*.mjs 143/143 통과(선별 파일). 임시 SQLite 0027 재실행, 계정 복구·기기 충돌, CSV 관련 코드, V4, 새싹력, 시즌 상점 회귀 검증. 검증 폴더에서 node scripts/storage-audit.cjs --strict 미분류 0개. 로비 인라인 파싱 및 주요 JS 구문 검사 통과.
- 실사용 계정, 브라우저 플레이, 전체 CI 및 원격 D1 미검증. 다음 작업은 운영 백업 및 별도 승인 후 0026·0027 적용, 배포 후 기존 로그인 기기와 교사 CSV 확인. 배포 전 D1 이력 검사가 두 마이그레이션을 요구한다.
- 추가 변경: index_base.html, main-bootstrap.js, daily-ui.js, kidscade-storage.js, account-client.js, worker/accounts.mjs, worker/teacher-admin.mjs, worker/teacher-auth.mjs, teacher-accounts.js, activity-feed.js, migrations/0027_retire_lobby_seeds.sql, tests/student-recovery.test.cjs, tests/student-revision.test.mjs, tests/teacher-management.test.mjs, tests/accounts.test.mjs, tests/chibi-account.test.mjs, tests/class-invites.test.mjs, tests/auto-update.test.cjs, tests/daily-ui.test.cjs, tests/storage.test.cjs, tests/avatar-economy.test.cjs, tests/index-base-daily-progress.test.cjs, tests/retired-seed-world.test.cjs, tests/retired-pet-shop.test.cjs, tests/world-v3-survival-pets.test.cjs, .github/workflows/architecture-tests.yml, daily-progress.js, tests/daily-progress.test.cjs, tests/retire-lobby-seeds.test.mjs, main-shell.css, tests/activity-feed.test.cjs, scripts/run-ci-tests.cjs, ui-visual-polish.js
- 삭제: seed-wallet.js, seed-balance-sync.js, shop-state.js, shop-ui.js, worker/seed-rankings.mjs, scripts/extract-seed-wallet.cjs, scripts/extract-shop-state.cjs, tests/seed-wallet.test.cjs, tests/shop-ui.test.cjs, tests/shop-state.test.cjs, tests/index-base-shop-state.test.cjs, tests/index-base-seed-wallet.test.cjs, tests/seed-rankings.test.mjs, scripts/extract-daily-progress.cjs
