# 누가 마피아? : 한밤의 마을 — 개선 이력

- 게임 ID: high_pass_mafia · 기존 게임별 로그 없음. 기준 781294b.

## 작업 기록

### 2026-12-13 — 8차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 실눈 — 마을 팀 승리. 기존 게임 이벤트 사용. 공통 정의·후보표·검사 갱신.
- 경로: games/high_pass_mafia/index.html, games/high_pass_mafia/game.js
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.
