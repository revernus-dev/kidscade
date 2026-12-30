# 새싹 옷장 V4
## 2026-12-13 · [#803](https://github.com/binyoun-cberi/kidscade/pull/803) 후기 코디 화풍 조정

- 469072b 기준. 초기 원화와 후기 도형 사이의 차이를 줄이기 위해 app/features/avatar/avatar-v4-runtime.js 수정. 저장 번호와 관절 유지.
- 1차 Edge 정지 비교에서 일자 반사광을 가르마별 머릿결로 교체. 땋은 머리 마디 간격과 밋밋한 소매 확인.
- 2차 머리 마디 연결, 상의 8종 주름·여밈과 앞코, 장갑, 일부 눈과 장식 보완. 초기 의상과 섞어 wave/run/jump/pickup 한 시점씩 확인.
- 3차 긴소매 경계와 롤러스케이트 끈 위치 수정. node --test tests/avatar-v4.test.cjs 2/2 통과 (Edge 1024×720, 600×960).
- 다음은 원화보다 굵은 일부 앞머리와 소매 외곽선, 실제 게임 축소 화면 및 태블릿 확인. 전체 조합과 실기기 플레이 미검증.
## 2026-12-13 · [#802](https://github.com/binyoun-cberi/kidscade/pull/802) 학생 아바타 단일화

- 요청에 따라 옛 2D 상점과 결제 경로를 종료. 학생 계정 조회와 저장에서 옛 소유·장착·구매 필드 제외. 기기에서는 저장 모듈 초기화 시 구형 키와 이전 미리보기 삭제. 개별 게임의 공용 씨앗 잔액과 학급 경제, 플레이 기록, 교사용 도구는 보존.
- 1차 전환 후 숫자 타워 스크립트에서 줄바꿈 문자열 오류 확인 및 수정. 구형 그림을 직접 쓰던 분식집·꼴뚜기·주스 게임과 기존 변환 경로를 V4로 교체.
- 2차 테스트에서 이전 월드와 큐브 버전 고정 검사 불일치를 확인해 현재 기준으로 정정. 로컬 Node 175개 통과, 부분 사본에 에셋이 없어 6개 실패. GitHub 아바타 및 Chibi 검사 통과.
- Edge 테스트 페이지에서 V4 열기·저장과 확장 코디, 잔액 유지, 구형 키 삭제, 꼴뚜기 iframe 그리기 확인. 16개 진입 HTML에서 아바타 스크립트만 분리해 기본 프레임·걷기 프레임 확인. 전 게임 실플레이와 실제 계정 미확인.
- 수동 정리 SQL을 로컬 SQLite에서 두 번 검증. 운영 D1 실행 없음. 다음은 배포 후 실제 학생 계정 확인과 별도 승인 후 미접속 계정 일괄 정리.
- [기상캐스터 시뮬레이터](./high_weathercaster_simulator.md) · [숫자 타워](./low_math_number_tower.md) · [씨앗 베이스볼](./high_seed_baseball.md) · [보글보글 분식집](./job_bogle_bunsik.md) · [무한 연산: 무한루](./infinite_gugudan.md) · [과일 농장 주스 메이커](./low_juice_maker.md) · [한자 수호전: 8급](./hanja_survivors_8.md) · [K-트래블 마블](./korea_marble.md) · [프랙션 스미스](./high_fraction_smith.md) · [큐브 아키텍트](./cube3d.md) · [수식의 첨탑](./school_tower.md) · [우리나라 전통놀이 마당](./toddler_traditional_play_yard.md) · [꼴뚜기 게임](./squid_memory_bridge.md) · [생활월드 2D](./world-v2.md) · [생활월드 3D](./world-v3.md)

2026-12-13 · [#797](https://github.com/binyoun-cberi/kidscade/pull/797) / [#799](https://github.com/binyoun-cberi/kidscade/pull/799) · V4.5 기본 적용 요청
- 저장 코드가 없거나 잘못됐거나 저장소 접근 실패 시 기본 코드 사용. 구매 기록 변경 없음. 구버전의 V4 미리보기 덮어쓰기 방지.
- 큐브 건축가의 구형 검사 실패를 elapsed 전달까지 확인하도록 수정. cube-architect-v21, accounts, chibi-account 로컬 24개 통과. 기본값 3건과 저장값 유지 1건 확인.
- 다음은 실제 태블릿에서 게임 진입과 동작 확인. 이번 변경에서 실플레이 미검증.

이전 상태 · [PR #799](https://github.com/binyoun-cberi/kidscade/pull/799) · #797 후속 V4.5 180종 10부위 및 게임 동작. 다음은 게임과 실기기 착용 확인.

2026-12-12 · 공통 기능 · 기존 V4 로그 없음 · 부분 검증
- 기준 main 7ac180435c3e76c5a3601808c779f92dc1688d70 / feature/pixel-v4-fitting-room-7ac18 / [PR #794](https://github.com/binyoun-cberi/kidscade/pull/794)
- 승인한 A/B 코디를 독립 원형으로 구현. 기존 게임, 계정과 구매 정보 변경 없음.
- 1차 avatar-v4.html, assets/avatar-v4/seed-pair.png 구성. 로컬 HTTP 접근 실패 후 Edge 헤드리스에서 PNG 내장본 검사. 인접 머리 잔상과 프리셋 줄바꿈 발견.
- 2차 캔버스 경계와 버튼 스타일 및 윙크 수정. 임시 node qa.cjs 실행. 16조합 렌더 결과 구별, 3동작 중간 상태 구별, 랜덤·이전·기기 저장 확인. node clean.cjs 1120×740 화면 확인.
- 외부 이미지 배포 경로, 실제 태블릿 및 CI 미검증. 병합·배포 안 함.
- 다음은 하체 전용 걷기 프레임, 모션 중 목·발 정렬 및 실기기 확인. 현재 인사와 점프는 레이어 기반 미리보기.
- 병합 준비 중 #793과 INDEX 충돌 확인. 두 기록을 보존하고 최신 main 검사 설정 유지.


### 2026-12-12 · [PR #795](https://github.com/binyoun-cberi/kidscade/pull/795) · 검사 범위 및 재현성
- 기준 a0ef68aae36fa14d1bf6ab2e687f3be81eb62af9 · ci/isolated-v4-gate-a0ef68 · 부분 검증 · 미병합·미배포
- #794 병합 및 Cloudflare 배포 성공. 실서비스에서 니트와 눈웃음, 저장·새로고침, 랜덤·이전 및 동작 버튼 확인.
- 독립 제작실 전용 tests/avatar-v4.test.cjs 추가. Edge 원화 내장본으로 node --test tests/avatar-v4.test.cjs 2/2. 16조합, 세 동작, 구매 없이 저장·복원, 좌표·넘침 확인. 화면 디자인 및 운영 코드는 그대로 유지.
- 다음은 전용 걷기 프레임과 실기기 검수. 전체 워크플로 결과는 ci-scope.md 참조.

## 2026-12-12 · [PR #796](https://github.com/binyoun-cberi/kidscade/pull/796)
- 기준 main a63a94f98404ed8a63dce572a26581df76ee3ee6 · fix/avatar-v4-jaw-anchor-a63a9 · 파츠가 따로 보이는 현상 개선.
- 1차 Edge 대표 장면 8개 비교. 긴 머리 턱의 수평 잘림과 눈웃음 사각 패치 확인. avatar-v4.html에서 턱선과 옆머리 마스크, 상체와 목 기준점, 신발 위치와 표정 미리보기 조정. 인사 시 잘림 해소, 눈꼬리 잔선 일부 발견.
- 2차 눈 주변 경계와 홍조 조정. tests/avatar-v4.test.cjs에 두 옷의 인사 4시점 턱선과 표정 미리보기 변경·복원 검사 추가. node --test tests/avatar-v4.test.cjs 2/2 통과(Edge 1024×720, 600×960, 16조합). 실기기 및 운영 반영 미확인. 전용 걷기 프레임은 별도 작업.

## 2026-12-12 · V4.1 [PR #796](https://github.com/binyoun-cberi/kidscade/pull/796)
- main a63a94f98404ed8a63dce572a26581df76ee3ee6 / fix/avatar-v4-jaw-anchor-a63a9 / 직전 fa992f7dd2b5ea952ed43429e4ad673b7615ee67. 기존 PR에서 계속 작업. 미병합·미배포.
- 1차 avatar-v4.html의 공통 머리·몸과 헤어, 눈, 입, 상의, 하의, 신발을 분리. 브라우저 top 이름 충돌로 초기화 실패 후 upperGarment로 수정. Edge 조합 화면에서 치마에 남은 니트와 손 경계 확인.
- 2차 허리 마스크 수정, tests/avatar-v4.test.cjs에서 4자리 이전과 6자리 저장 복원 및 64개 픽셀 해시 검사. 반바지의 후드 잔상과 단색 치마 허리 확인.
- 3차 허리 주름과 손, 숏컷 경계 보정. node --test tests/avatar-v4.test.cjs 2/2 통과(Edge 1024×720, 600×960). node check.cjs 임시 렌더 8장 육안 비교. 전체 64개는 자동 구분 검사. 원본 PNG 기반 마스크와 Canvas 공통 도형 사용. 손은 소매에 포함, 전용 걷기 및 실기기 미검증. 다음은 독립 손과 팔 관절 검토.

## 2026-12-12 · 양손 분리 [PR #796](https://github.com/binyoun-cberi/kidscade/pull/796)
- main a63a94f98404ed8a63dce572a26581df76ee3ee6 / fix/avatar-v4-jaw-anchor-a63a9 @ 6ec21512d31f55e5214349a3bd2e3d1a298573eb에서 계속. 미병합·미배포.
- 1차 avatar-v4.html에 양손과 옷별 손목, 화면 오른팔 손 흔들기 추가. Edge에서 긴 머리가 손을 덮고 몸 옆에 피부색 선이 보임.
- 2차 들어 올린 팔을 앞에 합성. 확대 확인 후 몸 너비와 소맷단, 반바지 경계 조정.
- 3차 node hands.cjs 및 node screen.cjs 임시 Edge 캡처로 인사·점프·손목 양 끝 8장과 기본 화면 육안 확인. node --test tests/avatar-v4.test.cjs 2/2 통과. 64조합, 두 상의의 손목 변화와 반대 손 유지, 오른쪽 잘림 및 복귀 검사. 실기기 및 연속 재생 육안 평가는 미실시. 다음은 팔꿈치 굽힘과 손 펼침 중간 자세.

## 2026-12-12 · 두상과 신발 연결 [PR #796](https://github.com/binyoun-cberi/kidscade/pull/796)
- main a63a94f98404ed8a63dce572a26581df76ee3ee6 / fix/avatar-v4-jaw-anchor-a63a9 @ 96e79636ca280f6df9150734ff447f30bb79b322. 미병합·미배포.
- 1차 첨부 WebP 열람 실패로 동일 버전 Edge를 확대해 숏컷 귀 위 빈틈과 로퍼의 빈 입구 확인. avatar-v4.html에서 옆머리와 두상 경계 수정, 주먹 고정 및 양말과 신발 앞뒤 합성.
- 2차 확대 시 양말 옆에 남은 외곽선 정리. 3차 다리 길이에 맞춰 양말 위쪽 위치를 계산. node hands.cjs 임시 렌더로 인사·점프·손 흔들기 8장 확인.
- tests/avatar-v4.test.cjs에 양쪽 관자놀이와 발목의 세 시점 불투명도 검사 추가. node --test tests/avatar-v4.test.cjs 2/2 통과. 자동 검사는 지정 지점에 한정. 헤어 관성과 새 관절은 제외. 다음은 태블릿에서 접합부 확인 후 팔꿈치 필요성 검토.

## 2026-12-12 · 접합부와 관절 [PR #796](https://github.com/binyoun-cberi/kidscade/pull/796)
- main a63a94f98404ed8a63dce572a26581df76ee3ee6 / fix/avatar-v4-jaw-anchor-a63a9 @ 8d62a7a3ace08aa6cc30402d5b7fffc4106f1281. 미병합·미배포.
- 1차 avatar-v4.html에서 숏컷 앞머리 원본 조각 합성, 귀와 주먹 음영, 양말 입구와 신발 분리. 확대 시 종아리 잔상 확인.
- 2차 종아리 좌우 분리, 인사 좌우 기울기 완화, 팔꿈치 굽힘. 점프 때 양말이 기울며 경계 어긋남 확인.
- 3차 무릎 회전을 신발에 공유. tests/avatar-v4.test.cjs에 두 신발의 점프 5시점 검사 추가, 인사 기준점 갱신. node --test tests/avatar-v4.test.cjs 2/2 통과(Edge 1024×720, 600×960). node detail2.cjs, node poses2.cjs 임시 렌더로 확대와 8장면 비교. 실기기 미확인. 다음은 태블릿에서 팔꿈치 주름 및 연속 동작 확인.

## 2026-12-12 · V4.2 옷장 [PR #796](https://github.com/binyoun-cberi/kidscade/pull/796)
- main a63a94f98404ed8a63dce572a26581df76ee3ee6 / fix/avatar-v4-jaw-anchor-a63a9 @ 9ddbd1709d7ae20534ee5e8b5605b06cab0d655e. 미병합·미배포.
- 1차 avatar-v4.html의 6부위를 각 8종으로 확장하고 머리·얼굴·등 장식 각 7종과 벗기 추가. 9부위 탭과 색상 시트 3개 캐시. 원본 PNG 재사용. 왕관이 뜨고 귀와 소맷단에 염색 오류 발견.
- 2차 왕관과 색 경계 조정, 체크·배지·신발 별 추가. node items.cjs, node looks.cjs 임시 Edge 렌더로 16장면 비교.
- 3차 tests/avatar-v4.test.cjs에서 4/6자리 이전, 9자리 저장과 복원, 72칸의 부위별 구분, 기존 64조합 확인. node --test tests/avatar-v4.test.cjs 2/2 통과(1024×720, 600×960). 작은 브라우저 창 캡처가 잘려 node frame.cjs 390px iframe 재확인. 전체 조합 및 실기기 미검증. 색상 변형 포함, 헤어 기본 실루엣은 2종. 다음은 실기기 메모리와 헤어·장식 조합 검토.

## 2026-12-12 · V4.3 [PR #796](https://github.com/binyoun-cberi/kidscade/pull/796)
- main a63a94f98404ed8a63dce572a26581df76ee3ee6 / fix/avatar-v4-jaw-anchor-a63a9 @ dc6a613ef51fd00ec2a5b2707ea4e50c05e8222d. 미병합·미배포.
- 1차 avatar-v4.html에 각 부위 8종씩 추가. 색상 변형 포함 141종, 2페이지, 기존 9자리 호환 16진 저장. 게임 연동 변경 없음.
- tests/avatar-v4.test.cjs 갱신. node --test tests/avatar-v4.test.cjs 2/2 Edge 통과. 144칸 부위별 구분 및 저장 복원. node newitems.cjs 임시 캡처로 신규 8코디 확인. 다음은 태블릿 색상 시트 메모리와 동작 중 장식 검수.

## 2026-12-12 · 플랫폼 전환 1차 [PR #797](https://github.com/binyoun-cberi/kidscade/pull/797)
- 기준 main a63a94f98404ed8a63dce572a26581df76ee3ee6 / #796 head eec01b57f66fb08186c65862166eb9b319501035 / feature/avatar-v4-platform-rollout. #796이 아직 미병합인 상태에서 시작.
- 요청: 기존 사용자 아바타를 V4로 전환. V4.3 원화와 9부위 코드를 공통 렌더러로 추출하고, 옷장에 새싹 V4 탭을 추가. 저장한 경우만 프로필·공통 프레임 API·공유 PNG 소비 게임에 연결. 원형 옷장 저장 키와 계정용 키 분리. 기존 v3 구매/씨앗, 3D Chibi 보존. 학생·교사 계정 JSON에 9자리 코디만 추가, 원격 D1 변경 없음.
- 1차: 초기 정적 검사 도구의 URL 모형 누락을 수정 후 공통 JS/인라인/테스트 3개 구문 검사 및 카탈로그·코드·포즈 14개 검증 통과(모의 document, Canvas 미실행). 로컬 git ls-remote는 DNS 실패. 기존 브라우저 테스트에 공통 프레임 검사 추가했으나 원화 포함 브라우저 실행 및 전체 빌드 미실행.
- 2차: 프로필과 계정 저장, 기존 v3 프리뷰 덮어쓰기 차단, 월드 v3 공통 API 우선 적용, 계정 입력 검증 테스트 추가. JS 구문/조건 모의 검사. 실제 계정 동기화와 브라우저 게임 플레이 미검증.
- 전용 걷기·피격·쓰러짐·장비와 고정 스프라이트 게임(오징어 기억 다리, 보글 분식 등), 직접 URL의 라이브 프레임 및 기존 유료 아이템 대응표가 남음. 현재 V4는 명시 저장한 경우만 사용; 전체 기본 전환이나 기존 구매 데이터 삭제 없음. CI/실기기 확인 전 병합·배포 금지.
- GitHub: #797 draft / #796 미병합 / main 미병합·미배포.
- 다음 시작점: 공통 프레임 브라우저 및 계정 A/B 전환 검사 후 유료 파츠와 동작/고정 스프라이트 게임 대응.


### 2026-12-13 · 학생 개인 3D Chibi 퇴역
- 기준 main a63a94f98404ed8a63dce572a26581df76ee3ee6 / fix/retire-student-chibi-a63a9 · 부분 검증 · 미병합·미배포.
- 학생/비로그인에게 3D 탭·프로필을 숨기고 직접 account/preview 진입 및 모드 메시지를 차단. 교사 개인 Chibi와 전역 관리자 제작실 보존; 중복 픽셀 내부 3D 바로가기 제거. 기존 학생 Chibi는 서버 동기화 시 기존 값만 보존하고 새 값은 받지 않음. 게임 모델/GLB 및 2D 저장/구매 변경 없음.
- 구문 검사 래퍼에서 import.meta 및 shebang 처리 오류를 보정 후 V8 Function 구문 6개 및 역할·보존·UI 정적/모의 13조건 통과. Node 회귀 및 Chrome 학생 차단/교사 의상 검사를 추가했으나 실제 브라우저/CI 미실행. #797은 별도 V4 스택으로 이 변경을 병합 후 반영해야 함.
- 다음: PR CI 확인, 실제 학생/교사 전환, 기존 저장 데이터 및 게임 확인. [PR #798](https://github.com/binyoun-cberi/kidscade/pull/798) · main 직접 병합/배포 없음.

- #798 병합 01d1d7a, GitHub Actions 5/5 및 main Cloudflare 배포 성공 확인.

### 2026-12-13 · #797과 #798 통합
- 기준 main 01d1d7a4282bd95b769a02fa7ff5981b40a535d4; 기존 #797 head c4823d60c1f8579e208c440239efec277a630b8b. #796 원화/코디 변경 전부 포함하고 main의 학생 3D 퇴역을 병합. 학생/게스트 3D 탭·직접 URL·신규 저장 차단, 교사/게임 에셋 보존. 기존 V3 구매 기록 및 명시 저장 전 기본 아바타 유지.
- V8 구문 6개, 역할/저장 모의 6조건 통과. 실계정 및 브라우저 미검증. CI 실패 후속 수정 필요. #797 미병합·미배포.

- 후속 CI 수정: 기존 #796 실패 2건(격리 범위 검사), #797 실패 3건(동일 2건 및 garden 초기화 개수). 격리 검사는 순수 모형으로 분리, 실제 공유 V4에는 전체 검사 및 8개 audit 요구. 부트 순서 보강, sparse 코디 거부. 검사 축소 없음. 첫 모의 검사 URL 부재를 대체 객체로 보정. V8 구문 3개, codec/부트/범위 모의 11조건 통과. #797은 #796 전체 변경 포함, main 대상으로 재지정. 새 커밋 CI·실기기 미확인, 미병합·미배포. 다음: 전체 CI 확인, 게임 동작/장비 및 계정 전환 실기기 검수.

## 2026-12-13 · V4.4 [PR #799](https://github.com/binyoun-cberi/kidscade/pull/799)
- feature/avatar-v44-variety / #797 @ 25983429678584a43661d9e88ebb2a5912c61b5a. 미병합·미배포. 기존 141종 유지.
- 1차 app/features/avatar/avatar-v4-runtime.js, avatar-v4.html에 헤어·눈·상의·신발 8종씩과 장갑 7종, 가변 페이지 추가. account-client.js, avatar-integration.js, avatar-pixel-studio.js, worker/accounts.mjs에 x 접두 확장 코드 수용. 기존 코디 9자리 유지.
- 2차 tests/accounts.test.mjs, tests/avatar-v4.test.cjs 확장. Chromium 바이너리 누락 및 외부 브라우저 로컬 연결 실패. node --test tests/accounts.test.mjs 13/13 및 node --test --test-name-pattern=standalone tests/avatar-v4.test.cjs 통과. 임시 node mock.cjs로 184칸 저장 왕복 및 두 자세 호출 확인.
- 3차 임시 node draw.cjs 및 python draw.py로 새 도형 8세트만 SVG로 비교해 뒷머리와 목 경계 보정. 전체 Canvas 화면 및 실기기 미확인. 다음은 장갑과 기존 장식 겹침 및 게임 프레임 검증.

## 2026-12-13 · [PR #799](https://github.com/binyoun-cberi/kidscade/pull/799) 게임 동작
- feature/avatar-v44-variety @ 57123f83, #797 연계. 미병합·미배포.
- #797 및 #799 공통 CI 실패 원인인 scripts/run-ci-tests.cjs의 chibi-account 누락 복구. 로컬 테스트 전체 실행은 일부 게임 테스트 파일 부재로 실패, actual V4 범위 검사 통과.
- avatar-v4.html, app/features/avatar/avatar-v4-runtime.js에서 헤어별 장식 보정, 동작 미리보기 및 걷기·달리기·점프·피격·공격·앉기·줍기·쓰러짐·승리 분리. avatar-integration.js와 games/cube3d/cube-architect-avatar.js에서 장비 플래그와 경과 시간 전달. tests/avatar-v4.test.cjs 프레임 구분 검사 추가.
- 교차 보폭 및 회전 축소 보정. node mock.cjs 임시 모의 캔버스 184칸 × 9동작 × 8시점 호출. node --test tests/accounts.test.mjs tests/chibi-account.test.mjs 19건 통과. 브라우저 및 게임 실플레이 미검증. 장비는 공통 표시만 지원. 다음은 게임별 외형 및 실기기 클리핑 검수.
- 별도 node motion.cjs와 python audit.py로 도형 8시점 근사 확인 후 만두머리 귀 위치와 줍기 팔 방향 보완. PNG 레이어 생략, 전체 화면 검증과 구분.

## 2026-12-28 · 착용 상태와 동작 개선 [#887](https://github.com/revernus-dev/kidscade/pull/887)

- 공용 V4 아바타에서 의상과 아이템이 어색하게 움직이는 문제를 우선 수정. 8방향 시안은 별도 유지.
- 1차. 임시 node audit.cjs old 및 node audit.cjs rev1 비교에서 양다리가 함께 기울고 한쪽 팔만 올라가는 문제를 확인. avatar-v4-runtime.js에서 양팔과 소매에 공통 관절 계산 적용. 발이 바닥에 닿는 느낌은 추가 보완 필요.
- 2차. 지지하는 발의 회전을 고정하고 반대쪽 발을 들어 올림. 점프 준비와 착지, 손인사, 상의와 장갑 및 신발 세부 표현 개선. 임시 node film.cjs로 원본 시트와 @napi-rs/canvas를 사용해 184개 선택지를 하나씩 적용하고 걷기·달리기·점프·손인사 각 2번 프레임 총 736회 렌더링 완료. 대표 착장 4개의 8프레임 수정 전후 비교. 전체 조합 검사는 아님.
- node --test tests/avatar-v4.test.cjs 4건 중 신규 보행 검사 포함 3건 통과. 브라우저 1건은 google-chrome ENOENT로 실행 실패. 다음은 브라우저에서 손목 경계, 저장 복원, 실제 게임 축소 표시 확인. 병합 및 배포 미실시.

### 2026-12-28 · 후기 상의 8벌 [#887](https://github.com/revernus-dev/kidscade/pull/887)

- V4 기본 의상과의 표현 차이를 줄이기 위해 avatar-v4-runtime.js의 상의 16~23번 수정. 1차로 옷깃·주름·밑단과 소매 장식 추가. 임시 node tops.cjs로 기본 및 손인사 자세 비교. 별 장식 반복과 양쪽 소매의 유사성 확인.
- 2차로 멜빵 주머니 봉제선과 저고리 꽃 자수 적용. 점퍼와 도복 패치를 한쪽으로 조정. 임시 node wardrobe.cjs로 변경 전후 비교 및 8벌 × 2개 기본형 × 5동작 × 8프레임 640회 렌더링 완료. 프레임마다 장갑 선택 변경. 전체 조합 육안 검증은 아님.
- node --test tests/avatar-v4.test.cjs 3개 통과. 브라우저 검사는 google-chrome ENOENT로 실행 불가. 다음은 모바일 축소 화면에서 장식 식별 및 겹침 확인.

### 2026-12-28 · 상하의 전체 검토 [#887](https://github.com/revernus-dev/kidscade/pull/887)

- 상의 24벌·하의 16벌. 1차 임시 node coord.cjs로 같은 염색 시트의 후드·니트 무늬 중복, 주머니와 치마 밑단 돌출 확인. avatar-v4-runtime.js에서 저장 ID별 자수와 주름, 밑단 추가. 기본 후드·니트 원화 유지.
- 2차 밤색 및 초록 바지 주머니 안쪽 이동, 포도·체리 위치 보정, 점퍼·정장·도복·저고리 재단 조정. 임시 node see.cjs로 24착장 정지 및 6착장 전후 8프레임 비교용 렌더링.
- 임시 node fitcheck.cjs 일괄 실행은 종료 코드 137로 중단. node batch.cjs 상의 두 벌씩 12회 분할 완료. 384조합 × 서기·걷기·달리기·점프·손인사 각 한 프레임씩 1,920회 호출 완료. 전 프레임 육안 판정은 아님.
- node --test tests/avatar-v4.test.cjs 3건 통과, 브라우저 1건 google-chrome ENOENT. 다음은 모바일에서 장식 가독성 및 소매 겹침 확인. 미병합·미배포.

### 2026-12-28 · 헤어와 장식 동시 착용 [#887](https://github.com/revernus-dev/kidscade/pull/887)

- app/features/avatar/avatar-v4-runtime.js에서 머리 장식 위치 및 머릿결, 신발과 장갑 장식, 날개와 망토 재조정. 1차 임시 node acc.cjs로 32착장 비교. 낮은 날개와 망토 무늬 중복 수정. 임시 node edges.cjs 144표본에서 줍기 왼쪽 21건·아래 3건, 피격 오른쪽 10건 경계 접촉 확인.
- 2차 별빛 궤도의 그리기 순서 조정, 숙일 때 망토 길이 보정, 피격 및 줍기 기울기 완화. 줍기 왼쪽 10건 잔존. 3차 등 장식 중심 이동 폭과 숏컷의 옆 쏠림을 줄임.
- 임시 node edges.cjs 및 node alt.cjs에서 24착장씩 점프·손인사·달리기·피격·줍기·공격 각 1프레임, 총 288건 네 가장자리 알파 10 초과 0건. node showacc.cjs 12착장 전후 비교. 모든 조합과 프레임을 확인한 결과는 아님.
- tests/avatar-v4.test.cjs에 경계 회귀 검사 추가. node --test tests/avatar-v4.test.cjs 3건 통과, 브라우저 1건은 google-chrome ENOENT로 신규 경계 검사 포함 미실행. 다음은 브라우저와 모바일 실게임에서 긴 머리의 장식 가림 확인. 미병합·미배포.

### 2026-12-28 · 얼굴 표정과 장식 [#887](https://github.com/revernus-dev/kidscade/pull/887)

- 1차 임시 node faces.cjs로 눈 24종과 입·얼굴 장식 조합을 검토. app/features/avatar/avatar-v4-runtime.js에서 윙크 시 선택한 눈 유지, 안경 반사광과 볼 장식 조정. 미소·승리·피격 표정 구분 및 깜짝·시무룩 추가. 임시 node mood.cjs 4가지 코디로 비교.
- 2차 avatar-v4.html 동작 미리보기에 미소·깜짝·시무룩 연결. node expressions.cjs 0, 8, 16 세 묶음 192회 렌더링. 24개 착장의 표정 전후 얼굴 영역과 저장 코드 일치, 기본형 7종 프레임 PNG 구분 확인. node finalm.cjs 비교 이미지 검토.
- node --test tests/avatar-v4.test.cjs 4건 통과. 브라우저 1건 google-chrome ENOENT. 다음은 실제 옷장과 게임별 결과 화면 검증. 개별 게임의 표정 호출 변경 및 병합·배포 미실시.

### 2026-12-30 · V4.5 동작 개선 [#895](https://github.com/revernus-dev/kidscade/pull/895)

- main 9b90450 기반 chat/v45-avatar-motion. app/features/avatar/avatar-v4-runtime.js, avatar-v4.html, tests/avatar-v4.test.cjs 수정. 저장 형식 유지.
- 1차 옷장 전용 점프·손인사 등을 공용 자세 보간으로 전환. 대기 중 호흡·시선·간격이 다른 깜빡임과 뒷머리·망토 반동 추가. 임시 node validate.cjs에서 점프 320ms 정강이 세 구간 불투명도 미달 확인.
- 2차 정점 무릎 각도 및 시즌 왕관 위치 보정. 동일 검사 재실행 시 두 기본 착장 모두 손인사 반대손 고정, 손목 변화, 정강이 연결 확인. 임시 node edges.cjs 0, 6, 12, 18로 24착장 216표본 네 변의 알파 10 초과 없음.
- 3차 옷장 걷기·달리기 종료 320ms 반동과 공유 자세 검사 추가. node --test tests/avatar-v4.test.cjs 중 5건 통과, 브라우저 1건 google-chrome ENOENT. 해당 5건만 재실행 통과. 임시 node gif.cjs로 기존·수정 옷장 자세와 원본 시트 48프레임 비교. 별도 API·결제·DB·배포 작업 없음.
- 미병합. 다음은 CI 브라우저 검사와 모바일 실기기, 꾀꼬리의 별도 직업 레이어 확인. 시즌 왕관은 일반 머리 장식과 겹치는 조합 추가 점검 필요.
