# 묵생 · 붓의 정원 (ink_bloom)
2026-12-28 · [PR #888](https://github.com/revernus-dev/kidscade/pull/888)

기존 로그 없음. 터치 수묵화 요청의 첫 단계로 games/ink-bloom/index.html, 표지와 목록을 추가했다.
1. 속도와 펜 압력, 물기, 이동량 기반 붓결과 낙관, 종이 전환, PNG 저장 구현. 단일 게임 목록 사본에서 node scripts/chat-quality-report.cjs --game ink_bloom 실행, 파일 및 표지 누락 0. Chromium 실행 파일 부재로 Playwright 시작 실패.
2. 회전 후 종이 밖에 먹이 남을 가능성을 검토하여 클리핑 추가. 오래 그린 뒤 멈춰도 먹이 고이도록 마지막 이동 기준으로 변경. node --test test.cjs (저장소 tests/ink-bloom.test.cjs와 동일) 모의 Canvas 1건 통과. 느린 획/빠른 획 계산 지름 25.65/8.41px, 펜 압력 차이, 취소와 종이 전환 재생 확인.

다음은 실기 터치 지연, 회전과 저장 이미지, 반복 작업 성능 검증. 현 번짐은 반투명 중첩이며 물리 확산과 살아나는 소재는 미구현. 전체 빌드 및 CI 미확인.
