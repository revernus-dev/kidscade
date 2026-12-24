# 학생 계정 동기화 · 2026-12-14

공통 기능으로 이전 account-sync 로그 없음. main d757a5d 기준.
기기 간 오래된 상태의 덮어쓰기를 막는 첫 단계. fix/student-revision-guard.

1. node --test tests/student-revision.test.mjs 실행 시 모의 D1에서 지연 저장, 잘못된 요청, 동일 버전 경합 3건 모두 실패했다.
2. 학생 요청에 loginId와 baseRevision을 묶고 UPDATE 조건에 원본 버전을 넣었다. 후속 SELECT 대신 이번 쓰기의 버전만 응답한다. 충돌 시 저장을 멈추고 화면에 경고한다. 재화 최댓값 병합은 하지 않는다.
3. 빌드 전 game-records 테스트의 dist 파일 누락을 확인했다. npm run build로 산출물 생성 후 node --test tests/{student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,class-teacher-accounts,avatar-wardrobe}.test.* 51건 통과. node --check account-client.js 통과.

구버전 탭은 409가 발생하므로 서비스 전환 전에 캐시 갱신과 구버전 안내 필요. 재로딩하면 로컬 변경이 사라질 수 있어 자동 병합, 계정별 복구 대기열 및 공용 태블릿 전환 검증 전 병합 보류. 실기기, 브라우저, 원격 DB 검증 없음. 병합 및 배포 안 함.

[fix/student-revision-guard](https://github.com/binyoun-cberi/kidscade/pull/810)

## 2026-12-14 · 충돌 병합과 탭 복구 후속 작업

main d757a5d, 작업 브랜치 fix/student-revision-guard, [초안 PR #810](https://github.com/binyoun-cberi/kidscade/pull/810).

1. 원본과 양쪽 상태를 비교한다. 의상 목표는 합집합으로, 서로 다른 게임의 이력은 게임 ID별로 합친다. 같은 게임의 상이한 변경, 양측의 상충하는 재화·인벤토리 변경 등은 임의 합산하지 않는다. 같은 계정의 최신 버전에 한 번만 재시도한다.
2. 전송 전과 지연 저장 중 pagehide에서 학급·로그인별 sessionStorage에 임시 저장한다. 실패 시 3회까지 간격을 늘려 재시도하고 온라인 복귀 및 수동 저장을 지원한다. 공유 탭 소유자 변경과 로그아웃을 감지한다. 새 학생에게 기존 로컬 프로필과 재화를 자동 귀속하지 않는다.
3. 기본 Chromium 실행 파일이 없어 임시 테스트용 Chromium 143으로 확인했다. 저장소 의존성 추가 없음. CHROMIUM_PATH=/tmp/kc-chrome node scripts/check-student-recovery.cjs 및 dist에서 같은 스크립트를 실행해 통과했다. 실제 클라이언트와 저장 모듈, 가상 API, 격리된 브라우저 컨텍스트 2개를 사용했다. 10→3 소비와 다른 기기 의상, 통신 실패 후 재로드, 지연 저장 직전 재로드, 공유 탭 학생 전환을 확인했다. 총 4회 쓰기. 전체 사이트나 실제 운영 서버 플레이는 아니다.
4. npm run build, npm run health:strict, git diff --check 통과. node --test tests/{student-recovery,student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,class-teacher-accounts,avatar-wardrobe,ui-information-architecture,ci-scope}.test.* 74건 통과. CI 목록에 회귀 테스트 두 파일 등록. 전체 CI 미실행.

탭 종료 후 영속 복구, 같은 게임의 이벤트 중복 제거, 수동 충돌 해결 UI, 모든 게임 키의 소유자 분리와 게스트 이관은 미완료. 상충 상태에서 최신 기록 불러오기를 확인하면 로컬 초안이 삭제된다. 다음 작업은 계정별 영속 복구와 거래·플레이 이벤트 검증이다. 실제 태블릿, 원격 D1 및 구버전 전환 미검증. 병합·배포 안 함.

## 2026-12-14 · 탭 종료 후 복구

main d757a5d, fix/student-revision-guard의 76ff030 후속, [PR #810](https://github.com/binyoun-cberi/kidscade/pull/810).

1. 기존 탭 한정 임시 저장에 학생별 AES-GCM 복구본을 추가했다. 학생 로그인·QR·세션 조회에서 내부 ID별 HMAC 파생값을 제공한다. 서버 비밀값을 보내지 않으며 별도 D1 쿼리나 신규 API를 쓰지 않는다. 키 자체는 브라우저 저장소에 기록하지 않는다. 암호화 완료까지 탭 내 임시본을 사용하고 다른 탭의 미확인 변경을 지우지 않도록 슬롯을 구분한다.
2. Chromium에서 계정 전환 및 복구 뒤 변경 없는 재접속이 예상 5회 대신 총 6회 쓰기를 유발했다. 서버와 같은 내용이면 재전송 없이 정리하도록 수정했다. 손상 검사에서 모의 페이지의 한국어 경고문이 깨져 UTF-8을 명시했다.
3. npm run build, npm run health:strict, git diff --check 및 앞 절과 같은 node --test 선택 검사 75건 통과. CHROMIUM_PATH=/tmp/kc-chrome node scripts/check-student-recovery.cjs 및 dist에서 같은 명령(스크립트 경로 ../scripts/) 통과. 가상 API, Chromium 143, 실제 저장 및 계정 모듈로 A의 실패 저장 → 탭 닫기 → B 전환 → A 재인증 복구 → 재방문 → 손상 거부를 확인했다. 총 성공 쓰기 5회. 전체 CI·실제 운영 인증·실기기 미검증.

브라우저 강제 종료로 암호화가 끝나지 않았거나 기기 저장 공간이 부족하면 복구를 보장하지 않는다. 기존 일반 로컬 프로필과 게임 키 전체의 암호화는 포함하지 않는다. 같은 출처의 실행 코드와 로그인 세션을 신뢰하므로 XSS 방어를 대체하지 않는다. 인증 비밀값 변경 시 기존 복구본을 열 수 없다. 키 교체·보관 기한·학급 이전 및 같은 게임의 누적 이벤트 중복 제거가 다음 검토 대상이다. 초안 유지, 병합·배포·운영 DB 변경 없음.

## 2026-12-14 · 같은 게임 세션 합산

main d757a5d 기준 fix/student-revision-guard [PR #810](https://github.com/binyoun-cberi/kidscade/pull/810) 후속. 공통 프로필 대상, 개별 게임 변경 없음.

1. 누적값만 있으면 같은 시간의 서로 다른 플레이를 구분할 수 없었다. 익명 통계 ID와 별도로 실행 시 프로필 이벤트 ID를 생성한다. 기존 최근 30건에 ID와 주차를 저장한다.
2. 양쪽 증가 횟수와 시간이 최근 이벤트로 모두 설명되면 고유 ID별로 한 번씩 더한다. 근거가 부족한 상충 기록은 보류한다. 56KiB 초과 학생 이력은 빈 이력으로 저장하지 않고 거부한다.
3. 첫 수정에서 기본 프로필까지 이벤트 코드가 들어간 오류를 테스트로 발견해 제거했다. node --test tests/{student-recovery,student-revision,accounts,profile-history,game-launcher}.test.* 44건 및 git diff --check 통과. 같은 시각의 30초 두 건, 공통 세션 중복, 재전송과 31건 범위 초과를 모의 검증했다.

브라우저 설치가 네트워크 정책으로 차단되어 이번 변경은 실기기·브라우저 미검증. 재화 거래 원장 및 장기 오프라인 이벤트는 별도 과제. 병합·배포 없음.
