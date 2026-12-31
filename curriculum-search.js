// 2022 revised elementary curriculum. Topic labels are search summaries, not official wording.
// 경기도교육청 교육과정 성취기준 https://www.goe.go.kr/resource/old/BBSMSTR_000000030136/BBS_202312210923589990.pdf#page=94
(function(){
  'use strict';
// 도덕 대조 자료 https://www.lessonflow.page/성취기준/도덕/5-6
  const areas = ['수와 연산','변화와 관계','도형과 측정','자료와 가능성'];
  const grades = ['1~2학년','3~4학년','5~6학년'];
  const levels = ['직접 연계','부분 연계','수업 활용'];
  const topics = [
  [
    "100까지 수 세기 읽기 쓰기|네 자리 수와 자릿값 일 십 백 천|수의 순서와 크기 비교|수 가르기와 모으기|생활 속 덧셈과 뺄셈|두 자리 수 덧셈과 뺄셈|덧셈과 뺄셈의 관계|세 수의 덧셈과 뺄셈|빈칸이 있는 덧셈식과 뺄셈식|묶어 세기와 곱셈의 뜻|구구단 곱셈구구 한 자리 수 곱셈",
    "배열에서 규칙 찾기|규칙을 정해 배열하기",
    "생활 속 입체 모양 찾기|쌓기나무 모양 만들고 설명하기|생활 속 평면 모양 찾기|삼각형 사각형 원 알아보고 그리기|삼각형과 사각형의 특징|길이 들이 무게 넓이 비교|시계 읽기 몇 시 몇 분|시간과 분 바꾸기|시간과 달력의 단위|자로 길이 재기 cm m|미터와 센티미터 바꾸기|길이 어림하기|길이의 덧셈과 뺄셈",
    "기준에 따라 분류하고 세기|자료를 표로 정리하기|기호 그래프 그리기"
  ],
  [
    "만 이상의 큰 수와 자릿값|큰 수 순서와 크기 비교|세 자리 수 덧셈과 뺄셈|한두 자리 수로 곱하기|나눗셈의 뜻과 곱셈의 관계 등분제 포함제|한 자리 수로 나누기 몫과 나머지 나머지가 있는 나눗셈|두 자리 수로 나누는 나눗셈|사칙연산 결과 어림하기|똑같이 나눈 부분과 분수 읽기|단위분수 진분수 가분수 대분수|분수의 크기 비교 같은 분모와 단위분수|소수 한 자리와 분수|소수 두세 자리와 자릿값|소수 크기 비교|분모가 같은 분수 덧셈과 뺄셈|소수 두 자리까지 덧셈과 뺄셈",
    "변화 규칙을 수와 식으로 나타내기|계산식에서 규칙 찾기|등호와 두 양의 관계",
    "직선 선분 반직선|직각 예각 둔각 구별|수직과 평행|도형 밀기 뒤집기 돌리기|점의 위치와 방향 이동|원의 중심 반지름 지름|컴퍼스로 원 그리기|이등변삼각형 정삼각형|직각 예각 둔각 삼각형 분류|여러 가지 사각형 분류와 성질|다각형과 정다각형|도형으로 모양 만들고 채우기|초 단위 시각 읽기|초까지 시간 더하고 빼기|길이 재기 mm km|길이 단위 바꾸기|들이 재기 L mL|들이 단위 바꾸기|들이 더하고 빼기|무게 재기 g kg|무게 단위 바꾸기|톤과 킬로그램|무게 더하고 빼기|각도기로 각도 재기와 어림|삼각형 사각형 내각의 합",
    "그림그래프와 막대그래프|꺾은선그래프|자료를 모아 그래프로 해석하기"
  ],
  [
    "자연수 사칙연산 혼합 계산 순서|이상 이하 초과 미만|올림 버림 반올림 어림값|약수 공약수 최대공약수|배수 공배수 최소공배수|크기가 같은 분수 약분과 통분|분수의 크기 비교 다른 분모|분모가 다른 분수 덧셈과 뺄셈|분수의 곱셈|자연수 나눗셈 몫을 분수로|분수의 나눗셈|분수와 소수 변환 비교|소수의 곱셈|자연수 나눗셈 몫을 소수로|소수의 나눗셈",
    "대응 관계와 식|두 양 비교와 비|비율과 백분율|비례식 풀기|비례배분",
    "합동인 도형|선대칭과 점대칭|직육면체 정육면체 성질|직육면체 정육면체 겨냥도와 전개도|각기둥과 각뿔|각기둥 전개도|원기둥 원뿔 구|원기둥 전개도|쌓기나무 개수 세기|쌓기나무 위 앞 옆 모습|평면도형 둘레|넓이 단위|직사각형 정사각형 넓이|평행사변형 삼각형 사다리꼴 마름모 넓이|원주와 지름 원주율|원주와 원의 넓이|직육면체 정육면체 겉넓이|부피 단위|직육면체 정육면체 부피",
    "평균 구하기|띠그래프와 원그래프|자료를 수집해 알맞은 그래프로 해석|가능성 비교하기|가능성을 수로 표현하기 확률|자료로 가능성을 예상하고 판단하기"
  ]
];
  const standards=[];
  // Each grade band is ordered by the two numeric parts of the official code.
  function register(subject,letter,bands,labels,firstBand=0){
    bands.forEach((groups,g)=>groups.forEach((line,a)=>{
      const band=g+firstBand;
      const area=Array.isArray(labels[0])?labels[g][a]:labels[a];
      line.split('|').forEach((topic,i)=>standards.push({
        subject,grade:grades[band],area,topic,
        code:(band+1)*2+letter+String(a+1).padStart(2,'0')+'-'+String(i+1).padStart(2,'0')
      }));
    }));
  }
  register('수학','수',topics,areas);
  register('국어','국',[
  [
    "순서와 핵심 듣기|고운 말로 감정 나누기|집중해 듣고 말차례 지키기|내 경험과 생각 발표|듣고 말하는 즐거움",
    "글자와 문장 정확히 읽기|뜻에 맞게 띄어 읽기|중심 내용 찾기|인물 마음 짐작하기|즐겨 읽기",
    "글자와 단어 바르게 쓰기 받아쓰기|생각과 느낌을 문장으로 쓰기|주변 소개 글|경험한 일 쓰고 나누기",
    "한글 자음 모음 이름과 소리|소리와 표기 맞춤법|문장과 문장 부호",
    "말놀이와 낭송 끝말잇기|작품 감상 나누기|인물 상상하고 표현하기|시 노래 이야기 즐기기",
    "일상 속 매체 찾기|글과 그림으로 표현하기"
  ],
  [
    "주제와 요점 듣기|원인과 결과에 따라 말하기|몸짓과 목소리|상대 배려와 대화 예절|자료를 활용한 발표|의견에 이유를 들어 토의하기",
    "글의 뜻을 살려 읽기|중심 생각 요약|질문과 예측|사실과 의견 구분|자료 출처 판단|독서 습관",
    "중심 문장과 뒷받침 문장|절차와 결과를 담은 보고서|이유를 갖춘 의견 글|독자에게 마음 전하기|글쓰기 과정 돌아보기",
    "단어의 의미 관계 어휘|단어 분류와 국어사전|문장의 짜임 어절 배열|높임말 지시어 접속어|말과 관계 맺기",
    "인물과 이야기 흐름|작품과 실제 경험 비교|작품 소개하기|감각 표현 활용하기|문학의 재미와 감동",
    "인터넷 자료 찾기|발표 자료 만들기|매체 소통 예절"
  ],
  [
    "대화의 생략된 내용 짐작|주장과 근거 판단|질문하며 듣고 말하기|면담하기|자료로 핵심 발표하기|협력과 의견 조정 토의|규칙과 근거를 지키는 토론",
    "구조에 따른 요약|글의 숨은 의미 추론|내용과 표현 평가|여러 글로 문제 해결|읽기 동기와 참여",
    "특징이 드러나는 설명문|근거와 인용을 갖춘 주장 글|체험과 감상 쓰기|독자와 매체에 맞는 글|쓰기 과정 점검과 고쳐쓰기|내 글 공유하기",
    "말과 글의 특성|표준어와 방언 사투리|고유어와 관용 표현|문장 성분과 호응|시간 표현|맞춤법과 띄어쓰기 고치기",
    "작가 의도 파악|비유 표현|소설과 극의 구성 요소|인상적인 장면 감상|경험으로 문학 작품 창작|문학과 삶의 성찰",
    "검색 도구 활용|뉴스 신뢰성 평가|수용자를 고려한 매체 자료 제작|매체 이용 돌아보기"
  ]
],['듣기·말하기','읽기','쓰기','문법','문학','매체']);
  // Social studies and science use classroom topic groups, not official unit titles.
  register('사회','사',[
  [
    "장소 경험 표현|주변 장소 살피기",
    "시간의 흐름|옛 물건으로 과거 추론|지역 변화와 역사 자료",
    "사회 변화와 생활|문화 다양성 존중",
    "옛날 풍습과 오늘날 전통놀이|교통 발달과 생활 변화|통신수단 변화",
    "지역 지도 읽기|지도에서 우리 지역 위치와 지리 정보",
    "지역 문화유산|박물관과 유적지 체험",
    "희소성과 합리적 선택|생산 소비와 지역 교류",
    "학교 자치와 민주주의|지역 민주주의 참여",
    "생활 문제 해결|우리 지역 알리기",
    "자연환경과 인문환경|도시의 특징과 생활"
  ],
  [
    "국토 지형 산지 하천 해안|독도와 영토",
    "우리나라 기후와 자연재해|국내 인구 분포",
    "법의 역할|인권 침해와 보호",
    "선사 시대와 고조선 유물 구석기 신석기|고대인의 생활과 유적|고려 시대 사람들의 생활",
    "조선 시대 유교 문화|조선 후기 변화와 개항",
    "일제 식민 통치와 독립운동|광복과 한국전쟁",
    "남북 분단과 통일|민주화 산업화와 생활",
    "선거와 주권|국회 정부 법원|미디어와 민주주의",
    "세계 지도와 공간 자료|대륙 대양과 나라 위치",
    "세계 여러 지형|세계 기후와 생활",
    "가계와 기업의 역할|경제 성장과 문제 해결|무역과 국가 간 교류",
    "세계 인구 분포|지구촌 문제와 지속가능한 미래"
  ]
],[
    ['지리','역사','사회·문화','역사','지리','역사','경제','정치·법','지역 문제','지리'],
    ['지리','지리','정치·법','역사','역사','역사','역사','정치·법','지리','지리','경제','지구촌']
  ],1);
  register('과학','과',[
  [
    "생활 속 힘|수평잡기와 무게 비교 양팔저울|저울로 무게 재기|지레와 빗면",
    "동물 특징과 분류|동물과 서식 환경|동물 특징을 활용한 설계",
    "식물 특징과 분류|식물과 서식 환경|식물 특징을 활용한 설계",
    "동물 한살이 관찰|식물 성장 조건|생물 한살이 비교",
    "물질의 성질 비교|물질의 상태 고체 액체 기체|재료에 맞는 물체 설계",
    "지구의 대기와 표면|바닷물과 육지의 물|밀물 썰물과 갯벌",
    "소리 발생과 진동|소리 크기와 높낮이|소리 전달",
    "감염병 사례|감염 경로와 생활 습관|감염병 예방 실천",
    "자석에 붙는 물체|자석의 극과 힘|자석을 활용한 설계",
    "물의 상태 변화|얼고 녹는 물과 증발 응결|상태 변화로 물 얻기",
    "흐르는 물과 지형 변화|화산 분출물|화성암 분류|화산과 지진 안전",
    "균류 원생생물 세균 관찰|미생물과 생활|생명과학 활용",
    "달의 모습과 변화|태양계와 행성|별과 북극성",
    "생태계 생물과 비생물|먹이사슬과 먹이 그물|사람의 활동과 생태계 보전",
    "기체의 무게|온도 압력과 기체 부피|생활 속 기체|기체 성질을 이용한 설계",
    "기후변화 사례와 원인|기후변화의 영향|기후변화 대응 실천"
  ],
  [
    "지층 생성 과정|퇴적암 분류|화석 생성과 과거 환경",
    "빛과 물체 보기|빛의 직진 반사 굴절|거울과 렌즈 활용",
    "용해와 용액|용액의 진하기 비교|생활 속 용액",
    "뼈와 근육 몸의 움직임|소화 순환 호흡 배설|기관 질병과 건강",
    "알갱이 크기로 분리|용해를 이용한 혼합물 분리|혼합물 분리 기술",
    "기상 요소와 날씨 관측|이슬 안개 구름과 비|기압과 날씨 예측",
    "온도계 사용|온도가 다른 물체의 접촉|열의 이동|단열 활용",
    "생활 속 에너지|재생에너지|자원과 에너지 절약",
    "지시약과 용액 분류|산과 염기 성질|생활 속 산성 염기성 용액|산성화와 환경",
    "시간과 위치 변화|거리 시간 속력|속력과 교통안전",
    "세포 관찰|식물 기관 구조와 기능|식물 특징 활용",
    "하루 동안 태양과 별의 움직임|지구 자전과 밤낮|공전과 계절별 별자리",
    "태양 고도 측정|계절에 따른 남중 고도|계절 변화의 원인",
    "물질 변화 비교|연소 조건과 소화|연소 생성물|연소가 생태계에 미치는 영향",
    "전기 회로 연결|전지 연결과 전구 밝기|전자석 만들기|전기 절약과 안전",
    "미래 문제와 과학|과학과 진로 탐색"
  ]
],[
    ['힘','동물','식물','생물의 한살이','물질','지구와 바다','소리','감염병','자석','물의 상태 변화','지표와 지진','미생물','우주','생태계','기체','기후변화'],
    ['지층과 화석','빛','용액','우리 몸','혼합물','날씨','열','자원과 에너지','산과 염기','운동','생물의 구조','우주','계절','연소','전기','과학과 진로']
  ],1);
  register("도덕","도",[["감정 존중과 자기 이해|정직한 행동|성실과 시간 관리|다른 관점 수용","가족 간 효와 우애|친구 배려|공감하는 태도","불공정과 공정한 행동|디지털 사회 문제|통일의 필요성","생명 존중|자연과 함께 살기"],["자주적인 삶|생활 습관 돌아보기|선택과 도덕 판단","봉사와 도움|편견 극복|사람과 인공지능 로봇","인권 존중|정의와 공동체 규칙|통일 과정과 미래|다른 나라 사람들과 연대","환경 위기 극복|지속가능한 삶과 미래 세대"]],["자신","타인","사회·공동체","자연"],1);
  register("실과","실",[["아동기 발달|건강한 자기 관리|건강한 가족 관계|균형 잡힌 식사|상황에 맞는 옷|가정일 참여|직업과 진로 탐색","시간과 용돈|생활자원 관리|재활용과 재사용 분리수거|식재료 생산과 선택|음식 조리 체험|우리나라 밥상|의생활 용품 제작 과정|도구와 재료로 만들기|옷 수선|생활공간 정리 정돈|생태적인 의식주","발명과 생활|발명과 문제 해결|발명과 특허|수송 수단 이해|수송 수단 만들기","친환경 건설|디지털 기술 활용|발표 자료 공유|로봇 구조|로봇 활용|융합 로봇|동식물 자원|동식물 기르기|친환경 농업|생활 속 농업|농업과 농촌의 가치","생활 속 컴퓨터|코딩 명령과 프로그램 만들기|협력 프로그래밍과 공유|디지털 데이터|인공지능 원리"]],["발달과 가족","생활 자원","발명과 수송","기술과 농업","디지털 사회"],2);
  register("체육","체",[["운동과 체력|기초 체력 운동|건강과 운동|건강한 생활 습관|신체 특성 이해|건강 습관 실천","스포츠의 종류|기본 움직임 이해|움직임 요소|기본 움직임 연결|기술형 스포츠 움직임|전략형 스포츠 움직임|생태형 스포츠 움직임|동작 자신감|게임 최선과 규칙|다양한 스포츠 환경","표현 활동 이해|움직임 요소로 표현|자연과 사물 모방|감정과 생각 표현|리듬 동작|도구 표현|움직임의 아름다움"],["건강 체력과 운동 체력|체력 운동 실천|성장 발달|운동과 생활 안전|운동 지속하기|성장 과정 존중","기술형 스포츠 특징|기술형 스포츠 동작|기술형 스포츠 전략|전략형 스포츠 특징|전략형 스포츠 동작|전략형 스포츠 전술|생태형 스포츠 특징|생태형 스포츠 동작|생태형 스포츠 전략|상대 존중과 목표|팀 협력과 배려|환경을 아끼는 스포츠","표현 활동 종류|스포츠 표현 요소|스포츠 표현 동작|전통 표현 요소|전통 표현 동작|현대 표현 요소|현대 표현 동작|표현 다양성 존중"]],["운동","스포츠","표현"],1);
  register("음악","음",[["바른 자세와 악기 주법|기초 요소 살려 노래와 연주|연주에 어울리는 움직임|생활 속 연주","음악 요소 듣기|음악 특징 구별|음악의 분위기|생활 속 음악 감상|지역 음악 문화","즉흥 표현|악곡 일부 바꾸기|기초 요소로 음악 만들기|주변 소리 표현"],["주법과 표현 기법|음악 요소를 살린 연주|소리의 어울림|연주 발표","음악 요소 구별|다양한 문화권 음악|음악 종류와 특징|생활 속 음악|우리 음악 문화유산 국악","아이디어로 즉흥 표현|기보와 악곡 변형|간단한 음악 만들기 작곡|상황을 소리로 표현"]],["연주","감상","창작"],1);
  register("미술","미",[["자연물과 인공물 탐색|감각으로 대상 경험|미적 탐색과 호기심|생활 속 미술","관찰과 상상|재료와 용구 사용|조형 요소 색과 모양|의도와 작품 제작|다른 교과와 미술","작품 자세히 보기|작품과 작가|미술 문화|감상에 대한 흥미"],["감각과 매체|주변의 미적 특징|환경과 감수성|이미지 의미 읽기","아이디어 발전|디지털 매체와 표현 도구|조형 원리와 조화|주제와 제작 과정|미술 융합","작품과 시대 배경|작품 내용과 형식|공동체 미술 활동|다양한 감상 방법"]],["미적 체험","표현","감상"],1);
  register("영어","영",[["알파벳과 낱말 소리|알파벳 대소문자 구별|강세 리듬 억양 듣기|소리와 철자 읽기|쉬운 단어와 문장 뜻|주변 이야기 정보 찾기|이해 전략|매체 자료 이해|시 노래 이야기|주변 문화 이해","낱말과 문장 말하기|대소문자 쓰기|소리와 철자 쓰기 스펠링|그림을 보고 영어 표현|주변 소개|행동 지시|감정 표현|묻고 답하기|표현 전략|영어 소통에 참여하기"],["강세 리듬 억양 구별|소리 내어 읽기|단어와 문장 의미|세부 정보|중심 내용|사건 순서|이해 전략|매체로 이해하기|문학 작품 감상|일상과 문화 이해","강세와 억양 말하기|그림 보고 영단어 말하기 쓰기|대소문자와 문장 부호|사람과 사물 묘사|위치와 행동 설명|감정 의견 표현|일상 대화|예시를 참고한 글쓰기|매체와 전략|의사소통 참여"]],["이해","표현"],1);
  register("바른 생활","바",[["학교생활과 안전 습관|나를 존중하기|주변 사람 배려|자연과 함께 살기","공동체에 참여하기|우리나라 사랑|다양성 존중|새로운 도전","소중한 하루|계절 변화에 맞춘 생활|인물에게 배우는 공동체|지속가능한 생활","모두를 위한 환경|다른 의견 받아들이기|함께 하는 활동|생활 습관 돌아보기"]],["나와 우리","주변 세계","생활과 변화","탐구와 표현"],0);
  register("슬기로운 생활","슬",[["학교 안팎 탐색|친구의 특징|가족과 주변 사람|사람 자연 동식물 관계","우리 마을 생활|우리나라와 문화|다른 나라 탐구|매체로 탐색하기","하루의 변화와 생활|계절과 생활|관심 대상의 과거와 현재|지속가능성 사례","생활 도구 탐색|여러 재료로 상상 표현|관심 주제 탐구|배움 연결하기"]],["나와 우리","주변 세계","생활과 변화","탐구와 표현"],0);
  register("즐거운 생활","즐",[["건강하고 안전한 놀이|몸의 움직임과 감각|함께 어울리기|자연의 아름다움","문화 예술 참여|우리나라 문화 예술|다른 나라 문화 예술|여러 세상 상상하기","활기찬 하루|자연 변화와 놀이|전통문화 새롭게 표현하기|아동 권리와 안전","놀잇감 만들기|상상 놀이|전시와 공연|기억에 남는 경험"]],["나와 우리","주변 세계","생활과 변화","탐구와 표현"],0);
  // game ID, standard, level index, classroom activity
  const links = [
    ["potato_packing","4수01-06",0,"감자를 한 상자에 몇 개씩 담을지 정하고 상자 수와 남은 감자 수를 입력해요."],
    ["math_icecream_division","4수01-05",0,"같이 나누기와 한 컵씩 묶기를 비교해요. 곱셈식으로도 확인해 보세요."],
    ["math_icecream_division","4수01-06",0,"더 나눌 수 없는 스쿱만 남기는 주문을 해결해요."],
    ["low_order_pang","2수01-03",1,"풍선에 적힌 수를 1부터 순서대로 찾아요."],
    ["tod_puzzle_time","2수01-03",1,"숫자 타일을 순서대로 놓아요."],
    ["low_math_dog_runner","2수01-11",0,"달리며 곱셈구구의 정답 차선을 찾아요."],
    ["high_gugudan_stairs","2수01-11",0,"곱셈의 답을 골라 계단을 올라가요."],
    ["infinite_gugudan","2수01-11",0,"구구단 모드에서 2~9단을 연습해요."],
    ["infinite_gugudan","6수01-09",1,"분수 모드에서 곱셈 문제가 나왔을 때 풀이 과정을 설명해요."],
    ["infinite_gugudan","6수01-11",1,"분수 모드에서 나눗셈 계산을 연습해요. 다른 연산도 섞여요."],
    ["infinite_gugudan","6수01-13",1,"소수 모드에서 곱셈 연습에 활용해요."],
    ["tod_shape_color","2수04-01",1,"색과 모양을 기준으로 바구니를 고르고 분류한 개수는 따로 세어 보세요."],
    ["magic_scale","2수03-06",1,"양팔저울이 기울어지는 쪽을 보고 무게를 비교해요."],
    ["alien_sandwich","2수03-10",0,"자의 센티미터 눈금을 읽고 주문 길이에 맞춰 재료를 잘라요."],
    ["math_stationery_boss","2수01-05",2,"거스름돈을 뺄셈으로 표현해 보세요. 큰 금액은 작은 수로 바꿔 주세요."],
    ["low_math_number_tower","2수01-05",2,"탑에서 수가 늘고 줄어드는 장면을 덧셈식과 뺄셈식으로 바꿔 보세요."],
    ["alien_pizza","4수01-09",1,"피자 전체를 같은 크기로 나누고 주문한 분수만큼 채워요."],
    ["high_fraction_smith","4수01-09",1,"재단대에서 전체 길이 중 분수만큼을 잘라요."],
    ["alien_pizza","6수01-06",1,"같은 양의 피자를 다른 분수로 만드는 동치분수 보너스에 도전해요."],
    ["geo_exorcist","4수03-10",1,"사각형의 성질에 맞는 부적을 선택하고 분류 근거를 설명해요."],
    ["laser_angle","4수03-24",1,"거울을 돌릴 각도를 어림하고 각도기 눈금과 비교해요."],
    ["math_quiz","6수01-01",0,"혼합 계산식에서 먼저 계산해야 할 부분을 짚고 답을 골라요."],
    ["number_maze","6수01-01",1,"혼합 계산 단계에서 가로세로 수식을 완성해요."],
    ["fraction_quiz","6수01-06",0,"분수를 약분하고 공통분모를 찾아 통분해요."],
    ["fraction_quiz","6수01-08",0,"통분 활용 문제에서 분모가 다른 분수끼리 더하고 빼요."],
    ["math_tower_defense","6수01-04",1,"적의 수를 나누어떨어지게 하는 약수 터렛을 선택해요."],
    ["math_rune_forest","6수01-04",1,"적의 수를 나누는 무기를 찾고 약수를 설명해요."],
    ["math_rune_forest","6수01-05",1,"배수 모드에서 적의 수의 배수인 무기를 찾아요."],
    ["gigacity_lite","6수01-04",1,"합성수를 나눌 수 있는 소수 탄환을 골라요."],
    ["triangle_compare","6수03-14",1,"모눈 위 꼭짓점을 바꾸며 삼각형의 넓이를 비교해요."],
    ["triangle_situation","6수03-14",1,"밑변과 높이를 이용해 넓이가 같은 삼각형을 찾아요."],
    ["polygon_area","6수03-14",1,"도형을 자르고 옮겨 넓이가 유지되는 이유를 설명해요."],
    ["probability_dice_survival","6수04-04",1,"면 수가 다른 주사위에서 같은 수가 나올 가능성을 비교해요."],
    ["probability_dice_survival","6수04-05",1,"선택한 숫자가 나올 가능성을 먼저 수로 적고 표시값과 대조해요."],
    ["probability_dice_survival","6수04-06",2,"예상한 가능성과 실제 시행 결과를 비교하고 다음 선택의 근거를 말해요."],
    ["kor_handwriting_party","2국03-01",0,"낱말을 따라 쓰고 들리는 말도 직접 받아 적어요."],
    ["kor_handwriting_party","2국04-02",1,"받아쓴 낱말을 확인하며 소리와 표기가 다른 부분을 찾아요."],
    ["swipe_spelling","2국04-02",1,"두 표기 중 알맞은 쪽을 고르고 소리와 어떻게 다른지 읽어 봐요."],
    ["swipe_spelling","6국04-06",1,"헷갈리는 맞춤법을 고른 뒤 틀린 표현을 문장에서 고쳐 보세요."],
    ["low_wordchain_arena","2국05-01",0,"앞 단어의 끝 음절로 시작하는 말을 이어 가요."],
    ["chosung_bomb","2국05-01",1,"제시된 초성에 맞는 단어로 말놀이를 해요."],
    ["kor_sentence_train","4국04-03",0,"어절을 순서대로 놓고 자연스러운 문장을 만들어요."],
    ["kor_sentence_train","6국04-04",2,"완성한 문장에서 주어와 서술어를 찾아 서로 어울리는지 확인해요."],
    ["korean_vocab","4국04-02",2,"문맥으로 낱말 뜻을 짐작하고 수업에서 국어사전으로 확인해요."],
    ["high_story_builder","4국03-05",1,"이야기를 쓴 뒤 힌트를 보며 표현을 고쳐요."],
    ["high_story_builder","6국03-05",1,"그림 카드를 모두 넣었는지 확인하고 글을 다시 읽으며 다듬어요."],
    ["high_story_builder","6국05-05",2,"내가 겪은 일을 카드와 연결해 짧은 이야기로 바꿔 써요."],
    ["dialect_tour","6국04-02",1,"여러 지역 사투리의 뜻을 찾고 같은 뜻의 표준어와 비교해요."],
    ["toddler_traditional_play_yard","4사04-01",2,"전통놀이를 체험한 뒤 오늘날 즐기는 놀이와 비교해요."],
    ["korea_puzzle","4사05-02",1,"우리 시·도와 이웃 시·군·구의 위치를 퍼즐에서 확인해요."],
    ["high_metro_planner","4사10-02",2,"노선으로 연결한 도시를 골라 교통과 도시 생활의 관계를 이야기해요."],
    ["high_human_history_cards","6사04-01",2,"정착 전후 생활을 비교하고 실제 유물 사진으로 확인해요."],
    ["high_byeokrando_voyage","6사04-03",2,"벽란도 상인의 교역을 체험하고 실제 고려 시대 자료와 대조해요."],
    ["korea_puzzle","6사09-02",1,"대륙별 지도에서 여러 나라의 위치를 찾아요."],
    ["high_byeokrando_voyage","6사11-03",2,"항구마다 다른 물품을 사고팔며 무역이 필요한 이유를 토의해요."],
    ["high_ecopolis","6사12-02",2,"개발과 환경 복원의 결과를 비교하고 지속가능한 도시를 제안해요."],
    ["magic_scale","4과01-02",0,"양팔저울의 수평과 기울기를 살펴 어느 쪽이 무거운지 추리해요."],
    ["matter_playground","4과05-01",1,"모래와 물처럼 성질이 다른 재료를 놓고 움직임을 비교해요."],
    ["matter_playground","4과05-02",1,"고체 블록과 물, 수증기의 퍼지는 모습을 모형에서 비교해요."],
    ["matter_playground","4과10-01",1,"온도 조건에 따라 물이 얼거나 수증기로 변하는 모습을 관찰해요."],
    ["matter_playground","6과07-03",2,"열원 근처의 온도 변화를 보고 열이 이동하는 방향을 예상해요."],
    ["high_outbreak_korea","4과08-02",2,"지역 간 확산 모형을 살펴본 뒤 실제 감염 예방 습관을 토의해요."],
    ["high_little_world","4과14-01",1,"작은 세계에서 생물 요소와 물·땅 같은 비생물 요소를 구분해요."],
    ["high_little_world","4과14-02",1,"생물 수가 바뀌는 모습을 관찰하고 먹이 관계를 화살표로 그려요."],
    ["high_ecopolis","4과14-03",2,"도로와 공원을 만든 뒤 변화한 환경을 보고 보전 방안을 제안해요."],
    ["laser_angle","6과02-02",1,"거울을 돌리며 반사된 빛이 향할 곳을 예측하고 확인해요."],
    ["high_body_muscle_lab","6과04-01",2,"근육을 움직여 본 뒤 실제 뼈와 근육 모형으로 동작을 확인해요."],
    ["high_weathercaster_simulator","6과06-01",0,"기온·바람·강수 자료를 읽고 날씨를 방송해요."],
    ["high_weathercaster_simulator","6과16-02",2,"기상캐스터가 하는 일에서 어떤 과학 지식이 필요한지 찾아요."],
    ["trash_runner","6과08-03",2,"쓰레기를 종류별로 분류한 뒤 재사용과 자원 절약 방법을 정해요."],
    ["trivia_school_survival","4도02-02",2,"친구의 초대에 어떻게 응했는지 돌아보고 배려하는 말을 만들어 봐요."],
    ["job_teacher_classroom","4도03-01",2,"발표 기회를 누구에게 주었는지 살펴보고 공정한 기준을 정해요."],
    ["trivia_school_survival","6도01-02",2,"게임 속 반복 행동과 내 생활 습관을 비교해요."],
    ["high_ecopolis","6도04-02",2,"다음 세대에 남길 도시를 상상하고 개발 결정을 돌아봐요."],
    ["job_teacher_classroom","6실01-07",2,"출석부터 종례까지 해 본 일로 교사의 직업 역할을 정리해요."],
    ["trash_runner","6실02-03",1,"쓰레기 종류별 분리배출을 연습하고 재사용할 수 있는 물건을 찾아요."],
    ["sim_tidy_king","6실02-10",2,"정리 기준을 정하고 실제 책상에 적용해 보세요."],
    ["high_code_quest","6실05-02",0,"조건과 반복 명령을 조합해 다른 상황에서도 작동하는 프로그램을 만들어요."],
    ["high_seed_volleyball","6체02-04",2,"배구 화면에서 빈 공간을 찾고 네트형 경기의 특징을 이야기해요."],
    ["high_seed_fc_manager","6체02-06",2,"풋살에서 공간을 만드는 방법을 정하고 실제 체육 활동에서 시도해요."],
    ["high_seed_volleyball","4체02-01",2,"상대 코트로 공을 보내는 스포츠의 특징을 정리해요."],
    ["low_perfect_pitch","4음01-02",1,"목소리의 높이를 바꿔 음정 변화를 따라가요."],
    ["joseon_janggu","4음01-01",2,"화면에서 익힌 장단을 실제 장구의 바른 자세와 주법으로 옮겨 봐요."],
    ["high_melody_workshop","4음03-03",0,"음표와 쉼표를 놓아 짧은 소리 패턴을 만들어요."],
    ["high_melody_workshop","6음03-02",1,"직접 만든 악보의 한 마디를 바꾼 뒤 들어 봐요."],
    ["high_melody_workshop","6음03-03",0,"음의 높이와 길이를 정해 짧은 곡을 만들어요."],
    ["piano_studio","6음03-03",0,"피아노에서 만든 선율을 들어 보고 다듬어요."],
    ["joseon_janggu","6음02-05",2,"장구 장단을 접한 뒤 우리 음악 문화유산을 찾아 소개해요."],
    ["ink_bloom","4미02-02",1,"먹의 농도와 붓 자국을 비교하고 실제 재료와 다른 점을 살펴요."],
    ["low_sand_art_studio","4미02-03",1,"색 모래의 층을 만들어 선과 색의 변화를 관찰해요."],
    ["high_little_sculptor","4미02-01",1,"재료에서 떠오르는 모양을 상상하고 깎아 표현해요."],
    ["pixel_editor","6미02-02",0,"픽셀 도구와 색을 골라 그림을 완성하고 저장해요."],
    ["ink_bloom","6미02-02",0,"디지털 붓과 먹으로 질감이 다른 선을 그려 작품을 만들어요."],
    ["hero_english","4영01-02",1,"알파벳 단계에서 글자 모양을 익히고 대소문자를 짝지어 봐요."],
    ["daily_english","4영01-05",1,"빵집과 학교 등 생활 장면에서 영어 표현의 뜻을 찾아요."],
    ["low_word_blaster","4영02-03",1,"알파벳을 철자 순서대로 맞힌 뒤 소리 내어 읽고 단어를 적어요."],
    ["low_speak_jjoayo","4영02-04",1,"그림을 보고 영단어를 말한 뒤 짧은 문장으로 이어 가요."],
    ["low_speak_jjoayo","6영02-02",0,"5~6학년 팩의 그림 단서를 보고 영어로 말해요."],
    ["sim_tidy_king","2바04-01",2,"놀이 후 함께 쓰는 교실을 정리할 방법을 찾아 실천해요."],
    ["trash_runner","2바03-04",2,"분리배출 놀이 후 우리 반에서 지킬 약속을 정해요."],
    ["korea_puzzle","2슬02-02",2,"지도 조각을 맞춘 뒤 우리나라에서 가 보고 싶은 곳을 조사해요."],
    ["world_flag_master","2슬02-03",2,"관심 있는 국기를 고르고 그 나라의 생활 모습을 찾아봐요."],
    ["high_little_sculptor","2슬04-02",1,"상상한 물건을 여러 가지 재료로 빚어 표현해요."],
    ["toddler_traditional_play_yard","2즐02-02",1,"전통놀이를 맛보고 친구와 직접 해 볼 놀이를 골라요."],
    ["low_sand_art_studio","2즐04-02",1,"모래가 흐르는 모양을 보고 상상한 풍경을 만들어요."]
  ];
  const compact = value => value.normalize('NFKC').toLowerCase()
    .replace(/[\s\[\]~·-]/g,'').replace(/나머지가?있는나눗셈/g,'나머지나눗셈');
  const byId = new Map();
  for(const item of standards){
    item.key = [item.code,item.subject,...(item.code.startsWith('2') && ['바','슬','즐'].includes(item.code[1])?['통합교과']:[]),item.grade,item.area,item.topic].map(compact).join('|');
    item.links = links.filter(row=>row[1]===item.code);
    for(const [id] of item.links){
      if(!byId.has(id)) byId.set(id,[]);
      byId.get(id).push(item);
    }
  }
  function matches(id,query){
    const key = compact(query);
    return !!key && !!byId.get(id)?.some(item=>item.key.includes(key));
  }
  const api = {standards,links,matches};
  if(typeof module==='object' && module.exports){module.exports=api;return;}
  window.KidscadeCurriculum=api;

  function mount(){
    const search=document.getElementById('game-search-input');
    if(!search || document.getElementById('kc-study')) return;
    const open=document.createElement('button');
    open.type='button';
    open.id='kc-study-open';
    open.textContent='교육과정';
    open.setAttribute('aria-haspopup','dialog');
    search.parentElement.append(open);
    const dialog=document.createElement('dialog');
    dialog.id='kc-study';
    dialog.setAttribute('aria-labelledby','kc-study-title');
    dialog.innerHTML=`
      <style>
      #kc-study-open{flex:none;border:0;border-radius:18px;padding:0 12px;min-height:40px;background:#e8e4ff;color:#49329b;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
      .kc-top-search #game-search-input{min-width:0}
      #kc-study{--ink:#252441;--sub:#595875;--bg:#faf9ff;--card:white;--line:#dedcec;--accent:#5940b1;box-sizing:border-box;width:min(800px,95vw);max-width:95vw;max-height:90dvh;border:0;border-radius:20px;background:var(--bg);color:var(--ink);padding:0;margin:auto;text-align:left;overscroll-behavior:contain}
      #kc-study::backdrop{background:#17132e88}
      .dark-mode #kc-study{--bg:#17182c;--card:#262740;--ink:#f4f2ff;--sub:#c3bfdc;--accent:#c3b3ff;--line:#474866}
      #kc-study *{box-sizing:border-box}
      #kc-study .filters{position:sticky;top:0;background:var(--bg);padding:16px;border-bottom:1px solid var(--line)}
      #kc-study .row{display:flex;align-items:center;justify-content:space-between;gap:8px}
      #kc-study h2{font-size:20px;margin:0}
      #kc-study p{font-size:14px;color:var(--sub);margin:6px 0;line-height:1.5}
      #kc-study :is(button,input,select){border-radius:10px;border:1px solid var(--line);padding:8px;font:inherit;font-size:15px;background:var(--card);color:var(--ink);min-height:44px;min-width:0}
      #kc-study button{font-weight:700;cursor:pointer;color:var(--accent)}
      #kc-study input{width:100%;font-size:16px;margin:6px 0}
      #kc-study .grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
      #kc-study .list{padding:0 16px 16px}
      #kc-study article{padding:14px;background:var(--card);border:1px solid var(--line);border-radius:14px;margin-top:10px;word-break:keep-all}
      #kc-study small{color:var(--accent);font-weight:700}
      #kc-study h3{font-size:17px;margin:5px 0}
      #kc-study .game{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
      #kc-study .game button{flex:none;background:#5841bb;color:white;padding:8px 14px}
      @media(max-width:700px){#kc-study .grid{grid-template-columns:1fr 1fr}#kc-study .filters{padding:10px}#kc-study h2{font-size:17px}#kc-study-open{padding:0 8px;font-size:13px}}
      @media(max-height:600px){#kc-study .filters{position:static}}
      </style>
      <div class="filters">
        <div class="row"><h2 id="kc-study-title">2022 개정 · 초등 교육과정</h2><button type="button" data-close>닫기</button></div>
        <p>1~6학년 성취기준 요약과 수업 제안이에요. 영역은 검색용 분류예요.</p>
        <input type="search" autofocus aria-label="성취기준 또는 게임 검색" placeholder="성취기준 코드, 사투리, 먹이사슬, 게임 이름">
        <div class="grid"></div>
      </div>
      <div class="list">
        <div class="row"><p role="status"></p><button type="button" data-reset>초기화</button></div>
        <div class="results"></div>
        <button type="button" data-more hidden>기준 더 보기</button>
        <p>2022 개정 교육과정 기준 · 학습 활동과 시간은 수업 준비용 참고 정보예요.</p>
      </div>`;
    document.body.append(dialog);
    const find=s=>dialog.querySelector(s);
    const input=find('input');
    function select(label,values){
      const el=document.createElement('select');
      el.setAttribute('aria-label',label);
      el.add(new Option(label,''));
      for(const v of values) el.add(new Option(v,v));
      find('.grid').append(el);
      el.onchange=render;
      return el;
    }
    const subject=select('모든 교과',[...new Set(standards.map(s=>s.subject))]);
    const grade=select('모든 학년군',grades);
    const area=select('모든 영역',[]);
    function syncAreas(){
      area.length=1;
      const eligible=standards.filter(s=>(!subject.value || subject.value===s.subject)
        && (!grade.value || grade.value===s.grade));
      for(const value of new Set(eligible.map(s=>s.area))) area.add(new Option(value,value));
      area.value='';
    }
    function syncGrades(){
      const previous=grade.value;
      grade.length=1;
      for(const g of grades){
        if(standards.some(s=>s.grade===g && (!subject.value || s.subject===subject.value))) grade.add(new Option(g,g));
      }
      grade.value=Array.from(grade.options).some(o=>o.value===previous)?previous:'';
    }
    subject.onchange=()=>{syncGrades();syncAreas();render();};
    grade.onchange=()=>{syncAreas();render();};
    const level=select('모든 연계 수준',levels);
    const time=select('모든 시간',['5분 이내','10분 이내','15분 이내']);
    function add(parent,tag,label,cls){
      const el=document.createElement(tag);
      if(cls) el.className=cls;
      el.textContent=label;
      parent.append(el);
      return el;
    }
    const ordered=[...standards].sort((a,b)=>Number(!a.links.length)-Number(!b.links.length));
    let limit=16;
    const more=find('[data-more]');
    more.onclick=()=>{
      const top=dialog.scrollTop;
      const first=limit;
      limit+=16;
      render(true);
      dialog.scrollTop=top;
      const next=find('.results').children[first];
      if(next){next.tabIndex=-1;next.focus({preventScroll:true});}
    };
    function render(extend=false){
      if(extend!==true) limit=16;
      const games=new Map((window.KidscadeCatalog?.games||[]).map(g=>[g.id,g]));
      const key=compact(input.value);
      const list=find('.results');
      list.replaceChildren();
      const unique=new Set();
      let count=0;
      for(const item of ordered){
        if(subject.value && subject.value!==item.subject) continue;
        if(grade.value && grade.value!==item.grade || area.value && area.value!==item.area) continue;
        const standardHit=item.key.includes(key);
        const rows=item.links.filter(([id,,n])=>{
          const game=games.get(id);
          return game && (!level.value || levels[n]===level.value)
            && (!time.value || game.sessionMinutes<=parseInt(time.value,10))
            && (standardHit || compact(game.title).includes(key));
        });
        if(!rows.length && (!standardHit || time.value || level.value)) continue;
        for(const [id] of rows) unique.add(id);
        if(++count>limit) continue;
        const block=add(list,'article','');
        add(block,'small',item.subject+' · '+item.grade+' · '+item.area+' · ['+item.code+']');
        add(block,'h3',item.topic);
        if(!rows.length) add(block,'p','아직 연계한 게임이 없어요.');
        for(const [id,,n,activity] of rows){
          const game=games.get(id);
          const row=add(block,'div','','game row');
          const info=add(row,'div','');
          add(info,'b',game.title);
          add(info,'p',levels[n]+' · 약 '+game.sessionMinutes+'분');
          add(info,'p',activity);
          const play=add(row,'button','실행');
          play.setAttribute('aria-label',game.title+' 실행');
          play.onclick=()=>{
            const card=window.KidscadeGames?.getCard?.(id) || document.querySelector('#game-list [data-id="'+id+'"]');
            if(!card || card.classList.contains('disabled') || card.getAttribute('aria-disabled')==='true'){play.textContent='준비 중';return;}
            dialog.close();
            card.click();
          };
        }
      }
      find('[role=status]').textContent='기준 '+count+'개 · 게임 '+unique.size+'개';
      more.hidden=count<=limit;
      more.textContent='기준 더 보기 ('+Math.max(0,count-limit)+'개 남음)';
      if(!count) add(list,'p','조건에 맞는 결과가 없어요. 필터를 초기화하거나 다른 낱말을 입력해 보세요.');
      dialog.scrollTop=0;
    }
    function reset(){
      subject.value=grade.value=level.value=time.value=input.value='';
      syncGrades();syncAreas();
    }
    find('[data-reset]').onclick=()=>{reset();render();input.focus();};
    find('[data-close]').onclick=()=>dialog.close();
    input.oninput=render;
    open.onclick=()=>{
      reset();input.value=search.value;
      render();dialog.showModal();
    };
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
