# 공통 그래픽 도구 — 2026-12-28

- PLATFORM_ART 기존 개별 로그 없음. main 652987d9 기준. 게임 변경 없음. potato_packing은 표지만 검증에 이용.
- 요청은 비용 없는 그래픽 제작 환경. scripts/art/offline.py, pack.cjs, tests/art-offline.test.cjs, AGENTS.md, docs/ART_DIRECTION.md 및 이력 변경. 외부 생성기 없이 기존 sharp 사용.
- 1차. 640×360 표지를 임시 PNG로 변환 후 128px 시트 5527바이트 확인. python3 -I scripts/art/offline.py --test 2/2 통과. UDP 소켓 EPERM, 입력 거부와 반복 출력 검사.
- 2차. 원본과 반전본 256×128 시트 10179바이트. Chromium 실행 파일 누락으로 브라우저 실행 실패. 모의 DOM으로 재생·정지·다음 검사 추가 후 같은 명령 3/3 통과. sharp 0.35.6 사용. 지정 버전 0.35.4, 전체 빌드, 실기기 미검증.
- 다음은 지정 버전과 실제 브라우저에서 미리보기 확인 후 게임별 적용 판단. 자동 배경 제거와 동작 생성은 미구현.
- chat/offline-art-kit · [PR #883](https://github.com/revernus-dev/kidscade/pull/883) · 미병합·미배포. DB 및 유료 서비스 변경 없음.
