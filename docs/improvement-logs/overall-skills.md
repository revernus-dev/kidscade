# 2026-12-15 · 종합 랭크와 학급 순위

기존 종합 랭크 로그 없음. [PR #818](https://github.com/binyoun-cberi/kidscade/pull/818)은 #817 기반 초안이다.

1. 계정 메뉴를 열 때만 본인 기록을 조회한다. 기존 game_records에서 모드와 지표가 일치하는 여섯 게임을 집계한다. 액션·기억·국어·설계·스포츠별 최고 실력 점수 평균을 내림하며 다섯 분야 미만은 배치 전이다. 만점 직전 반올림 승급과 스포츠 중복을 방지했다.
2. 교사 세션의 학급에만 순위 설정을 적용한다. 0021 마이그레이션 필요. 기존 공개 유지, 끈 학급만 저장한다. SQLite에서 학생 변경 요청과 외부 출처 차단, 순위 끄기·복원 및 개인 기록 불변 확인. 이미 열어 둔 화면은 다음 조회부터 변경된다.
3. node --test tests/{game-records,accounts,class-teacher-accounts,teacher-management}.test.mjs tests/{account-ui-observer,game-launcher}.test.cjs 53건 통과. 앞선 동기화·저장·가입·Google 작업과 로컬 조합 후 student-revision, cloud-saves, class-invites, student-recovery, profile-history를 더해 96건 통과. 게임 실행기의 의도적 저장 실패 모의 로그가 출력되며 검사는 통과했다. npm run build, 배포 및 저장 strict 검사, architecture-ratchet 통과.

실기기·운영 D1 미검증. 다음은 좁은 화면의 계정 버튼과 교사 설정 검수, 분야 선택폭 확대. 시즌·보상 미연결. 병합·배포 없음.


## 2026-12-16 — 실력 랭크·시즌 프로필 개편
- 기준 main 83a5df925cc50611c8190af5137215fd32bc9646; 공통 UI 요청. 기존 460px 팝업을 최대 900px 반응형 프로필로 변경. 7등급 SVG 엠블럼, 배치/승급 진행률, 서버가 실제 선택한 다섯 분야, 게임별 다음 목표, 시즌 남은 기간 및 누적 SP, 기존 상점과 현재 장식/교사 경쟁 설정/지난 시즌 학급 명예의 전당 유지. 날짜 KST. 순위 지원 10게임과 종합 실력 반영 6게임을 구분. 잔액으로 누적 SP를 표시하지 않음.
- 변경: app/platform/skill-profile.js, tests/season-shop.test.mjs, 본 로그 및 INDEX. 기존 서버/API/DB/보상·권한 규칙 유지. 신규 외부 에셋 없음. 엠블럼은 SVG 도형. 실제 화면 및 전체 CI 검증 필요. PR·검증 결과 후속 기록.

- 2차 검토: 공통 버튼 스타일이 활성 탭 테두리를 덮지 않도록 선택자 우선순위 수정, dvh 미지원 fallback, 분야와 종합 반영 문구 동시 표시. 서버 실제 랭크 함수와 일치하는 검증 및 계정 전환·지난 시즌 응답·교사 설정 모의 DOM 회귀 추가.

- 실제 검증: 변경 JS/테스트 ESM 구문 변환 후 new Function 검사 성공. 신규 테스트 2개를 JS 도구에서 실제 Worker overallSkills 및 Node vm/assert/DOM/fetch 모의로 실행 2/2 통과. 첫 실행의 모의 vm 변수 이름 충돌 수정 후 재실행 성공(제품 코드 변경 불필요). 기존 전체 Node/SQLite/브라우저·실계정 상점 거래 미실행. 랭크 임계값 UI 사본은 서버 기준 변경 시 함께 갱신. PR https://github.com/revernus-dev/kidscade/pull/845 미병합·미배포, DB 변경 없음. 다음: 실제 모바일/데스크톱 검수, 업적 도감 개편.
