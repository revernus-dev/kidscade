# 공통 아바타 V5 실험판
- 2026-12-28 · main 75bb4a16 기준 · 이전 개별 로그 없음. chat/avatar-v5-pixel-lab · [PR #885](https://github.com/revernus-dev/kidscade/pull/885) 미병합·미배포.
- 요청은 게임 변경 전 V5부터 제작. scripts/art/avatar-v5.html, avatar-v5.mjs, tests/avatar-v5-lab.test.mjs 및 이력. V4 코드 수동 입력, 지원하지 않는 부위는 표시하고 기본형 대체. 프로필 저장 및 tod_mot_chatgetda_kkwaekkori 변경 없음.
- 1차. 48px 2종, 8방향 3동작. 임시 Node Canvas 시안에서 뒷대각선 구별이 어려워 귀와 뒷머리 조정.
- 2차. node --test tests/avatar-v5-lab.test.mjs 첫 검사 1/2. 대기 변화 부족으로 호흡 높이 조정 후 2/2. 대각선 보폭 축소 후 같은 검사 2/2. 384프레임 그리기 명령의 범위 및 방향 구별 확인. node preview.mjs 임시 렌더링 및 GIF 8프레임 확인. 실제 브라우저 재생 및 전체 CI 미확인.
- 다음은 실제 브라우저의 코드 입력 및 프레임 재생, 헤어와 장비 추가, 작은 표시 크기의 식별성 검증. 전체 코디 호환과 게임 적용 전 단계.

## 2026-12-28 · V4 원화 기반 정면 연구
- main 75bb4a16에 개별 로그 없음. 위 #885 기록만 이전 실험 브랜치에서 인계. 48px 실험 코드 제외. chat/v5-front-study · [PR #886](https://github.com/revernus-dev/kidscade/pull/886) 미병합·미배포.
- scripts/art/v5-front.html, scripts/art/v5-front.mjs, 이력 및 색인. V4 원본 보존, 새싹 숏컷과 리본 웨이브의 정면 의상 두 벌을 비교. 운영 변경 없음.
- 1차. 임시 Node 렌더러의 구문 연결 오류 수정 후 실제 seed-pair.png로 렌더링. 가방과 손이 겹치고 양말 선이 넘침.
- 2차. 가방 위치와 크기 조정, 양말 선 제거. node verify-front.cjs 임시 Canvas 검사에서 두 코디 모두 원본 일치, 차이, 반복 재현, 원본 복원 통과. node compare.cjs 결과 육안 확인. 브라우저와 CI 미검증.
- 정면 전용. 다음은 디자인 검토 후 고정 좌표를 부위별 기준점으로 전환하고 작은 크기에서 확인.

## 2026-12-28 · 8방향 정지 시안
- main 75bb4a16, chat/v5-front-study [PR #886](https://github.com/revernus-dev/kidscade/pull/886) 후속. scripts/art/v5-turn.mjs, v5-front.html, 로그 및 색인 변경. V4 및 실제 게임 변경 없음.
- 1차. node turns.cjs 임시 Node Canvas 렌더링에서 뒤쪽 머리카락 회전 기준 오류와 가방 직사각형 경계 확인. 뒷머리와 소품 클리핑 수정.
- 2차. 새싹 중복과 긴 머리 절단 확인. 원본 머리와 리본을 재사용하고 대각선 경계를 수정. 정면은 기존 front 호출 유지.
- 3차. node verify-front.cjs 2종 원본 복원 통과, node sheet.cjs 투명 캔버스 16장 고유성 및 가장자리 여백 확인. 실제 브라우저·전체 CI 미검증. 정면과 왼쪽 앞 유사, 대각선 좌우 장식 반전 및 옆모습 단순화가 남음. 움직임 전 방향별 디자인 검토 필요. 미병합·미배포.

## 2026-12-28 · 방향별 자체 검토 및 수정
- chat/v5-front-study / [PR #886](https://github.com/revernus-dev/kidscade/pull/886), 기준 d942ae66. scripts/art/v5-turn.mjs와 이력, 색인 변경. 미병합·미배포.
- 1차. 이전 앞 대각선은 정면을 압축해 축소 시 구분이 어려웠다. 얼굴과 몸통, 발 깊이, 가방 기준점 분리. 임시 node turns.cjs에서 겹친 손 및 사각 리본 경계 발견.
- 2차. 가까운 팔 중복 제거, 신발과 소매 및 머리카락 결 추가. 옆모습 끈이 팔 뒤로 사라져 가방이 떠 보였고 꽃 장식이 일부 잘림.
- 3차. 가방 끈과 꽃 리본을 별도 경로로 그림. node --check scripts/art/v5-turn.mjs, 임시 node turns.cjs, node refined.cjs(16장 여백·고유성), node verify-front.cjs, cmp 정면 2장 일치 통과. node compare-v5.cjs 및 624px 폭 전체 시트 육안 확인.
- 남은 점. 대각선 얼굴과 천의 음영이 정면보다 단순함. 실제 브라우저와 태블릿·전체 CI 미검증. 게임 및 계정 변경 없음.
