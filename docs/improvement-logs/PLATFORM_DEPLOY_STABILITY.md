# 플랫폼 안정화 — 배포 순서

- 기준 main: 55c6f01caa6f8d1ab0e31e8223d5b7945ce51f69
- 범위: 전체 사이트, Cloudflare Workers/정적 자산 배포. 개별 게임 ID 없음.
- 2026-12-12, 부분 검증. 브랜치: fix/platform-deploy-freshness-20261212
- 요청: 오래된 커밋의 지연 배포 방지, 기존 배포 경로와 DB 승인 정책 유지.
- 원인: 기존 quality-gate와 publish는 별도 concurrency 그룹이며 publish는 직렬화만 수행; 실행 순서가 SHA 순서임을 확인하지 않음.
- 회차 1 비평: 최종 트리 비교만 하면 변경 후 되돌린 커밋을 놓치므로 구현 전 수정. 회차 2: 배포 직전 main ancestry 및 배포 경로 변경 이력 검사, 오래된 작업과 main 외 수동 실행 차단. 깊이 20에서 ancestry 확인 실패 시 안전하게 중단; 필요하면 main 최신 수동 배포를 별도 승인받아 실행.
- 변경: .github/workflows/deploy-cloudflare.yml, tests/deploy-freshness.test.cjs, scripts/run-ci-tests.cjs, 이 로그, INDEX. 기존 migrations 승인 제약 및 Wrangler 흐름 보존.
- 실제 검증: Node CLI tests/deploy-freshness.test.cjs tests/return-nudge.test.cjs 24 pass/0 fail. 로컬 Git fixture에서 최신/문서만 변경 허용, 오래된 변경/변경 후 복귀/main 외 차단 확인. 실제 Cloudflare, 원격 D1, 비밀값 실행/접근 없음.
- 다음 시작점: PR CI 및 workflow 권한 확인. 실제 경쟁 배포 실험은 승인 후 별도 환경에서 검증. 추천 홈 복구/게임 전환 테스트 별도 PR.

- PR: https://github.com/binyoun-cberi/kidscade/pull/787 (draft/open, 병합·배포 미실시)
