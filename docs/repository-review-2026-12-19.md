# 저장소 점검 · 2026-12-19

## 배포 구조

[빌드 스크립트](../scripts/build-cloudflare.cjs)는 git ls-files로 추적 파일을 읽고 제외 규칙을 적용한 뒤 dist에 복사합니다. [빌드 명령](../package.json)은 이후 게임 연동, 음원 주입, 개별 게임 처리와 로비 마무리를 실행합니다.

1. 먼저 루트의 리포트 JSON과 legacy/ 파일이 최종 dist에 남는지 목록을 비교합니다. 두 종류 모두 최초 복사 단계에서 일괄 제외되지 않습니다. 런타임 참조가 없는 보고서부터 docs/ 이전을 검토합니다.
2. world-v2/, world-v3/, life-world.html은 최초 복사에서 이미 제외됩니다. 삭제 전 과거 링크와 빌드 입력 여부를 별도로 확인합니다.
3. 루트 HTML·JS는 기존 URL과 상대 경로를 유지합니다. 이동은 한 기능씩 진행하고 로비 진입, 게임 실행, 기록 복원과 교사 화면을 전후 비교합니다.

## 열린 PR 44건 중 초안 16건

GitHub 제목과 변경 파일 목록을 조사했습니다. 공통 경로는 검토 순서를 정하는 단서입니다. 충돌 여부와 main 반영 여부는 패치별 확인이 필요합니다.

- 먼저 #823과 #822의 계정 전환과 로그아웃 동작을 현행 코드와 대조합니다.
- 이어서 #781·#780, #761·#668·#641, #397·#372를 묶어 후속 작업에서 빠진 변경을 찾습니다.
- 동일 동작이 확인된 경우 대체 커밋과 검증 근거를 남기고 종료를 검토합니다. 고유 변경이 남으면 최신 main에서 분리 검토합니다.

### 여러 PR이 수정한 경로 상위 5개 (문서 제외)

- `scripts/run-ci-tests.cjs` (11건) — #822, #820, #814, #813, #810, #791, #641, #612, #237, #195, #180
- `account-client.js` (10건) — #822, #818, #815, #814, #813, #812, #810, #791, #278, #202
- `data/games.json` (9건) — #781, #780, #712, #662, #639, #612, #278, #237, #223
- `worker/accounts.mjs` (6건) — #822, #815, #812, #810, #791, #278
- `worker/game-records.mjs` (6건) — #822, #821, #820, #819, #818, #817

### 개별 확인 목록

| PR | 상태 | 변경 파일 수 | 대표 경로 | 다음 확인 |
| --- | --- | ---: | --- | --- |
| [#823 Google 학생 가입·연결 시 탭 간 계정 혼동 방지와 Wrangler 변수 유지](https://github.com/revernus-dev/kidscade/pull/823) | 초안 | 11 | `.github/workflows/deploy-cloudflare.yml` | 계정 전환과 배포 설정을 분리 검토 |
| [#822 12차 · 계정·클라우드·시즌 통합 검증 및 공용 기기 로그아웃 보호](https://github.com/revernus-dev/kidscade/pull/822) | 초안 | 48 | `account-client.js` | 공용 기기 로그아웃 후 이전 계정 복원 여부 확인 |
| [#821 11차 · 새싹 옷장·씨앗 배구 시즌 장식과 교실전쟁 학급 명예의 전당](https://github.com/revernus-dev/kidscade/pull/821) | 초안 | 16 | `app/features/avatar/avatar-v4-runtime.js` | 현행 시즌 장식과 대조 |
| [#820 10차 · V4 랭크 프로필용 시즌 SP 상점과 기간제 장식](https://github.com/revernus-dev/kidscade/pull/820) | 초안 | 8 | `app/platform/season-shop.js` | SP 구매 및 만료 규칙 대조 |
| [#819 9차 · 한국 학사 시즌별 개인 최고 기록과 SP 적립 내역](https://github.com/revernus-dev/kidscade/pull/819) | 초안 | 8 | `app/platform/personal-rank.js` | 시즌 경계의 최고 기록 대조 |
| [#818 8차 · 학생 종합 랭크와 교사용 학급 순위 설정](https://github.com/revernus-dev/kidscade/pull/818) | 초안 | 9 | `account-client.js` | 학급 순위 공개 설정 확인 |
| [#817 8차 후속 · 배구·풋살·맞춤법·다리 게임 개인 랭크](https://github.com/revernus-dev/kidscade/pull/817) | 초안 | 18 | `app/platform/personal-rank.js` | 네 게임 점수 기준 대조 |
| [#815 7차 · 학생 Google 로그인과 기존 ID 연결, 학급 코드 가입](https://github.com/revernus-dev/kidscade/pull/815) | 초안 | 9 | `account-client.js` | 기존 ID 연결 흐름 대조 |
| [#814 6차 · 교사 발급 학급 코드·QR 및 학생 자율 가입](https://github.com/revernus-dev/kidscade/pull/814) | 초안 | 8 | `account-client.js` | 학급 초대 만료와 재가입 확인 |
| [#813 4~5차 · 경량 클라우드 저장 API와 두 게임 수동 저장 연결](https://github.com/revernus-dev/kidscade/pull/813) | 초안 | 15 | `account-client.js` | 저장 버전 호환 확인 |
| [#812 학생 업적 560개와 즐겨찾기·최근 게임·출석·미션 동기화](https://github.com/revernus-dev/kidscade/pull/812) | 초안 | 7 | `account-client.js` | 현재 업적 ID와 동기화 범위 대조 |
| [#811 174개 게임 저장 방식과 클라우드 이전 후보 조사](https://github.com/revernus-dev/kidscade/pull/811) | 열림 | 3 | `scripts/cloud-save-audit.cjs` | 조사 문서와 최신 게임 목록 비교 |
| [#810 학생 계정 저장 시 원본 버전 및 로그인 ID 검증](https://github.com/revernus-dev/kidscade/pull/810) | 초안 | 12 | `account-client.js` | 동시 저장 시 버전 검사 확인 |
| [#792 캐릭터 꾸미기를 2D로 단순화하고 3D 제작 메뉴 분리](https://github.com/revernus-dev/kidscade/pull/792) | 열림 | 8 | `avatar-integration.js` | 현행 V4 옷장과 비교 |
| [#791 공용 기기 계정 보호와 학급 관리 종료 및 2D 옷장 동기화 수정](https://github.com/revernus-dev/kidscade/pull/791) | 열림 | 10 | `account-client.js` | 학급 종료 후 기록 유지 확인 |
| [#789 마춤뻡 뀌주: 문제 검수 및 1,681문항으로 확장](https://github.com/revernus-dev/kidscade/pull/789) | 열림 | 5 | `data/spelling-quiz-context.js` | 현행 문제 은행과 문항 차집합 확인 |
| [#781 운전면허시험장을 우리 동네 운전 연습으로 전면 교체](https://github.com/revernus-dev/kidscade/pull/781) | 열림 | 15 | `achievement-catalog.js` | 780과 교체 범위 비교 |
| [#780 운전면허시험장: 첫 주행·주차 조작 개선 및 신호 판정 수정](https://github.com/revernus-dev/kidscade/pull/780) | 열림 | 7 | `data/games.json` | 781에서 주차 개선 유지 여부 확인 |
| [#761 못 찾겠다 꾀꼬리: 버스보다 살아 있는 동네 — 생활 사건 12종과 주민 교류](https://github.com/revernus-dev/kidscade/pull/761) | 열림 | 9 | `games/tod_mot_chatgetda_kkwaekkori/README.md` | 668·641과 생활 사건 차이 확인 |
| [#760 feat: 옥수수밭 탈출 모바일 지도·조작·3D 시각 품질 개선](https://github.com/revernus-dev/kidscade/pull/760) | 열림 | 8 | `.github/workflows/architecture-tests.yml` | 모바일 조작과 CI 변경 분리 |
| [#718 《내 말 좀 들어》 v5 심화 설계: 규칙 관문 미로 60단계 청사진·검증 시제품 2종](https://github.com/revernus-dev/kidscade/pull/718) | 열림 | 6 | `games/high_rule_lab/DESIGN_V5_RETURN_MAZE.md` | 설계 자료 보존 검토 |
| [#712 feat: 유아 협동 놀이 《말랑말랑 모래섬》 추가](https://github.com/revernus-dev/kidscade/pull/712) | 열림 | 5 | `data/games.json` | 신규 게임 등록 여부 확인 |
| [#695 fix(단 하나의 인생): 역사 선택 문장과 조선 사망 기록 보완](https://github.com/revernus-dev/kidscade/pull/695) | 열림 | 7 | `games/high_one_life/biography-v328.js` | 역사 문장 수정분 대조 |
| [#672 프랙션 스미스: 재단 지름길 검증·제품별 분수 설계도·단조 차별화](https://github.com/revernus-dev/kidscade/pull/672) | 열림 | 7 | `games/high_fraction_smith/forge-minigame.js` | 현행 리워크에 없는 설계도만 검토 |
| [#670 fix: 오타 색인 미로를 학생들이 완주할 수 있게 단순화](https://github.com/revernus-dev/kidscade/pull/670) | 열림 | 4 | `games/high_ota_typographic_horror/game.js` | 완주 경로 재현 |
| [#668 못 찾겠다 꾀꼬리: 연결된 동네·실제 보행·빵집 구매·버스 승하차](https://github.com/revernus-dev/kidscade/pull/668) | 열림 | 5 | `games/tod_mot_chatgetda_kkwaekkori/README.md` | 761에 승하차 기능 포함 여부 확인 |
| [#662 담임교사 시뮬레이터: 학생 기억·맞춤 지도와 HUD 개편](https://github.com/revernus-dev/kidscade/pull/662) | 열림 | 10 | `data/games.json` | 현행 HUD와 지도 기능 대조 |
| [#641 못 찾겠다 꾀꼬리: 빵집에서 공원까지 이어지는 작은 마을 일과](https://github.com/revernus-dev/kidscade/pull/641) | 열림 | 9 | `games/tod_mot_chatgetda_kkwaekkori/README.md` | 668·761에 일과 포함 여부 확인 |
| [#639 석기 시대에서 살아남기 v15: 카드 조합 미리보기와 확장형 정리](https://github.com/revernus-dev/kidscade/pull/639) | 초안 | 5 | `data/games.json` | 조합 미리보기 대조 |
| [#635 논두렁 너머: 오래된 브라우저 검사를 실제 3D 농사 동작에 맞게 수정](https://github.com/revernus-dev/kidscade/pull/635) | 열림 | 2 | `tests/catalog-metadata.test.cjs` | 현재 농사 동작과 검사 비교 |
| [#632 타코야키 V4: 4→8→12구 확장, 주문 2개, 철판 상태·HUD 개선](https://github.com/revernus-dev/kidscade/pull/632) | 열림 | 3 | `games/job_takoyaki_simulator/빙글빙글 타코야키집.html` | 철판 확장 단계 대조 |
| [#612 feat: 이순신 — 옥포 해전 2D 해상 액션 게임 1차 버전](https://github.com/revernus-dev/kidscade/pull/612) | 초안 | 11 | `achievement-catalog.js` | 옥포 해전 게임 ID 확인 |
| [#418 Chibi v6.0: 8 volumetric hairstyles and 10 new fitted outfits](https://github.com/revernus-dev/kidscade/pull/418) | 열림 | 8 | `achievement-catalog.js` | V4 호환 에셋 선별 |
| [#397 [검수 전용] 담임교사 v76 한 교시·쉬는시간·시험 화면 및 재미/가독성 시뮬레이션](https://github.com/revernus-dev/kidscade/pull/397) | 열림 | 3 | `.github/workflows/teacher-v74-browser-audit.yml` | 372와 검수 범위 비교 |
| [#394 Fix floating Chibi hats with curved shells and hair-first seating](https://github.com/revernus-dev/kidscade/pull/394) | 열림 | 6 | `chibi/asset-manifest.json` | 현행 모자 위치 재현 |
| [#372 [검수 전용] 담임교사 v74 실제 WebGL 크롬 시각 시뮬레이션](https://github.com/revernus-dev/kidscade/pull/372) | 열림 | 7 | `.github/workflows/teacher-v74-browser-audit.yml` | 397이 대체하는 검사 확인 |
| [#278 학생 QR 빠른 로그인과 교사용 QR 카드 관리](https://github.com/revernus-dev/kidscade/pull/278) | 열림 | 11 | `account-client.js` | 학생 로그인 QR과 학급 초대 구분 |
| [#237 아바타 v3 공개 런타임 전환 + 관리자 전용 JSON 유지](https://github.com/revernus-dev/kidscade/pull/237) | 열림 | 24 | `.github/workflows/avatar-rig-tests.yml` | V4 전환 후 V3 의존성 확인 |
| [#223 Connect newly added asset packs to Kidscade games](https://github.com/revernus-dev/kidscade/pull/223) | 열림 | 18 | `data/games.json` | 에셋 출처와 실제 사용처 대조 |
| [#202 Run full browser simulation across Kidscade lobby](https://github.com/revernus-dev/kidscade/pull/202) | 열림 | 5 | `.github/workflows/architecture-tests.yml` | 현재 브라우저 검사와 비교 |
| [#195 Remove Kidscade lobby source-text surgery](https://github.com/revernus-dev/kidscade/pull/195) | 초안 | 21 | `.github/workflows/architecture-tests.yml` | 현행 로비 빌드 단계 대조 |
| [#180 Stabilize Kidscade shell before refactor](https://github.com/revernus-dev/kidscade/pull/180) | 초안 | 30 | `.github/workflows/architecture-tests.yml` | 195와 공통 셸 변경 비교 |
| [#146 Add first animated upper-clothing runtime asset](https://github.com/revernus-dev/kidscade/pull/146) | 열림 | 3 | `.github/workflows/avatar-upper-clothes-extract.yml` | 현재 의상 형식 호환 확인 |
| [#90 Cut over history and wordchain realtime to Durable Objects](https://github.com/revernus-dev/kidscade/pull/90) | 열림 | 25 | `.github/workflows/architecture-tests.yml` | 실시간 바인딩과 데이터 전환 경로 확인 |
