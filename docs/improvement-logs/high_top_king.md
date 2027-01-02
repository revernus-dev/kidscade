# 팽이왕: 불꽃 회전 — 개선 이력

- 게임 ID: high_top_king · 기존 게임별 로그 없음. 기준 781294b.

## 작업 기록

### 2026-12-13 — 8차 아바타 성취 보상 (부분 검증)
- 요청: 성취 보상 연결. 체리 바지 — 팽이 대회 우승. 성공 지점에 milestone 추가. 공통 정의·후보표·검사 갱신.
- 경로: games/high_top_king/팽이왕： 불꽃 회전.html
- V8에서 조건 미달 제외 및 달성 후보 모의 검사 통과. 실제 플레이 미확인. 다음은 로비에서 직접 조건 달성 후 업적 확인. 계정 지급 제외. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) feature/avatar-achievement-rewards-phase1 작성 시점 미병합·미배포.

## [PR #906](https://github.com/revernus-dev/kidscade/pull/906) 팽이왕 대전 리워크

기존 생존 전용 팽이왕에 CPU 2선승 대전을 추가. games/high_top_king/팽이왕： 불꽃 회전.html 및 data/games.json 변경. 기존 WebGL, 음향과 생존 기록 재사용. 바닥의 삼각형 방향과 한 동작 중복 타격 수정. 발사 위치, 방향, 돌진, 5종 팽이와 승리 부품 3종, 경기장 6종 도입.

1차 node duel.cjs 모의전에서 공격형 첫 발사만으로 12/12 승리. 2차 중심 복원과 반동 조정 후 내구도가 빨리 닳아 3차 충돌 임계값, 방어와 지속형 조정. node topsim.cjs의 최종 900판 모의실험(6개 경기장 × 5종 × 2전략 × 15회)에서 클래식 추적 전략 평균 15~19초. 공장 지속형은 추가 입력 없이 9/15승으로 후속 조정 필요. node verifyduel.cjs에서 390×844, 740×360, 1024×768, 360×740 로컬 Chromium WebGL 확인. 강제 경계 조건으로 링 아웃·파츠 파괴·회전 정지, 2:1 우승과 첫 부품, 일시정지, 생존 149.99초에서 150초 전환 및 마우스 한 번 타격 확인. JS 구문 및 JSON 파싱 통과. 실기기, SDK 실제 보상 지급, 전체 CI 미검증. 유료 API, 키, 학생 기록, DB 및 배포 변경 없음.


### 2027-01-02 [PR #910](https://github.com/revernus-dev/kidscade/pull/910)

배포 복구 #909 후 Actions #2968 회귀 검사 3181개와 브라우저·시뮬레이션 65개가 통과했으나 저장 키 1개가 미분류. kidscade-storage.js에 팽이왕의 기존 승리 횟수 키만 등록. 값·기존 키·저장 방식·검사 강도·키와 결제·학생 기록·DB·배포 설정 변경 없음. node scripts/storage-audit.cjs --strict 로컬 부분 사본에서 미분류 1→0, node --check kidscade-storage.js 통과, node --test tests/storage.test.cjs 6/6 및 #909 대상 검사 6/6 통과. 브라우저 미실행. 다음은 전체 배포 워크플로 확인. fix/cloudflare-storage-top-king 기록 당시 미병합, 배포 복구 병합 및 자동 배포 승인.
