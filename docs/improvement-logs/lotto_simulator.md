# 로또 시뮬레이터 — 개선 이력

- 게임 ID lotto_simulator, 기준 main f5f8e211, 작업 브랜치 codex/lotto-simulator
- 2026-12-21 부분 검증. 다음 시작점은 빌드된 로비에서 검색 및 복귀 확인.

## 현재 남은 문제

실기기와 전체 빌드, CI 미검증. PR, 병합, 배포 없음.

## 작업 기록

### 2026-12-21 — 수학 확률 실험 추가

클라시트 도구를 키즈케이드에서도 사용하고 싶다는 요청. 기존 data/games.json에 해당 항목 없음.
1차에 games/lotto-simulator/index.html로 번호 선택, 반복 추첨과 통계를 이식하고 SDK와 연결.
assets/gate-image/lotto_simulator.svg와 목록을 추가하고 tests/achievement-system.test.cjs에 업적 제외를 명시.
node --test tests/achievement-system.test.cjs 20개와 node --test tests/catalog*.test.cjs 10개 통과.
node scripts/platform-health-report.cjs --strict 종료값 0, 정리 경고 있음.
Edge 자동화로 로컬 HTML 360px에서 가로 넘침 없이 단일 및 1만 회 추첨 후 10,001회, 초기화 후 0회 확인.
확인 범위에서 회귀 없음. 학생 기록 및 결제 설정 변경 없음.

### 2026-12-21 — 배포 검사 수정
PR #875 병합 후 배포 검사 50714449771에서 복귀 링크 및 랭크 목록 검사 실패로 게시 생략. codex/lotto-navigation에서 SDK exit 호출 및 docs/skill-rank-catalog.md 제외 항목 추가. tests/game-exit-navigation.test.cjs와 tests/game-records.test.mjs 중 두 실패 항목을 재검사. 로컬 전체 기록 검사는 dist 미생성으로 미완료. 다음 확인은 배포 CI와 실서비스.

### 2026-12-21 — 번호와 기록 분리
#876 배포 성공 후 3472755e 기준 codex/lotto-clear에서 games/lotto-simulator/index.html 수정. 사용자가 번호 지우기와 기록 초기화의 독립 동작을 요청함. 기존 번호 변경 시 전체 통계가 사라짐. Edge Playwright 360px에서 100회 후 지우기, 수동·자동 변경 시 결과 유지, 101회 누적, 초기화 후 선택 보존과 가로폭 검사 통과. 다음 확인은 PR 병합 후 배포 및 실서비스.
