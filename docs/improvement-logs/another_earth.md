# 또 다른 지구 — 개선 이력

- 게임 ID: `another_earth`
- 주요 코드 위치: `games/another-earth/`
- 시작 기준 main: `c017ccc6aa9fb25d57cb728a4e428b86e96d7b56`
- 최신 상태: **부분 검증**
- 마지막 갱신일: 2026-12-05
- 확정된 사용자 요구: 《또 다른 지구》라는 이름으로 실제 지구 지형 기반 세계사 시뮬레이션 제작.
- 다음 시작점: 실기기·수업에서 첫 독립 영토를 3초 안에 알아보는지 관찰한다. 필요하면 표현을 조정한 뒤 두 역사에서 실제로 달라진 땅을 표시한다.

## 2026-12-03 — 지중해 첫 시나리오

- 시작 상태: main 카탈로그에 동일 게임과 기존 개선 이력 없음.
- 수용 기준: 카탈로그에서 진입하고 1,000년을 재생하며 특정 시점에서 교역 협정을 맺어 동일 연도의 두 지도를 비교한다.
- 작업 브랜치: `codex/another-earth`
- 관련 PR: https://github.com/binyoun-cberi/kidscade/pull/773

| 회차 | 계획과 근거 | 변경 파일 | 테스트와 실제 결과 |
| --- | --- | --- | --- |
| 1 | 실제 지중해 육지와 강 자료를 사용하고 19개 국가의 영토 변동과 사건을 계산 | `games/another-earth/`, `data/games.json` | 초기 8개 시드에서 1,000년 뒤 27~32개국으로 쪼개져 독립 빈도가 과했다. |
| 2 | 통치 부담 누적 기준을 올려 잦은 분열을 줄이고 로비 입력 태그를 기존 값으로 맞춤 | `engine.mjs`, `data/games.json` | Node 24의 `node --check` 및 `node --input-type=module` 검증. 8개 시드 모두 재현성 및 소유권 검증 통과, 1,000년 뒤 18~20개국. 180년 협정으로 분기해 480년 영토 배열 차이 확인. 대역 DOM/Canvas에서 10년 진행, 재생, 분기, 되감기, 초기화 통과. |

- 로컬 브라우저 디버깅 포트 연결이 EACCES로 거부되어 실제 브라우저와 모바일 플레이 미검증. 전체 빌드 및 CI 결과 미확인.
- 지중해 시나리오에 한정. 다른 대륙과 새로고침 후 역사 복원은 후속 범위.
- main 병합 및 Cloudflare 배포 미실행.

## 2026-12-03 — 사건별 국호 편집과 지도 5종 추가

- 사용자 요청: 건국·병합 등 국가의 흥망성쇠 사건에서 학생이 나라 이름을 짓고 여러 지도를 고를 수 있도록 한다.
- 시작 상태: main에는 게임이 없고 PR #773에 지중해 첫 버전이 있다.
- 수용 기준: 건국, 독립 및 병합으로 존속하는 국가를 연대기에서 이름 짓는다. 사건 이전 이름과 비교 역사 상태를 보존한다. 여섯 지도에서 1,000년 재생이 가능하다.
- 작업 브랜치: `codex/another-earth`
- 관련 PR: https://github.com/binyoun-cberi/kidscade/pull/773

| 회차 | 계획과 근거 | 변경 파일 | 실제 검증 |
| --- | --- | --- | --- |
| 1 | 사건에 국가 ID를 부여하고 해당 연도부터 국호를 표시한다. Natural Earth 해안선과 강을 활용하여 지도 5종을 넣는다. | `engine.mjs`, `app.mjs`, `scenarios.mjs`, `index.html`, `style.css`, `data/games.json` | V8에서 6개 지도 × 8개 시드로 1,000년 진행과 재실행을 비교했다. 소유권과 재현성, 건국·독립·병합 이름 변경, 빈 이름·중복 이름 및 교역 사건 입력 제약을 확인했다. DOM/Canvas 대역에서 6개 지도 전환, 건국 이름 입력, 나라 선택 메뉴 반영, 재생과 역사 비교를 확인했다. |

- 지도 변경은 해당 지도의 새 역사를 시작한다. 이름과 진행 상황은 현재 플레이에 적용되며 새로고침 후 복원 기능은 없다.
- 실행 환경을 사용할 수 없어 실제 브라우저, 태블릿, 전체 빌드와 CI는 확인하지 못했다.
- main 병합 및 Cloudflare 배포 미실행.

## 2026-12-03 — 수업용 기본 지도와 다음 독립·병합 이동

- 사용자 요청: 브라우저 검수에 이어 키즈케이드 개선.
- 시작 상태 및 근거: PR #773의 `c8b2ceed`에서 기본 지중해/1482번은 1,000년까지 독립·병합 사건이 없어 이름 짓기 수업이 건국에 그칠 수 있었다. 동아시아/1482번에는 64년 첫 독립과 456년 첫 병합이 있었다.
- 수용 기준: 기본 화면의 버튼에서 독립·병합 사건으로 이동해 국호 입력을 연다. 이전 연도의 국호, 갈라보기와 나머지 지도 선택을 보존한다. 해당 사건이 없는 지도에서는 안내한다.
- 작업 브랜치: `codex/another-earth`
- 관련 PR: https://github.com/binyoun-cberi/kidscade/pull/773

| 회차 | 계획과 근거 | 실제 변경 파일 | 테스트 명령/환경 | 실제 결과 |
| --- | --- | --- | --- | --- |
| 1 | 기본값을 동아시아로 바꾸고 기존 역사·연대기를 재사용해 다음 사건에서 멈추고 입력을 연다. | `games/another-earth/app.mjs`, `index.html`, `style.css` | `node --check app.mjs`; `python test.py` (임시 Playwright 검증, 실제 Chromium 145) | 6개 지도 전환, 64년 독립·456년 병합, 새 국호 지도·연대기 표시 및 되감기, 비교 지도, 사건 없음·초기화, 390px·800px 터치 모드 통과. |

- 최종 검증: **부분 검증**. 별도 지도/이미지 자산을 추가하지 않았다. 물리적 태블릿, 전체 빌드와 CI는 이 작업에서 검증하지 않았다.
- main 병합과 Cloudflare 배포는 실행하지 않았다. 키, 결제 설정, 학생 기록은 수정하지 않았다.

## 2026-12-04 — 운영 배포 검사에서 누락된 등록 보완

- 사용자 요청: 업적과 플레이 결과 등록 누락으로 막힌 Cloudflare 배포 복구.
- 시작 상태: PR #773은 `70ca2114`에 병합됐으나 [운영 배포 2853](https://github.com/binyoun-cberi/kidscade/actions/runs/47131968683)의 회귀 검사 3개가 실패해 게시 단계가 실행되지 않았다.
- 수용 기준: 활성 게임 `another_earth`에 자유 샌드박스 플레이 결과 유형과 미공개 계획 업적이 있으며, 기존 등록 검사에서 통과한다.
- 변경: `app/features/achievements/game-outcome-profiles.js` 및 `achievement-catalog.js`에 등록. 게임 규칙, 업적 해금 동작, 학생 데이터, 계정 설정, 키 및 결제는 변경하지 않았다.
- 검증: 기존 실패 3개를 Node에서 재현. 수정 후 두 변경 파일의 `node --check`와 `node --test tests/achievement-system.test.cjs tests/game-outcome-profiles.test.cjs` 통과(11개). 전체 회귀 검사 및 실기기 검수는 별도.
- 작업 브랜치: `codex/another-earth-release-fix`. 기존 Cloudflare 운영 경로를 사용하며 Vercel과 원격 D1 마이그레이션은 사용하지 않는다.


## 2026-12-05 — 독립·병합을 지도에서 바로 보여주기

- 요청과 기준: 이전 운영판의 동아시아 1482번 64년 독립에서는 새 나라 이름이 지도 상단에서 잘리고 입력칸은 연대기 아래에 있었다. 새 영토가 즉시 구분되고 지도 가까이에서 이름을 바꿀 수 있도록 한다.
- 작업 브랜치: `dot/another-earth-event-scene` · [브랜치 PR 확인](https://github.com/binyoun-cberi/kidscade/pulls?q=is%3Apr+head%3Adot%2Fanother-earth-event-scene)
- 변경: 기존 지도와 연도별 소유권을 재사용해 독립·병합으로 실제 이전된 지역만 확대하고 금색으로 표시한다. 지도 옆(좁은 화면에서는 바로 아래)의 사건 카드에서 저장하면 국호가 지도 및 연대기에 즉시 반영된다. 전체 지도 보기와 모션 감소 설정을 지원한다. 비교 지도는 동일한 확대 범위를 유지한다.
- 검증: `node --test tests/another-earth-event-focus.test.mjs` 4개 통과(64년의 4개 지역, 456년의 마지막 1개 지역, 가장자리 카메라, 공통 경계 제거). `node --check games/another-earth/app.mjs`, `git diff --check`, `node scripts/platform-health-report.cjs --strict` 통과. 브라우저 Chromium 데스크톱 1440px와 390px 터치 화면에서 보이는 영토, 이름 저장, 전체 지도 전환, 뒤로 탐색 및 비교 상태를 확인했다.
- 한계: 학생 대상 3초 인지 기준과 휴대폰 실기기 검증은 하지 않았다. 지도 자산, 시뮬레이션 규칙, 학생 기록, 계정, 결제는 변경하지 않았다. 전체 CI는 PR에서 확인한다. main 병합 및 운영 배포를 하지 않았다.

### 2026-12-13 — 옷장 성취 보상 7차 (부분 검증)
- 요청: 게임 성취와 의상 연결. 오로라 · 교역 협정 후 10년 이상 지난 두 역사를 비교하세요.
- games/another-earth/index.html, games/another-earth/app.mjs 및 공통 카탈로그·후보표 수정. 협정 직후는 제외하고 비교 지도가 표시될 때만 인정.
- tests/achievement-system.test.cjs 해당 판정 구간을 V8 모의 실행해 성공 및 미달 제외 통과. 전체 Node·브라우저 미실행. 다음은 실제 게임에서 history_compare 수신 확인. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) · feature/avatar-achievement-rewards-phase1 · 미병합·미배포. 실제 옷장 잠금/계정 지급 없음.


### 2027-01-02 — 도시 성장과 교역 개선 [PR #908](https://github.com/revernus-dev/kidscade/pull/908)

교역 후 국경이 같으면 효과를 읽기 어려웠고 태블릿에서 재생 버튼이 화면 아래에 있었다.

- games/another-earth/engine.mjs와 app.mjs에 지역별 인구, 교역 중 식량 공급 증가, 수도 규모 표시, 교역로와 두 역사의 인구·영토 차이 추가. 기존 여섯 지도와 국경 규칙 재사용.
- index.html과 style.css에 태블릿용 우측 패널과 모바일 조작 배치 적용. 기본 속도 초당 40년에서 8년.
- node --test tests/another-earth-cities.test.mjs 6/6 통과. 임시 로컬 Chromium node earth.cjs 및 node earthcheck.cjs로 지도 6종, 협정, 10년 진행, 독립 사건 이름 저장, 되감기, 320~1920px 확인. 동아시아 1482 시작 시 45쌍 모두 10년 뒤 인구 증가, 11쌍만 국경 변화.
- 인구는 게임용 추정치. 320×640에서는 교역 버튼까지 스크롤 필요. 실제 기기, 전체 CI, 계정 업적 수신 미확인. 키·결제·배포·학생 기록 변경 없음.

1차 1180×820 재생 하단 851→649px, 교역 1036→279px. 360px 교역 하단 846px로 개선 필요. 2차 모바일 여백과 안내를 줄여 360×740 교역 하단 704px 확인. 다음은 실기기 지도 글자와 교역 발견성 점검. game/another-earth-cities 미병합·미배포.


### 국가 성향과 권능 [PR #908](https://github.com/revernus-dev/kidscade/pull/908)

- 교역 외 개입 수단과 전투 표현 추가 요청. 같은 게임의 engine.mjs, app.mjs, index.html, style.css 및 tests/another-earth-cities.test.mjs 변경. 정복·수비·농업·상업·해양 보정, 점령 시 병사와 깃발, 지도 선택과 40년 풍년·수호·평화, 개입 비교. 기존 교역 업적 조건 유지.
- 1차 1366×768에서 재생 하단 772px. 2차 간격 조정 후 750px. node --test tests/another-earth-cities.test.mjs 8/8. 임시 Chromium node powers.cjs로 지도 터치, 권능 3종, 되감기 후 10년 비교 동일, 40년 충전과 점령 문구 확인. node earthcheck.cjs 지도 6종과 비교·명명 통과. 동아시아 1482 교역 45쌍 재검사 10년 후 인구 증가 45, 영토 변화 11.
- 독립된 부대 AI 없이 점령 결과를 표현. 실기기와 학생 난이도 미검증. 다음은 휴대폰 비교 지도 가독성 점검. game/another-earth-cities 미병합·미배포.


### 월 단위 재생과 픽셀 지도 [PR #908](https://github.com/revernus-dev/kidscade/pull/908)

- 기본 1초에 한 달, 1·8·40·120년 가속. app.mjs, index.html, atlas.mjs, tests/another-earth-cities.test.mjs 변경. 픽셀 도시·성벽·산·숲·부두와 연안 선박 연출 추가. 월 표시는 재생용이며 과거 탐색은 연 단위, 인구와 국경 판정은 4년 간격 유지.
- node --test tests/another-earth-cities.test.mjs 9/9. 로컬 Chromium node earthcheck.cjs에서 7개 화면 크기와 지도 전환·교역·명명 확인. node month.cjs에서 2월 정지·유지, 가속 4종, 천 년 종료, 지도 6종 초기화 및 화면 검토. 실제 기기 성능 미확인. 다음은 첫 48초 체감 점검. game/another-earth-cities 미병합·미배포.


### 월별 수확과 인구 정산 [PR #908](https://github.com/revernus-dev/kidscade/pull/908)

- 첫 48초의 정체 개선 요청. engine.mjs에 위도별 월 생산량과 인구 계산, 연중 개입 전 생산 조건 보존. app.mjs·index.html에 월별 인구·식량, 선택국 계절, 농지 색, 국경 순찰 연출 추가. 국경은 4년마다 판정하며 기록 탐색은 연 단위. 식량 수치는 월 생산량이며 순찰은 시각 효과.
- node --test tests/another-earth-cities.test.mjs 10/10. 로컬 Chromium node earthcheck.cjs로 7개 화면 크기와 6개 지도, 교역과 명명 확인. node season.cjs에서 동아시아 1482 첫 달 1,263,500→1,264,077명, 식량 10,422→11,370, 가속·종료·초기화 확인. node seasonpowers.cjs 권능 3종과 되감기 10년 결과 일치, 재충전 및 점령 확인. 실기기·전체 CI 미확인. 다음은 학생 플레이 체감 확인. game/another-earth-cities 사용자 병합 승인, 기록 시점 병합 전·직접 배포 없음.


### 2027-01-02 배포 복구 [PR #909](https://github.com/revernus-dev/kidscade/pull/909)

고정 456년과 과거 업적 코드 경계에서 실패. 첫 병합 전후 소유권을 확인하고 교역 10년 및 권능 제외 조건 검증. node --test --test-name-pattern 대상 6/6 통과. 브라우저 미실행. fix/restore-cloudflare-gate-908 기록 시점 병합 전, 사용자 병합 및 자동 배포 승인. 다음은 Actions 전체 검사와 배포 결과 확인. 수동 배포 및 DB 변경 없음.


### 2027-01-02 지도 중심 화면 [PR #911](https://github.com/revernus-dev/kidscade/pull/911)

지도 바깥에서의 선택과 스크롤을 줄여 달라는 요청. games/another-earth/index.html, style.css, app.mjs, navigation.mjs 및 tests/another-earth-navigation.test.mjs 변경. 기존 지도·픽셀 자산과 엔진 재사용. 키·요금·학생 기록·운영 DB·배포 설정 변경 없음.

- 1차 화면 전체 지도, 국가 정보창, 지도 터치 교역·권능, 누르는 동안 같은 위치에서 원래 역사 확인. 휴대폰 확대 조작이 국명과 겹쳐 2차에 하단 이동. 3차에 국경 보기와 제스처 회귀 검사 추가.
- node --test tests/another-earth* fix/tests/another-earth-event-focus* 로컬 16/16, node --test --test-name-pattern='phase 7 game boundaries' tests/achievement-system.test.cjs 1/1. fix는 main 테스트와 의존성을 받은 임시 사본. 기존 자동 검사 범위 변경 없음.
- 로컬 Chromium node mapui.cjs, node mtest.cjs에서 화면 7종(320~1920px), 6개 지도, 국가 선택·교역·10년 진행·비교·개명·드래그 중 권능 방지·풍년·되감기 확인. node pinch.cjs에서 두 접점 입력과 가로 전환, 국경 보기, 사건 열기 확인. 실제 iOS와 전체 CI는 미확인. 다음은 실제 태블릿에서 비교 제스처 및 지도 글자 크기 확인.

game/another-earth-map-first 미병합·미배포.


### 도시와 마을 [PR #911](https://github.com/revernus-dev/kidscade/pull/911)

- 확대 시 도시 주변에 길과 생활 풍경을 추가해 달라는 요청. games/another-earth/atlas.mjs, app.mjs, index.html 및 tests/another-earth-roads.test.mjs 변경. 기존 지도와 지역 인구를 활용해 수도에서 같은 영토 안으로 길을 연결하고 국경 변화 시 다시 계산. 주민·수레·시장·풍차·연기는 시각 효과이며 경제 엔진은 유지.
- 1차 확대에서 산과 마을 중첩 확인. 2차 지형을 옮기고 중간 영토와 물을 지나는 경로 제외. 3차 밭과 풍차 반복을 줄임. node --test tests/another-earth* fix/tests/another-earth-event-focus* 18/18. 로컬 Chromium node towns.cjs 확대 화면 확인, node mtest.cjs 7개 크기·6개 지도·교역·비교·개명·풍년·되감기, node pinch.cjs 두 접점 확대·회전·국경 보기·사건 통과. 실기기와 전체 CI 미검증. 다음은 저사양 태블릿의 확대 재생 성능 점검. game/another-earth-map-first 미병합·미배포.


### 전선과 자연의 힘 [PR #911](https://github.com/revernus-dev/kidscade/pull/911)

- 전쟁과 재해 연동 요청. games/another-earth의 engine.mjs, calamities.mjs, frontier.mjs, app.mjs, index.html, style.css와 tests/another-earth-frontier.test.mjs 변경. 전선 예측·집결·진군·교전·방어 성공, 지역 범위 확인 후 7종 권능 적용, 월 생산량·인구 및 공격과 방어에 영향. 기존 지도와 엔진 재사용. 실제 시간 재충전은 새 권능만 적용.
- 1차 지도 가장자리 전투 여백과 동일 화산 반복 확인. 2차 카메라와 분화구 조정. 3차 세로 전선의 양측 표시 겹침을 분리하고 Chromium node battlepreview.cjs 재확인. node --test tests/another-earth* fix/tests/another-earth-event-focus* 23/23, phase 7 game boundaries 1/1. 동아시아 1483 지진 개입으로 첫 점령 결과 변화와 재현 확인. 로컬 node storm.cjs 7종 범위·발동·재충전 잠금, node mtest.cjs와 node pinch.cjs 통과. 전체 CI와 실제 iOS 미확인.
- 기존 4년 판정에 맞춘 예상 전선이며 독립 등으로 예정 충돌이 바뀔 수 있음. 독립 부대 AI·난민 이동 없음. 다음은 모바일 전투 밀도 검토. game/another-earth-map-first 미병합·미배포. 비용·학생 기록·운영 DB 변경 없음.


### 검색 대표 이미지 [PR #911](https://github.com/revernus-dev/kidscade/pull/911)

- 검색에 기본 이미지가 표시되던 another_earth의 data/games.json cover에 assets/gate-image/another_earth.svg 연결. 640×360 지구·성·범선·화산을 직접 제작. 외부 의존성과 유료 API 없음. 다른 게임 변경 없음.
- node cover.cjs에서 로컬 Chromium 렌더링 확인. node searchcover.cjs에서 실제 game-cover-placeholders.js로 154px 카드의 명시적 경로와 카탈로그 조회 경로 모두 640×360 로드 확인. 운영 검색 화면은 배포 후 확인 필요. game/another-earth-map-first 기록 당시 미병합·미배포. 병합 승인됨.
