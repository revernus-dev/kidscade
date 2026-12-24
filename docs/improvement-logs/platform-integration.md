# 2026-12-15 · 계정 및 시즌 통합 검증

[PR #822](https://github.com/binyoun-cberi/kidscade/pull/822) · 기존 동일 로그 없음. #821 위의 검증 전용 초안이며 원본 변경을 다시 병합하지 않는다. Git fetch는 TLS 인증서 오류로 실패했다. GitHub PR 메타데이터의 main 기준 d757a5d와 로컬 main이 일치했다.

## 검토 대상

- [#810](https://github.com/binyoun-cberi/kidscade/pull/810) fix/student-revision-guard · ca61c3a7b
- [#811](https://github.com/binyoun-cberi/kidscade/pull/811) docs/cloud-save-audit · cb3a1c698
- [#812](https://github.com/binyoun-cberi/kidscade/pull/812) feat/student-goal-history · a6f4dbf9f
- [#813](https://github.com/binyoun-cberi/kidscade/pull/813) feat/bounded-cloud-save · 98c4ddc07
- [#814](https://github.com/binyoun-cberi/kidscade/pull/814) feat/class-invite-self-signup · 2f2ffb5d0
- [#815](https://github.com/binyoun-cberi/kidscade/pull/815) feat/google-student-login · 1c874ee77
- [#816](https://github.com/binyoun-cberi/kidscade/pull/816) feat/skill-ranks · ca4deedbe
- [#817](https://github.com/binyoun-cberi/kidscade/pull/817) feat/rank-four · 51de3a794
- [#818](https://github.com/binyoun-cberi/kidscade/pull/818) feat/overall-skills · 90d02cc57
- [#819](https://github.com/binyoun-cberi/kidscade/pull/819) feat/season-skills · 1f8bd4bfe
- [#820](https://github.com/binyoun-cberi/kidscade/pull/820) feat/season-shop · 44f171a4f
- [#821](https://github.com/binyoun-cberi/kidscade/pull/821) feat/season-v4 · 0fec22ebc

로컬에서 각 단계의 변경을 합친 뒤 #821 기준의 추가 변경을 커밋했다. 개별 PR 병합 이력을 만들지 않았다. 검증 브랜치의 업로드 트리 SHA를 로컬과 비교했다.

## 결과

1. 전체 마이그레이션 25개 파일을 순서대로 로컬 SQLite에 적용했다. 기존에 번호 0013이 두 개라 전체 파일명으로 정렬했다. 운영 DB의 적용 내역은 미확인이다. 0017까지의 스키마에서 시즌 테이블이 없어도 교실전쟁 개인 최고 기록을 보존하고 공개 순위는 숨긴다. 다른 SQL 실패는 재시도하지 않는다. 신규 기능은 해당 스키마가 필요하다.
2. Worker 통합 검사에서 딱! 타임 동시 성공 요청 8개를 1회만 반영했다. 계정 불일치, 게임 저장 버전 충돌, 게스트 누적 분리, 시즌 SP의 누적 게임 제외를 검토했다. 133건 통과 후 로그아웃 실패를 무시하던 경로를 수정했다. 응답 누락·500·성공 본문 누락 및 중복 탭을 VM으로 확인했다.
3. 최종 Node 20개 파일 134건 통과. npm run build, npm run health:strict, deployment-audit.cjs --strict, storage-audit.cjs --strict, architecture-ratchet.cjs 통과. 별도 avatar-v4 및 seed-fc-manager 17건 중 12건 통과. Chrome 실행 파일 부재 1건과 기존 풋살 분류·효과음·리플레이 인원·저장 버전 불일치 4건 실패. 전체 원격 CI와 실제 브라우저 플레이를 대신하지 않는다.

## 운영 전 남은 확인

- 실제 Google·학교 계정 정책과 공용 기기 세션, 학급 이동·삭제, 동의 절차 확인. 오프라인 로그아웃은 서버 확인 전까지 끝나지 않는다.
- 경량 게임 저장은 타코야키와 냠냠 우주 여행 2개로 제한한다. 전체 월드 이전, 전 게임 랭크, 자동 입력 판별은 지원하지 않는다.
- 0018~0024 스키마와 각 기능 플래그, 테스트 환경 검증 및 실제 부하 측정 필요. GitHub Actions 배포와 원격 마이그레이션은 별도 절차다. 이번 작업에서 병합·배포·원격 데이터 변경을 하지 않았다.

## 2026-12-15 · feature/google-account · #822 후속

- 기준 750e3c79. 공용 기기에서 두 탭이 Google 인증을 시작하면 쿠키가 교체된다. app/platform/google-student.js와 worker/google-students.mjs에서 연결·가입 양식과 시작 nonce를 대조한다. tests/class-invites.test.mjs에서 오래된 양식과 누락된 값이 다른 탭의 인증을 소비하지 않는지 검사했다.
- scripts/build-cloudflare.cjs의 로비 팝업 헤더, wrangler.jsonc의 keep_vars 추가. 배포 전 대상 계정의 기존 변수와 기능 플래그를 확인해야 한다. scripts/build-student-goals.cjs와 scripts/compose-lobby-build.cjs에서 Windows 줄바꿈으로 실패한 검사와 로비 조립을 수정했다.
- 빌드 전 산출물 검사 2건 실패 후 빌드 산출물로 재검사했다. npm run build 최종 성공, 174개 게임. node --test tests/accounts.test.mjs tests/class-invites.test.mjs tests/cloud-saves.test.mjs tests/student-revision.test.mjs tests/student-recovery.test.cjs tests/platform-integration.test.mjs tests/game-records.test.mjs tests/season-shop.test.mjs tests/profile-history.test.cjs tests/chibi-account.test.mjs 87건 통과. health:strict 및 deployment-audit.cjs --strict 차단 오류 없음.
- 실제 계정 로그인과 학교 정책, 운영 D1, 전체 CI 미검증. 병합·배포·원격 마이그레이션 미실시. 다음 단계는 승인된 대상 호스트와 웹 클라이언트 확인 후 테스트 환경에서 로그인 검증.

### [PR #823](https://github.com/binyoun-cberi/kidscade/pull/823) · 이전 준비

웹 클라이언트의 공개 ID와 새 원본을 wrangler.jsonc에 연결했다. 모의 환경에서 새 원본만 활성화되고 이전 주소와 preview는 비활성임을 확인했다. 위 87건 재통과. 배포와 농장 확인 워크플로의 검사 주소는 저장소 변수 KIDSCADE_TARGET이 revernus일 때 전환한다. 이 변수는 배포 계정 선택과 별개다.

전환 전 대상 D1 바인딩과 데이터 이관, 기존 암호화 설정의 연속성, Durable Objects의 진행 중인 방 처리, Actions 연결과 중복 빌드 여부를 점검한다. 주소가 바뀌면 기존 브라우저의 로컬 저장과 쿠키가 자동 이전되지 않는다. 기존 주소에서 동기화를 마친 뒤 새 주소에서 다시 로그인하는 검증이 필요하다. 실제 이전과 배포는 승인 대기 중이다.

### 이전 대상 D1 준비

revernus의 빈 kidscade-stats 생성 후 테이블 0개 확인. 배포 작업에서 KIDSCADE_TARGET=revernus일 때만 임시 체크아웃의 DB 식별자를 변경한다. 대상 계정용 Actions 인증 설정이 별도로 필요하다. 기존 DB 가져오기 전에 빈 DB에 마이그레이션을 먼저 적용하지 않는다. 원본 백업, 데이터 이관, 소유권 이전과 실제 배포 대기 중.

### #823 · 신규 서비스로 전환

기존 계정 이관 계획을 취소했다. 새 D1에 빈 상태로 25개 마이그레이션을 적용하고 미적용 0개, 외래 키 오류 0건, 학생·교사·학급·Google 연결·게임 저장·기록·시즌 최고 기록 0건을 확인했다. 기존 서비스 보호를 위해 Wrangler와 배포 검사는 revernus로 고정하고 Actions에서는 REVERNUS_CLOUDFLARE_API_TOKEN 및 REVERNUS_CLOUDFLARE_ACCOUNT_ID를 사용한다. 이전 KIDSCADE_TARGET 설정은 폐기했다. 새 Worker 전용 인증 설정과 실제 배포, 로그인 검증 대기 중.

## 2026-12-15 · [PR #824](https://github.com/revernus-dev/kidscade/pull/824) · 통합 출시 후보 및 사전 검사

- 요청: Google 학생 계정과 revernus 환경 출시 준비를 계속한다. main 기준 d757a5dd, #823 기준 b39d889f. GitHub 저장소 소유권 이전 및 새 계정 연동 후 작업 브랜치 fix/revernus-account-release-readiness에서 main 대상 단일 초안 PR 생성. #810~823은 원본으로 보존하고 중복 병합하지 않는다.
- 이전 #823 CI 49470292353: 일반 회귀 3014/3015, 격리 65/65, 빌드 및 저장·배포 경로·구조 검사 통과. 배구 종료 함수의 줄바꿈을 잘못 추출한 tests/achievement-system.test.cjs의 SyntaxError를 실제 소스로 재현했다. d02c634b에서 추출 범위를 수정하고 V8 모의 경기 종료 검사의 기존 assertion 8개 통과. 게임 로직 변경 없음.
- 자동 배포 opt-in(KIDSCADE_REVERNUS_AUTO_DEPLOY=1), 수동 배포 및 D1 별도 승인, 농장 라이브 검사 제한 추가. scripts/live-account-readiness-smoke.mjs에서 실제 승인 배포 후 익명 계정 API, Google 공개 ID·challenge·원본 제한 검사. V8 모의 승인 조건 5개 및 smoke 10개 assertion 통과. 실제 OAuth/사용자 데이터 검증 아님.
- #824 c3cd3360에서 GitHub Actions의 Chibi 계정 의상, 아바타 리그, 타코야키 및 다리 브라우저 검사 통과. 종합 CI 49473606220은 후속 커밋으로 취소되었으며 최종 전체 CI 통과를 주장하지 않는다.
- 다음 회차: 배포 전 scripts/check-revernus-d1.cjs로 정확한 신규 DB UUID·바인딩·서비스 원본, 접속 및 로컬 SQL 파일 전체와 원격 migration ledger의 일치 확인. SELECT 1과 SELECT name FROM d1_migrations만 실행하며 실제 학생 행을 읽지 않는다. 배포 워크플로에서 승인된 마이그레이션 이전 대상 확인, 이후 ledger 확인, 불일치 시 배포 중단. 마이그레이션 명령은 DB 바인딩을 사용하며 수동 승인 조건 유지. tests/deploy-freshness.test.cjs의 신규 V8 모의 assertion 11개 통과(중복 번호 파일명, 누락·추가·중복, 잘못된 대상, 오류 응답, 실행 순서). 이번에는 실제 원격 쿼리를 실행하지 않았다.
- 측면 브라우저 list_tabs는 originating browser context 오류로 실패. 공개 버전 manifest도 확인 도구에서 접근 불가. 신규 Worker/D1 및 사용량을 재확인하지 못했고 기존 신규 서비스 정책은 이전 로그 기준으로 보존. main·실서비스·원격 D1·학생 기록·결제·비밀값에 변경 없음. 실제 Google 로그인 및 학교 계정/기기 간 복구 미검증.

### 신규 환경 출시 체크리스트 (별도 승인 후)

1. #824 최신 head의 종합 CI 및 관련 브라우저 검사 통과 확인. 기존 연쇄 PR을 따로 병합하지 않는다. 기존 학생 데이터 이관 취소 여부를 운영 전 확인하며 원본 서비스와 DB는 그대로 보존한다.
2. revernus 대시보드에서 kidscade Worker, wrangler.jsonc의 신규 DB UUID, DB 바인딩 및 Durable Objects 3개 확인. Cloudflare 자체 Git 연동 빌드가 GitHub Actions와 중복되어 별도 배포하지 않는지 확인. 무료 요금제 유지.
3. 신규 계정에 한정한 배포 권한 설정: GitHub Actions의 REVERNUS_CLOUDFLARE_API_TOKEN 및 REVERNUS_CLOUDFLARE_ACCOUNT_ID 존재 확인. Worker의 KIDSCADE_ACCOUNT_PEPPER 및 KIDSCADE_ADMIN_KEY는 비공개 환경에서 별도로 설정한다. 비밀값을 채팅·소스·로그에 출력하지 않는다. 새 계정용 pepper는 계정 생성 전에 준비하고 임의 변경하지 않는다.
4. Google Auth Platform에서 승인된 JavaScript 원본이 https://kidscade.revernus.workers.dev 인지 확인. GIS 팝업, 테스트 상태, 성인 운영자 테스트 사용자 등록. 공개 전환 및 학교 계정 정책·학생 보호자 동의 검토는 별도 승인.
5. 자동 배포 변수는 미설정/0 유지. main 병합 승인과 신규 Worker 첫 배포 승인을 구분한다. 승인 후 main의 Deploy Kidscade to Cloudflare 수동 실행, apply_d1_migrations 기본 false 유지. preflight 실패 시 원인을 확인하고 필요할 때만 별도 마이그레이션 승인. 구 서비스에 원격 명령 실행 금지.
6. 배포된 버전 manifest 일치, 익명 계정/Google smoke, 홈 및 게임 검사를 확인한다. 실제 로그인은 별도 테스트 계정·테스트 학급으로만 수행: PIN/QR/Google 가입과 연결, 두 기기 동기화, 탭 전환/로그아웃, 오프라인 복구, 업적 중복·저장 충돌, 학급 초대와 순위 노출 확인. 실제 학생 데이터로 테스트하지 않는다.
7. 초기 테스트 통과 후 자동 배포 복구 여부 및 OAuth 공개 전환 별도 결정. 실패 시 신규 자동 배포를 끄고 기존 서비스는 유지. 사용량 실측 후 게임별 저장·랭크 확대를 결정한다.

다음 시작점: #824 최신 CI 결과와 2~4번 설정 확인. 브라우저 접근이 복구되지 않으면 운영 설정은 완료로 기록하지 않는다.

### #824 후속 · 2026-12-15
- cdb4f3ea의 CI 49474295569: 일반 3017/3018, 격리 65/65. 나머지 4개 전용 워크플로, 꾀꼬리 브라우저 및 구조·저장·배포 경로 검사 통과. tests/return-nudge.test.cjs가 이전 D1 목록 명령과 DB 이름을 문자열로 요구하여 실패했다.
- bbe2f8e5에서 기존 테스트를 현재 DB 바인딩·단일 마이그레이션 명령·별도 승인 조건 및 읽기 전용 사전 검사를 확인하도록 변경했다. 실제 소스 V8 재현에서 수정 전 실패, 수정 후 assertion 8개 통과. 승인 조건 제거 및 잘못된 DB 이름의 변형도 각각 실패 확인. 전체 CI 재검증 대기.
- 사용자가 GitHub에서 신규 배포 토큰 이름의 존재 및 신규 계정 ID 항목 추가를 보고했다. 값은 열람하지 않았으며 실제 인증 유효성은 아직 검증하지 않았다. 다음 시작점: 신규 Worker의 계정 pepper 및 관리자 키 등록 여부 확인, OAuth 테스트 사용자 확인, 최신 CI 확인. 병합·배포·원격 DB 변경 없음.

## 2026-12-15 · [PR #825](https://github.com/revernus-dev/kidscade/pull/825) · 개인 Google 가입과 학급 후연결

- 사용자 요청: 교사가 계정을 먼저 생성하지 않아도 Google 개인 계정으로 가입하고 나중에 학급 코드를 연결한다. main 기준 a9e274c9 (#824 병합). 신규 배포 49478791928은 quality-gate, 실제 D1 연결 및 migration ledger, Worker/정적 자산 배포, 버전, 익명 Google start, 이미지 검사 성공. 마지막 Chrome 로컬 CDP 연결 fetch 실패. 사용자가 실제 /api/google/verify 400 및 ui-information-architecture.js의 normalizeGrowthArea ReferenceError 반복을 보고했다. 비로그인 상태의 /me 401은 정상.
- 1차: 로비에서 삭제된 함수 호출 제거. Google 요청의 UTF-8 제한 버퍼, JWT base64url 패딩, RSA 공개 JWK 입력 정규화, 요청/서명 검증/저장 단계 실패 응답 분리. 서명·aud·iss·nonce·만료·일회성 검증 유지. 원래 verify 400의 정확한 예외 원인은 운영 로그를 확인하지 못해 확정하지 않는다.
- 2차: 별명만으로 가입하는 개인 Google 계정 선택지, 개인별 격리 내부 class 행, 새 계정에 사용 불가능한 PIN hash 및 QR 미발급. 개인 클래스 교사 자격증 발급·명단·학급경제·교실전쟁 학급 경쟁 제외. 로그인 ID를 기준으로 신규 개인 계정의 소유 식별자를 고정했다. 기존 학급 ID·PIN·QR·Google 연동은 유지한다.
- 3차: 학급 초대 코드·학생 세션·revision·정원·초대 한도를 검증해 기존 학생 ID를 같은 D1 batch에서 학급에 연결. 동시 요청에 중복 좌석 방지, 기존 상태 JSON·기록·Google 연결 유지. 학급 연결 전 저장 확인 및 관리 범위 안내. 개인 가입은 KIDSCADE_GOOGLE_PERSONAL=1일 때 활성화한다. 원격 스키마 변경 없음.
- 변경: worker/personal-accounts.mjs, accounts, google-students, class-invites, teacher-auth, teacher-admin, economy-common, game-records; account-client.js, app/platform/google-student.js, ui-information-architecture.js, wrangler.jsonc 및 회귀 테스트 3개.
- 실제 실행: V8 모의 DOM에서 수정 전 ReferenceError 재현, 수정 후 interval/resize sync 통과. 수정 중 관련 JS 14개에서 import/export를 제거한 V8 파싱 통과. 실제 SQL을 옮긴 로컬 Python SQLite 축소 스키마에서 중복 가입, 세션, revision, 초대 만료/정원, 기록 보존, FK 등 15개 assertion 통과. 로컬 git ls-remote는 DNS 오류로 실패. Node 전체 CI·실제 Google JWT·운영 D1·브라우저 UI는 미검증; 추가한 class-invites/student-recovery/main-architecture 회귀 검사 결과 확인 필요.
- 개인 계정의 학급 탈퇴/이동, 계정 탈퇴/복구·운영자 관리, 학교 계정 정책과 개인정보 및 보호자 동의 절차는 정식 공개 전 검토해야 한다. 기존 OAuth 테스트 상태 유지. 새 PR 초안, main 병합·배포·원격 DB 변경 없음. 다음: #825 최종 CI 통과 확인 후 승인된 재배포, 실제 Google 인증 오류 코드/가입/학급 연결 및 두 기기 동기화 확인. 배포 Chrome 시작 문제와 Actions 버전 경고는 별도 개선.

## 2026-12-15 · [PR #826](https://github.com/revernus-dev/kidscade/pull/826) · G-KEY Worker 호환성 수정

- #825 병합 5190f0fd 및 수동 배포 49485816647: quality-gate와 deploy 모두 성공, 이전 push의 회귀 3,088/3,088 통과. 실제 Google 인증에서 G-KEY 발생. start smoke 통과는 실제 토큰 검증 성공이 아니다.
- 원인: worker/google-students.mjs의 redirect:'error'는 현재 wrangler.jsonc 호환 날짜 2026-09-15(별도 활성화 플래그 없음)에서 요청 전 TypeError를 일으킨다. Cloudflare 공식 문서: https://developers.cloudflare.com/workers/configuration/compatibility-flags/#reject-redirects-in-fetch (기본 활성 날짜 2026-12-22). Node의 모의 fetch는 이 차이를 검출하지 못했다.
- 수정: redirect:'manual'과 기존 non-2xx 거부로 키 요청의 리다이렉트를 여전히 금지. 서명/클레임/nonce 및 데이터 저장 변경 없음. tests/class-invites.test.mjs에서 호환성 모의 및 302 실패/인증 소비·Google 계정 생성 없음 검사 추가. 배포 workflow의 checkout/setup-node v4→v5로 Node24 액션 경고 해결 시도, 프로젝트 Node22 유지. 다른 workflow의 버전은 변경하지 않았다.
- 실제 검증: 원본 및 수정 브랜치 소스로 V8 모의 verify 4개 시나리오 통과(원본 TypeError, 수정 후 성공, 302에서 key import 없음, 서명 실패 거부). 첫 검사 harness는 빈 예외 메시지를 실패로 판정하여 assertion 오류, 명시 HTTP 오류와 후속 검사로 통과. 모의 crypto/fetch이며 실서비스 OAuth 아님. 실제 CI 및 재배포 후 테스트 계정 가입·로그인 확인 필요. main 병합/배포/원격 D1 변경 없음. 작업 브랜치 fix/google-worker-redirect.

### #826 추가 검토
- 공식 compatibility flags 문서를 재확인했다. nodejs_compat가 2026-08-04부터 기본 활성화되고 fetch_redirect_error도 nodejs_compat에서 자동 활성화될 수 있다. 따라서 앞서 적은 실제 운영 G-KEY 원인 단정은 정정한다. redirect:'manual'은 안전한 호환성 개선이지만 실서비스 원인은 아직 미확정이다.
- G-KEY를 FETCH/RESPONSE/IMPORT/CRYPTO 고정 오류 코드로 나눴다. 공개키 fetch 10초 제한, 원본·서명·nonce·계정 DB 검증 유지. 예외 원문/사용자 토큰은 노출하지 않는다. 302, 네트워크, 공개키 import 실패 시 인증 소비/계정 생성이 없는 Node 테스트 추가. Node22에서 잘못된 base64 문자열 !가 빈 RSA key로 import될 수 있음을 실제 확인했고 필수 RSA 필드 누락으로 DataError를 재현하여 테스트 fixture 수정. V8 모의 verify 최종 7/7 통과(성공, 연결, 302, 응답 형식, import, crypto, 서명 불일치). 실제 Node 통합 테스트 및 Workers 인증은 CI/배포 후 검증 필요.
- setup-node@v5의 자동 package-manager cache는 두 배포 job 모두 false로 고정했다. 다른 워크플로의 기존 v4 경고는 이번 범위 밖이다. main 병합/배포/원격 데이터 변경 없음.

## 2026-12-15 · [#829](https://github.com/revernus-dev/kidscade/pull/829) 로비와 수집 기능

- 요청: 일일 미션, 게임 추천과 복귀 강제 안내 제거. 이용 시간, 인벤토리, 도감, 게임별 랭킹과 아바타 사용성 개선.
- 1차: 출석은 유지하고 로비의 추천·미션·보상 연결, 음성 및 대기 제거. 기록은 로그인한 학생별 이 기기 저장, 최근 30일 최대 1,500건, 화면 이탈 구분, 30초 체크포인트. 로컬 첫 실행은 결과 프로필 모듈 누락과 잘못된 테스트 이벤트 때문에 4건 실패. 해당 모듈과 실제 match 완료 형식으로 수정 후 37건 통과. CI에서 최상위 JS 70/69 초과 발견.
- 2차: app/platform으로 분리. 업적 9개와 기기별 칭호·프로필 테두리, 공통 게임창 초상화, 8게임 단위 도감 검색 결과와 상태 필터, 행 스크롤. Edge 1024×720, 600×960, 390×844에서 기존 로컬 아틀라스로 옷장 브라우저 검사 포함 3건 통과. UI 및 게임 랭킹 모의 검사 11건 통과.
- 학급 랭킹은 기존 서버가 공개를 지원하는 high_classroom_war_3d와 math_timing_lcd만 선택 조회. 추가 점수 쓰기 없음. 학생 500명이 각 두 종목을 하루 1회 조회하면 신규 1,000 요청/일 예시. 쿼리는 학급 기록을 읽고 정렬한 뒤 10명과 본인 반환. 실제 행 수·비용 미측정. 30초 메모리 캐시, 계정 교체 시 해제.
- 제한: 개별 게임 조작 캐릭터 교체와 V4 의상 슬롯 확장은 후속. 실계정/실기기 확인, CI와 병합 여부는 PR 참조. 원격 D1·배포 미실행.
- 3차: GitHub 회귀 검사에서 월드 테스트가 삭제한 추천 버튼을 요구하고 학생 계정 업적 허용 목록이 누락된 것을 확인. 옛 호출·스타일과 테스트 갱신, worker/student-goals.mjs 목표 9개 동기화. node scripts/build-student-goals.cjs --check 569개 통과. Edge 모의 도감 검색·칭호·실행 검사 포함 로컬 56건 통과. 게임 결과 메시지에 공통 초상화 승리 반응 연결. 최종 GitHub Actions 결과는 #829 참조.
