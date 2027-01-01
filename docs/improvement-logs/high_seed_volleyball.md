undefined
### 2027-01-01 CPU 난이도와 스타일 분리 [PR #903](https://github.com/revernus-dev/kidscade/pull/903)
- 난이도 4종은 판단 오차·반응 속도 등 실행 능력, 스타일 4종은 서브·공격·복귀 전술로 분리. 기본 보통·균형형. 기존 경기 HUD 및 조작 배치 유지. game.js, index.html(v31), tests/volleyball-cpu-tactics.test.cjs 변경.
- node --test tests/volleyball*.cjs 8/8. 로컬 Chromium vbstyles.cjs로 360×740, 1024×740에서 각각 16조합 선택 후 시작. 경기 설정 일치 및 패널 가로 넘침 0px. 2P 스타일 비활성 확인. 매번 메뉴 복귀는 테스트에서 직접 처리.
- 완주 승률과 실기기 균형은 미측정. 미병합·미배포.
