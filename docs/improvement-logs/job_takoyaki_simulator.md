# job_takoyaki_simulator — 개선 이력

## 2026-12-13 · 성취 보상 [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804)
- 기존 개별 기록 확인되지 않음. 사용자 요청: V4 보상 순차 연결.
- 12구 팬에서 주문 성공 및 마감. 호박 눈 후보. 실제 성공 경계 SDK 연결, 기존 저장/진행 유지.
- 공통 V8 모의 374조건 및 구문 검사 통과; 실제 브라우저/최신 CI/계정 권한 미확인. [공통 기록](./PLATFORM_AVATAR_REWARDS.md).
- 다음: 실제 게임 성공 이벤트 및 옷장 연동 검수. 미병합·미배포.

## 2026-12-14 · 5차 경량 세이브 연결

[PR #813](https://github.com/binyoun-cberi/kidscade/pull/813) · feat/bounded-cloud-save. 학생 플래그가 켜진 로비에서 게임을 열 때만 학생별 키와 수동 저장 버튼을 연결한다. 공용 키 자동 이전 및 주기적 서버 저장 없음. 이전 계정 전환·경합 오류는 재조회가 필요하다. node --test tests/{cloud-saves,takoyaki-*,accounts,game-launcher,storage}.test.* 45건 통과. 실기기 화면, 운영 API 미검증. 다음은 교실 태블릿에서 버튼 배치와 로컬 전환 확인. 미병합·미배포.
