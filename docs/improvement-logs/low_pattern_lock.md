# 패턴 락

## [PR #905](https://github.com/revernus-dev/kidscade/pull/905) · 비밀 금고 리워크

기존 개선 로그 없음. 요청한 게임 리워크를 진행했습니다.

기존 18판은 모든 후보가 공개 단서를 만족해 첫 시도 정답을 확정할 수 없었습니다. games/low_pattern_lock의 index.html, game.js, style.css와 data/games.json을 변경했습니다. 6개 금고, 18개 SVG 보물, 방향·거울·기억·빈칸 추리와 직접 연결을 구현했습니다. 기존 단계 경로, 저장 키, 별 최고 기록, SDK 결과 보고와 친구 출제를 유지했습니다.

1차 모바일 터치 검사에서 보드가 노드 이벤트를 받는 구조라 노드 선택자가 시간 초과했습니다. 실제 터치 좌표로 수정해 오답 후 맞은 앞부분 유지, 성공과 다음 문제, 친구 출제와 해결 확인. 2차 긴 기억 문제 분할과 거울 규칙 추가. node --check game.js, node vault.cjs, node allvault.cjs, JSON.parse 통과. Chromium에서 360×740, 390×844, 740×360, 768×1024, 1280×800의 마지막 단계 버튼 위치와 가로 넘침 확인. 테스트 전용 타이머 가속과 정답 주입으로 18판 완료 및 새로고침 후 54별 유지, 빈칸 문제 유일성, 첫판 마우스 드래그 확인. 전체 CI·실기기·학생 반응·운영 랭킹 미검증. 키·과금·학생 기록·운영 DB·배포 변경 없음. 다음은 첫판 이탈과 기억 문제 난도 관찰.


### 2027-01-02 배포 복구 [PR #909](https://github.com/revernus-dev/kidscade/pull/909)

이전 l.id 호출 검사 실패. 실제 index+1 단계 번호와 캠페인 전송 검사. node --test --test-name-pattern 대상 6/6 통과. 브라우저 미실행. fix/restore-cloudflare-gate-908 기록 시점 병합 전, 사용자 병합 및 자동 배포 승인. 다음은 Actions 전체 검사와 배포 결과 확인. 수동 배포 및 DB 변경 없음.
