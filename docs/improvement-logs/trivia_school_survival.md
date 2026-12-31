# 초딩 시뮬레이터 — 개선 이력

- 게임 ID: trivia_school_survival · 기존 게임별 로그 없음. 기준 781294b.

## 작업 기록

### 2026-12-13 — 8차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 청반바지 — 직접 행복왕 우승 또는 공동 우승. 성공 지점에 milestone 추가. 공통 정의·후보표·검사 갱신.
- 경로: 초딩 생존기.html
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.

### 2026-12-31 — 교실과 프로필 아바타 적용
- 요청은 초딩 시뮬레이터 리워크 1단계. 초딩 생존기.html 및 data/games.json 수정.
- 교실과 책상 4개에 기존 V4.5 아바타를 표시하고 최근 결과에 따라 표정을 바꿉니다. 공통 렌더러와 seed-pair.png를 재사용하며 실패 시 기본 아이콘을 유지합니다. 목록의 행복 목표를 100으로 정정했습니다. 게임 엔진 및 저장 형식 변경 없음.
- 임시 Node 검사(node check.cjs)로 인라인 JS 구문, Canvas 네 명 및 표정, 저장 접근 실패, 100개 시드 매 턴 JSON 왕복 및 종료 확인. Node 모의 승리창에서 패배·단독·공동 우승 보상 신호 누적 0/1/2 확인. Chromium 본체 누락으로 브라우저 검수 실패. 모바일 배치, 계정 지급, 전체 빌드 및 CI 미확인. 유료 API, 키, 과금, DB, 배포 변경 없음.
- 다음은 모바일 카드 배치와 기록 열기 확인 후 행동별 소품 추가.
- feat/school-classroom-v45 · [PR #896](https://github.com/revernus-dev/kidscade/pull/896) 미병합·미배포.

### 2026-12-31 — 행동 소품과 동작
- 초딩 생존기.html에 외부 파일 없이 Canvas 도트 소품을 추가. 결과 화면에서만 20개 행동에 따라 표시하고 동작 줄이기를 지원. 등교 SNS는 책 뒤에 휴대폰을 배치. 기존 판정 로직 유지.
- node school.cjs 실행 실패(Chromium 본체 없음). node check2.cjs 통과, 20개 행동 합성 이미지 육안 확인 후 책 레이어 추가. node integration.cjs 통과(모의 DOM, 수상 동시 발생 시 행동 소품 및 다음 화면 제거, 100판 JSON 왕복). 실제 브라우저 동작 및 모바일 배치, CI 미확인. 다음은 모바일에서 손과 소품 위치 확인.
- feat/school-classroom-v45 · [PR #896](https://github.com/revernus-dev/kidscade/pull/896) 미병합·미배포.

### 2026-12-31 — 교실과 방과 후 동네
- 초딩 생존기.html에서 기존 도트 학생과 카드 흐름을 유지하고 Canvas로 창가·책장과 동네 배경을 그림. 방과 후 11개 행동을 10개 장소에 연결. 결과의 날짜와 시간대, 집밥 메뉴를 실제 행동일 기준으로 표시.
- node scenes.cjs 임시 검사에서 20판 468회 전환과 학생별 장소 대조 통과. 배경 합성본에서 PC방과 노래방 구분이 약해 스피커와 음표 추가 후 재검사 통과. node integration.cjs 모의 DOM 20행동 및 100판 저장 형식 검사 통과. 기존 게임 모델 동일.
- node school.cjs는 Chromium 본체 누락으로 실패. 실제 모바일 카드 높이와 배경 겹침 검수가 다음 단계. 전체 CI 미확인. 외부 에셋·유료 API·DB 변경 없음.
- feat/school-classroom-v45 · [PR #896](https://github.com/revernus-dev/kidscade/pull/896) 미병합·미배포.

### 2026-12-31 — 공유 교실과 행동 선택 개선
- 초딩 생존기.html에서 교실 배경을 공통 Canvas로 교체. 방과 후 개인별 장소 유지. 행동 버튼을 격자로 배치하고 선택 후 준비도, 보상 시점과 반복 감소 표시. 성향과 누적 변화는 책상 기록으로 이동.
- node four.cjs (임시) 20개 행동의 수치·준비·반복 및 20판 468회 전환 통과. 교실 벽면 단독 렌더 확인. node integration.cjs 모의 DOM 소품 20종 및 100판 JSON 왕복 통과. node dom4.cjs 모의 DOM에서 등교 9개·하교 11개 선택지와 결과→다음 전환 통과. 게임 모델 원문 동일.
- node school.cjs Chromium 실행 파일 누락으로 실패. 모바일 실제 배치·기록창·CI 미확인. 다음은 실기 화면 확인 및 체육·학원 밸런스 검토. 유료 API, 외부 그림, DB 변경 없음.
- feat/school-classroom-v45 · [PR #896](https://github.com/revernus-dev/kidscade/pull/896) 미병합·미배포.

### 2026-12-31 — 선생님 부탁과 전략 조정
- 초딩 생존기.html에 짝수 날 직접 행동에만 나오는 부탁 6종(모두 +3 적용 대상), 기존 V4.5 선생님 초상, 체육 +22와 학원 공부 두 칸 시 집중 수업 추가. 별도 API·DB 변경 없음.
- 임시 node bench5.cjs 시드 1~1000, 공동 포함. 1차 학원 비용 3에서 공부+학원 11.2%로 상승. 2차 집중 비용 4와 부탁 순서 섞기 후 기존→최종 체육 11.8→4.9%, 공부+숙제 5.1→5.5%, 공부+학원 1.9→8.4%, 즉시 행복 6 이상 우선 후 체육 36.2→29.5%. 무작위 0.8→1.6%로 여전히 어려움.
- node --test tests/school-teacher.test.cjs 3/3 통과. 이전 PR 모델로 5턴 진행한 저장 100개를 새 모델로 완주. 임시 node four.cjs 20행동 및 455회 전환, integration.cjs, dom4.cjs, dom5.cjs 모의 렌더 통과. node school.cjs는 Chromium 실행 파일 누락으로 실패. 실기 버튼·초상 배치, 지급, 전체 CI 미확인. 다음은 모바일 검수와 초보자 선택 안내.
- feat/school-classroom-v45 · [PR #896](https://github.com/revernus-dev/kidscade/pull/896) 미병합·미배포.

### 2026-12-31 — 친구 관계와 공동 행동
- 초딩 생존기.html에 홀수 날 직접 행동 때 세 친구가 돌아가며 제안하는 활동 6종과 재회 대사 추가. 동행 시 두 학생에게만 +1~3을 적용하고 기록과 관계를 경기 안에서 저장. 일반 선택은 기존대로 처리.
- node --test tests/school-*.test.cjs 6/6 통과(신규 tests/school-friends.test.cjs 포함). 임시 node four.cjs 455회 전환, integration.cjs, dom4.cjs, dom5.cjs, dom6.cjs 모의 렌더 통과. 시드 1~1000에서 즉시 행복 6 이상 우선 후 체육 전략의 공동 포함 승률은 혼자 29.5%, 모든 초대 수락 19.2%(6005회 동행). 전략에 따른 차이로 일반화 불가.
- node school.cjs Chromium 본체 누락으로 실패. 실제 모바일 초대창, CI 미확인. 다음은 동행 시 행사 준비 진척 안내 및 화면 확인. 외부 API·DB 변경 없음.
- feat/school-classroom-v45 · [PR #896](https://github.com/revernus-dev/kidscade/pull/896) 미병합·미배포.

### 2026-12-31 — 학교 행사와 방학식
- 초딩 생존기.html에 3·6·9일 하교 후 누적 준비(최대 3)와 해당 분야 동행(1) 정산, 예상 행복과 방학식 기록 추가. 기존 저장의 지난 행사를 소급 지급하지 않음.
- node --test tests/school-*.test.cjs 10/10 통과(신규 tests/school-calendar.test.cjs 4건). 임시 bench7.cjs 여섯 전략 각 시드 1~1000, 변경 전후 각각 6000판 모두 9일 하교 도달. 변경 후 전략별 평균 10.897~11.06일. four.cjs 434회 전환 및 integration·dom4~7 모의 검사 통과. 방학식 친구 이름 조사 오류 수정 후 dom7 재확인.
- node school.cjs Chromium 본체 누락으로 실패. 모바일 방학식 스크롤·운영 지급·전체 CI 미확인. 다음은 실기 확인. 외부 API·DB 변경 없음.
- feat/school-classroom-v45 · [PR #896](https://github.com/revernus-dev/kidscade/pull/896) 미병합·미배포.

### 2026-12-31 — 브라우저 종합 검수
- 초딩 생존기.html에서 교실 벽에 내 머리가 가려지는 레이어 순서, 공동 우승 1·2위 오표기, 개인 통계에 우승자 기록이 표시되는 문제, 방학식 하단 자동 초점과 화면 밖 결과 안내 수정. 벽의 order 변경만으로 가림이 해소되지 않아 좌석 z-index로 수정 후 재촬영.
- 기본 브라우저 누락 및 Chromium 133 종료 후 프로젝트 밖에 준비한 Chromium 158로 로컬 PR 파일을 Playwright에서 실행. node review.cjs로 320/360/1100px 가로 넘침 없음. 360×740 동작 줄이기, 시드 8에서 초대 수락·선생님 부탁·자동 선택·중간 새로고침·행사 3개·10일 방학식·기록창·재시작 통과. 방학식 scrollTop 186→0, 공동 1위 두 명 확인. 1100px 기본 동작에서 1턴 및 소품 4개 확인. node --test tests/school-*.test.cjs 10/10 통과.
- 실제 iOS Safari, 배포본, 계정 지급 미확인. 다음은 CI 및 실기 확인. 임시 브라우저만 사용, 저장소 의존성·유료 API·DB 변경 없음.
- feat/school-classroom-v45 · [PR #896](https://github.com/revernus-dev/kidscade/pull/896) 미병합·미배포.

## 2027-01-01 · 태블릿 한 화면 조작 [PR #899](https://github.com/revernus-dev/kidscade/pull/899)
- 요청에 따라 초딩 생존기.html에서 720px 이상 태블릿의 상단 정보를 압축. 960px 이상 가로에서는 오른쪽에 2열, 세로에서는 교실 아래 3열로 카드 배치. 학교생활 규칙·저장·계정 변경 없음.
- 1024×768에서 첫 행동 영역 y=793~941로 화면 밖. 변경 후 234~558. 768×1024에서 하단 1035→840. node --test tests/school-*.test.cjs 10/10 통과.
- 로컬 Chromium 터치 에뮬레이션 임시 checkpad.cjs, runpad.cjs 사용. 1024×768, 1180×820, 1280×800, 760×1024, 768×1024, 820×1180에서 기록창·친구 초대·다음 확인. 동작 줄이기 시드 8로 여섯 크기를 순환하며 10일 방학식까지 진행. 행동 및 결과 버튼 중심 가림·화면 아래 이탈·가로 넘침 없음. animcheck.cjs 기본 동작 가로·세로 1턴씩 확인.
- fix/school-tablet-turn-layout. 사용자 병합 승인, 기록 시점 병합 전. 실제 iPad Safari·배포본 미검증. 다음은 실기 브라우저 도구 막대 높이 변화 확인.
