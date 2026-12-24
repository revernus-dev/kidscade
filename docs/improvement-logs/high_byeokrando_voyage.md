# 벽란도 상행기 — 개선 이력

- 게임 ID: `high_byeokrando_voyage` · 기존 로그 없음. 기준 #804 49e5768.
- 다음 시작점: 브라우저에서 최종 판정과 로비 이벤트 확인.

## 작업 기록

### 2026-12-13 — 옷장 성취 보상 7차 (부분 검증)
- 요청: 게임 성취와 의상 연결. 금빛 왕관 · 총자산 12,000 이상으로 대상인 이상에 승급하세요.
- games/high_byeokrando_voyage/벽란도 상행기-launch.html 및 공통 카탈로그·후보표 수정. 초기 방문지가 많아 항구 수 제외. 런처에서 승급 처리에 연결. 기본 HTML 폴백은 미지원.
- tests/achievement-system.test.cjs 해당 판정 구간을 V8 모의 실행해 성공 및 미달 제외 통과. 전체 Node·브라우저 미실행. 다음은 실제 게임에서 merchant_rank 수신 확인. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) · feature/avatar-achievement-rewards-phase1 · 미병합·미배포. 실제 옷장 잠금/계정 지급 없음.
