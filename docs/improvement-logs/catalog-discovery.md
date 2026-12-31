# 공통 로비 교육과정 검색
- 공통 기능 catalog-discovery, 개별 게임 코드 변경 없음. 이전 전용 로그 없음.
- 2027-01-01 · 부분 검증 · feat/curriculum-search-math · [PR #900](https://github.com/revernus-dev/kidscade/pull/900)
- 기준 main 5f49dfce83a2eb306a3b497a8fdceb8d08d31e2e. 기존 제목·설명·태그 검색에 성취기준 검색 요청. 브라우저 내 정적 검색만 사용.
- 경기도교육청 [교육과정 자료](https://www.goe.go.kr/resource/old/BBSMSTR_000000030136/BBS_202312210923589990.pdf#page=94)의 2022 개정 초등 수학 코드 29+47+45개 확인. 원문 대신 주제 요약. 카탈로그 math 41개 중 26개를 23개 기준과 35건 연결. 게임 활동에 대한 수업 제안이며 공식 인증이나 달성 판정이 아님.
- 1차 curriculum-search.js, main-bootstrap.js, game-filter.js. 임시 currcheck.cjs에서 출처 없는 문서의 localStorage 접근 오류. 로컬 HTTP 출처와 실제 ui-topbar-compact.js를 포함하도록 검증 환경 수정.
- 2차 미연계 기준 노출과 검색어 정규화 보완. node --test tests/{catalog-discovery,curriculum-search}.test.cjs 8/8. node currcheck.cjs Chromium 터치 320/360/820/1024/1180/1366 너비에서 코드·키워드 검색, 학년군·영역·수준·시간 필터, 초기화 및 모의 카드 클릭 성공. 4수01-06 두 게임 확인. 전체 로비 빌드, 게임 실제 진입, 실기기·계정 미확인.
- 병합·배포·유료 API·학생 데이터 변경 없음. 다음은 전체 로비 추천/기본 화면 및 모바일 실기 검증, 미연계 기준과 국어·과학 활동 검토.

## 2027-01-01 · 초등학교 1~6학년 범위로 확대
- 사용자 요청에 따라 PR #900에서 초등 일반 교육과정만 다룸. 중등·기본 교육과정 제외. 기존 주제 요약에 국어·사회·과학과 도덕·실과·체육·음악·미술·영어·바른 생활·슬기로운 생활·즐거운 생활 추가. 13개 교과 611개 코드, 89개 기준과 65개 게임 간 연결 105건. 교과에 맞는 학년군과 검색용 영역 선택, 16개씩 더보기. 미연계 기준도 검색 가능.
- 경기도교육청 2022 개정 안내서 교과별 표, 도덕은 2022 교육과정 미니북과 Lesson Flow 5~6학년 자료 대조. 원문 인용 없이 검색어로 요약. 이후 고시 변경·수업 적합성은 교사 검토 필요.
- 1차 4개 교과에서 node check2.cjs로 교과 전환·초기화 확인. 2차 13개 교과의 코드·연계 ID와 학년군 검증. node --test tests/{catalog-discovery,curriculum-search}.test.cjs 9/9. 임시 node check3.cjs에서 Chromium 320/360/820/1024/1180/1366px 터치 에뮬레이션, 실과·바른 생활 학년군 제한, 영역 재설정, 검색·더보기·초기화·모의 실행 카드 연결 통과.
- feat/curriculum-search-math 미병합·미배포. 다음은 전체 로비에서 계정별 실제 실행 확인과 미연계 기준의 수업 근거 검토. 유료 API·DB·학생 데이터 변경 없음.
