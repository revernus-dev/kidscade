# 키즈케이드 공통 기능 — 20분 이내 복귀 안내

- 적용 범위: 공통 로비와 로비 안의 게임 iframe (특정 게임 ID 없음)
- 2026-11-14 기준: `main`에서 시작한 별도 브랜치 `feat/student-return-nudge-20min`
- 사용자 요구: 갤럭시탭의 Chrome / 삼성 인터넷에서 다른 화면으로 나갔다가 약 20분 안에 돌아왔을 때 학생 기기에서 재미있는 문구 및 음성 재생. 서버나 교사 화면으로 전송하지 않음.
- 상태: **부분 검증** — 이번 수정의 가상 브라우저 V8 19개 테스트 통과, 갤럭시탭 실기기 미검증

## 변경 및 검토 (2026-11-14)

1. 분석: 일반 웹 페이지는 다른 탭/앱의 주소나 이름을 확인할 수 없음. `visibilitychange`와 페이지 복원을 통해 복귀 시점만 알 수 있으며 백그라운드 음성 재생은 신뢰할 수 없음.
2. 계획/비평: 타 사이트를 보았다고 단정하거나 감시 로그를 서버로 보내지 않음. 3초 미만의 짧은 이탈은 무시하고 20분 초과도 안내하지 않음. 45초 이내 중복 안내 방지. 음성 차단에 대비해 학생이 누를 수 있는 '다시 듣기' 버튼 제공.
3. 구현: `app/platform/return-nudge.js` 공통 브라우저 런타임, `main-bootstrap.js` 로비 주입, `tests/return-nudge.test.cjs` 검증, `scripts/run-ci-tests.cjs` 회귀 목록 등록. 같은 탭에서 이전 페이지로 돌아올 때 `sessionStorage`는 해당 탭 안에서만 사용하며 안내 내용을 외부로 전송하지 않음.

## 검증 실적

- 로컬 Node: `node --check /mnt/data/kc-return-nudge/return-nudge.js` — 통과 (핵심 스크립트 초안 문법 검사).
- 로컬 Node: `node --test /mnt/data/tests/return-nudge.test.cjs` — **6개 통과 / 0개 실패** (시간 범위, 중복 방지, 뒤로 가기/새로고침, 음성 API 부재, iframe).
- 기존 저장소 전체 `npm run test:ci`, `npm run build`, `npm run health:strict` — **미실행** (GitHub 연결로 변경하고 전체 저장소를 로컬 실행할 수 없는 환경).
- 2026-11-14 GitHub PR head 상태 조회: Vercel 상태 **failure**. 결과의 target URL에 `upgradeToPro=build-rate-limit`이 표시됨. 현재는 배포 빌드 제한으로 추정되며 코드 테스트 결과로 해석하지 않음.
- 실제 갤럭시탭 Chrome 및 삼성 인터넷 터치/음성 플레이 — **미실행**. 브라우저 정책에 따라 자동 음성이 나오지 않을 수 있으므로 다시 듣기 버튼 제공.
- 회귀 가설: 화면 꺼짐/앱 전환도 탭 변경과 구별되지 않고, 내부에서 같은 탭 페이지를 오간 경우 복귀 안내가 발생할 수 있음.

## 다음 시작점

1. PR CI의 실제 결과 확인 (미검증인 상태를 성공으로 표기하지 말 것).
2. 물리적 갤럭시탭 Chrome/삼성 인터넷에서 짧은 전환, 3초~20분 복귀, 20분 초과, 오디오 권한/볼륨, 전체화면 게임 확인.
3. 필요하면 교사용 설정과 게임 단독 URL 적용 범위를 별도 요청에서 확장.

- PR: https://github.com/binyoun-cberi/kidscade/pull/763 (2026-11-14 생성, CI와 실기기 검증 대기)
- `main` 병합: **하지 않음**
- Cloudflare 실제 배포 / 원격 D1 변경 / 유료 서비스 / 학생 기록 저장: **하지 않음**

## 추가 개선 (2026-11-14) — 복귀 후 직접 재생 버튼 누르기

- 사용자 피드백: '다시 듣기' 버튼은 부자연스러우므로, 복귀할 때 학생이 '▶ 게임 계속하기'를 눌러야 하며 바로 그 터치에 음성을 연결해 재생 제한을 완화하고 싶음.
- 분석: Chrome autoplay 정책상 클릭/터치는 오디오 사용을 허용하는 상호작용이다. 그러나 영구 권한을 자동 부여하는 것은 아님. 삼성 인터넷 실기기 검증 필요.
- 비평: 자동 음성 시도는 실패할 수 있고, 기존 12초 후 사라지는 토스트는 필수 재진입 UX와 충돌. 게임 내부 시뮬레이션 타이머까지 중단한다고 약속할 수 없음.
- 1회 수정: `app/platform/return-nudge.js` 토스트와 '다시 듣기/닫기' 버튼, 자동 음성/자동 닫기 제거. 화면 전체를 덮는 대화상자와 '▶ 게임 계속하기' 버튼 하나로 변경. 버튼 클릭 핸들러 **내부에서 동기적으로** 한국어 TTS를 호출하고 대화상자를 해제. 음성 지원이 없어도 진행 가능.
- 검증: `node --check /mnt/data/kc-return-nudge/return-nudge.js`, `node --check /mnt/data/kc-return-nudge/tests/return-nudge.test.cjs` **성공**.
- 검증: `node --test /mnt/data/kc-return-nudge/tests/return-nudge.test.cjs` **8개 통과/0개 실패**. 복귀 시 자동 음성 재생 금지, 클릭 시 재생과 가림막 해제, 시간 범위, 쿨다운, 중복 이벤트, 히스토리 복원, 음성 API 없음, 게임 iframe 제외.
- 파일 동일성: `git hash-object` 결과 `app/platform/return-nudge.js` = `f367e4b6948c680f5b1fd839db437d8f1da4c912`, `tests/return-nudge.test.cjs` = `d956432142d4746676538d9f40af26c0f9a52888`; GitHub 브랜치 blob SHA와 일치.
- 미검증: 갤럭시탭 Chrome/삼성 인터넷에서 실제 음성 출력·전체화면 z-index·장시간 복귀, 전체 저장소 `npm run build`, `npm run test:ci`, `npm run health:strict`.
- 한계: 가림막은 클릭·터치 입력을 막지만 개별 게임의 내부 시계나 애니메이션을 일괄 일시정지하지 않음. 음성 출력은 기기 음량/브라우저 정책을 따르며 영구적인 권한을 보장하지 않음.
- 코드 변경: `app/platform/return-nudge.js`, `tests/return-nudge.test.cjs`; 기존 `main-bootstrap.js` 연결 및 기존 CI 목록 유지.
- PR: https://github.com/binyoun-cberi/kidscade/pull/763 (기존 PR 브랜치에 추가 커밋, 병합 미실시).
- 배포 / 원격 DB / 학생 기록 / 비밀정보 / 유료 API: 수정·접근하지 않음.
- 다음 시작점: Chrome과 삼성 인터넷 실기기에서 터치에 따른 음성 출력·모달 위계·타이머가 있는 게임의 복귀 UX 점검. 필요 시 게임별 일시정지 지원 범위를 정의.


## 2026-11-14 추가 요청 — 구글 한국어 여성 음성 및 음성 엔진 실패 시 1분 대기

- 사용자 요구: 음성은 구글 여성 음성으로, 무음일 것으로 판단될 때 1분 로딩 화면을 제공.
- 핵심 제약: 일반 웹페이지는 갤럭시탭 미디어 볼륨/실제 스피커 음량을 읽을 수 없고, Web Speech voice에는 신뢰할 수 있는 성별 필드가 없음. 네트워크·유료 Google Cloud TTS API나 비밀키 없이 브라우저에 등록된 Google 한국어 여성 명칭의 목소리를 우선 탐색하고, 없으면 Google 한국어→다른 한국어 목소리로 대체. 실제 여성 음색 여부는 실기기 확인 필요.
- 무음 판정의 구현 범위: 음성 API 미지원/예외, 합성 엔진 \`onerror\`, 7초 내 \`onstart\`/\`onend\`가 없고 \`speechSynthesis.speaking\`도 거짓일 때만 **'음성 재생을 확인하지 못함'**으로 처리. 합성 엔진이 보고하는 \`speaking\`은 소리가 들렸다는 뜻이 아님. 시스템 볼륨 0/진동/스피커 무음은 감지 불가.
- 학생 흐름: 3초~20분 이내 복귀 → '▶ 게임 계속하기' 실제 터치 → 구글 한국어 음성 우선, \`SpeechSynthesisUtterance.volume=1\` (음성 최대, 시스템 볼륨 변경 안 함) → 정상 시작 또는 정상 종료 이벤트가 오면 모달 닫고 진행. 엔진 실패/시작 미확인 시 **60초 카운트다운 대기 화면** → 자동 해제, 영구 잠금 없음. 대기 중에는 일시정지가 가능한 게임만 pause 상태 유지.
- 안전성 개선: \`KidscadeGame.state().pauseable\`은 등록된 \`pause/resume\` 핸들러가 모두 있는 게임에만 true. 이미 사용자가 일시정지해 둔 게임은 건드리지 않고, 자동 일시정지한 같은 iframe 인스턴스만 재개. 풀스크린에서 접근하기 위해 fullscreen 해제를 시도하고 최상위 \`<dialog>\` 사용, \`showModal\` 오류 시 일반 div overlay로 교체. 모달에는 음성이 재생되지 않아도 같은 문장을 텍스트로 표시.
- 변경 파일: \`return-nudge.js\`, \`kidscade-game-sdk.js\`, \`tests/return-nudge.test.cjs\`. 기존 Bootstrap/CI 목록 유지.
- 검증 실제 수행: GitHub에 반영된 브랜치의 소스 및 테스트를 Github 도구로 다시 읽고, V8 함수 실행 방식의 **Node API 대체 하네스**에서 19가지 검증을 실행해 **19/19 통과**. 이 결과는 **실제 \`node --test\`, 브라우저, 삼성 인터넷 실기기 실행 결과가 아님**.
- 검증 세부: 20분 이내 복귀, 3초 최소/20분 초과/쿨다운, 뒤로가기, 최초 직접 터치, Google Korean female 명칭 우선, 음성 볼륨 1, 음성 정상 시작/종료, 음성 API 부재/합성 오류/시작 타임아웃의 60초 자동 해제, 기존 일시정지 보존, 자동 일시정지/재개, SDK 미지원 게임 건너뜀, native dialog 실패 대체, fullscreen, 중복 이벤트.
- 미실행: 실제 \`node --test\`/\`npm run test:ci\`/\`npm run build\`/\`npm run health:strict\` 및 갤럭시탭 Chrome/삼성 인터넷 음성 테스트. 공개 GitHub raw 다운로드가 도구 환경 DNS 차단으로 실패하여 로컬 Node 파일 테스트를 실행하지 못했음. PR CI는 상태 별도 확인 필요.
- 남은 위험: 음성에 성공했다는 이벤트만으로 실제 소리가 난다고 확정할 수 없음; 브라우저 별 여성 음성 목록이 다름; 게임 타이머는 SDK의 pause 핸들러가 있는 게임만 지원함; fullscreen UI 및 모바일 터치는 물리 기기 검증 필요.
- 진행 및 정책: https://github.com/binyoun-cberi/kidscade/pull/763 에 반영. **main 병합 안 함**, 실제 Cloudflare 배포·원격 D1·유료 API·키·학생 기록 변경 없음.
- 다음 시작점: 갤럭시탭 Chrome/삼성 인터넷에서 \`getVoices()\` 목록과 실제 들리는 목소리, 미디어 볼륨 0 상황, 60초 대기 종료, fullscreen 모달, 게임 카운트다운 동작 확인.


## CI architecture-ratchet failure and correction (2026-11-14)

- Actual CI: GitHub Actions workflow \`Kidscade architecture checks\`, run \`43573810966\`, job \`node-tests\`. \`Check main runtime JavaScript syntax\` and tracked-secret audit passed. \`npm run architecture:ratchet\` **failed** because \`rootRuntimeJs: 70 / max 69\`. Therefore build and full regression were **skipped** in that run; this is not a test-suite logic failure.
- Root cause: new \`return-nudge.js\` was placed at repository root, exceeding the repository's ratchet limit by one. Moving the file is preferable to weakening its threshold.
- Correction: moved unchanged runtime to \`app/platform/return-nudge.js\` via GitHub branch and removed root-level file; adjusted \`main-bootstrap.js\` runtime reference and \`tests/return-nudge.test.cjs\` relative import path. \`config/architecture-ratchet.json\` thresholds not modified.
- Targeted verification: re-fetched updated platform source and test file from PR, ran 19 cases in the V8 Node-test shim again, **19 passed, 0 failed**.
- Remaining validation: the new PR workflow run on head commit \`5a0427907fe769dc54bc08f525d2b30eb2ec0ca9\` was in progress when checked. Do not mark fixed CI as successful until its actual conclusion is confirmed.
- Browser playthrough / physical Android Samsung Internet / audio heard / media volume detection: **not verified**.


## 2026-11-14 검수·배포 요청: 실제 증거와 출시 제한

- 사용자 요청: 검수하고 배포하고 테스트. Cloudflare 운영 배포는 이번 사용자 메시지에서 명시적으로 요청됨.
- 실제 자동 테스트 근거: PR HEAD `e784ac9a3f981cde35bcc02888ac2c89386c02f7`의 GitHub Actions `Kidscade architecture checks` run `43574045562`가 **completed/success**. `node-tests`, `kkwaekkori-browser-audit` 작업 모두 success. 전체 회귀 `# tests 2933`, `# pass 2933`, `# fail 0`; 아키텍처 구조 검사 `rootRuntimeJs 69 / max 69` 통과, health/build 통과. 이 실행은 **복귀 안내 기능만의 실물 태블릿 음성 검증은 아님**.
- 추가 결함 검토: 게임 일시정지를 제공하지 않는 게임은 돌아오기 대기 중 개별 게임 타이머가 계속 진행될 수 있고, 삼성 인터넷/실제 갤럭시탭 음성 목록과 미디어 볼륨은 실기기 점검이 필요함. 웹 Speech API로 기기의 무음을 실제 판정할 수는 없음.
- 실제 브라우저 테스트 보강: `tests/return-nudge-browser-audit.cjs` 추가 (Chrome CDP, 390×844 태블릿 뷰포트, 실제 모달과 클릭 입력, 모의 음성 엔진의 구글 한국어 여성 음성 선택/volume=1, 오류 시 60초 카운트다운 가상 시간, 20분 초과 복귀 제외). `.github/workflows/architecture-tests.yml`에 별도 PR 검사 단계로 등록. 이 검사는 **실제 Android 삼성 인터넷/스피커 테스트를 대체하지 않음**.
- 로컬 Chromium 시도: 컨테이너 정책에서 `Page.navigate`가 `net::ERR_BLOCKED_BY_ADMINISTRATOR`를 반환해 UI 검증 시작 전 차단됨. 이 상태를 브라우저 통과로 간주하지 않음. GitHub Actions 러너에서 실제 결과 확인 대기.
- **운영 배포 미실행 사유**: `.github/workflows/deploy-cloudflare.yml`의 운영 배포는 `main` push / 수동 workflow_dispatch에서 진행되고 `npx wrangler d1 migrations apply kidscade-stats --remote`를 필수 실행함. 프로젝트 규칙상 PR 병합과 원격 D1 마이그레이션은 배포 승인과 별도의 명시 승인 대상. 운영 배포 워크플로를 현재 상태로 실행하면 승인되지 않은 원격 D1 변경이 포함되므로 실행하지 않음.
- 다른 배포 방식: Vercel 연결된 프로젝트 목록 조회를 시도했으나 권한 없는 팀 스코프로 **403 Forbidden**을 반환해 대체 preview 배포 불가. 이 저장소는 Cloudflare Workers 기반이므로 별도 Vercel 신규 프로젝트/비용을 만들지 않았음.
- PR `https://github.com/binyoun-cberi/kidscade/pull/763`는 별도 브랜치에서 열려 있음. main 직접 푸시/병합/배포/원격 DB 변경 없음. 학생 기록, 키, 유료 AI API는 건드리지 않음.
- 다음 단계: 새 실제 Chrome 전용 감사 작업과 전체 PR CI 결과 확인 후 명시적인 PR 병합 및 원격 D1 실행 승인에 따라 운영 배포, 버전 매니페스트/복귀 모달 live smoke를 실행. 갤럭시탭 Chrome/삼성 인터넷은 실물 기기에서 수동 청취까지 검증 필요.


## 실브라우저 전용 감사 통과 확인 (2026-11-14)

- 최신 검수 PR workflow `Kidscade architecture checks` run `43575874849`, job `node-tests`: `Build Cloudflare static artifact` **success**, `Run all regression tests and audits` **success**, `Real Chrome tablet return reminder and TTS-failure audit` **success**. 추가로 `Openmon expedition real-browser mobile and desktop audit` success를 확인함. 실행 중인 다른 게임의 감사 결과와 전체 workflow 종료는 확인 시점에 남아 있었음.
- 위 **real Chrome 감사**는 `tests/return-nudge-browser-audit.cjs`의 390×844 Chrome 에뮬레이션, 모달 실제 DOM와 CDP 입력, 임의로 제공한 음성 목록 및 가상 시간 기반 60초 대기를 검증한다. 실제 스피커 음향, 삼성 인터넷, 실물 갤럭시탭을 검증한 것은 아님.
- 컨테이너에서의 브라우저 탐색 `ERR_BLOCKED_BY_ADMINISTRATOR`는 GitHub Actions에서 실제 Chrome 성공으로 보완되었으나 실기기 테스트는 계속 미완료.
- **배포·병합 상태는 변함없음**: 운영 배포는 워크플로의 원격 D1 마이그레이션 및 main 병합 별도 승인 필요로 미실행.


## 2026-11-15 후속 요청: 환영 로딩 화면 + 퍼센트 바, PR 병합 요청

- **요청**: 음성 오류의 60초 대기 화면에 «다시 돌아와줘서 고마워!»를 크게 키즈케이드 스타일로 표시. 0~100% 진행률 바 및 숫자를 함께 표시. 검수 후 PR 병합 승인.
- 분석: 이전 대기 화면은 «음성을 재생하지 못했어요»만 강조하고, 초 단위 카운트다운만 있어 학생에게 환영받는 느낌을 주지 못함. 실제 데이터 로딩은 없으므로 퍼센트는 **60초 대기 시간 경과율**이어야 함.
- 변경: \`app/platform/return-nudge.js\`에서 대기 상태에서 라벤더/민트/피치 그러데이션, KIDSCADE 워드마크, 큰 환영 문구, 설명 문구, 색 그라데이션 막대, 퍼센트 숫자, 남은 초를 표시. 진행률을 \`elapsed / 60000\`에서 계산하며 \`role=progressbar\`, \`aria-valuenow\`도 갱신. 음성이 정상 시작하면 이 대기 화면 없이 즉시 복귀하는 기존 동작 유지.
- 검증 보강: \`tests/return-nudge.test.cjs\`의 로컬 DOM 대체 환경에 \`insertBefore\`와 진행률 접근 추가. 0/25/50/98% 및 60초 종료 테스트 추가. \`tests/return-nudge-browser-audit.cjs\`의 실제 Chrome 감사에 390×844 화면의 환영 문구/바/0%, 가상 30초 후 50%, 60초 자동 복귀 검사 추가.
- **CI 배포 보안 경계**: 이 저장소의 \`main\` 푸시 Cloudflare 배포 워크플로는 원격 D1 마이그레이션을 자동 실행하므로, 이번 병합 요청이 원격 DB 변경 승인으로 확대되지 않도록 \`.github/workflows/deploy-cloudflare.yml\`에서 D1 조회/마이그레이션을 \`workflow_dispatch\` + \`apply_d1_migrations=true\` 명시 선택 조건으로 제한. 일반 main 코드/정적 파일 배포는 기존 GitHub Actions→Wrangler 경로를 유지. 조건을 확인하는 테스트도 추가.
- **실제 실행한 검증**: GitHub 연결을 통해 PR 브랜치의 파일을 다시 읽어 V8 함수 실행+Node API 대체 하네스에서 **22/22 통과**, JS 소스/테스트의 문법 파서 검사 통과(브라우저 감사의 shebang은 V8 함수 파서 테스트 시 제거). **이 결과만으로 실제 Node CLI나 실기기 검증 통과로 주장하지 않음**.
- **다음 검사**: PR 최신 HEAD의 GitHub Actions Node regression 및 실제 Chromium 390×844 감사 결과 확인. 마지막 코드 변경 전의 2933-test 성공 기록을 새 버전의 성공으로 대체하지 말 것.
- **실물 Android 검증 한계**: Samsung Internet/Chrome 기기의 실제 TTS 음향 및 시스템 무음은 원격 테스트로 확인 불가. 대기 화면은 스피커 무음을 감지한 결과가 아닌 **음성 합성 엔진 오류**로만 진입.
- **상태**: PR https://github.com/binyoun-cberi/kidscade/pull/763 병합 요청 확인. main 병합/운영 배포 결과는 실제 도구 결과로 별도 기록. 원격 D1 마이그레이션 실행 및 유료 서비스/키·개인정보 접근은 하지 않음.

## 2026-12-15 · [#829](https://github.com/revernus-dev/kidscade/pull/829)

복귀 음성·가림막·강제 대기 제거. 이전 로더 경로는 빈 호환 파일로 유지. 무음 복귀 정적 검사 통과. 로컬 기록과 제한 사항은 [통합 기록](./platform-integration.md) 참조.
