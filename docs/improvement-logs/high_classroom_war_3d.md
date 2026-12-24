# 교실전쟁 3D — 개선 이력

- 게임 ID: high_classroom_war_3d · 기존 게임별 로그 없음. 기준 781294b.

## 작업 기록

### 2026-12-13 — 8차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 삐죽 머리 — 첫 보스 격파 후 경기 종료. 성공 지점에 milestone 추가. 공통 정의·후보표·검사 갱신.
- 경로: games/high_classroom_war_3d/교실전쟁 3D.html
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.

### 2026-12-14 · 8차 최고 기록·실력 랭크 시범

[PR #816](https://github.com/binyoun-cberi/kidscade/pull/816) · feat/skill-ranks · 미병합, 미배포. 174개 활성 게임 분류표는 docs/skill-rank-catalog.md 참조.

- games/high_classroom_war_3d/교실전쟁 3D.html 및 classroom-war-records.js. 기존 v4 최고점과 학급 순위 유지. 실버부터 목표는 1000·2500·5000·8000·12000·20000점.
- 검토 중 적 수만으로 이른 보스 기록을 거르기 어려워 첫 48초 및 최소 간격 28초를 검증한다. 순위 조회 실패가 저장 실패로 표시되는 경로를 분리했다.

1. 기존 Worker 기록 API에 등급 환산을 연결하고 빌드 및 SQLite 등 16건 통과.
2. 계정 전환, 보스 시간, 원주율 UI 검증 보완 후 17건 통과. 최종 빌드 후 node --test tests/{game-records.test.mjs,source-owned-integrations.test.cjs,game-outcome-profiles.test.cjs,accounts.test.mjs,game-launcher.test.cjs} 총 40건 통과. health:strict, deployment-audit --strict, storage-audit --strict, architecture-ratchet 통과.
3. 로컬 SQLite와 VM 모의 검사로 실제 플레이와 기기 간 확인은 미실시. 다음은 태블릿 화면, 실제 점수 분포와 난이도 검수. 입력 일관성 검사는 자동 입력을 배제하지 못하므로 보상과 시즌 연결은 보류한다.

### 2026-12-15 · 11차 [PR #821](https://github.com/binyoun-cberi/kidscade/pull/821)

- 새싹 옷장과 씨앗 배구 1P의 V4 장식은 구입 시즌을 유지하고 계정 전환 및 만료 때 해제한다. 프로필의 별도 SVG는 미리보기 불일치를 피하려고 공통 V4 렌더러로 교체했다. 시작 시 착용 정보만 요청한다.
- 교실전쟁 3D의 지난 시즌 학급 명예의 전당은 0024 이후 기록부터 적용한다. 순위 비공개 설정과 현재 소속을 검사한다. 상위 10명 닉네임·점수만 공개한다.
- 첫 빌드는 출력 경로 중복 사용으로 실패했다. 단독 재빌드와 최종 npm run build, 배포·저장 strict, 구조 검사 통과. 단독 Node 검사 66건 중 65건 통과, V4 브라우저 1건은 google-chrome ENOENT로 실행 실패. 모의 시계·VM·SQLite로 만료, 계정 전환, 학급 이동과 순위 차단 확인. 기존 계정 변경 조합은 브라우저 파일 제외 107건 통과.
- 실제 태블릿과 배구 동작 중 장식 겹침, 좁은 옷장 화면 검수 필요. 원격 D1·병합·배포 없음.

### 2026-12-15 · [통합 PR #822](https://github.com/binyoun-cberi/kidscade/pull/822)

시즌 관련 테이블 누락에 한해 기존 개인 최고 기록을 보존하고 순위 정책 조회 불가 시 목록을 숨긴다. 0017까지의 SQLite와 Worker 라우터로 확인. 운영 마이그레이션과 실기기는 미검증·미배포.


### 2026-12-16 · 결과 화면 6게임 확대 (#853 추가)
- main b0697fd18aa0f81132bfaf42e156748f4694f43f; #853 head 5b1f754b63dba67594d49389cae7b066d117fc23, 실제 다리 Chrome 49667511682 성공, 전체 CI 당시 진행 중. 풋살 high_seed_fc_manager: 경기 승패/점수판과 최종 정규 시즌 결산, 기존 1부 우승 이벤트 및 계정 소유 조건 유지. math_pi_memory: 자리수·나선 유지, 실제 계정 저장(1000자리 한도)과 성취 영수증. high_classroom_war_3d: 실제 방어 종료·보스 업적 기존 이벤트, 기존 DOM 관찰 저장 및 반 순위 유지. 두 레거시 기록 요청에 명시적인 resultReceipt 플래그로 원자적 SP/순위 스냅샷을 연결; 기존 score 검증/기록/구버전 응답 보존. 이미 플레이 도중 획득한 원주율 milestone은 소급 표시하지 않음. DB 스키마/원격 데이터 변경 없음.
- 검증: JS/인라인/Worker 구문 검사 성공, 기존 SQLite 통합 테스트에 원주율/교실전쟁 receipt 확인 추가. 실제 최신 CI·브라우저·실계정 및 6게임 통합 플레이 미검증. 브랜치 ui/result-presentation-polish-20261216, [PR #853](https://github.com/revernus-dev/kidscade/pull/853) 갱신, 미병합·미배포. 다음: 실제 최신 CI 및 6게임 결과 검수, 추가 게임 후보 확대.
