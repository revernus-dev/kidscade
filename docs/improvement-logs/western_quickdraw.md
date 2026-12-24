# 정오의 결투 — 개선 이력

- 게임 ID: western_quickdraw · 기존 게임별 로그 없음. 기준 781294b.

## 작업 기록

### 2026-12-13 — 8차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 은빛 구두 — 솔로 결투 승리. 성공 지점에 milestone 추가. 공통 정의·후보표·검사 갱신.
- 경로: games/western_quickdraw/index.html, games/western_quickdraw/game.js
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.


## 2026-12-16 — 시즌 게임별 순위 [PR #865](https://github.com/revernus-dev/kidscade/pull/865)
- 기준: 일반 솔로, 현상범 10명별 5승 경기 최고 점수 차 합계. SDK 완료 판정과 서버 조건·기존 시즌 최고점 집계 연동. 기존 SP 및 업적 유지.
- 검증: JS 구문 검사, V8 공통 서버 검증 및 카탈로그/SDK 모의 검사; 전체 SQLite/실브라우저 플레이 미검증. 미병합·미배포. 다음: 실제 대상 모드 완주와 다른 모드 제외, 학급/전체 순위 확인. [공통 상세](./seasons.md).
