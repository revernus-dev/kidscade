# 경량 클라우드 세이브 · 2026-12-14

공통 cloud-saves 로그는 기존에 없었다. main d757a5d에서 feat/bounded-cloud-save [PR #813](https://github.com/binyoun-cberi/kidscade/pull/813)로 분리했다. job_takoyaki_simulator, low_nyam_universe의 기존 저장 코드를 참조했다. 게임 자체는 변경하지 않았다.

1. 기존 학생 세션으로 소유자를 결정하고 D1의 학생·게임별 한 행에 현재와 직전 버전을 둔다. 두 게임의 소량 숫자 필드만 허용한다. 0018 마이그레이션은 메모리 SQLite에서 두 번 실행했다. node --test tests/cloud-saves.test.mjs 5건 통과. 최초 생성 경합, 수정 경합, 다른 계정·학급, 구버전 거절, 중복 쓰기, 이전 버전 복원과 재복원을 확인했다.
2. 클라이언트에서 잘못된 필드와 그대로인 데이터를 전송 전에 차단했다. 수정 직전 빌드와 파일 비교에서 차이가 발생해 다시 빌드했다. #810과 #812를 합친 구조 검사에서 루트 JS 70개로 기준 69개를 초과했다. 기준 변경 없이 app/platform으로 이동했다.
3. #812 a6f4dbf와 동일한 변경을 로컬에서 결합한 뒤 npm run build, cmp app/platform/cloud-save.js dist/app/platform/cloud-save.js, npm run health:strict, node scripts/deployment-audit.cjs --strict, node scripts/storage-audit.cjs --strict, node scripts/architecture-ratchet.cjs 및 git diff --check 통과.
   node --test tests/{cloud-saves,student-recovery,student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,class-teacher-accounts,avatar-wardrobe,ui-information-architecture,ci-scope,profile-history,game-launcher,achievement-state,achievement-system,index-base-achievement,rich-achievements-batch,daily-progress,daily-ui,index-base-daily-progress,storage}.test.* 171건 통과.

기본 비활성. 실제 브라우저·운영 서버·전체 CI 미검증. 게임 자체의 로컬 파일은 그대로 두며, 자동 업로드 및 자동 오프라인 재전송은 없다. 다음은 5차 게임별 화면 연결과 소유자 확인, 실기기 충돌 검증이다. 원격 D1 마이그레이션·병합·배포 없음.
