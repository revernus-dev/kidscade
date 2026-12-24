# 6차 학급 참여 코드와 자율 가입

2026-12-14 · main d757a5d에서 feat/class-invite-self-signup으로 분리. 공통 class-invites 선행 로그 없음.

- 교사가 학급별로 참여 코드와 QR을 만든다. 코드 유효기간은 1시간, 하루 또는 7일이며 코드별 한도와 기존 학급 50명 제한을 모두 적용한다. 재발급·가입 중지는 기존 학생을 삭제하지 않는다.
- 학생은 로그인 창에서 코드를 입력하거나 일반 카메라로 참여 QR을 열고 별명과 숫자 6자리 PIN을 정한다. 발급한 ID를 확인하고 기존 로그인 절차로 학생 세션을 만든다. 학생 로그인용 QR과 학급 초대 QR은 각각 다른 용도다.
- 교사가 허용한 유효 코드로 즉시 가입하는 정책이다. 개별 승인 대기함은 없다. 교사 확인란은 실제 법정대리인 동의 관리 기능을 대신하지 않는다. 학교에서 필요한 검토와 동의 절차를 마치기 전에는 열지 않는다.
- 같은 제출의 재전송은 같은 ID로 처리한다. 새 양식에서 신청한 동일인을 식별하지 않는다. 1분당 100회로 제한한 해시 버킷을 사용해 원본 네트워크 주소를 보관하지 않는다. 같은 네트워크의 사용자가 한도를 공유할 수 있다. 재발급 후 이전 코드는 무효이며 코드를 분실하면 재발급한다.

## 검증

1. 로컬 SQLite 초기 시험에서 교사 프로필 컬럼이 빠져 4건 실패했다. 기존 0013_teacher_main_profile.sql을 테스트 초기화에 포함해 해결했다. 0019는 두 번 실행해도 성공했다.
2. 정원 2명에 12건 동시 제출, 재전송, 다른 반 교사 거절, 코드 재발급·만료·중지, 기존 49명 반의 50명 상한, 신청 제한, PIN 로그인과 학생 권한을 확인했다. 모의 요청과 SQLite이며 원격 D1 부하 시험이 아니다.
3. #810·#812·#813 변경을 로컬에서 함께 적용해 npm run build, npm run health:strict, node scripts/storage-audit.cjs --strict, node scripts/deployment-audit.cjs --strict, node scripts/architecture-ratchet.cjs, cmp app/platform/light-save-controls.js dist/app/platform/light-save-controls.js 및 git diff --cached --check 통과.
   node --test tests/{class-invites,teacher-management,class-teacher-accounts,takoyaki-*,cloud-saves,student-recovery,student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,avatar-wardrobe,ui-information-architecture,ci-scope,profile-history,game-launcher,achievement-state,achievement-system,index-base-achievement,rich-achievements-batch,daily-progress,daily-ui,index-base-daily-progress,storage}.test.* 192건 통과.
4. Worker 경로와 QR SVG 생성 검사 추가 후 단독 브랜치에서 node --test tests/{class-invites,accounts,class-teacher-accounts,account-ui-observer,teacher-management}.test.* 35건 통과.

기본 비활성. 0019 및 KIDSCADE_CLASS_INVITES 설정은 운영 환경에 적용하지 않았다. 실기기 화면, 실제 QR 스캔, 운영 부하, 전체 CI 미검증. 다음 단계는 테스트 학급의 실제 가입과 로그인·계정 전환 검수다. 병합·배포·원격 DB 변경 없음.

[PR #814](https://github.com/binyoun-cberi/kidscade/pull/814) · 초안
