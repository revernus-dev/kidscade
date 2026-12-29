# 문방사우 (ink_bloom)
2026-12-28 · [PR #888](https://github.com/revernus-dev/kidscade/pull/888)

기존 로그 없음. 터치 수묵화 요청의 첫 단계로 games/ink-bloom/index.html, 표지와 목록을 추가했다.
1. 속도와 펜 압력, 물기, 이동량 기반 붓결과 낙관, 종이 전환, PNG 저장 구현. 단일 게임 목록 사본에서 node scripts/chat-quality-report.cjs --game ink_bloom 실행, 파일 및 표지 누락 0. Chromium 실행 파일 부재로 Playwright 시작 실패.
2. 회전 후 종이 밖에 먹이 남을 가능성을 검토하여 클리핑 추가. 오래 그린 뒤 멈춰도 먹이 고이도록 마지막 이동 기준으로 변경. node --test test.cjs (저장소 tests/ink-bloom.test.cjs와 동일) 모의 Canvas 1건 통과. 느린 획/빠른 획 계산 지름 25.65/8.41px, 펜 압력 차이, 취소와 종이 전환 재생 확인.

다음은 실기 터치 지연, 회전과 저장 이미지, 반복 작업 성능 검증. 현 번짐은 반투명 중첩이며 물리 확산과 살아나는 소재는 미구현. 전체 빌드 및 CI 미확인.

## 2차 · [PR #888](https://github.com/revernus-dev/kidscade/pull/888)
터치 붓과 산수화 개선 요청. 기존 main에 미병합된 동일 브랜치에서 작업.
1. 붓 방향 지연과 70ms 간격 7단계 번짐, 산 능선 추가. Canvas 비교에서 규칙적인 돌기와 산 양끝 수직 절단 확인.
2. 번짐 간격 축소 및 끝 농도 감쇠. 달밤 겹산에 세로줄이 보여 실제 픽셀 경계에 맞춰 채움.
3. node --test tests/ink-bloom.test.cjs 1건 통과. 임시 node render.cjs로 로컬 @napi-rs/canvas에 동일 곡선 입력 후 번짐 완료 시 적색 채널이 변한 픽셀 0→13355(520×300, 물기 80), 재생 PNG 동일. node sample.cjs 달밤 겹산 시각 확인. 추가 런타임 의존성 없음.
기기 브라우저와 전체 빌드 미확인. 물리 유체 대신 절차적 묘사. 다음은 실기 성능과 대나무 잎 형태 검토.

## 3차 · 흰 한지 자유 서화 · [PR #888](https://github.com/revernus-dev/kidscade/pull/888)
- 요청에 따라 달밤, 자동 산수화, 낙관과 색상 선택을 제거. 흰 한지와 먹붓, 농도, 물기, 잔량 및 재충전, 되돌리기, 새 한지, PNG 저장으로 구성. 목록 및 표지 수정.
- 1차 검증: 모의 입력으로 山 세 획 및 농도 98/55/24를 렌더링하고 끝이 뭉툭한 문제 확인. 2차에서 빠른 수필의 감쇠와 점 농도 조정. 느린 끝은 그대로 유지.
- node --test tests/ink-bloom.test.cjs 통과. node scripts/chat-quality-report.cjs --game ink_bloom 단일 항목 사본 누락 0. 임시 node white.cjs의 로컬 Canvas 최초 렌더와 재생 PNG 일치. 외부 의존성 추가 없음.
- 실제 모바일 브라우저 필압, 다운로드, 전체 빌드 및 CI 미확인. 다음은 기기별 획 반응과 장시간 사용 점검. 자동 소재 생성은 제외.

## 4차 · [PR #888](https://github.com/revernus-dev/kidscade/pull/888)
- 문방사우로 목록·제목·저장명 변경. ink_bloom 유지. 농도와 물기 슬라이더 대신 연적 한 방울, 벼루 문지르기 및 클릭, 붓에 묻히기 구현. 처음에는 바로 쓸 수 있는 먹을 준비한다.
- 모의 Canvas에서 옅은 먹까지 12회 필요해 용량을 줄임. 4방울 뒤 비슷한 농도 도달. 임시 node white.cjs로 동일 경로의 기본/희석/재분쇄 획 렌더 및 PNG 재생 일치 확인.
- node --test tests/ink-bloom.test.cjs 통과. 붓에 묻히기 전후, 문지르기 뒤 중복 클릭 억제, 이전 획 농도 및 취소 확인. node scripts/chat-quality-report.cjs --game ink_bloom 단일 사본 누락 0.
- 실기 브라우저 대화창 및 터치, 전체 CI·빌드 미확인. 다음은 태블릿 조작감과 작은 화면 점검.

## 병합 전 검증 · [PR #888](https://github.com/revernus-dev/kidscade/pull/888)
사용자 병합 요청. 전용 node 테스트 통과. [공통 검사](https://github.com/revernus-dev/kidscade/actions/runs/52308960671)에서 누락된 ink_bloom으로 38번과 929번 실패. 업적 제외 기대 목록과 랭크 검토표에 비경쟁 자유 서화로 등록. 최종 검사와 병합 결과는 PR 참조. 수동 배포 없음.

## 전통 서재 · [PR #892](https://github.com/revernus-dev/kidscade/pull/892)
- 벼루·연적 외형과 직접 조작 개선 요청. games/ink-bloom/index.html의 한지 및 혼합 계산 유지. 별도 책상에서 먹 문지르기, 연적 기울임과 물결, 붓 담그기와 탭 대체 동작 구현.
- Blender 기본 노이즈 제거 미지원으로 첫 렌더 실패. 해당 옵션을 끄고 16샘플로 직접 제작한 청자 연적, 벼루, 금박 먹, 붓, 원목을 WebP 5개로 변환(총 116334바이트). 먹 글자 Noto Serif CJK. 로컬 합성으로 배치 확인.
- 테스트의 비동기 닫힘과 경계 좌표 모의 구현 누락으로 초기 실패. 보완 후 node --test tests/ink-bloom.test.cjs 통과. 벼루 밖 취소, 중복 클릭 방지, 농도와 이전 획 보존 확인.
- 실제 태블릿·브라우저와 전체 빌드는 미검증. 다음은 세로 화면 도구 크기와 애니메이션 타이밍 실기 확인. 병합 및 배포 전.
