# 생활월드 3D · world-v3

**현재 상태** · 2026-12-14 · 퇴역 PR [#809](https://github.com/revernus-dev/kidscade/pull/809) · 부분 검증. 다음은 학생 계정과 태블릿에서 아바타, 미션, 추천 및 옛 주소 리디렉션 확인.

2026-12-13 · [#802](https://github.com/binyoun-cberi/kidscade/pull/802) · 이전 개별 기록 없음

- 학생 아바타 V4 단일화. 숨은 구형 옷장 없이 생활월드 캐릭터 표시에 공통 V4 연결.
- 로컬 Edge에서 진입 HTML의 두 아바타 스크립트를 분리해 확장 코디와 걷기 프레임 생성 확인.
- [공통 검증 및 제한](./PLATFORM_AVATAR_V4.md) 참고. 전체 경기 미검증. 다음은 학생 계정으로 숨은 구형 옷장 없이 생활월드 캐릭터 표시 확인.

## 2026-12-14 · 씨앗 월드와 쑥쑥랜드 퇴역

- 요청과 기준: 안전한 퇴역. main 623f7d063c25af8828d1bc6d5286e2728352ffb9, 브랜치 retire/seed-world-1214, [PR #809](https://github.com/binyoun-cberi/kidscade/pull/809). 병합·배포 전.
- 1차: 카탈로그 게임이 아닌 로비 기능. garden.js에 V4가 함께 있어 통째로 제거하지 않고 아바타 스크립트 3개를 보존했다. main-bootstrap.js, index_base.html, UI 보정 2종에서 진입·구형 방·상점을 제거하고 미션과 추천을 분리. 기존 추천 버튼 연결 대상이 없어 sidebar-recommend를 복구. 월드 선물과 펫 쓰기 중단. daily-ui.js와 activity-feed.js에서 출석 친밀도를 제외하고 씨앗 보상은 유지.
- 2차: scripts/build-cloudflare.cjs에서 월드 전용 파일을 제외하고 예전 HTML 주소 세 곳을 로비 귀환 페이지로 대체. 보관용 소스와 공유 에셋, 저장 키, 계정, D1, Worker, 카탈로그 유지. 복구는 PR 변경을 되돌려 재빌드.
- 검증: 변경 JS와 로비 인라인 구문 통과. Node 24에서 node --test tests/*.cjs (임시 검증 폴더에 daily-ui와 retired-seed-world 두 파일만 복사) 6/6 통과. Node 모의 DOM에서 추천 선택지, 닫기, Enter 미션 전환, room 차단 확인. Edge headless 출력이 비어 실기기·브라우저 플레이 미확인. GitHub Actions 최종 결과는 PR 참조.
- 3차: 첫 GitHub Actions에서 빌드·아바타 계정 검사 통과, 공통 검사 2956건 통과/2건 실패. 퇴역된 상점 bind 및 씨앗 월드 모달 레이블의 기존 기대값을 보존 대상(장착 스킨 적용, 미션·추천)과 퇴역 대상 부재 검사로 교체. #806의 로그 변경을 유지. 수정 후 CI 재검증 필요, 실기기 미검증.

## 2026-12-15 · [#809](https://github.com/revernus-dev/kidscade/pull/809) 병합 검수
- main 8a6d566 기준으로 충돌 정리. 장비창과 아틀라스 최적화, 퇴역된 성장 영역 호출 제거를 유지하고 월드 배포 제외 및 옛 주소 안내를 결합.
- Node 24 daily-ui 및 retired-seed-world 6/6, build-cloudflare 구문 통과. 부분 체크아웃에 migrate-game-catalog.cjs가 없어 main-architecture 전체 로드 실패, 로비 동기화 사례만 분리 실행해 1/1 통과.
- 전체 CI 및 병합 상태는 PR 참조. 학생 계정 실기기와 운영 리디렉션 별도 확인 필요.
