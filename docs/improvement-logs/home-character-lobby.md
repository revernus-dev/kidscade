# 공통 홈 UI: 캐릭터 로비
- 날짜: 2026-12-15
- 요청: 추천 배너 약 2/3, 우측 로그인 및 닉네임/아바타 꾸미기, 사이드바 중복 정리.
- 대상: 공통 홈 (게임 ID 변경 없음), 기준 main 1607c5a86ddd6ac6563a003fbb696b7e9f0fa696.
- 1차: home-v2.js에서 추천/게임 목록 갱신 영역과 프로필 영역 분리. ui-information-architecture.js에서 기존 identity/preview/gate DOM을 이동하고 검색·전체형 홈·모바일 프로필 탭에서 복원. CSS로 2:1 반응형 및 캐릭터 크기 조정. 기존 계정/아바타 렌더링 및 교사·학급 기능을 유지하도록 설계.
- 검토: ID·이벤트 리스너 중복 및 시간별 홍보 갱신에 따른 노드 재생성 방지. 새 전역 subtree 관찰은 추가하지 않고 기존 관찰과 body 상태 필터를 사용.
- 검증: 변경된 JS 3개 구문 파싱 성공. 추가된 DOM 이동/복귀 및 이벤트 중복 방지 테스트를 JavaScript 도구 내 가상 DOM과 Node 모듈 모의 구현으로 실행해 통과. 실제 Node 전체 테스트는 미실행. 최초 커밋의 node-tests 및 kkwaekkori-browser-audit CI 실행 중으로 확인. 실제 로그인·태블릿 화면은 미검증.
- 다음: 게스트/개인/학급/교사 로그인 상태, 추천 갱신, 검색, 모바일 메뉴 및 다크 모드 실기기 확인.
- 브랜치: ui/home-character-lobby-20261215
- PR: https://github.com/revernus-dev/kidscade/pull/831
- 병합 및 배포하지 않음. 학생 데이터·계정 API·Cloudflare·비밀정보 변경 없음.


## 3차 — 홈 사이드바 제거 및 미리보기 폭 회귀 수정
- 기준 main d45ac2855d673e49bfe8d9aec0e252de0352ffaf. 사용자 캡처: 왼쪽에 등급/씨앗/업적/방문 통계/랭킹이 남아 있고 우측 캐릭터 영역은 세로선만 보임.
- 원인 후보를 CSS에서 구체적으로 확인: .avatar-plaza-card의 기존 align-items:center가 column flex로 바뀐 뒤 폭 없는 absolute 자식의 preview를 가로로 축소시킴. width:100%, align-items/self:stretch, min-width:0 명시. 아틀라스 초기화 전에도 버튼/빈 상태 제공. 실제 브라우저에서 캡처 재현은 아직 미실행.
- 추천 홈 좌측 컬럼 제거(검색·전체 목록·모바일 프로필 모드에서는 기존 화면 복원), 원본 등급/씨앗·업적·랭킹 노드는 우측 카드, 통계·저작권은 하단으로 이동. 서버 통계 재배치도 홈 하단을 우선하여 충돌 방지.
- 미병합 PR #832의 계정 메뉴와 CSS 계절 무대 디자인을 최신 main에 반영. #832는 중복되므로 별도 병합하지 않는 것을 권장.
- 변경: home-v2.css, ui-information-architecture.js, avatar-integration.js, server-stats.js, tests/home-v2.test.cjs. 데이터/인증/DB/배포 변경 없음.
- 브랜치 fix/home-character-sidebar-20261215. 병합/배포 미실행.

- 검증: 변경 JS 4개와 후속 테스트 구문 파싱 성공. 도킹·복원, 사이드바 노드 이동·복원, 계정 메뉴 및 계절 경계 테스트를 JS 도구에서 Node 모듈 모의 구현/가상 DOM으로 실행하여 3/3 통과. 로컬 Chromium 축소 재현 fixture 실행을 두 번 시도했지만 타임아웃으로 결과 없음. CI의 실제 CSS 브라우저 테스트(1280/800/390px) 추가, 실행 결과 미확인. 실제 로그인 화면 미확인.
- PR: https://github.com/revernus-dev/kidscade/pull/837. 다음: CI 폭 테스트 결과 및 배포 후 로그인 상태의 캐릭터/버튼 실물 확인.


## 4차 — 배포 차단 해소 (2026-12-16)
- 요청: 새로고침해도 기존 사이드바와 빈 캐릭터가 보이는 문제 해결. 기준 main bef83eea6ea753fb8578db3d5f7a55322d2e807d (#837 병합 상태).
- 원인: 배포 run 49569000008의 quality-gate에서 tests/world-v3-hud.test.cjs가 이전 꾸미기 버튼 문구를 요구하여 3024/3025 통과, 1 실패. 별도 65/65 통과. 배포 단계 skipped. 앞선 두 배포는 superseded deployment 검사에서 중단. 마지막 성공 배포는 2026-12-15 23:01 KST.
- 기존 CI 로그에서 홈 사이드바 이동/복원, 계정 메뉴/계절, 실제 CSS portrait layout 테스트(1280/800/390px) 통과 확인. 로그인 상태의 실제 운영 화면은 미검증.
- 수정: tests/world-v3-hud.test.cjs의 기존 문구 assertion을 현재 짧은 문구와 중복 DOM 변경 방지 조건에 맞추고 aria-label 검사 추가. 기존 위치·z-index·퇴역 월드 검사는 유지. 런타임/배포 설정/학생 데이터 변경 없음.
- 검증: 수정된 대상 테스트 본문을 GitHub에서 읽은 실제 avatar-integration.js와 index_base.html에 대해 JS isolate에서 실행, assertion 7/7 통과. 로컬 git ls-remote는 DNS 실패, 전체 Node suite 미실행. 안전 검사 비활성화하지 않음.
- 브랜치: fix/home-deploy-avatar-label-20261216. PR: https://github.com/revernus-dev/kidscade/pull/841. 병합/배포 미실행. 다음: PR CI 확인 후 승인된 병합, 최신 SHA 배포 성공 및 실계정 캐릭터·좌측 영역 확인.


## 5차 — 검색 화면 및 새싹력 (2026-12-16)
- 요청: 운영 새싹력 랭킹 적용 확인, 검색 시 구형 화면과 홈 복귀 불편 해결. 기준 main `686155554ca398defea20f309e421614d9c6f60d`.
- 원인: 검색/목록 상태에서 추천 홈 사이드바 원복; 검색 지우기는 필터만 갱신하고 input 미발행; 모바일 게임 탭은 검색 모드를 해제하지 않음. 비로그인 홈의 랭킹 바로가기가 숨겨짐. 새싹력 API의 비동기 오류가 try/catch를 우회.
- 변경: home-v2.js/css, index_base.html, ui-information-architecture.js, account-profile-gate.js, worker/sprout-power.mjs, tests/home-v2.test.cjs, tests/sprout-power.test.mjs. 추천 홈에서 검색/목록도 전체 폭, 상단 홈 복귀 및 모바일 홈, 검색어 초기화, 게스트 랭킹 바로가기, API 오류 응답. 기존 전체형 모드, 모바일 프로필, 순위/권한/저장 규칙 보존.
- 검증: V8 구문 파싱 6개 JS/테스트 파일(ESM import/export 제거), 새 검색/정적 UI 검사 3건, Worker 누락 테이블 503 모의 검사 1건 통과. 첫 Worker 하니스 URL 전역 미지원으로 실패, URL 대역 후 성공. 새 Node 테스트 파일에 동일 503 회귀 추가(구문 검사만, 실제 Node 미실행). 최신 Chromium/실계정/D1 미검증.
- 운영: 브라우저 연결 오류 및 공개 주소 열기 실패. main 배포 run 49672896653 quality-gate 성공, deploy 진행 중 확인. 새싹력 서버 주간/누적 학급 TOP10+본인 순위 연결 확인; 실제 학생 랭킹 값, DB 마이그레이션, 로그인 접근은 미확인. 게임별 시즌 랭킹 및 SP와 별도.
- 브랜치 `fix/search-home-sprout-entry-20261216`, PR https://github.com/revernus-dev/kidscade/pull/855. 병합/배포/원격 D1/학생 데이터·비밀정보 접근 없음.
- 다음: PR CI 및 실제 운영 배포 확인, 게스트/개인/학급/교사 로그인 상태와 검색→홈 복귀, 다크모드 및 390/800/1280px 검증; 학급 순위와 실제 주간 적립, 누적·동점·공개 설정 검수.
