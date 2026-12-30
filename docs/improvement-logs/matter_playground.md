# 물질 놀이터 — 개선 이력

- 게임 ID: `matter_playground`
- 주요 코드: `games/matter-playground/`
- 마지막 확인 기준: `main` 714c232594c446180ea711b07361a7180b69884b
- 최신 상태: **부분 검증** (과학 발견 21종, 업적 25개, 노드 회귀 72/72 + 업적 카탈로그 8/8 통과; 실제 브라우저·CI 미확인)
- 마지막 갱신일: 2026-12-24
- 확정된 요구: 점수·제한 시간·강제 미션이 없는 한글 자유 실험장. 기존 공개 엔진 재사용, 브라우저 안에서 계산; 실제 반응의 발견 도감과 공통 업적 연계.
- 다음 시작점: 발견 도감 PR의 CI와 로비에서 익명/학생 계정의 실제 클릭·저장·재접속을 확인하고, 갤럭시탭 세로/가로 화면을 실측.

## 현재 남은 문제

| 우선순위 | 남은 범위 | 다음 행동 |
| --- | --- | --- |
| 높음 | 클라우드 Chromium의 터치 에뮬레이션만 확인, 삼성 태블릿 실물 성능 미확인 | 보급형 갤럭시탭에서 10분, 세로·가로 전환과 다량 입자 실측 |
| 중간 | 물길은 방향 선택으로 양쪽 이동을 지원하나 실제 엔진의 역방향 동작 미검증, 물 이외 물질 미지원 | 실제 엔진 검증 및 추가 연결 검토 |
| 중간 | 학생이 놓을 수 있는 물질 49개. 목표 100~200개, 물고기·복합 기계 미포함, 펌프 및 전용 스위치 부분 구현 | 교실 피드백을 받은 뒤 확장 |
| 낮음 | 기계 저장은 블록 상태와 입자 위치, 고무 그룹을 보존하나 순간 물의 속도와 고무 장력은 재계산 | 필요하다면 형식 버전 추가 |

## 작업 기록

### 2026-12-08 — 기존 엔진을 이용한 첫 키즈케이드 버전

- 시작: 키즈케이드 카탈로그에 게임 없음. Aether Sand 원본을 Chromium에서 실행하고 물 배치 후 입자 배치를 확인.
- 사용 경로: `dot/matter-playground`. [PR #782](https://github.com/binyoun-cberi/kidscade/pull/782). 원격 CI는 이력 기록 시점에 미확정. main 병합 및 Cloudflare 배포 없음.
- Aether Sand: Ori Iscovici, MIT 코드, 원작 디자인 CC BY 4.0, 커밋 `bcbe159b171172f830e5341c4a699c03c3f0952b`. 기존 격자, 물질 반응, 열·기압·전기·바람·생태 동작을 이식. 원작의 화면, 미션, 책자와 외부 공유는 사용하지 않음. 교육용 팔레트, 흙과 씨앗, 저장 포맷, 자극을 줄인 화면은 별도 작성. 원작의 위험 물질 및 무기 관련 실험은 재료판·불러오기에서 제외.
- LiquidFun: Google LiquidFun 기반 `liquidfun-wasm@6.0.4-lf.1` (LiquidFun Play 2가 사용하는 버전). JavaScript/WASM과 라이선스만 번들링. 원본 데모의 이미지나 UI를 재사용하지 않음. 물·고무 입자, 뜨는 블록과 가라앉는 블록, 고정 받침대와 회전 물레방아 구현.
- Sandspiel은 브라우저·바람 구현 참고 후보로만 기록. Sandboxels, SunaEngine, The Powder Toy 코드를 반입하지 않음.
- 화면: 한글 UI, 터치/마우스·기본 키보드, 예제 7개, 온도·기압 보기, 멈춤/한 단계 진행, 모드별 로컬 저장과 JSON 파일 내보내기/불러오기. 카탈로그용 이미지는 브라우저에서 구동한 연못을 캡처.
- 학생 기록, 비밀정보, 유료 서비스, 서버 연산, 운영 배포 설정 변경 없음.

| 회차 | 작업 | 실제 검증 |
| --- | --- | --- |
| 1 | 두 엔진, 한글 UI, 로컬 저장 및 예제 구현 | 데스크톱 Chromium에서 전기·용암/물 반응 및 물질 작품 저장과 JSON 파일 왕복 확인. 기계 작품 불러오기에서 블록 데이터 길이 검증 오류 발견. |
| 2 | 블록 불러오기 수정, 태블릿 세로 배치, 물레방아 추가 | Chromium에서 부력(두 블록의 높이 차), 고무 그룹·블록 저장/복구, 물로 물레방아 회전 확인. 에뮬레이션 390×844 터치 드래그/가로 회전과 800×1280 레이아웃, 게임 구동 중 오류와 외부 요청 0건. 이 환경 연못 120회 평균 약 5 ms/단계+렌더링으로 실기기 수치 아님. |
| 3 | 카탈로그와 회귀 테스트 추가 | `node --test tests/matter-playground.test.cjs tests/catalog-metadata.test.cjs tests/catalog-discovery.test.cjs` 17개 통과. `npm run health:strict`, `npm run architecture:ratchet` 통과. |

- 빌드: `npm run build` 통과. Cloudflare용 정적 빌드에 게임 항목, 표지와 WASM 포함 확인.
- 빌드 결과를 로컬 HTTP로 실행해 두 모드와 저장·터치를 다시 확인했습니다. 기존 통계 API에는 로컬 응답을 사용했습니다.


### 2026-12-09 — 보내고 받는 물길

- [PR #782](https://github.com/binyoun-cberi/kidscade/pull/782)에 후속 반영. 병합·운영 배포 안 함.
- 자유 실험판에 물 받는 곳과 물 나오는 곳을 직접 놓고 물길을 열 수 있음. 빗물 수로와 물레방아 예제, 양쪽 동시 멈춤·한 단계, 연결 상태 표시, 두 실험판과 물길을 함께 저장하는 별도 슬롯 및 JSON 왕복을 추가. 기존 단일 실험 저장 형식은 계속 지원.
- 받는 실험판이 입자 9개를 모두 받을 공간이 있을 때만 보내는 쪽 물 9칸을 제거. 기름 등 다른 물질은 전달하지 않음.
- 검증: 관련 Node 테스트 18개, 카탈로그 health strict와 architecture ratchet 통과. Chromium에서 예제 물길 열고 닫기, 물레방아 회전, 멈춤/한 단계, 연결 작품 브라우저 저장·파일 복구, 휴대폰 크기 터치로 출입구 배치·화면 회전 확인. 갤럭시탭 실물 미검증.

### 2026-12-09 — 전체 검사에서 발견된 업적 분류 보완

- 자유 실험을 업적 대상에서 명시적으로 제외. 게임 목록에는 그대로 남고 업적·메달·결과 점수를 추가하지 않음. 다른 게임의 업적 등록 및 프로필 필수 검사는 유지.
- 변경 전 업적 검사 실패 재현, 변경 후 업적·결과 프로필·물질 놀이터 테스트 19개 통과. 기존 계획이 있는 게임도 제외 설정이면 업적을 등록하지 않는지 확인.

### 2026-12-10 — 배포 경로 검사 오탐 보완

- GitHub 검사에서 액체 엔진의 파일 주소 형식 비교가 실제 로컬 파일 경로로 잘못 검출됨. 엔진 파일은 건드리지 않고 두 비교식만 검사에서 구분함.
- 기존 검사에서 원본과 빌드본 오류를 재현. 수정 후 두 경로를 포함해 배포 경로 검사 통과. 실제 로컬 WASM 주소는 같은 파일에서도 여전히 오류로 검출되는 회귀 검사 포함, 관련 테스트 20개 통과.
- PR #782에만 반영. 병합·운영 배포 없음.

### 2026-12-12 — 역방향 물길

- 요청: 기존 샌드박스 개발 계속. 기준 main `0d7b215a2ead0b8840b618e786eb11e8964b6c93`, PR #782 head `d906dd8322e6671dd5caf6ee16371006cc106cc6`.
- 기존 Aether Sand 격자의 read/seedRect와 LiquidFun 입자 API를 재사용. 물길 방향을 선택하고 같은 두 포트의 역할을 뒤집도록 함. 방향 변경 시 물길을 닫아 명시적으로 다시 열게 함. 9개 단위로 빈 칸만 채우며, 고무와 제거 대기 입자는 제외하도록 설계. 기존 저장 파일의 방향 기본값은 순방향.
- 변경: waterway.mjs, mechanics.mjs, app.mjs, index.html, tests/matter-playground.test.cjs, 로그 및 INDEX.
- 검증 1: 로컬 Node 22에서 독립 물길 모듈과 모의 엔진 테스트 5개 중 4개 통과, 경계 테스트 자료의 y 좌표(36)가 테스트 높이(30)를 벗어나 실패. 검증 2: 테스트 높이를 40으로 수정하여 5/5 통과. 실제 Aether 격자를 사용하는 회귀 테스트를 PR에 추가했으나 전체 저장소 로컬 clone은 DNS 제한으로 불가하여 미실행. 실제 LiquidFun, UI·저장 왕복 및 실기기 미검증. 기존 엔진 파일은 변경하지 않음.
- 브랜치 `dot/matter-playground`, [PR #782](https://github.com/binyoun-cberi/kidscade/pull/782) 후속 변경. main 병합·Cloudflare 배포 없음. 다음: 실제 엔진에서 9개 이동·고무 제외 및 물길 방향 저장 복원 확인. 물질 추가, 복합 기계, 단일 공간 통합은 미완료.

### 2026-12-12 — 물레방아 발전 연결

- 요청: 계속 개발. PR #782 head `58123f515160ee50edb783ad014a61791aac29f2`, main 브랜치 조회 `55c6f01caa6f8d1ab0e31e8223d5b7945ce51f69` (PR 메타데이터 base는 `0d7b215`로 표시, 병합 상태는 재확인 필요). 기존 PR 브랜치만 사용.
- LiquidFun의 실제 물레방아 각속도와 Aether Sand의 기존 구리 전하 전파를 연결. 새 단자 배치/해제, 상태 표시, 빗물 발전 예제, 기존 저장과 호환되는 선택적 power 좌표. 물길 개방 시만 작동하며 어떤 물레방아든 0.35 rad/s 이상 회전하면 단자가 전하를 공급하는 놀이 모형. 실제 전압·부하·발전 에너지량은 모델링하지 않음. Aether 원본 물리 알고리즘은 그대로이고 Kidscade 어댑터만 추가.
- 로컬 Node v22.16.0에서 `node --test /tmp/matter-generator/generator.test.mjs` 6/6 통과(회전·정지·비정상 속도·구리 없음·닫힘·구버전). 독립 발전 모듈을 검증했으며 전체 저장소 git ls-remote는 DNS 실패. 실제 격자 회귀 테스트는 PR에 추가, 아직 실행 미확인. LiquidFun WASM, 실제 전구 점등·저장 왕복·브라우저·실기기 미검증. 이전 head의 quality audit 및 Destiny Dice smoke 성공, architecture 진행 중으로 조회.
- 변경: generator.mjs, waterway.mjs, mechanics.mjs, app.mjs, index.html, style.css, vendor/aether.js(어댑터), tests/matter-playground.test.cjs, 로그/INDEX. [PR #782](https://github.com/binyoun-cberi/kidscade/pull/782) 후속 변경. main 병합 및 배포 없음. 다음: 실제 발전 동작 검증 후 펌프·스위치. 물질 확장과 복합 기계는 미완료.

### 2026-12-12 — 전기 펌프와 스위치

- 요청: 계속 개발. PR #782 head `ca4f997b79a38102c83e7706b27bee18ae3d2c36`, main 브랜치 `574f19944c89535f2fe4705553598b47b97541cb`. main에는 아직 게임 미등록. 이전 head의 architecture, quality audit, Destiny Dice smoke 모두 GitHub Actions success 확인.
- 기존 물길과 Aether Sand 구리 전하를 재사용해 선택적 펌프 단자와 전용 켜기/끄기 스위치 추가. 구리선 전하가 양수이며 스위치가 켜진 경우에만 기존 9개 단위 물길 동작. 순·역방향 공통 적용. 기존 수동 물길과 저장 형식 유지. 단자 제거 시 물길을 닫아 의도치 않은 이동 방지. 예제 10개(전기 펌프 추가), 상태 표시 및 단자 저장. 별도 전기 부하나 독립 물리 펌프가 아닌 물길 제어 모형이며, 시작 시 수동 전기 또는 외부 물 공급 필요.
- 검증: Node v22.16.0 `node --test /tmp/kidscade-pump/pump.test.mjs` 8/8 통과. 독립 waterway.mjs와 모의 grid/workshop 대상: 구형 수동, 스위치 OFF, 무전하/비정상값, 구리 아닌 재료, 순방향/수신 용량, 역방향, 형식 검증, 닫힘. 실제 Aether 격자 회귀 테스트 추가했으나 이번 작업에서 아직 미실행. 브라우저, WASM, 저장 왕복 및 실기기 미검증.
- 변경: waterway.mjs, app.mjs, index.html, style.css, tests/matter-playground.test.cjs, 로그 및 INDEX. 기존 PR 브랜치 사용. [PR #782](https://github.com/binyoun-cberi/kidscade/pull/782), main 병합·Cloudflare 배포 없음. 다음: 실제 발전·펌프 연결 확인 후 관절/복합 기계. 위험 물질·결제·학생 기록·운영 설정 미변경.

### 2026-12-12 — 기계 조립 관절

- 요청: 계속. PR #782 head `bcd6bd09896d6dd3f5487170773cb9cce1bc23d8`, 최신 main `19c20ddb762077fc2ab8fea4246421709491aac5`. 이전 head architecture/quality audit/Destiny Dice smoke 모두 success 확인. 기존 브랜치 유지.
- LiquidFun 번들의 b2RevoluteJointDef 및 b2DistanceJointDef와 앵커·길이·탄성·감쇠 바인딩 존재를 확인. 두 부품을 차례로 눌러 회전 관절(중간 축), 스프링, 고정 길이 연결봉을 생성하도록 연결. 연결 상태 표시, 첫 선택 취소, 부품 삭제 시 관련 관절 해제, 최대 100개·중복/자기/고정-고정 연결 방지. 기존 저장은 links 생략 허용; 신규는 로컬 앵커와 길이 등을 저장. 예제 11개. 실제 톱니바퀴와 피스톤은 미구현.
- 검증: 연결 모듈 파일을 생성하는 동일 함수들을 JS 실행 환경에서 직접 9개 검사(구형 저장, 회전 앵커 일치, 스프링 길이, JSON 왕복, 고정/자기 연결, 중복, 잘못된 인덱스, 비정상값, 개수 제한), 모두 통과. Node v22.16.0 확인, git ls-remote는 DNS 실패. 실제 WASM/브라우저/실기기 및 실제 엔진 저장 복원은 실행하지 못함. 기존 Node 회귀 테스트에 기하 검사를 추가(원격 CI 확인 전). 엔진 번들 자체 미변경.
- 변경: mechanics.mjs, links.mjs, app.mjs, tests/matter-playground.test.cjs, 로그 및 INDEX. [PR #782](https://github.com/binyoun-cberi/kidscade/pull/782), main 병합 및 배포 없음. 다음: 실제 WASM에서 작동과 삭제 검증 후 피스톤/톱니바퀴. 학생 기록, 운영 설정, 비용 변경 없음.

### 2026-12-12 — 기어와 피스톤

- 요청: 계속. PR #782 head `d65935dee05e977ec525741611e7b88e8422d645`, main `7f9d40799b0dc66a76c9a2f65006ed9d74e8cfce`. 이전 head architecture/quality audit/Destiny Dice smoke 모두 성공 확인. 기존 PR 브랜치 유지.
- 번들의 b2GearJointDef, b2PrismaticJointDef, b2RevoluteJointDef 모터, 원형 fixture API를 확인해 재사용. 작은/큰 기어, 모터, 기어 연결, 피스톤 관절, 연결만 삭제하는 도구 추가. 기어비는 반지름 비례(2:1), 연결된 회전축의 기어 제약 사용. 실제 톱니 충돌이나 전기 모터의 에너지 모델은 아님. 피스톤은 수동 직선 이동 관절이며 유압 실린더 아님. 순환 기어 연결 및 잘못된 저장 제약 검증, 회전 각도 정규화, 기존 저장 호환, 예제 12종.
- 실제 WASM으로 기어 회전비·피스톤 이동 제한·저장 복원·연결 삭제·역방향 물 제거를 검증하는 Node CI 테스트를 추가. 이번 작업에서 로컬 Node v22.16.0 확인, raw.githubusercontent.com 접속 DNS 실패로 전체 엔진 파일 로컬 확보 불가. 테스트 실행 결과는 아직 없음. UI/브라우저·갤럭시탭 미검증. 기존 엔진 번들 변경 없음.
- 변경: links.mjs, mechanics.mjs, app.mjs, tests/matter-playground.test.cjs, 로그/INDEX. [PR #782](https://github.com/binyoun-cberi/kidscade/pull/782), main 병합 및 배포 없음. 다음: WASM CI 확인 후 실패 보완, 이후 물질·생태계 확장. 학생 기록·운영 설정·비용 미변경.

- 후속 검증: Node v22.16.0 `node --test /tmp/kidscade-gear/links.test.mjs` 10/10 통과(기어비, 단위축, 앵커, 잘못된 연결, JSON 왕복, 순환, 잘못된 비율, 잘못된 축, 각도 정규화, 구버전). Git blob SHA `bab9c485037e98f87d58b0ddba296930984ced6e` 일치. 커밋 `63184ef3c9f92d43d886ca2ff64f61b62e0a1080`의 quality audit·Destiny Dice smoke 성공, architecture 진행 중으로 조회.

## 2026-12-19 · 힘의 실험실 (분리된 시제품)

- 기존 두 실험판과 저장 형식, 게임 진입점은 유지. games/matter-playground/lab-v2/{index.html,play.mjs,world.mjs} 및 tests/matter-lab-v2.test.mjs 추가.
- 1차로 기존 LiquidFun의 물과 분말을 하나의 공간에서 자유 회전축과 제한 회전축에 떨어뜨려 양방향 응답 확인. 2차로 터치·버튼 및 동시 투입 구현. Aether 반응과 결합하지 않음.
- Node 24에서 node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 19/19 통과. 1800스텝 혼합 실험에서 1200개까지 입자 수와 경계 검증. 모의 DOM으로 독립 파일 동시 실험 150개 확인.
- 실제 화면·기기 미검증. 다음은 태블릿 입력과 프레임 시간, 연속 투입 안정성 확인. 학생 데이터·설정·비용 변경, 병합·배포 없음.

### 2.1 장치 배치 · prototype/matter-lab-v2 · PR #874

- 고정 위치였던 장치의 축을 옮기고 투입 위치도 따라가도록 lab-v2/world.mjs, play.mjs, index.html 수정. 벽·다른 장치·입자와의 겹침 차단, 터치와 방향키 미리보기 추가. 두 장치가 자리를 맞바꿔도 재료만 비울 수 있도록 새 월드 생성 시 위치를 전달.
- tests/matter-lab-v2.test.mjs 확장. node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 21/21 통과. 독립 HTML 모의 DOM에서 배치 거절·이동·키보드·동시 투입 150개 및 40회 비우기 확인. 실제 브라우저와 태블릿 미검증. 다음은 실기 터치 및 프레임 측정. 병합·배포 없음.

### 2.2 수력 공장 · prototype/matter-lab-v2 · PR #874

- 고정 수력 공장과 자유 배치를 전환하도록 lab-v2/world.mjs, play.mjs, index.html 변경. 기존 LiquidFun 기어 관절과 드럼을 사용. 1차 롤러에서 무급수 모래 쏠림, 2차 평면 벨트와 마찰·반작용 근사, 3차 분리벽으로 물의 직접 간섭 감소.
- tests/matter-lab-v2.test.mjs에 1·2배 및 좌·우·무급수 비교 추가. node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 27/27 통과. 400스텝 1배 좌·우·무급수 모래 평균 x 12.95/9.04/10.96 (시작 11). 독립 HTML 모의 DOM에서 두 기어 자동 투입 174개, 비우기, 자유 실험 150개 복귀 확인.
- 실기 화면 미검증. 다음은 태블릿 터치와 프레임 확인. 운영 설정·학생 정보·비용 변경, 병합·배포 없음.

### 2.3 모래 센서와 급수 · prototype/matter-lab-v2 · PR #874

- 고정 컨베이어와 수동 투입에 공장 좌우·높이 조절, 모래 감지 연동 외부 급수(450개 제한), 수동 차단 추가. lab-v2/world.mjs, play.mjs, index.html 변경. 빈 공장에서만 위치 조정 가능.
- 1차 기본 위치와 양 극단에서 모래 24개 투입 후 자동 개폐 확인. 2차 tests/matter-lab-v2.test.mjs에 물만 투입, 수동 차단 및 위치 검증 포함. node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 32/32 통과. 독립 HTML 모의 DOM에서 위치 변경, 24개 감지 및 303개 급수 후 닫힘, 비우기와 자유 실험 복귀 확인.
- 실제 브라우저·태블릿 미검증. 다음은 터치와 프레임 확인. 학생 정보·비용·운영 설정 변경 및 병합·배포 없음.

### 로드맵 2.1 힘과 부력 (시제품 2.3 후속) · prototype/matter-lab-v2 · PR #874

- lab-v2/world.mjs, play.mjs, index.html 변경. 자유 실험에서 물레방아·시소에 수동 각충격량 적용 및 같은 크기 다른 밀도 블록 최대 6개 투입 지원. 수력 공장 유지.
- 1차 무조작과 반시계 입력의 물·모래 평균 x 및 건조·수중 블록 높이 비교. 2차 물 900개 채우기와 블록 동시 비교 및 tests/matter-lab-v2.test.mjs 회귀 검사 추가. node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 36/36 통과. 독립 HTML 모의 DOM으로 공장 전환·급수·자유 실험 복귀·물 채우기·블록과 밀기 확인.
- 기존 Aether 반응 통합 및 실기 미검증. 다음은 태블릿 UI와 조작 검토. 학생 정보·비용·운영 설정 변경 및 병합·배포 없음.

### 로드맵 2.2 실험실 UI · prototype/matter-lab-v2 · PR #874

- lab-v2/index.html과 play.mjs의 기존 세로 배열을 실험판·계기판·도구 패널로 재구성. 좁은 화면에서 한 열로 전환. 자유 실험과 공장 제어 구분, 투입 지점 안내와 ¼배속 및 한 단계 실행 추가.
- 모의 DOM 독립 HTML 검사에서 비운 뒤 첫 투입 지연 재현. 투입 카운터 초기화 후 재검사 통과. tests/matter-lab-v2.test.mjs에 시간 조작과 모드 전환 회귀 검사 추가. node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 37/37 통과.
- 브라우저 화면·태블릿 실기 미검증. 다음은 좁은 폭 및 가로 화면에서 실제 조작 확인. 학생 정보·운영 설정·비용 변경 및 병합·배포 없음.

### 로드맵 2.3 자유 실험 물질 확장 · prototype/matter-lab-v2 · PR #874

- lab-v2/world.mjs, play.mjs, index.html에 꿀과 소금, 근접 입자 열교환, 기화·응결, 가열·냉각, 소금 용해 표시 추가. 기존 수력 공장은 물·모래 유지. 증기 상승과 용해는 교육용 근사 모형으로 포화도·잠열·실제 기체 상태 방정식 미구현.
- 1차 36입자 물 순환 확인 후 근접 검색을 격자 배열로 변경. 2차 독립 HTML 모의 DOM에서 36개 유지, 응결 64회 및 공장 전환·소금 용해 확인. tests/matter-lab-v2.test.mjs에 상변화, 용해, 꿀 회전, 공장 분리 검사 추가. node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 41/41 통과.
- 실제 태블릿·브라우저 화면 미검증. 다음은 최대 입자 수 열교환 성능 확인 및 재료 확장. 학생 정보·운영 설정·비용 변경 및 병합·배포 없음.

### 로드맵 2.3 혼합물과 결빙 · prototype/matter-lab-v2 · PR #874

- lab-v2/world.mjs, play.mjs, index.html 자유 실험에 바닥 냉동과 해동, 접촉 시 기름 부상 및 흙의 진흙 전환 추가. 근접 검색 배열 재사용. 얼음은 고정형, 부력과 진흙은 근사 모형. 공장 기능 유지.
- 1차 물 540개 결빙·해동과 혼합물 위치 검사. 2차 같은 조건의 예시 버튼 추가. 독립 HTML 모의 DOM에서 입자 900개 결빙 후 해동, 기름·물 평균 높이 0.71·0.33칸, 진흙 137개 확인. Node 1200개 혼합물 100스텝 평균 약 0.44ms(렌더링 제외). tests/matter-lab-v2.test.mjs 확장 후 node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 45/45 통과.
- 실제 화면·태블릿 미검증. 다음은 재료 확장 및 실기 검사. 학생 정보·비용·운영 설정 변경 및 병합·배포 없음.

### 로드맵 2.3 용암과 식물 성장 · prototype/matter-lab-v2 · PR #874

- lab-v2/world.mjs, play.mjs, index.html 자유 실험에 돌·용암·씨앗과 햇빛 선택 추가. 용암이 식으면 돌 입자로 바뀌고 물이나 진흙에 닿은 씨앗은 모형 온도 8~38도에서 발아. 새싹은 고정되며 햇빛에 따라 잎을 표시. 온도·성장 시간은 교육용 근사.
- 1차 건조·습윤과 명암 비교 후 2차 예시와 tests/matter-lab-v2.test.mjs 검사 추가. node --test tests/matter-lab-v2.test.mjs tests/matter-playground.test.cjs 50/50 통과. 독립 HTML 모의 DOM으로 햇빛 전환 후 새싹 6개 성장과 용암 6개 응고 확인.
- 실기 화면 및 터치 미검증. 다음은 태블릿 확인 및 전력 계통 설계. 학생 정보·비용·운영 설정 변경 및 병합·배포 없음.


### 2026-12-24 — 자유 실험 과학 도감 및 공통 업적 연계

- 사용자 요청: 용암과 모래의 유리 생성 및 발견 도감을 실제 게임에 적용하고 키즈케이드 업적과 연계.
- 시작 상태: main `714c232594c446180ea711b07361a7180b69884b`. 기존 물질 실험의 모래 열전이와 100개 이상의 발견 호출은 있었으나 `discoverRecipe`가 빈 함수였고 카탈로그에서 업적을 비활성화함. 독립 lab-v2 실험판은 대체하지 않음.
- 수용 기준: 실제 게임 엔진의 21개 반응/현상만 발견 인정, 완성 재료 직접 배치·저장 복원만으로 인정하지 않음. 중복 제거, 계정별 저장·다른 기기의 발견 합집합과 1/5/10/21개 누적 업적. 기존 자유 놀이/저장/두 실험판 유지.
- 작업 브랜치: `feat/matter-discovery-achievements`
- 관련 PR: [PR #881](https://github.com/revernus-dev/kidscade/pull/881) (검증 대기, 미병합).

| 회차 | 계획과 근거 | 실제 변경 파일 | 테스트 명령/환경 | 실제 결과 및 실패/수정 근거 |
| --- | --- | --- | --- | --- |
| 1 | 기존 반응 호출 활용, 상태 전이 이벤트 및 발견 도감 | `games/matter-playground/{vendor/aether.js,discoveries.mjs,app.mjs,index.html,style.css}` | Node 실제 엔진 결정적 시나리오 | 20/21 최초 관찰. 조류는 열린 곳에서 물이 흩어짐; 물이 유지되는 수조로 시나리오 수정 후 21/21 관찰 |
| 2 | 매우 뜨거운 용암의 모래 접촉 유리 생성, 개별/누적 업적, 계정 복원 | 위 게임 파일, `data/games.json`, `achievement-{catalog,state}.js`, `app/features/achievements/game-outcome-profiles.js`, `worker/student-goals.mjs` | `node scripts/build-student-goals.cjs --check`, 엔진·업적 테스트 | 뜨거운 용암 유리 생성/냉각 용암 제외, 25개 목표 및 전체 594개 서버 목표 생성 일치; 서로 다른 기기의 발견 합집합으로 누적 업적 확인 |
| 3 | 계정 전환 직전에 큐에 들어간 메시지 방지, 로비 복원 및 도감 마운트 | `index_base.html`, `tests/{matter-playground,achievement-system,student-recovery}.test.cjs` | `node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs tests/game-outcome-profiles.test.cjs tests/student-recovery.test.cjs` 및 업적 시스템의 카탈로그·갤러리·SDK 표본 8개 | 72/72, 8/8 통과(표본 실행). 도감 마운트 모의 DOM, 실제 엔진 및 WASM, 다른 기기 목표 복원 검증. Chromium 실행 시 본체 파일 미존재로 실제 브라우저 실패 |

- 최종 검증 상태: **부분 검증**. 21개 관찰 도감 및 25개 업적 등록, 동일 반응 중복 제외, 1/5/10/21단계 도전. 용암과 모래의 반응은 놀이용 근사 모형이며 실제 유리 제조 과정이 아님. 직접 URL에서는 세션 중만 도감 표시; 로비 실행에서 기존 계정 목표 동기화 경로 사용.
- 남은 문제: 전체 저장소/전체 CI 및 실제 로비·태블릿 클릭/재접속 검증 미실행. 브라우저 실행 시 Chromium 본체 미존재. 학생 계정 실제 데이터와 운영 D1에는 접근하지 않음. 기존 SP·랭킹·의상 보상 정책 및 CI/배포 설정에 변경 없음.
- GitHub: topic branch [PR #881](https://github.com/revernus-dev/kidscade/pull/881) 제출 완료; 최초 코드 커밋 `c368ae91c3d3c9248bfe473018698a0bacfb8f24`. CI 미확정, main 병합 및 운영 배포 없음.
- 다음 계획: CI 및 실제 기기 검증 후 별도 승인 시 병합. 필요 시 안전한 발견 반응 추가와 도감 안내 개선.

## 2026-12-29 물질 보존 및 조작 정교화 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- 요청에 따라 기존 실험판의 물 손실·복제와 삭제 직후 저장을 우선 점검함.
- 1차 회귀 검사에서 자연 구름 포함 120칸이 122칸으로 증가하고, 막힌 소금물이 사라지고, 이동 처리한 입자가 저장됨. vendor/aether.js에서 수명 삭제를 없애고 상단 8% 이탈, 자연 구름 한 방울, 빈칸 없는 증발 보류 적용. mechanics.mjs에서 삭제 대기 입자를 렌더링과 저장에서 제외. app.mjs와 index.html에서 파일 검증 순서, 단자 좌표, 누름 시점 및 캐시 갱신.
- 2차 56/58. 분해 도감과 소금물 재가열 검사 실패. 기존 난수 순서를 유지하도록 수증기 초기 필드를 보존하고 소금물 실험은 지속 가열 중 첫 증발을 검사하도록 수정.
- 3차 실제 삭제 직후 복원과 밀폐 가열 320틱 검사까지 추가. node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 58/58 통과. node --check games/matter-playground/app.mjs 통과. 자연 구름 포함 120칸 유지.
- 다음 검증은 브라우저 터치·단자 가장자리, 화산섬 및 10만 틱 장기 물 수지. 전체 CI 미확인. 병합·배포·운영 DB 변경 없음.

## 2026-12-29 온도와 관찰 도구 개선 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- 기존 PR에 후속 개선. vendor/aether.js, app.mjs, index.html에서 가열 상한 1800°C, 읽기 전용 온도계, 용융 금속과 부산물 이름 및 상태 표시 추가. lab-v2/world.mjs에서 고온 입자의 상온 수렴, 공간 해시 경계 및 수력 모드 검사 보완.
- 1차 기존 엔진에서 새 철 용융·돌 냉각 검사 2개 실패. 적용 후 59/60 통과. 수증기가 냉각판에 도달하기 전에 응결함.
- 2차 수증기 열손실을 낮춰 60/60 통과. 3차 온도계 입력 전후 저장 상태와 변경 표시 검사 추가. node --check games/matter-playground/app.mjs 및 node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 61/61 통과.
- Chromium 본체 부재로 실제 화면 미확인. 다음은 모바일 온도계와 긴 이름의 줄바꿈 확인. 열손실 계수는 놀이용 근사값. 병합·배포 없음.

## 2026-12-29 원소 주기율표 연동 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- elements.mjs, index.html, style.css, app.mjs에 118종 원소표와 원자번호·기호·한국어 이름 검색, 온도 참고값 및 기존 6개 도구 연결. 그리기는 사용자가 위치를 정하며 관찰 전용 물질과 엔진 제한은 유지. 데이터 출처 및 CC BY-SA 3.0 표시.
- 1차 모의 DOM에서 선택 유지 검사가 마지막 도구를 은으로 잘못 고정해 실패함. 실제 마지막 선택값을 비교하도록 수정하고 비활성 버튼의 직접 호출도 차단함.
- 2차 node --check games/matter-playground/app.mjs 및 node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 62/62 통과. 이름·기호·좌표 중복, 6종 실제 그리기와 금속 5종 녹는점 일치 확인.
- Chromium 실행 파일이 없어 실제 모바일 화면 미검증. 다음은 가로 스크롤, 선택 후 포커스, 검색 키보드 확인. 병합·배포 없음.

## 2026-12-29 실험 가능한 원소 확대 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- 요청 6번 우선 적용. vendor/aether.js, elements.mjs, app.mjs, index.html에서 헬륨·흑연·니켈·백금을 추가해 실험 원소 6종에서 10종으로 확대. 기존 차단 목록 유지. 흑연의 700°C 판정은 놀이용 단순화. 기존 도감 및 업적 수 유지.
- 1차 tests/matter-playground.test.cjs와 tests/matter-lab-v2.test.mjs 65/66. 고온의 흑연 곁에서 산소의 이온화가 먼저 일어남.
- 2차 산소 업데이트에서 흑연 접촉을 우선 판정해 66/66 통과. 니켈·백금 용융 상태 저장 및 재응고, 밀폐 헬륨, 흑연과 산소 반응 검증.
- 3차 비교 예제 2개 추가. node --check games/matter-playground/app.mjs 및 node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 67/67 통과. 헬륨 1680칸 중 500틱 후 840칸 유지.
- 브라우저 본체 부재로 모바일 예제 조작과 주기율표 줄바꿈 미검증. 다음은 실제 화면 확인과 신규 관찰 도감 검토. 병합·배포 없음.

## 2026-12-29 실험 원소 14종과 빛나는 기체관 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- 원소 확대 요청. vendor/aether.js, elements.mjs, app.mjs, index.html에 질소·네온·아르곤의 이동과 방전 표시, 규소 용융·응고, 주기율표 및 온도계 연동과 기체관 예제를 추가. 기존 차단 목록 유지.
- 1차 규소 복원과 14개 도구 포함 68/68 통과. 2차 기체 검사 3개 중 2개 통과. 조명 합성 후 색과 원색이 달랐고 질소가 흰색에 가까워짐.
- 3차 빛의 강도와 색 조정. tests/matter-playground.test.cjs에서 조명 합성 후 색상 차이, 관 분리, 방전 상태 복원·소등과 기체 이동 확인. node --check games/matter-playground/app.mjs 및 node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 71/71 통과.
- 방전은 전기 도구로 연결된 같은 기체를 밝히는 놀이용 모형. 전압·압력별 실제 스펙트럼이나 반도체 회로는 구현하지 않음. 다음은 모바일 기체관 터치 및 성능 실측. 브라우저 본체 부재로 실제 화면 미검증. 병합·배포 없음.

## 2026-12-29 소금물 농도와 상태 변화 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- 과학적 정확도 개선 요청. vendor/aether.js, app.mjs, index.html에서 소금 한 알의 중복 소비와 결빙 후 소실을 수정. 4단계로 희석·농축·결빙·증발을 표현하고 온도계와 −8°C 비교 예제를 추가. 기존 소금물 저장값 0은 농도 4로 해석.
- 1차 기존 71개 통과. 신규 실험 중 해동 검사에서 과열로 수증기가 생겨 물 집계가 19/24로 나옴. 2차 얼음과 수증기가 남은 용액으로 소금을 밀어내도록 변경. 가열을 줄인 뒤에도 수증기가 발생해 온도와 상태를 직접 검사함.
- 3차 해동은 한 번만 가열하고 수증기도 물 집계에 포함한 뒤 해동 중 발생량이 0임을 별도 확인. 얼음이 양의 고온에 머무르지 않도록 융해 판정 수정. node --check 두 스크립트와 node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 75/75 통과. 얼음이 생긴 뒤 남은 소금물이 2에서 4단계로 농축됨을 확인.
- 참고 https://brineconsulting.com/brine-concentration-table/ . 농도는 상대 단위이며 임계값은 수업용 근사. 연속 농도·공정점·잠열·압력, 전기분해 등 다른 반응에서의 보존은 검증 범위 밖. 다음은 모바일 온도계 확인과 압력 모형 검토. 브라우저 미실행, 병합·배포 없음.

## 2026-12-29 주변 기압과 끓는점 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- vendor/aether.js, app.mjs, index.html에 주변 절대압 설정과 물·소금물 끓음 및 수증기 응결 연동, 작품 설정 복원, 온도계 표시, 비교 예제 추가. 무단위 압력 분포와 주변 기압 구분.
- 참고 https://www.nist.gov/system/files/documents/srd/NISTIR5078-Tab2.pdf . 주변 기압 70, 101.325, 150, 200 kPa에 물의 끓는점 90, 100, 111, 120°C 적용. 응결은 반복 전환을 막기 위해 5°C 여유를 둠. 소금물의 끓는점 상승은 기존 모형을 유지.
- 1차 77/78. 응결 대조군에서 105°C가 61°C로 식어 응결함. 2차 두꺼운 벽으로 열손실을 줄이고 전후 105°C 확인. 95·115°C 두 컵으로 구분되지 않던 표준 기압과 150 kPa 비교를 위해 105°C 추가. 관련 검사 3/3 통과.
- 3차 70 kPa, 92°C의 물과 진한 소금물 비교 추가. node --check games/matter-playground/app.mjs 및 vendor/aether.js 통과. node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 79/79 통과.
- 다음은 모바일 설정창과 열전달 검토. 실제 브라우저 미실행. 밀폐 용기 내부의 절대압 자동 산출, 잠열, 수증기 분압은 미구현. 병합·배포 없음.

## 2026-12-29 비열과 열전도 비교 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- vendor/aether.js에 19종의 대표 비열 또는 모형 추정치, 같은 질량의 칸에 가하는 가열·냉각량 및 두 재료 경계의 대칭 열 교환 적용. 나머지는 내부 기본값을 사용하며 온도계에 비열 수치는 생략. app.mjs, index.html에 비교 예제 두 개, 같은 열 주기 버튼 및 실시간 두 지점 온도 표시 추가.
- 1차 77/79. 가열·냉각량 변화로 해동과 분해 관찰 실패. 2차 tests/matter-playground.test.cjs에서 해동 가열을 1회에서 2회, 분해 가열을 16회에서 2회로 조정하고 원래 위치와 판정 유지. 두 검사 통과.
- 3차 두 예제와 단열된 구리·나무 경계의 열량 수지 검사 추가. 20°C에 같은 열을 준 직후 물 37°C, 모래 107°C. 경계 오른쪽 여섯 번째 칸에서 120틱 후 구리 41°C, 나무 20°C(정수 표시). node --check games/matter-playground/app.mjs 및 node --check games/matter-playground/vendor/aether.js 통과. node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 82/82 통과.
- 참고 OpenStax University Physics II §1.5, College Physics §14.6, FAA Aviation Weather Handbook의 석영 모래 비열. 열전도 계수는 게임 시간에 맞춘 상대값. 동일 질량 가정, 잠열·상변화·외부 열원까지 포함한 전체 에너지 보존은 범위 밖. 브라우저 실행 파일 부재로 모바일 조작과 화면은 미검증. 다음은 모바일 비교창 확인. 병합·배포 없음.

## 2026-12-29 산소 소모와 촛불 비교 · [PR #890](https://github.com/revernus-dev/kidscade/pull/890)

- 요청에 따라 구현 및 병합 진행. vendor/aether.js, app.mjs, index.html에 연결된 공기 영역별 산소 소모·환기와 촛불 3개 비교 예제 추가. 작은 컵을 열어 타는 동안과 소화 이후의 차이를 관찰. 저장 작품에 산소 필드 추가, 기존 8개 필드 작품은 21%로 시작.
- 1차 실제 엔진 검사에서 120틱에 열린 곳 21%, 작은 컵 18%, 큰 컵 19.5%. 240틱에 작은 컵만 소화, 440틱에 열린 곳만 연소. 저장·복원 및 작은 컵을 일찍 열면 연소 유지 확인.
- 2차 불활성 기체를 그렸을 때 공기 치환과 일반 불꽃의 열원·확산·소화 판정 보완. tests/matter-playground.test.cjs에 질소와 일반 화염 대조군 추가. node --check games/matter-playground/app.mjs 및 vendor/aether.js 통과. node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 86/86 통과.
- 참고 https://www.acs.org/education/whatischemistry/adventures-in-chemistry/experiments/flame-out.html . 공기는 연결된 영역에서 균일 혼합된다고 가정하고 8틱마다 갱신. 촛불의 16% 기준을 일반 화염에도 단순 적용. 정확한 시간·연료별 한계·완전한 연소 생성물 모형은 아님. 모바일 실제 조작은 브라우저 본체 부재로 미검증. 다음은 모바일 가독성 및 성능 확인. 수동 배포 및 D1 변경 없음.

## 2026-12-29 · 7·8단계 전기와 자기 · [PR #893](https://github.com/revernus-dev/kidscade/pull/893)

- 요청 및 구현 — 자유 실험판의 재료별 전기 전달과 발열을 조정했다. 전기와 자석 비교 실험에서 전지·물길 발전기, 스위치, 금속과 절연체, 염도, 전구 밝기, 자석의 극과 철가루, 전자석과 전동기를 연결했다.
- 1차 — 기존 두 테스트 파일에서 변경 전후 각각 92개 통과.
- 2차 — Node 캔버스에서 한글 글꼴과 회전 기호가 제대로 표시되지 않아 미리보기 글꼴과 기호를 조정하고 네 화면을 다시 확인했다.
- 3차 — node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 결과 97개 통과, 실패 0개. 추가 5개는 회로 비교, 자유 실험판 전도, 자석 극과 철가루, 발전기·전동기 역회전과 감속, 모의 DOM 조작을 검사한다.
- 제한 및 다음 단계 — 교육용 상대값이며 비교 실험 상태는 작품에 저장하지 않는다. 실제 브라우저와 태블릿 터치 조작 및 작은 화면 배치를 후속 검증한다. 병합·배포·D1 변경 없음.

## 2026-12-30 · 추가 원소 및 화학 반응 · [PR #894](https://github.com/revernus-dev/kidscade/pull/894)

- 아연·코발트를 주기율표, 자유 실험판, 전기·자석 실험에 연결했다. 황산 구리 수용액과 금속 4종 비교 예제 및 조합 도감 5항목을 추가했다.
- 1차 기존 검사 97개 통과. 추가 검사에서 아연의 냉각 범위가 부족해 361칸 중 358칸만 굳었고 치환 실험도 표면 55칸 중 50칸만 바뀌었다.
- 2차 냉각 붓을 네 곳에 적용하고 용액을 한 층으로 놓았다. 대각선 접촉으로 여전히 52칸만 반응했다.
- 3차 면 접촉으로 제한했다. 아연·철·코발트 각각 구리 55칸, 은 0칸과 저장 복원을 확인했다. node --check 변경 JS 모듈 4개 및 node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 101개 통과.
- 제한 및 다음 단계 — 선택한 세 반응을 0°C 이상 100°C 미만에서만 다룬다. 용액의 확산·농도 및 실제 반응 속도는 생략했다. 작은 화면에서 얇은 구리층의 가독성과 터치 조작 확인이 남았다. 병합·배포·D1 변경 없음.

## 2026-12-30 · 방사능 도구 차단 해제 · [PR #894](https://github.com/revernus-dev/kidscade/pull/894)

- 요청에 따라 우라늄·플루토늄·중성자·낙진·제어봉만 허용했다. 주기율표, 팔레트, 온도계, 조합 도감 7개를 연결했다. 기존 게임의 발광과 시간 과장을 표시했다.
- 기존 검사에서 차단 예시가 우라늄으로 고정돼 있어 계속 제한하는 나트륨으로 교체했다. 1차 두 테스트 파일 103개 통과. 피폭값을 저장하고 이전 8·9필드 작품은 0으로 읽는다.
- 새 생물이 이전 칸 피폭값을 이어받을 수 있어 생성 시 초기화했다. 2차 node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 104개 통과. 실제 기기 조작 및 대규모 반응 성능은 후속 확인 대상이다. 병합·배포·D1 변경 없음.

## 2026-12-30 · 남은 차단 재료 및 생태계 도구 개방 · [PR #894](https://github.com/revernus-dev/kidscade/pull/894)

- 남은 18종을 개방하고 생태계 8종과 슬라임을 포함한 27개 선택 도구를 추가했다. 주기율표 23개 연결. 등록되지 않은 재료와 잘못된 저장 데이터는 계속 거부한다.
- 불꽃놀이 재사용 대기 시간이 줄지 않던 문제를 수정했다. 첫 집중 검사 5/6 통과, 모의 캔버스의 save 누락으로 불꽃 렌더링이 실패했다. 그리기 API를 보완했다.
- node --test tests/matter-playground.test.cjs tests/matter-lab-v2.test.mjs 106개 통과. 재료 26개 저장·복원과 일회성 불꽃 효과 반복 발사를 검사했다. Node 실제 캔버스에 style 속성을 추가한 후 100프레임 모두 초기 화면과 달라짐을 확인했다.
- 실제 모바일 선택창 배치와 대량 효과 성능은 후속 점검 대상이다. 불꽃 비행 중 효과는 저장하지 않는다. 병합·배포·D1 변경 없음.
