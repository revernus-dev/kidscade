# 전체 새싹력 랭킹

공통 홈 기능으로 개별 게임 ID 변경 없음. codex/global-sprout-ranking 브랜치.
기존 개인 계정은 반별 집계로 혼자 표시됨. 1차 변경에서 worker/sprout-power.mjs의 주간·누적 순위를 활성 계정 전체로 집계하고 익명 처리함. sprout-power.js 제목과 인원 안내 변경. 게임별 시즌 경쟁 및 교사용 학급 관리 화면 유지.
node --check sprout-power.js 및 git diff --check 통과. node --test tests/sprout-power.test.mjs tests/season-shop.test.mjs 23개 통과. SQLite 모의 계정으로 비공개 학급 포함, 비활성 제외, 10위 밖 본인 순위 확인.
브라우저 실사용과 운영 규모 성능 미검증. 다음 단계는 미리보기에서 개인 계정과 학급 계정으로 순위 확인. PR 생성 전 기록, 병합 및 배포 안 함.
