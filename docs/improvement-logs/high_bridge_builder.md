# 다리야 버텨줘! — 개선 이력

- 게임 ID: `high_bridge_builder`
- 주요 코드 위치: `games/high_bridge_builder/index.html`, `bridge-builder.js`, `bridge-builder.css`
- 확인 기준: 2026-12-16 main `6a10d9042e1989842e8c637293278eb1d5ec8b98`
- 최신 상태: **부분 검증** — #850 실제 Chrome 검사 성공, #852 V8 모의 20/20; 최신 실제 브라우저 미검증
- 마지막 갱신일: 2026-12-16
- 확정 요구: 구조공학/하중 시뮬레이션 추가하지 않기. 기존 자동차 그리기 게임을 유지하면서 학생 발견 오류, 태블릿 조작, 스테이지 다양성 개선
- 다음 시작점: #852 Chromium 및 종합 CI, 단계 선택 UI와 주행 연출·보상 표시 실제 검수 후 후반 퍼즐 다양화 검토.

## 현재 남은 문제

| 우선순위 | 문제 | 검증 근거/상태 | 다음 행동 |
| --- | --- | --- | --- |
| 높음 | iPad Safari/Android 태블릿 실제 터치 입력, 확대 배치, 기기 회전 | Chromium 가로 태블릿 에뮬레이션 통과, 실제 기기는 미실행 | 갤럭시탭/아이패드 실기기로 16:10 및 16:9 화면에서 플레이·캡처 |
| 중간 | 40단계 난이도와 실제 학생의 좌절도 | Chrome 실제 플레이에서 1, 2, 3, 8, 16, 24, 32, 40 통과; 나머지는 기존 로직 시뮬레이션. 학생 난이도 미검증 | 학생 대상으로 대표 레벨 8개 플레이 관찰 |
| 중간 | 세로 화면에서 캔버스가 작고 UI가 분리되어 보임 | Chromium 390×844 스크린샷에서 확인, 가로 모드 지시를 제공하는 실제 SDK 동작은 미검증 | 갤럭시탭 세로 진입 시 회전 안내와 실제 가로 전환 후 레이아웃 확인 |

## 작업 기록

### 2026-11-14 — 태블릿 손그리기 판정 및 40스테이지

- 사용자 요청: 비슷한 선그리기 게임을 찾아 참고하고, 학생 발견 버그/패드 그리기/단계 부족 문제 수정
- 시작 상태: `data/games.json`에 16단계 카탈로그로 등록. 손가락 다중 입력 구분 없음, 포인터 취소에서도 선 완성, 정해진 캔버스에 CSS 강제 크기 지정, 선 프로파일은 X축 표본화 후 렌더는 원본 선
- 참고: Google Play/App Store의 Draw Bridge, Draw 2 Bridge 시리즈의 단순 그리기·자동주행·반복하기 패턴; 외부 코드나 에셋을 복사하지 않음
- 수용 기준: 기존 선 하나 자동 출발 유지, 별도 점 찍기 조작 지원, 실수로 터치가 끊겨도 출발하지 않음, 그려진 선과 차량 경로 통일, 40단계 이상, 기존 SDK/배포 흐름 불변
- 작업 브랜치: `fix/bridge-builder-tablet-controls-40-stages-20261114`
- 관련 PR: https://github.com/binyoun-cberi/kidscade/pull/762

| 회차 | 계획과 근거 | 변경 파일 | 실행된 검사와 결과 |
| --- | --- | --- | --- |
| 1 | 포인터 취소·두 번째 손가락·X 표본 누락 해결 및 자동 끝점 연결 | `bridge-builder.js` | 현재 게임 소스 로드 후 V8 모의 DOM으로 한 번에 그리기→자동주행 성공, 두 번째 손가락 무시, pointercancel 주행 취소 확인 |
| 2 | iPad용 점 찍기 모드와 수동 출발·한 점 취소, 넓은 화면 확대·왜곡 방지. 사후 검토에서 CSS `max-height:100%`가 가로 화면 확대 시 세로 왜곡을 일으킬 수 있음을 발견해 제한 제거 | `index.html`, `bridge-builder.css`, `bridge-builder.js` | V8 모의 DOM에서 2단계 바위를 점 1개로 피하고 주행 성공. 캔버스 종횡비는 코드/CSS 정적 검토만 완료했고 실제 화면 시각 검수 미실행 |
| 3 | 16→40개 지형·장애물 배치 및 회귀 테스트 보강 | `bridge-builder.js`, `data/games.json`, `tests/bridge-builder.test.cjs`, `tests/bridge-builder-interaction.test.cjs`, `scripts/run-ci-tests.cjs` | V8에서 각 40개 단계에 대해 장애물별 목표 좌표로 구성한 경로를 주입해 주행: **40/40 통과**. 새 Node 테스트 파일을 기존 CI 러너에 등록했으나 GitHub Actions/Node 명령 직접 실행 전 |

- 최종 검증 상태: **부분 검증** — 모의 DOM 기반 동작 및 40단계 주행 시뮬레이션, 실제 브라우저 플레이 미실행
- 확인된 개선: 코드에 40단계, 점 찍기 모드, 포인터 취소 방어, 합성 경로와 주행 경로 통일을 구현
- 미실행 검사: iOS Safari·Android 실제 패드 플레이, Chrome 시각 스크린샷, Node 테스트·건강 검사·빌드 (GitHub Actions 검사는 진행 중)
- 개인정보/Secrets/API 비용: 접근·변경 없음
- GitHub: PR #762 열림 (병합·배포 전), `main` 직접 푸시/병합/배포/원격 D1 실행 없음
- 다음 계획: PR CI를 확인한 뒤 태블릿 실기기와 학생 피드백으로 실패·지연·화면 겹침 재현하여 추가 수정

### 2026-11-15 — 실제 Chromium 플레이 검수

- 사용자 요청: "플레이 검수해"
- 기준: `main` 커밋 `4d2c6d76d47d3f60be2c468a5b60b435e8a99f08`, PR #762는 이미 병합되었고 변경된 게임 ID는 `high_bridge_builder`.
- 이전 CI 근거: PR #762의 architecture `node-tests` 및 kkwaekkori 검사는 GitHub Actions에서 완료/성공을 확인함. 이 검사는 `high_bridge_builder` 실제 Chrome 브라우저 플레이를 포함하지 않았음.
- 계획: 새로운 로컬 정적 서버에서 **기존 파일 그대로** Chromium으로 열고 실제 DevTools 마우스/터치 이벤트로 플레이. 진입·성공·충돌·재도전·점 찍기·태블릿 1024×768 및 932×430·세로 화면·1, 2, 3, 8, 16, 24, 32, 40단계를 점검. 스크린샷/JSON 아티팩트는 CI에서 수집하고 로그인 및 개인정보 사용 금지.
- 작업 브랜치: `test/bridge-builder-real-browser-play-20261115`
- PR: https://github.com/binyoun-cberi/kidscade/pull/765
- 최종 변경 파일: `games/high_bridge_builder/bridge-builder.js`(좁은 경로의 점 찍기 판정), `games/high_bridge_builder/index.html`, `data/games.json`, `tests/bridge-builder.test.cjs`, `tests/bridge-builder-interaction.test.cjs`, `tests/bridge-builder-real-browser-play.cjs`, `.github/workflows/bridge-builder-browser-audit.yml`, `docs/improvement-logs/high_bridge_builder.md`, `docs/improvement-logs/INDEX.md`. 버전 캐시 식별자 v14→v15.
- **1차 테스트 실패 (검수 코드 오류)**: Actions `43662664856`에서 `ReferenceError: Cannot access 'start' before initialization`. 브라우저 실행 전 변수명 충돌; `startPoint`로 수정하고 충돌 대기도 실제 차량 출발 후 판정하도록 수정.
- **2차 테스트 실패 (실제 게임 버그)**: Actions `43662780434`에서 데스크톱 1단계 및 2단계 충돌/재시도, 태블릿 점 찍기 2단계 성공. 8단계에서 8회 실제 터치 중 점 5개만 수락. 원인: `addWaypoint`의 `p.x<last.x+22`이 3~20px 간격으로 오른쪽에 찍힌 올바른 점까지 버림. `p.x<=last.x+1`로 수정해 x가 증가하는 촘촘한 점을 허용하고 역방향만 거부. 별도 Node 회귀 테스트 추가.
- **3차 실제 브라우저 플레이 통과**: Chrome Actions `43662978911`, `43663245619`의 `browser-playthrough` 성공. PC 1280×800 마우스 드래그 1단계 성공, 2단계 바위 충돌 메시지·재도전, 태블릿 1024×768 실제 CDP 터치 입력으로 2·8·16·24·32·40단계 점 찍기 성공, 가로 932×430에서 3단계 점 찍기와 1단계 손그리기 성공. 화면 폭 넘침/캔버스 왜곡/화면 아래 조작 잘림 없음. 390×844 세로 화면 스크린샷을 캡처하고 실제 작은 캔버스 문제 확인. JS uncaught exceptions 0건.
- **스크린샷 직접 확인**: `43663245619` 성공 아티팩트에서 한글 Noto CJK를 포함한 1·2·3·8·16·24·32·40단계 결과 화면과 도로 미리보기 이미지 검토. 도로·차량·관문·버튼 표시 확인. 후반부는 수직 장애물 반복으로 다양성 부족. 세로 화면은 매우 작아 가로 모드 권장.
- 테스트: GitHub Actions 공개 ubuntu-latest, Node 22 + 실제 Google Chrome headless. `node tests/bridge-builder-real-browser-play.cjs` 실행 성공, 스크린샷/JSON 결과 업로드. `tests/bridge-builder-interaction.test.cjs`에 촘촘한 x좌표 수락 테스트 추가. 단독 Node 명령은 직접 실행하지 않았으며 PR 종합 CI 결과는 별도 확인 필요.
- 한계: 브라우저의 CDP 터치 에뮬레이션일 뿐 물리적 갤럭시탭·아이패드, Safari/삼성 인터넷, 실제 학생의 재미 및 조작 성공률 미검증. 하중 물리나 외부 유료 API 사용 없음.
- 변경 보호: 학생 기록/Cloudflare Workers/D1/배포/자격정보 변경 없음.
- `main` 병합: **새 PR #765 미병합**. 실제 배포: **실행 안 함**. 다음 계획: PR CI 상태 확인 후 실기기 플레이 및 실제 학생 피드백 확보.

## 2026-12-13 · 성취 보상 [#804](https://github.com/binyoun-cberi/kidscade/pull/804)
- 실제 차량 성공 시 stage/result 및 bridge_crossing 고유 ID 발행. 서로 다른 20개 단계만 별 장갑 후보, 반복·잘못된 단계·무관 milestone 제외. JS v16. V8 Node 호환 모의 상호작용 테스트 6/6(40단계 경로 포함) 및 공통 조건 통과. 새 실제 브라우저·계정·최신 CI 미검증. 다음은 실제 차량 통과 결과 및 옷장 연동. 미병합·미배포.

### 2026-12-15 · 개인 실력 랭크 확대 [PR #817](https://github.com/binyoun-cberi/kidscade/pull/817)

 40단계별 최고 별 합계 

- 기존 결과 화면과 game_records 연결. 배구는 듀스 두 점 차, 풋살은 같은 계정으로 진행한 정규 리그, 맞춤법은 일반 20문항, 다리는 단계별 최고 별만 집계한다. 배구 검증에서 듀스 누락을 발견해 수정했다.
- npm run build 통과. 파일 버전 검사 조정 후 Node 11개 파일 105건 중 101건 통과. 기록 13건 통과. seed-fc-manager의 분류, 효과음, 리플레이 인원, 저장 버전 4건은 변경 전 #816 기준으로도 실패. SQLite와 모의 검사이며 실제 기기 플레이는 미실시.
- 다음은 결과 화면과 난이도 검수. 입력 위조를 완전히 판별하지 못해 경쟁 보상 제외. 미병합·미배포.


### 2026-12-16 · 공통 결과 화면 파일럿
- 요청: 종료/보상 연출 우선 개편. 기준 main 211429ba1296b40ca57e675b8ef2bfaae5879388; 실제 기존 결과 판정, SDK 발행, 개인 랭크 제출 유지. 공통 app/platform/game-result.css를 사용하며 기존 버튼·저장 규칙 유지. 새 SP/아이템 지급 및 DB 변경 없음.
- 확인: 변경 JS/인라인 JS/4개 테스트 구문 파싱, 배구 실제 finish 함수 CPU 승/패 및 2인 3개 모의 DOM 사례 실행 통과(중복 종료/점수/랭크 분리). 실제 Node CI와 브라우저, 실기기 미실행. 맞춤법·다리 추가 회귀는 CI에서 확인 필요.
- 브랜치 ui/game-result-pilot-20261216; 공통 기록 game-result-ui.md 참고. 다음: 브라우저 결과 화면 및 실제 랭크/업적 알림 확인. 병합·배포 없음.


### 2026-12-16 · 결과 화면 성취 연동 2차
- #847 main 병합 9a7817ef683a0426f55fcb10913d99aeb22b7e75; 당시 CI 및 실제 배포 미확인. 이번 PR은 실제 저장 상태의 전후 차이만 표시: 게임/공통 새 업적 및 연결 의상 해금 조건 후보. 중복, 실패 저장, 다른 게임, 오래된 결과 토큰, 계정 전환 차단. V4 렌더러 준비 시에만 기존 착용 예시 표시, 코디 저장/장비 지급 없음. SP·시즌 순위·랭크 변동은 아직 미연결. 기존 게임 결과·랭크 제출 유지.
- 검증: 변경 스크립트/테스트 구문 파싱 9개 및 신규 모의 테스트 2/2 통과(JS 런타임 Node vm/assert 대역). 첫 검토에서 SDK milestone의 필드가 name임을 확인하고 수정. 실제 Node CI·브라우저·학생 계정 미검증. 브랜치 ui/game-result-achievements-20261216; 미병합·미배포. 다음: 실기기에서 새 업적과 의상 해금 확인, 서버 확정 SP·랭크 변화 연동.


### 2026-12-16 — 지역별 풍경과 실패 피드백 리워크
- 요청: 다리야 버텨줘! 개선 또는 리워크. 기존 사용자 확정 요구인 선 하나 자동차 자동주행과 점 찍기 유지, 하중 계산 미도입.
- 기준 main `9a7817ef683a0426f55fcb10913d99aeb22b7e75`: 40단계 및 5종 차량, 동일한 벽/배경 반복, 충돌 직후 차량 리셋과 순간 안내. 최신 결과 카드와 기존 업적/랭크 유지.
- 브랜치 `rework/bridge-builder-scenic-route-20261216`, PR https://github.com/revernus-dev/kidscade/pull/850 (열림, 미병합).
- 변경: games/high_bridge_builder/{bridge-builder.js,bridge-builder.css,index.html}, tests/{bridge-builder.test.cjs,bridge-builder-interaction.test.cjs,bridge-builder-real-browser-play.cjs}, 개선 로그/INDEX. 7개 풍경, 길 가장자리/점선, 도착 깃발, UI, 충돌·낙하 위치 안내, 성공 차량/별점 설명, 브라우저 테스트의 구 결과 문구 수정. 기존 차량/장애물 배치/점수 산식/SDK 계약 보존, 외부 에셋 추가 없음.
- 1차 검증: V8 Function 구문 파싱 하니스에서 기존 브라우저 검사 파일의 shebang 때문에 SyntaxError 발생. 수정 코드는 아직 올리지 않았음.
- 2차 검증: shebang을 구문 검사 시에만 제외, JS 및 테스트 4개 파일 구문 파싱 성공. 기존 static/interaction 테스트 소스를 Node 호환 V8 shim으로 실행, 18/18 통과(40/40 단계에 대한 주행 가능 경로, 실패 마커 위치와 재시도 초기화, 기록 발행, 터치 취소 포함). 실제 Node 프로세스와 Chromium/캔버스 시각 검사는 미실행.
- 미완료: 실제 브라우저 CI 및 풍경 시각 품질, FPS, 태블릿 실기기, 학생 재미/조작 성공률, 후반 퍼즐 구조 다양화. 단계 ID 및 시즌 별점 비교 공정성 때문에 장애물 좌표 변경하지 않았음. 자산은 기존 Canvas 도형을 활용했으며 외부 라이선스/의존성 없음.
- main 직접 푸시, 병합, 배포, 원격 D1, 개인정보 및 비밀정보 접근 없음.


### 2026-12-16 — 2차 리워크, 지역 선택 및 주행 연출
- 요청: 이전 리워크 계속 진행. 기준 main `6a10d9042e1989842e8c637293278eb1d5ec8b98`. #850은 열려 있고 공통 결과 보상 변경과 충돌하므로 새 브랜치에서 통합함.
- 이전 #850 실제 Chrome Actions [49593906227](https://github.com/revernus-dev/kidscade/actions/runs/49593906227) 성공. 종합 [49593906414](https://github.com/revernus-dev/kidscade/actions/runs/49593906414) node-tests 실패, 로그에서 업적 갤러리 phone/filter/equip/launch 테스트 1건 실패 확인; 빌드·health 단계 성공. 이번 변경이 해당 실패를 해결한다고 단정하지 않음.
- 브랜치 `rework/bridge-builder-route-polish-20261216`, 대체 PR https://github.com/revernus-dev/kidscade/pull/852. #850의 게임 전용 풍경·실패 피드백을 이식하고 최신 resultViewToken 및 공통 결과 스크립트 유지. 기존 단계, 점수, 차량 속도/판정, SDK 계약 보존.
- 추가 변경: games/high_bridge_builder/{index.html,bridge-builder.js,bridge-builder.css}에서 7지역 optgroup의 40단계 직접 선택, 주행 중 이동 차단, 10% 단위 주행 안내, 회전 바퀴/차체 하이라이트. 실패·성공·재도전/일시정지 상태의 선택 제어 갱신. 단계 선택은 잠금 없는 기존 방식 유지, 별도 저장/기록 생성 없음. 공통 결과 접근성 공지의 중복 방지를 위해 진행 힌트 aria-live는 적용하지 않음.
- 검사: V8 Function 구문 파싱 4파일 통과(브라우저 테스트 기존 shebang 제외). 기존 static/interaction 테스트 소스를 Node 호환 shim으로 실제 실행 20/20, 40/40 단계 경로, 실패 위치/초기화, 단계 직접 선택/주행 중 차단, 성공/업적 토큰 전달 포함. 새 Chromium 테스트 소스에 단계 선택 및 충돌 안내 검사 추가, 최신 CI/실제 Node/브라우저 실행은 아직 미확인.
- 남음: 새 UI의 실제 시각 검수, 모바일 FPS와 실제 태블릿, 후반 스테이지의 퍼즐 다양화. 기존 계정/시즌 기록을 위해 퍼즐 좌표 및 점수 규칙은 이번에도 불변. 추가 효과음/외부 에셋 없음.
- main 직접 푸시/병합/배포/원격 D1/비밀정보 접근 없음.


### 2026-12-16 · 결과 화면 랭크 및 시즌 SP 3차
- #849 main 병합 6a10d9042e1989842e8c637293278eb1d5ec8b98; 실제 다리 Chrome 및 Chibi 검사 통과, 업적 앨범 이전 테스트 수정 후 전체 재검사 대기. 서버 기존 개인/시즌 기록 저장 규칙 유지. 파일럿 개인 랭크 응답에 직전 개인 최고 및 등급, 현재 게임의 시즌 누적 SP를 기존 seasonProfile로 계산하여 추가. 다리는 단계별 별 합계의 직전 값. 현재 게임별 실력 랭크/첫 기록/최고 갱신/등급 변화/진행 막대/누적 SP 표시. 반복 결과는 승급 연출 생략. SP는 이번 판 지급량이나 잔액이 아님. 동시 기기 기록은 조회 사이 반영될 수 있으므로 한 판의 정확한 적립량이나 인과를 주장하지 않음. 순위 변화는 별도 후속. 추가 읽기(다리 이전 합계, 시즌별 게임 합계) 필요, 별도 네트워크 요청·DB 스키마 변경 없음.
- 검증: 실제 client 코드 신규 테스트 1/1 (JS 런타임 모의 DOM/fetch), 실제 seasonProfile 18정답=480 SP 계산 확인, JS/Worker 구문 검사. SQLite 회귀에 이전 합계, 반복, 실제 SP 단언 추가; Node/SQLite/브라우저 미실행. 브랜치 ui/result-rank-sp-20261216; 미병합·미배포. 다음: CI 및 실계정 검증, 동시 기록 정확한 SP 변화/순위 및 확대.


### 2026-12-16 · 결과 화면 4차 (PR #851 추가 개선)
- main 6a10d9042e1989842e8c637293278eb1d5ec8b98, #851 기준 38918ca82ccb6a835ff81e472cd0d628a2bb8e3c. 기존 D1 원자적 batch 내부에 개인/시즌/전체 순위 전후 SELECT를 삽입. 실제 증가한 누적 시즌 SP 차이만 +SP로 표시; 재도전/동시 제출에서 같은 기록 증가를 중복으로 계산하지 않음. 공개 동의 및 학급 공개 정책을 기존 순위 SQL과 동일하게 적용한 본인 순위만 표시. 오래된 응답/캐시 순위 및 이전 보상 반복 방지. 0025 미적용일 때 순위 없이 저장, 스키마/보상 규칙 변경 없음. 전체 순위 조회 부담은 참가자 수에 비례하므로 운영 성능 검수 필요.
- 검증: 실제 클라이언트 모의 DOM/fetch 테스트 1/1, Worker/JS 구문 검사 및 SQL bind 수 확인; SQLite CI에 SP 차이·재도전·비공개·순위 단언 추가. #851 이전 head 실제 다리 Chrome 49656678090 성공, 최신 head 전체 CI/실기기 미검증. 기존 PR https://github.com/revernus-dev/kidscade/pull/851 갱신, 병합·배포 없음. 다음: 실 SQLite/Chrome CI 결과 및 경쟁 조회 성능 확인, 다른 게임 확대.


### 2026-12-16 · 결과 화면 5차 시각 정리
- #851 main 병합 b0697fd18aa0f81132bfaf42e156748f4694f43f; GitHub architecture 49657923622 및 다리 실제 Chrome 49657923612 성공 확인. 기존 7등급 프로필 방패의 SVG 도형과 팔레트를 재사용(결과 스크립트에 동일 표현, 공통 모듈화는 후속). 실제 승급에 이전/현재 엠블럼, 이전 기록 없는 첫 등록은 한 엠블럼, SP 및 아이템 등장 효과, 실제 순위 상승 강조, 배구 승/패 톤 구분, 짧은 가로 화면의 스크롤과 하단 버튼 고정. reduced motion에서는 새 애니메이션 없음. 기존 SDK/랭크/보상/음향 규칙 보존, 추가 효과음 없음. 대상 배구·맞춤법·다리, 신규 외부 에셋/서버/DB 변경 없음.
- 검증: 변경 JS/인라인 구문 5개 검사, 기존 실제 rank client 모의 DOM/SVG/fetch 테스트 1/1 성공(승급 SVG 2개, 재도전 1개, SP/순위/계정 차단). 실제 Node/Chrome 최신 CI 및 모바일 결과 패널 시각 검증 미실행. 브랜치 ui/result-presentation-polish-20261216; 미병합·미배포. 다음: 실제 결과 화면 브라우저 확인, 풋살/원주율 등 랭크 지원 게임 확대.

### 2026-12-16 — PR #852 최신 main 충돌 정리
- 기준 main `00cf8bca026a45a210de0bb38e3b14687d3926f5`. 8개 변경 경로를 최신 main 위에 적용. HTML의 공통 결과 CSS v6, 보상 JS v2, 개인 랭크 JS v5 유지. 40단계·점수·저장 계약 보존.
- 이전 head의 실제 브라우저 CI 49656954099 및 architecture 49656954030 성공 확인. 동기화된 파일 JS V8 구문 검사 및 HTML 40개 선택지 검사만 수행. 신규 Node/Chromium CI 및 배포 미확인. PR #852 유지, main 직접 푸시·원격 D1 없음.
