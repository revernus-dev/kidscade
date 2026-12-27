# 공통 그래픽 도구 — 2026-12-28

- PLATFORM_ART 기존 개별 로그 없음. main 652987d9 기준. 게임 변경 없음. potato_packing은 표지만 검증에 이용.
- 요청은 비용 없는 그래픽 제작 환경. scripts/art/offline.py, pack.cjs, tests/art-offline.test.cjs, AGENTS.md, docs/ART_DIRECTION.md 및 이력 변경. 외부 생성기 없이 기존 sharp 사용.
- 1차. 640×360 표지를 임시 PNG로 변환 후 128px 시트 5527바이트 확인. python3 -I scripts/art/offline.py --test 2/2 통과. UDP 소켓 EPERM, 입력 거부와 반복 출력 검사.
- 2차. 원본과 반전본 256×128 시트 10179바이트. Chromium 실행 파일 누락으로 브라우저 실행 실패. 모의 DOM으로 재생·정지·다음 검사 추가 후 같은 명령 3/3 통과. sharp 0.35.6 사용. 지정 버전 0.35.4, 전체 빌드, 실기기 미검증.
- 다음은 지정 버전과 실제 브라우저에서 미리보기 확인 후 게임별 적용 판단. 자동 배경 제거와 동작 생성은 미구현.
- chat/offline-art-kit · [PR #883](https://github.com/revernus-dev/kidscade/pull/883) · 미병합·미배포. DB 및 유료 서비스 변경 없음.

## 2026-12-28 · 무료 자료 호환성 후속 검증

- main 652987d9 및 PR #883의 1a16351 기준. scripts/art/pack.cjs, tests/art-offline.test.cjs, docs/ART_DIRECTION.md 및 이력 변경. 게임 파일 변경 없음.
- 1차. 낱장 전용 입력에 --grid와 배경색 제거, 고정 프레임 간격을 추가. 문서 예시와 같은 인수로 NB3 4칸(1712바이트), SpriteCast PVFX 16칸(715바이트) 조립 후 시트 육안 확인. python3 -I scripts/art/offline.py --test 4/4 통과.
- 2차. 임시 Python/Pillow 검사에서 걷기 하단 109 일정, 촛불 16칸 중 고유 그림 9개로 원본과 동일. RobotExpressive.glb 첫 검사에서 시간당 출력 한 개 가정이 표정 채널에서 실패. 모프 타깃 개수를 적용한 python verify.py 임시 검사로 14동작 193채널의 시간 증가, 유한값, 출력 수 확인. GLB SHA256 047f5e5fb3bb6d378bd1df16ca6137f2a596c99b3a1b5690b4020c05aaf6f319. 외부 코드 실행 및 샘플 커밋 없음.
- 브라우저, 실제 게임, 3D 재생, 지정 sharp 버전 미검증. 다음은 실제 브라우저와 게임용 피벗 검증. chat/offline-art-kit · [PR #883](https://github.com/revernus-dev/kidscade/pull/883) 미병합·미배포.
