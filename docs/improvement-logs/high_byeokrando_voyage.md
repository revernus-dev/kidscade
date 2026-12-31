# 벽란도 상행기 — 개선 이력

- 게임 ID: `high_byeokrando_voyage` · 기존 로그 없음. 기준 #804 49e5768.
- 다음 시작점: 운영과 같은 항해·해전 및 실기기에서 교역장과 조타 검수.

## 작업 기록

### 2026-12-13 — 옷장 성취 보상 7차 (부분 검증)
- 요청: 게임 성취와 의상 연결. 금빛 왕관 · 총자산 12,000 이상으로 대상인 이상에 승급하세요.
- games/high_byeokrando_voyage/벽란도 상행기-launch.html 및 공통 카탈로그·후보표 수정. 초기 방문지가 많아 항구 수 제외. 런처에서 승급 처리에 연결. 기본 HTML 폴백은 미지원.
- tests/achievement-system.test.cjs 해당 판정 구간을 V8 모의 실행해 성공 및 미달 제외 통과. 전체 Node·브라우저 미실행. 다음은 실제 게임에서 merchant_rank 수신 확인. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) · feature/avatar-achievement-rewards-phase1 · 미병합·미배포. 실제 옷장 잠금/계정 지급 없음.

### 2027-01-01 — 교역장·항해 조작 리워크
- 요청: 벽란도 리워크. 기준 705e48461e6b3e10617d63a0a959445488035dea, feat/byeokrando-market-helm, [PR #901](https://github.com/revernus-dev/kidscade/pull/901).
- 기존 sea.cjs에서 12종 중 청자 1개 구매 확인. 기존 런처에 exchange.js를 연결하고 거래 수량·항로·예상 차익·반품 및 거래 원가를 추가. 모르는 원가는 차익을 표시하지 않음. 2차 도착 화물 우선 표시, 예상 소문 만료, 터치 조타와 튜토리얼 문구 보완.
- node --test tests/byeokrando*.cjs 14/14. WebGL 소프트웨어 렌더링 캡처 지연 후 로컬 임시 shiptest.cjs에서 Chromium 158, Three.js r128, 인라인 대형 그림과 렌더 루프 출력 생략. 360×740, 820×1180, 1024×768, 1366×768 교역장 가로 넘침 없음. 조타 360/740/820/1024px 중심 가림 없음. 가속 입력 해제 확인. 청자 5개 반품 후 1200은, 재매입·입항 함수 호출·매도 후 2300은 저장 확인. 테스트 자금 주입으로 merchant_rank 2 SDK 이벤트 확인. 임시 previewsea.cjs에서는 3D 장면을 대체하여 교역장만 촬영.
- 이전 저장분과 창고 합산 원가 처리 테스트. 다음은 원본 삽화·실제 항해와 해전 완주, 실제 옷장 및 실기기. 미병합·미배포, 원격 DB·유료 API 변경 없음.

### 2027-01-01 항구·약도·항해 사건 개선 [PR #901](https://github.com/revernus-dev/kidscade/pull/901)
- 1차. 항구 표지, 10개 항구 약도와 시세 비교, 출항 일수 통일, 항해 사건 3종 추가. 360px에서 출항 표지와 선박 패널 겹침 확인. 임시 check.cjs의 state 참조 오류로 별도 verify.cjs 작성. 교체 전 입항 함수를 보관한 테스트에서 보상 미반영.
- 2차. 휴대폰 출항 위치와 조선소 줄바꿈 수정. verify.cjs에서 실제 교체된 입항 함수 호출. Chromium 360×740, 1024×768 원본 항구 삽화와 명주 선택 확인. 진행률 20% 주입 후 편지 수락 시 1200은 유지, 입항 후 1275은·피로 64. Three.js r128 소프트웨어 환경에서 연속 렌더 출력 생략. node --test tests/byeokrando*.cjs 16/16 통과.
- 다음은 실기기, 자연 항해·해전 완주와 외부 지도 로드 확인. 미병합·미배포.
