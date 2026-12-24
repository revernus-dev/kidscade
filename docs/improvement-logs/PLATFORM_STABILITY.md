# 플랫폼 안정화 — 자동 업데이트

- 기준 main: 55c6f01caa6f8d1ab0e31e8223d5b7945ce51f69
- 범위: 공통 로비, 모든 게임 진입 전후 자동 업데이트 (개별 게임 ID 없음).
- 2026-12-12: 부분 검증. 기존 platform.md 없음; PLATFORM_RETURN_NUDGE.md와 기존 규칙 확인.
- 요청: 롤백/반복 새로고침/기능 충돌 방지, 기존 기능과 데이터 유지.
- 브랜치: fix/platform-auto-update-races-20261212
- 회차 1: 기존 예약의 대상 변경/취소 누락, 중복 초기화 및 동일 URL 재시도 확인. auto-update.js에서 예약과 안내를 정리하고 동일 대상 재시도 방지, 중복 초기화 가드 추가. 새 테스트와 CI 등록. 기존 코드는 신규 6개 테스트 중 1 pass/5 fail; 수정 후 기존 포함 11 pass/0 fail (실제 Node 24 CLI, 가상 DOM/타이머).
- 비평: kc_update URL에 남은 동일 대상은 수동 새로고침이나 새 대상에서만 재시도; SHA의 시간 순서는 클라이언트가 판단하지 않음. 실패/느린 네트워크에서 응답 없는 fetch 및 교차 버전 자산은 미해결.
- 변경: auto-update.js, tests/auto-update-race.test.cjs, scripts/run-ci-tests.cjs, 이 로그 및 INDEX. 기존 테스트 삭제/완화 없음.
- 실제 브라우저/갤럭시탭, 전체 회귀와 빌드, 학생 데이터 보존 검증 별도 필요. 배포 및 원격 D1, 비밀정보, 유료 서비스, main 병합 없음.
- 다음 시작점: PR CI 확인 후 배포 신선도 검사, 추천 홈 3초 초기화 및 오류 격리 별도 PR. 전체 게임 등록 경로, 30회 실행/종료 및 홈 전환, 스크립트/CSS 실패·느린 네트워크 테스트 필요.

- PR: https://github.com/binyoun-cberi/kidscade/pull/786 (draft/open, 병합·배포 미실시)

## 통합 검증 및 구조 점검 (세 PR의 코드 로컬 합본, main 미변경)

- 전체 체크아웃 15,479 tracked files. 활성 카탈로그 172개, root HTML 113, root runtime JS 69, legacy root catalog paths 24, Game SDK 68/172. 정적 후보: root JS 내 new MutationObserver 28곳/21파일, setInterval 18곳/18파일, addEventListener 344곳/51파일. 호출 장소 개수일 뿐 실제 누수나 동시 실행 수는 아님. ui-visual-polish, ui-topbar-compact, ui-clarity-overhaul, ui-information-architecture의 중복 DOM 소유 여부를 후속 프로파일로 검증.
- app/README의 shell/platform/features 경계 사용 원칙과 worker/main.mjs의 계정/교사/경제, 실시간 방 라우팅, worker/index.mjs 통계 경로 확인. Wrangler의 DO/정적 assets 및 기존 D1 경로 유지; 원격 접근 없음.
- npm ci 성공, npm run health:strict 성공, npm run build 성공. build 로그 활성 172개 진입 확인 및 dist 카탈로그 172개 실파일 검사 missing 0. npm run architecture:ratchet 성공(기존 기준 그대로), node scripts/storage-audit.cjs --strict 및 node scripts/deployment-audit.cjs --strict 성공. 대상 6개 테스트 파일 동시 실행 65/65 성공.
- npm run test:ci 병렬 그룹 2923개 중 2921 pass/2 fail (dice browser 및 squid versus browser; Chromium 실행 파일 부재). isolated 그룹 65개 중 64 pass/1 fail (corn browser debugging port missing). 전체 2,988개 중 2,985 pass/3 fail, CI exit 1. 나머지 storage/deployment/architecture 3그룹 PASS. 실제 Chrome 홈 smoke는 실행 바이너리 부재로 실패. PC/모바일/갤럭시탭 화면, 신규/기존 계정, 30회 게임/홈 반복, 느린 네트워크/서버 장애, 메모리 측정은 미검증. 데이터 보존은 저장소 audit 성공과 변경 범위로만 판단, 실제 계정 migration/복구 시험 아님.
- 독립 PR: #786 자동 업데이트, #787 배포 순서, #788 추천 홈. CI 확인 시점 각 architecture checks in_progress. 최초 guard 적용 전 이미 시작된 기존 workflow는 소급 보호되지 않음. 승인 없이 main 병합·배포·원격 D1 작업 없음.

- 최종 main 재조회: 기존 기준 SHA 그대로. 세 PR 독립 브랜치, main 무변경.
