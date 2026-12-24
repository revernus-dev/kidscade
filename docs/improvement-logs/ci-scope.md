# 공통 PR 검사 · 2026-12-12

[PR #793](https://github.com/binyoun-cberi/kidscade/pull/793) · ci/scoped-pr-nightly-1212 · 기준 7ac1804 · 부분 검증 · 미병합·미배포

게임 공통 CI 변경. 개별 게임 파일은 변경하지 않음. 대표 연관 게임은 swipe_spelling, high_story_builder, korean_farm. 기존 PR에서 전 게임 브라우저 검사가 순차 실행되어 사용자 요청으로 범위를 조정했다. 야간 실행은 추가하지 않았다.

- .github/workflows/architecture-tests.yml의 기존 두 작업 이름을 유지하고 선택한 브라우저의 실행·업로드에만 조건을 적용했다.
- scripts/ci-scope.cjs와 scripts/run-ci-tests.cjs에서 PR의 병합 결과 양쪽 부모를 확인한다. 게임 폴더 참조와 명시된 연결을 기준으로 검사한다. 경로가 불분명하거나 전체에 영향을 주면 모든 검사를 한다. 테스트가 동적으로 경로를 구성하면 명시 연결이 필요하다.
- 전체 브라우저 검사는 Actions → Kidscade architecture checks → Run workflow에서 실행한다. npm run test:ci는 PR 플래그 없이 기존 전체 Node 검사를 실행한다. 배포 흐름은 그대로 유지한다.

## 검증

1. tests/ci-scope.test.cjs에서 가상 게임 이름을 라우팅 테스트 자체가 참조해 미분류 검사가 실패했다. 자기 참조를 제외하고 node --test tests/ci-scope.test.cjs 3/3 통과.
2. 로컬 테스트 사본과 최신 목록으로 임시 Git 병합을 생성했다. node scripts/run-ci-tests.cjs --pr --plan은 공유 맞춤법 자료에 15/298개를 선택했다. 직접 경로 모의 검사에서 농장은 20개와 농장 브라우저, 문서만 변경하면 12개와 개별 브라우저 0개였다. node scripts/run-ci-tests.cjs --plan은 298개와 브라우저 8개다. 실행 시간 측정값은 아니다.

다음은 실제 게임 PR의 선택 로그와 누락 여부를 확인하는 것이다. 이 PR 자체는 워크플로 변경으로 전체 검사 대상이다. 독립 워크플로의 트리거는 변경하지 않았다.


### 2026-12-12 · [PR #795](https://github.com/binyoun-cberi/kidscade/pull/795) · 검사 범위 및 재현성
- 기준 a0ef68aae36fa14d1bf6ab2e687f3be81eb62af9 · ci/isolated-v4-gate-a0ef68 · 부분 검증 · 미병합·미배포
- 요청은 독립 V4 개발에서 불필요한 게임 검사를 줄이고 배포 시 안전장치를 유지하는 것. #794 실제 로그는 298/298과 별도 브라우저 8종.
- 1차 scripts/ci-scope.cjs, scripts/run-ci-tests.cjs, .github/workflows/deploy-cloudflare.yml. V4 단독은 공통 12개와 tests/avatar-v4.test.cjs. 운영 빌드가 push 이전 SHA 및 HEAD^1과 일치하고 HEAD가 push 결과일 때만 범위 재계산. 수동·강제·불명확·코어 변경은 전체 검사. 이전 PR 성공 판정만으로 검사 생략 안 함.
- 2차 tests/ci-scope.test.cjs. 로컬 부분 체크아웃에 tests/swipe-spelling.test.cjs 등이 없어 기존 게임 통합 검사 실행 불가. 임시 Git 병합에서 node scripts/run-ci-tests.cjs --pr --plan 및 --deploy --plan은 각각 13/299, 운영 불일치와 수동 실행은 299/299. 전용 브라우저 검사는 Node 파일 안에서 실행.
- 3차 node --test --test-name-pattern="V4|deploy scope|actual standalone" tests/ci-scope.test.cjs tests/avatar-v4.test.cjs 5/5. 관련 게임의 재현 조건은 각각의 이력 참조. 전체 CI, 운영 경로와 소요 시간 미검증.
- 다음은 독립 V4 PR에서 실제 선택 목록과 시간을 비교. 새 공통 연결은 의존 관계와 테스트를 함께 등록. 로컬은 node --test tests/avatar-v4.test.cjs 또는 node scripts/run-ci-tests.cjs --v4 --plan. 야간 실행 없음.
