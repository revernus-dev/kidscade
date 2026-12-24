# 프랙션 스미스 · high_fraction_smith

2026-12-13 · [#802](https://github.com/binyoun-cberi/kidscade/pull/802) · 이전 개별 기록 없음

- 학생 아바타 V4 단일화. 대장장이 프레임에 공통 V4 연결.
- 로컬 Edge에서 진입 HTML의 두 아바타 스크립트를 분리해 확장 코디와 걷기 프레임 생성 확인.
- [공통 검증 및 제한](./PLATFORM_AVATAR_V4.md) 참고. 전체 경기 미검증. 다음은 학생 계정으로 대장장이 프레임 확인.

### 2026-12-13 — 11차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 라일락 — 분수 주문 한 개 완성. 성공 지점에 milestone 추가. 공통 정의·후보표·검사 갱신.
- 경로: games/high_fraction_smith/index.html, games/high_fraction_smith/game.js
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.


### 2026-12-16 — 대장간 작업대 리워크 (부분 검증)
- 요청: 저품질 슬롭 게임부터 개선, 프랙션 스미스 우선. 픽셀 스타일 강제 금지, 기존 에셋 고려.
- 기준: revernus-dev/kidscade main `83a5df925cc50611c8190af5137215fd32bc9646`. 기존에는 두 부품 제작, 재단, 연산, 타이밍, 강화, 납품이 있었으나 작업대 밖 공구/재료함이 모바일에서 인물·납품대 뒤로 밀리고 연산 직후 render가 식을 지움. 실제 이전 브라우저 화면은 확인하지 못함.
- 회차 1: 작업대 안에 재료 서랍/공구 배치, 제작 중 숨김, 문서 스크롤 및 모바일 터치 영역, 양피지 주문서·철제 작업대·벡터 공방. `index.html`, `workshop-v3.css`, `workshop-interior.svg`. 기존 금속 텍스처, 손님 스프라이트, V4 아바타, 음향 및 파티클 재사용.
- 회차 2: 식과 재단 결과 지속 표시 및 목표 달성 안내, 여덟 제작품의 금속/황동 그라데이션 및 도감 표현 통일, 고유 SVG ID. `game.js`, `workshop-art.js`, `tests/fraction-smith.test.cjs`.
- 검증: GitHub 브랜치 재조회로 HTML ID 전체 보존/중복 없음, 작업대 내부 컨트롤, 단계별 숨김, 배경 연결, 업적 이벤트, 연산 결과 표시 확인. 격리 JS 런타임 new Function으로 game.js/art 문법 및 두 제품의 고유 gradient ID 확인. 실제 모듈 실행으로 산술 1, 생성 퍼즐 최단경로 36, 제작 과정 1, 8종 렌더 문자열, 재단 길이 보존 1, 진행 보상 1 통과. 전체 Node suite/CI/실기기·브라우저는 미확인; 컨테이너 git ls-remote DNS 실패. 신규 회귀 테스트 2개 작성했지만 node --test 미실행.
- 남은 문제: 전체 플레이 및 화면 스크린샷, 작은 화면에서 터치/스크롤, 제작 단계 및 납품, 카탈로그의 60초 문구(실제 90초) 수정. 공용 카탈로그와 SDK/저장 스키마는 충돌 방지를 위해 변경하지 않음. 실제 재미와 시각 품질은 아직 검증되지 않음.
- 브랜치: `feature/fraction-smith-workshop-rework`, [PR #843](https://github.com/revernus-dev/kidscade/pull/843) 작성 시 미병합·미배포. 원격 D1/학생 기록/비밀정보 변경 없음.
- 다음 시작점: CI 결과 확인 후 390px 모바일/태블릿/데스크톱에서 견습 주문 한 건 실제 완성 및 화면 검수.


### 2026-12-16 — 2차 제작 유형·의뢰 선택·품질 기록 (부분 검증)
- 요청: 1차 슬롭 리워크 이어서 진행. main `83a5df925cc50611c8190af5137215fd32bc9646` 및 PR #843 head `b80b4e97f38359ab953e83e40b54a948c2e74b7b` 확인. 해당 1차 head의 Kidscade architecture checks 성공(2차 head 결과와 구별).
- 기준 결함: 모든 제작품이 같은 1,500ms 타격 주기와 동일한 횟수; 견습 의뢰 자동 결정; 도감에 제작 수만 기록. 회차 1: 날·공구·판금·왕실 세공별 가열/타격 횟수, 타격 중심/속도/폭과 연결부 프로필 차별화. 기존 90초 러시는 기존 수치와 점수 산식 유지. 견습 납품 완료 후 해금된 다음 의뢰 3개 선택 제공, 품질 최고점 저장·도감 표시(기존 localStorage 키 유지). 회차 2: 의뢰 후보 순환으로 해금품 전체 노출 가능하게 수정, 카탈로그 60초 오기 90초로 수정.
- 변경: games/high_fraction_smith/{forge-minigame.js,order-generator.js,progress-store.js,game.js,index.html,workshop-v3.css}, tests/fraction-smith.test.cjs, data/games.json. 이전 SVG·아바타·음향 유지.
- 실제 격리 JS 실행: 제작 프로필 8개(두 부품 × 네 유형) 및 강화 적용 16개 모두 정확 타격 100점, 러시 4개 기존 프로필 확인; 해금 단계별 51개 선택 및 러시/마스터 선택 무시 34개 확인; 구형 저장 불러오기/최고점 유지 1개, 퍼즐 36개 최단경로 검증, JS 문법 및 UI 연결 확인. 회차 2 재검증: 후보 72개 검증, 8종 전체 노출, 카탈로그 JSON 및 90초 문구 확인. 신규 Node 회귀 테스트 3개 작성·문법 확인, Node 전체 suite 직접 실행하지 못함(git DNS 실패). 실제 브라우저/모바일 미실행. 최종 CI 별도 확인 필요.
- PR: [#843](https://github.com/revernus-dev/kidscade/pull/843), 기존 topic branch 유지, main 미병합·미배포. D1·학생 계정·공용 SDK·비용 변경 없음.
- 다음: 실제 플레이와 모바일 화면 검수, 프로필별 난이도와 선택 의뢰 재미 평가. 저장 품질 기록은 기기 로컬이며 이전 품질 점수 소급 불가.


### 2026-12-16 — 3차 가공 시각화 및 4차 공방 성장 (부분 검증)
- 요청: 정식 리워크 기획의 3·4차 구현 진행. main `83a5df925cc50611c8190af5137215fd32bc9646`, PR #843 2차 head `091df0ff25f38461e3e4dea09f0eacd6f4faf25c` 기준. 2차 quality audit 및 Destiny Dice standalone smoke 성공, architecture checks 취소(성공 아님).
- 회차 1: 금속 재단 전후, 결합, 절삭, 곱셈·나눗셈의 규격 변화에 같은 척도의 막대와 정확한 분수값 표시. 재단은 길이 보존, 곱셈·나눗셈은 물질 복제가 아닌 규격 변환으로 명시. 견습/마스터에서 목표 달성 표시 시간을 1.25초로 늘리고, 새 부품/재료 선택/되돌리기/주문 다시/상점 진입 시 비교를 초기화. 러시는 비교 패널 및 추가 지연 제외, 기존 산식 유지.
- 회차 2: 기존 화로·망치·납품대 강화 합계 0~6으로 공방 4등급(2회 강화마다 등급 상승)을 파생. 실제 강화 수준별 화로 및 모루 외형, 납품대 장식, 등급별 작업대/배경/주문서와 공방 등급 표시 적용. 기존 SVG 배경·CSS 설비·V4·음향·파티클 재사용. 새로운 저장 키·골드 비용·업적·게임 ID 없음. 공방 확장 및 신규 설비·제작품은 미구현.
- 변경: games/high_fraction_smith/{metal-workbench.js,progress-store.js,index.html,game.js,workshop-v3.css}, tests/fraction-smith.test.cjs 및 개선 로그/색인. 회차 3: 상점 진입 후 가공 비교가 남는 상황을 검토해 초기화 추가.
- 실제 격리 JS 실행: 유효 재단 688건 보존, 유효 연산 113건 공통 척도 및 결과 길이 검증, 강화 조합 27건 모든 등급·입력 불변, 기존 저장에서 구매 후 골드/수량/등급 보존 1건, 생성 퍼즐 36건 최단경로, 8개 JS 문법 및 HTML ID/연결·CSS 등급/러시 분기 검사 통과. Node 테스트 2개 추가(문법 확인, 직접 node --test 미실행). 실제 브라우저와 실기기 화면 검수 미실행; 최종 head CI 미확인.
- 브랜치: `feature/fraction-smith-workshop-rework`, [PR #843](https://github.com/revernus-dev/kidscade/pull/843) 업데이트. main 미병합·미배포. 학생 기록, 원격 D1, SDK, 비용 미변경.
- 다음: 실제 390px 화면에서 재단 결과 및 강화 외형 비교, 타격 타이밍 확인. 이후 생활용품·농기구부터 제작품 확장 및 특수 주문. 전체 공방 레이아웃 확장은 별도 구현.


### 2026-12-16 — 5차 제작품 40종 확장 (부분 검증)
- 요청: 직전 기획의 제작품 및 에셋 확장 진행. main `83a5df925cc50611c8190af5137215fd32bc9646`, PR #843 head `05e2f780cb38d6fd4175716803f838c8a6d854c5` 확인. 3·4차 head quality audit 및 Destiny Dice smoke 성공, architecture checks 취소.
- 회차 1: 8종 보존, 생활용품 8/농기구 6/의전·무기 8/방어구 8/장신구 6/왕실 제작품 4로 총 40종. 신규 32종 각각 부품 2개, 별도 SVG 실루엣, 재료·의뢰·해금 조건, 신규 고객 6명(기존 고객 스프라이트 재사용), 세공용 precision 프로필 추가. 해금은 누적 제작 1~40개, 기존 8종 해금 시점 유지. 견습에서만 신규 의뢰 선택 가능, 러시/마스터의 원래 8종 순서와 점수 산식 유지. 도감 6분류 필터, 기존 저장 키에서 신규 32종 수량·최고점 저장. 번호형 generic 에셋 실제 이미지 확인 불가로 임의 매핑 제외. GitHub contents로 확인한 key-yellow.png 및 gem-blue/red/green/yellow.png 재사용, 기존 금속·검/방패·아바타·소리 유지. SVG 모델은 새로 작성했으며 실제 렌더 품질 미검증.
- 회차 2: 반복 제작을 선택지에서 배제해 고정 이전 ID 기준 39종만 등장하는 테스트 실패 발견. 후보 회전에서 이전 제작품도 허용하여 수정. 이후 40종 모두 노출 확인.
- 변경: games/high_fraction_smith/{product-expansion.js,order-generator.js,workshop-art.js,forge-minigame.js,progress-store.js,index.html,game.js,workshop-v3.css}, tests/fraction-smith.test.cjs, 로그 및 색인. 회귀 테스트 3개 추가 및 기존 8종 기대값 수정.
- 실제 격리 JS 실행: 40종 × 부품 2개 모델 및 타격 세션 80건 성공, 선택 후보 6,900건 및 40종 전체 등장, 러시/마스터 기존 선택 순서 1,472건 일치, 신규 32종 저장과 기존 골드·품질·강화 보존, 생성 퍼즐 36건, JS 문법 9개 및 HTML ID/스크립트·분류 UI 연결 확인. Node 전체 테스트 직접 미실행, 실제 화면/터치 검수 미실행. 최종 CI 확인 필요.
- [PR #843](https://github.com/revernus-dev/kidscade/pull/843) 동일 브랜치에 추가; main 미병합·미배포. 공용 SDK/D1/학생 계정/비용 변경 없음.
- 다음: 실제 390px 도감·새 제작품 1건 납품 검수, SVG 품질 검토 및 특수 의뢰/품질별 반응. 신규 고객 고유 초상 및 제품별 독립 미니게임, 공방 공간 확장은 미구현.


### 2026-12-16 — 리워크 병합 후 초기화 오류 핫픽스 (부분 검증)
- 요청: 게임 불러오기 실패. 기준 main `053b1931d81153c01f3c4b4b82aa6a50a2094c5e`. PR #843 병합 완료(211429ba1296b40ca57e675b8ef2bfaae5879388); 해당 PR 최종 architecture/audit/smoke 모두 성공. 최초 배포 run 49592043650은 별도 업적 도감 클릭 테스트 실패로 배포 생략, 이후 49720979260 성공 확인. 운영 사이트 직접 조회 불가로 사용자가 본 오류와의 완전한 인과관계는 미확인.
- 재현: HTML에서 ID/버튼을 추출한 최소 DOM과 실제 10개 게임 스크립트 실행에서 `TypeError: $(...).forEach is not a function` 발생. 공구 SVG 초기화가 단일 요소 조회를 사용하여 이후 공구 리스너 및 아바타 생성이 중단됨.
- 수정: `games/high_fraction_smith/game.js` 전체 요소 조회로 교체, `index.html` game.js v10 및 `data/games.json` 진입 v2로 캐시 갱신, `tests/fraction-smith.test.cjs` 브라우저 전역 스크립트 초기화 및 3모드 시작 VM 회귀 검사 추가. 실제 격리 JS에서 같은 검사 1건(모드 3개, 공구 12개, 재료 서랍/목표값) 성공. 실제 Node VM/전체 CI 및 브라우저 미실행. 학생 기록, 공유 SDK, DB 변경 없음.
- PR [#864](https://github.com/revernus-dev/kidscade/pull/864), 브랜치 `fix/fraction-smith-bootstrap`, 미병합·미배포. 다음: CI 확인 후 병합 승인 및 기존 자동 배포 확인, 실제 사이트에서 견습 시작·공구 클릭 검수.
