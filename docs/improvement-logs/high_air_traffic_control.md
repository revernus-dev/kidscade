# 관제탑 시뮬레이터 — 개선 이력

- 게임 ID `high_air_traffic_control` · games/high_air_traffic_control/
- 2027-01-02 · main 기존 게임별 로그 없음. [PR #914](https://github.com/revernus-dev/kidscade/pull/914) · game/atc-flight-paths
- 부분 검증. 다음은 초6 학생이 설명 없이 첫 경로와 교차를 해결하는지 관찰하고 실제 태블릿에서 손가락 가림 확인.

## 초6이 이해할 수 있는 관제와 전략성 유지

요청에 따라 index.html, style.css, game.js, simulation-core.js 및 tests/air-traffic-control.test.cjs 변경. 기존 Canvas와 SDK를 유지. 새 외부 의존성과 유료 호출 없음.

1. 기존 30Hz 모의 실험에서 2초 뒤 저고도만 명령하면 구역별 100/100 성공. 목적지 연결 조건 추가 후 저고도 단독은 모두 0/100. 단순 직행·저고도도 초기 수정에서는 전부 성공해 교차 항로를 추가함.
2. 교차 및 6초 예상, 응급기, 움직이는 날씨, 색과 기호, 하단 조작부 구현. 820×1180 레이더 462×308 → 806×537. 기존 착륙 검사 2건이 미연결 착륙 가정 때문에 실패해 목적지 연결 조건을 명시하고 별도 미연결 검사 추가.
3. 이륙 대기 및 교통량 조정, 첫 성공 안내 수정. 최종 100개 시드(Math.imul(2654435761,i), i=1…100)에서 등장 2초 뒤 직행·남쪽 출구만 높게, 나머지 낮게 지시하면 기초 100, 해안 99, 도시 84회 성공. 모의 조작 결과이며 학생 성공률로 해석하지 않음.
- node --test tests/air-traffic-control.test.cjs 16/16. CHROME_PATH=/tmp/chromium node tests/air-traffic-browser-audit.cjs 통과(PC, 터치, 일시정지, 결과표, 구역 변경). 로컬 Playwright 터치 모의에서 첫 굽은 항로 착륙, 동·남쪽 연결, 경고 후 고도 분리로 안전 기회 3개 유지.
- 한계는 고정된 교차 패턴, 선택 시 하단 조작부, 간략화한 관제 규칙. 학생·실기기·운영 업적 지급은 미검증. 사용자 병합 승인, 기록 시점 병합 대기. 배포 추적 제외.
