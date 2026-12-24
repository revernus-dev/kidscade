# 이야기 만들기 · high_story_builder

기존 게임별 기록 없음. main 기준 공유 문제은행 호환성 부분 검증.

### 2026-12-12 · [PR #790](https://github.com/binyoun-cberi/kidscade/pull/790) 병합 전 호환성 수정

fix/swipe-spelling-context-1212 · 공유 문제은행 변경 후 Actions 48968793532에서 tests/story-builder-spelling.test.cjs의 규칙 1300개 조건 실패. games/high_story_builder/game.js에서 빈칸을 완성 문장으로 검사하고 단어 경계를 확인한다. 기존 검사 기준 유지. 금새는 기존 별도 규칙에서도 검출되어 문맥 보호 사례로 들이키다를 검사했다. node --test tests/story-builder-spelling.test.cjs tests/swipe-spelling.test.cjs 37/37 통과, 규칙 1381개. 이야기 만들기 실기기 미검증. 다음은 기존 금새 문맥별 오검출 점검. 기록 시점 미병합·미배포.

### 2026-12-13 — 9차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 벚꽃 웨이브 — 이야기 한 편 완성. 기존 게임 이벤트 사용. 공통 정의·후보표·검사 갱신.
- 경로: games/high_story_builder/index.html, games/high_story_builder/game.js
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.
