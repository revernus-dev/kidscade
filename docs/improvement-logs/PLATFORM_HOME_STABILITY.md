# 플랫폼 안정화 — 추천 홈 초기화

- 기준 main: 55c6f01caa6f8d1ab0e31e8223d5b7945ce51f69
- 적용 범위: 추천 홈/전체 홈 공통. 개별 게임 ID 없음.
- 2026-12-12, 부분 검증. 브랜치: fix/platform-home-initialization-20261212
- 요청: 3초 초기화 제한, 느린 네트워크, 중복 실행, 부가 기능 오류 격리.
- 확인: 기존 mount는 DOMContentLoaded 전부터 시간을 계산하고 3초에 모든 지연을 실패 처리하며, 중복 호출이 여러 초기화 예약을 만들 수 있음.
- 회차 1: DOM 준비 후 시간 계산, 3초는 명시 CSS 실패에만 적용하고 일반 지연은 최대 12초에서 기존 구조 검증을 거친 안전 복구. 중복 mount/script 실행 방지. 마운트 완료 전에 예약 렌더가 활성화하지 않도록 제한하며 대시보드 render 오류가 layout 이벤트를 막지 않도록 경고 처리.
- 검증: 실제 Node CLI tests/home-v2.test.cjs tests/lobby-recovery.test.cjs 30 pass/0 fail. 기존 정적 검사와 새 timeout/DOM 준비 중 중복 호출 VM 테스트. 실제 네트워크 지연, CSS 장애, 갤럭시탭/모바일/PC 및 저장 데이터 검증은 미실행.
- 변경: home-v2.js, tests/home-v2.test.cjs, 로그 및 INDEX. 기존 테스트 삭제·완화 및 데이터/URL 변경 없음.
- 다음 시작점: 실브라우저 지연/실패 주입과 홈 반복 전환, 배포 전 전체 빌드 및 회귀 CI 확인; CSS 오류 이후 수동 복구 UX 추가 검토.
- main 병합/실제 배포/원격 D1/비밀 정보/유료 서비스 없음.

- PR: https://github.com/binyoun-cberi/kidscade/pull/788 (draft/open, 병합·배포 미실시)

## 적용 준비 재검증 (2026-12-12)
- PR #788 기존 HEAD의 GitHub Actions run 48898777176 전체 success (기존 종합 회귀/빌드와 Chrome 감사 포함).
- main이 이순신 PR #785 적용 후 574f19944c89535f2fe4705553598b47b97541cb로 전진함. 충돌하는 INDEX에 양쪽 로그를 모두 보존하고 UI 코드/테스트는 그대로 유지. 로컬에서 최신 이순신 변경과 세 안정화 변경을 함께 적용한 관련 Node 테스트 66/66 통과. 새 merge HEAD CI 및 실제 배포 확인 전 병합하지 않음.
