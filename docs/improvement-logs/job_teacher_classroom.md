# job_teacher_classroom — 개선 이력

## 2026-12-13 · 성취 보상 [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804)
- 기존 개별 로그 확인되지 않음. 사용자 요청: V4 성취 보상 순차 확대.
- 8일차 최종 시험 성공 시 campaign result 연결. 줄무늬 티 후보.
- 기존 게임 진행 및 저장 형식 보존. 공통 V8 368조건 및 수정 스크립트 구문 검사 통과; 실제 게임 플레이/최신 CI/계정 권한 미검증. 상세: [공통 개선 기록](./PLATFORM_AVATAR_REWARDS.md).
- 다음: 실제 브라우저 성공 이벤트 및 옷장 연동 검수. 미병합·미배포.

## 2026-12-31 · 4분 담임 도전 [PR #897](https://github.com/revernus-dev/kidscade/pull/897)
기존 8일 캠페인의 긴 플레이 시간에 대한 학생 피드백을 반영했습니다. games/teacher-classroom-sim-prototype/index.html에서 quick.html과 quick-day.mjs로 연결합니다. 실제 활동 제한 시간 합계 240초이며 결과 전환 시간은 별도입니다. 교사 업무 7, 순발력 5, 선택 4, 관찰 2, 꾸미기 2. 공통 V4.5, 학생 15명과 과목 선호 및 친구 관계 함수를 재사용합니다. 교실 물건만 전용 로컬 키에 저장합니다.

node --test tests/teacher-quick-day.test.cjs 2/2. 임시 로컬 Playwright Chromium 158 node teach.cjs로 새 모드 직접 진입, 320/360/390/740/1100px 표시, 일시정지, 20/20 완료, 새로고침 후 꾸미기 확인. node fail.cjs로 오답과 시간 초과 후 진행 확인. 가로 화면 메뉴 겹침 수정. 3D 진입부터의 통합, 실제 기기 및 학생 재미 검증, 전체 빌드·CI 미확인. 기존 캠페인 결과·계정·학생 기록·키·과금·DB·배포 변경 없음.
- 1차 완주 후 가로 배치가 마지막 학생과 겹치고 관찰이 단순 클릭에 그쳐 2차에서 메뉴 여백과 시간에 따라 변하는 단서 적용 후 재완주.
- 다음은 실제 학급에서 소요 시간과 반복 의사 확인 및 과제 변주 확대. feat/teacher-quick-day 미병합·미배포.

## 2026-12-31 · 조작과 엔딩 개선 [PR #897](https://github.com/revernus-dev/kidscade/pull/897)
- 반복 선택 문제를 줄이기 위해 quick-hands.mjs, quick-day.mjs, quick.html에 이동하는 도트 비행기, 두 번의 빨간펜 채점, 칠판 닦기를 적용. 동작 줄이기 및 채점 버튼, 칠판 키보드 지원. 20장면·240초 유지.
- 완주 64조합에서 전설 56개 쏠림 확인. 임계값만 85로 올린 모의 결과 전설 52개라 일반 과제 점수와 균형 조건 조정. 최종 전설 14·배움 16·웃음 15·화목 11·휴식 8. 실제 학생 통계 아님.
- node --test tests/teacher-quick-day.test.cjs 4/4. 임시 Playwright Chromium 158 node hands.cjs 포인터 20/20 완주, 정지·저장 확인. node touch.cjs 터치 에뮬레이션 출석·시간 초과·세 답안 손글씨 성공.
- iOS 실기, 전체 CI 및 실제 학생 재미 미확인. 다음은 급식과 자리 바꾸기 변주 검토. 캠페인·계정·DB·유료 API 변경 없음. feat/teacher-quick-day 미병합·미배포.

## 2026-12-31 · 짝꿍과 급식 [PR #897](https://github.com/revernus-dev/kidscade/pull/897)
- quick-day.mjs, quick-props.mjs, quick.html에서 자리 교환(당일 유지), 도트 식판 양 조절, 우유 배달을 구현. 20장면과 240초 한도 유지. 끌기 또는 두 번 선택 지원.
- 임시 node review3.cjs로 Chromium 158 마우스 완주 20/20. 첫 배식 그림의 단순한 색 띠를 밥알·반찬·국 건더기로 개선. node finger3.cjs 20/20, 320px 터치 에뮬레이션에서 자리 두 번 선택·배식·우유 끌기 확인. node --test tests/teacher-quick-day.test.cjs 6/6 통과.
- 실제 iOS, 학생 반응, 전체 CI 미확인. 다음은 활동 순서와 사건 다양화 검토. 기존 캠페인·계정·DB·유료 API 변경 없음. feat/teacher-quick-day 미병합·미배포.

## 2026-12-31 · 큰 화면 교실 [PR #897](https://github.com/revernus-dev/kidscade/pull/897)
- quick-classroom.mjs에 창문·게시판·책상 그림 추가. quick-day.mjs와 quick.html에서 꾸미기, 학생 동작, 상태 막대, 화면별 크기 연결.
- 1차 Chromium 출석 장면에서 학생 img 너비가 1920×1080 기준 106→219px, 1180×820에서 106→147px, 820×1180에서 106→172px. 2차 관찰 정답 동작을 시선에 맞춤. 360px 화면에서 투명 영역 10px 가로 넘침 발견. 3차 교실 밖을 잘라 해결.
- 로컬 임시 Playwright 스크립트 node wide.cjs, node finger3.cjs 각각 20/20. 자리 교환·우유 배달·새로고침 후 장식 확인. node --test tests/teacher-quick-day.test.cjs 6/6. 작은 화면(320×640, 740×360)에서 일부 장면은 세로 스크롤 가능. 다음은 실제 태블릿 및 작은 화면 높이 검토.
- 실제 기기와 전체 CI 미확인. feat/teacher-quick-day 미병합·미배포.

## 2026-12-31 · 단일 교실 전환 [PR #898](https://github.com/revernus-dev/kidscade/pull/898)
- #897 병합 뒤에도 index.html이 8일 캠페인을 열고 종례 성적과 기존 4차 시험 보상이 연결되지 않는 문제 확인. 요청에 따라 도트 교실만 유지. quick.html은 기존 링크용 이동 페이지. 전용 3D 코드·음원과 이전 테스트 제거, 공용 리소스 유지. 학생 명단·과목 취향은 class-list.mjs에 분리.
- 카탈로그와 CI 목록 수정. 종례에 shift 결과와 성공 수 점수 전송. 기존 mastery 키 유지, 새 줄무늬 티 기준은 20개 중 18개 이상. 기존 계정·기록·D1 변경 없음.
- node --test tests/teacher-quick-day.test.cjs 7/7, node --test --test-name-pattern='job and management' tests/achievement-system.test.cjs 1/1 통과. 임시 Chromium singlewide.cjs와 singlefinger3.cjs 각각 기본 주소 및 이전 링크에서 20/20, score·result 각 1회, 꾸미기 유지 확인.
- refactor/teacher-single-classroom 미병합·미배포. 전체 CI와 실제 기기, 운영 계정 순위 반영 및 보상 지급 미확인. 다음은 실계정 동기화 확인.

## [PR #907](https://github.com/revernus-dev/kidscade/pull/907) 담임교사 일상·사건 음악 요청

조용했던 4분 담임 도전에 브라우저에서 직접 연주하는 오리지널 배경음악을 추가했습니다. classroom-music.mjs의 8개 편곡을 quick-day.mjs 20개 활동에 연결하고 성공·실패 짧은 소리 및 종례 마침곡을 추가했습니다. index.html의 잠깐 쉬기에서 음악 볼륨을 저장합니다. 기존 SDK 음소거와 일시정지 및 탭 숨김에 대응합니다. 별도 음원, 유료 API, 비밀키, DB, 학생 기록, 배포 변경 없음.

node --test tests/teacher-quick-day.test.cjs 8/8. 임시 Chromium node classroomtest.cjs에서 20/20, 점수·결과 각 1회, 꾸미기 유지 확인. node musiccheck.cjs에서 소리 켬·멈춤·0%·35%·전체 음소거 전환 시 음 생성 확인 및 새로고침 후 35% 유지 확인. OfflineAudioContext에서 9개 구간을 각각 5초씩 렌더링하여 신호 확인. 실패한 대상 검사 없음. 실제 iOS, 교실 스피커 음량, 전체 CI는 미확인. 다음에는 긴 수업에서 반복 피로도 점검.


## 쉬운 미니게임 5종 난이도 조정

- 1차에 240초와 점수를 유지하면서 시험 감독에 한 번씩만 옆을 보는 학생을 더하고, 졸음은 순차 2명, 연필과 가방은 각 2개, 발표는 첫 수업 과목 구별로 변경. 임시 Chromium node teacherhard.cjs 체육 경로 20/20.
- 2차에 코드 검토에서 아직 졸지 않은 두 번째 학생만 오답에서 제외되던 문제를 찾아 동일하게 판정. node --test tests/teacher-quick-day.test.cjs 10/10 통과. 임시 Chromium node teachfast.cjs 수학 경로 20/20. 두 실행 모두 점수와 결과 각 1회, 새로고침 후 꾸미기 유지.
- 실제 학생의 난이도 체감과 iOS는 미검증. 다음에는 시험 감독과 6초 활동의 오답률 확인.
[PR #907](https://github.com/revernus-dev/kidscade/pull/907)
