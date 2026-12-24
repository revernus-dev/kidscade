# 이머전시티 — 개선 이력

- 게임 ID: high_disaster_city · 기존 게임별 로그 없음. 기준 781294b.

## 작업 기록

### 2026-12-13 — 8차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 산호 니트 — 재난 6건 이상 해결 후 종료. 성공 지점에 milestone 추가. 공통 정의·후보표·검사 갱신.
- 경로: games/high_disaster_city/index.html, games/high_disaster_city/ui.js
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.
- CI 독립 실행 검사 실패 후 SDK 원복. 종료 화면에서만 같은 출처의 부모에게 전달. 5건·6건·단독 실행 모의 검사 통과.
