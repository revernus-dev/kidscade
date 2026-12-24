# 공통 UI — V4 캐릭터 꾸미기
- 2026-12-15 기준 main 173b8db4217c60abed2a17b1a102869282f6bf44. 게임 ID 변경 없음. 홈 로비 PR #832와 별도 작업.
- 요청: RPG 장비창/인벤토리, 메인 색상 통일, 더 큰 캐릭터, SP 상점, 도감, 모바일 미리보기, 프리셋 삭제.
- 변경: avatar-v4.html, avatar-integration.js, app/features/avatar/season-gear.js, tests/avatar-v4.test.cjs. 기존 V4 코드/보유 정책/업적 지급/스크롤 및 저장을 유지. 실제 시즌 상점 버튼과 서버 응답의 SP 잔액만 표시. 일반 의상 SP 구매는 현행 보상 정책과 충돌하므로 별도 작업. 희귀도 임의 부여하지 않고 기본/업적/미획득 구분. A/B 대신 기본 코디 초기화 유지. 모바일에서는 이미 렌더링된 프레임의 소형 미리보기.
- 검토: 새 API/외부 이미지/지속 타이머 추가 없음. 기존 시즌 구매 경로 재사용. 실제 브라우저와 Node CI 확인 필요.
- 다음: 390/600/1024px, 학생·게스트, 실제 시즌 상점 및 저장 확인. 일반 의상 상품 정책 별도 설계.
- 브랜치 ui/wardrobe-rpg-refresh-20261215. 병합/배포 미실행. 학생 데이터, 비밀정보, 인증, DB 변경 없음.

- PR: https://github.com/revernus-dev/kidscade/pull/834
- 실행 결과: 변경 JS 4개 new Function 구문 파싱 성공; HTML ID 중복 없음, inline $() 참조 누락 없음; 시즌 API 응답/DOM 모의 테스트로 SP 2,400 표시, 계정 변경 시 잔액/상점 숨김, 초기 요청 1회 확인. 실제 Node/Chrome 및 계정 검증 미실행.
