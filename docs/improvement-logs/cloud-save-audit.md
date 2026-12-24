# 저장 구조 전수조사 · 2026-12-14

기존 cloud-save-audit 로그 없음. docs/cloud-save-audit 브랜치, main d757a5d 기준. 공통 조사만 진행해 개별 게임 변경 없음.

1. 174개 진입점과 전용 폴더의 소스를 조사했다. 직접 localStorage 참조만 검사하면 보글보글 분식집의 진행 저장을 놓쳤다.
2. 공통 저장 및 게임 결과 참조를 추가하고 큐브, 분식집, 다리 게임을 수동 대조했다. A 65개, B 109개는 검토 후보이다.
3. node scripts/cloud-save-audit.cjs | cmp - docs/cloud-save-audit.md 일치. npm run health:strict 통과. 기존 루트 HTML 114개, games 밖 24개, 커버 누락 11개 경고 유지.

실기기 및 브라우저 미실행. 다음 단계는 가상 두 계정으로 저장 용량, 빈도, 키 분리 실측 및 분류 보정이다. 병합·배포 없음.

[docs/cloud-save-audit](https://github.com/binyoun-cberi/kidscade/pull/811)
