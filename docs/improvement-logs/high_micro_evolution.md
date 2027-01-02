# 마이크로 에볼루션

## 2027-01-01 · [PR #904](https://github.com/revernus-dev/kidscade/pull/904)

기존 로그 없음. 평가 후 첫 진화와 생물 표현 개선 요청.

1차에서 무료 선택 및 제거를 검증했으나 360px 화면에서 선택지가 외형 설정 아래에 가려짐. 2차에서 세로 화면 순서를 변경하고 완료 버튼을 고정함. 편집 중 문법 오류 수정 후 재검사 통과. 360px에서 네 번째 카드 y 좌표가 550px 미만인 것을 확인함.

첫 번식 때 DNA가 부족해 식성을 고르기 어려웠습니다. games/high_micro_evolution의 game.js, style.css, index.html에서 무료 기관 1개 자동 장착과 환급 방지, 식성별 안내, 세포막과 턱 동작, 세로 화면 선택 순서와 완료 버튼을 개선했습니다. 기존 Canvas와 기관 데이터를 재사용했습니다.

node --check /tmp/micro/game.js 및 node diet.cjs 통과. 로컬 Chromium에서 번식 조건을 주입해 360×740 광합성, 740×360 여과, 1024×768 기생, 1280×800 포식 각각 터치 장착, 제거 시 DNA 유지, 되돌리기, 재선택, 2세대 전환 확인. 실제 기기, SDK, 장기 생태 균형 및 다세포 전 과정 미검증. 키, 과금, 배포, 학생 기록 변경 없음.

다음 단계는 실제 첫 번식 소요 시간과 식성별 3세대 도달 시간 측정, 군체 진입 안내 검토.

## 담수 생태계 · [PR #904](https://github.com/revernus-dev/kidscade/pull/904)
실제 생물을 닮은 생태계와 그래픽 요청. game.js의 기존 40개체 중 12마리에 담수 전용 행동과 Canvas 표현을 추가하고 index.html 캐시 버전 갱신. 1차 화면에서 다른 개체가 플라나리아를 가리고 먹이가 없던 경우를 확인해 시작 배치와 먹이 조각 보정. 2차 node --check /tmp/micro/game.js, node pond.cjs, node diet.cjs 실행. Chromium 1024×768에서 연못 화면 확인. 모의 먹이 위치에서 목 끝 포획, 입 앞 거리 60→46.9 후 포획, 플라나리아 meat 선택 확인. 습지 12, 심해 0. 4종 첫 진화 회귀 통과. 실제 크기와 사냥 거리는 축약. NPC 전용이며 장기 균형과 실기기 성능은 미검증. 다음은 플레이어 기관 조합과 관찰 기록 검토.

## 플레이어 사냥 조합 · [PR #904](https://github.com/revernus-dev/kidscade/pull/904)
NPC 사냥 방식을 플레이어 기관 조합으로 확장. game.js에서 포식 입과 촉각섬모, 여과기관과 섬모 조합별 사냥 판정과 Canvas 연출, 조합 안내 및 편집 미리보기 추가. index.html 스크립트 캐시 갱신. 합성 기관은 게임 규칙이며 실제 생물의 진화 경로를 나타내지 않음.
첫 테스트에서 숨겨진 감각 텍스트를 탭해 시간 초과. 테스트 선택자를 부품 탭으로 제한하고 재실행. node --check /tmp/micro/game.js, node hunt.cjs, node diet.cjs, node pond.cjs 통과. 로컬 Chromium 1024×768에서 DNA와 번식 조건, 먹이 위치를 주입. 두 조합 터치 장착 후 포획마다 1.35 DNA 획득, 소화 중 추가 지급 없음. 기존 첫 식성 네 종류와 NPC 포획 회귀 확인. 실기기, 장기 밸런스, 두 조합 동시 장착은 미검증. 다음에는 실제 도달 시간과 장기 보상량 점검.

## 담수 6종과 관찰 도감 · [PR #904](https://github.com/revernus-dev/kidscade/pull/904)
요청에 따라 game.js, index.html, style.css에 나팔벌레, 종벌레, 윤충, 아메바, 히드라, 물곰과 10종 도감을 추가. Canvas 재사용. 연못과 습지 40마리 중 18마리만 전용 형태. 화면 안 근접 관찰 시 브라우저 로컬 저장. 도감 열람 중 진행 정지.
첫 검토에서 종벌레와 나팔벌레 윤곽이 비슷해 종벌레 몸과 자루 모양 수정 및 아메바 섭식 표시. node --check /tmp/micro/game.js, node book.cjs 통과. Chromium에서 플레이어 위치를 주입해 10종 수집, 일시정지, 새로고침 유지, 360/740/1280px 가로 넘침 없음 확인. 모의 접근 시 두 종 수축, 윤충 먹이 거리 40→35.3, 히드라 포획 확인. 1차 node diet.cjs, node hunt.cjs, node pond.cjs 회귀 통과. 실제 기기와 자연 수집 시간, 장기 균형은 미검증. 다음은 수집 속도와 서식지별 조정 검토. API 비용과 운영 DB 변경 없음.

## [PR #904](https://github.com/revernus-dev/kidscade/pull/904) 관찰 보상과 업적 연결
담수 생물 10종과 관찰 도감, 플레이어 목 사냥·흡입 조합, 첫 식성 무료 선택을 추가. 관찰한 종에 대응하는 기관 한 개의 DNA 비용을 2 낮추고 achievement-state.js에 3종·10종 업적 등록. 게임 폴더 game.js, index.html, style.css와 개선 로그 변경. 기존 Canvas와 SDK 활용.

로컬 Chromium에서 node unlock.cjs로 SDK 및 업적 코드를 연결하고 모의 위치로 같은 종 반복 및 3종·10종 경계 확인. 10개 할인과 환급액 검사, 촉각섬모 7→5, 중복 가격 10, 되돌리기 확인. node book.cjs, node hunt.cjs, node diet.cjs, node pond.cjs 모두 통과. node --check로 두 JS 검사. 실제 기기와 장시간 균형, 운영 계정 연동 미검증. 다음은 실제 플레이 수집 시간 확인. 키, 결제, 운영 DB, 학생 기록 변경 및 수동 배포 없음.


### 2027-01-02 배포 복구 [PR #909](https://github.com/revernus-dev/kidscade/pull/909)

연못 업적 2개 누락으로 allowlist 불일치. 기존 생성기로 갱신 후 node scripts/build-student-goals.cjs --check 596개 통과. node --test --test-name-pattern 대상 6/6 통과. 브라우저 미실행. fix/restore-cloudflare-gate-908 기록 시점 병합 전, 사용자 병합 및 자동 배포 승인. 다음은 Actions 전체 검사와 배포 결과 확인. 수동 배포 및 DB 변경 없음.
