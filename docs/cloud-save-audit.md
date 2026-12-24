# 게임별 저장 조사

카탈로그와 게임 전용 폴더의 소스에 나타난 정적 신호다. 루트 및 공유 폴더는 진입 파일만 검사한다. 외부 스크립트, 공통 SDK 내부 저장, 동적 키는 누락될 수 있다. 파일 수 0은 수동 확인 대상이다.

LS와 IDB는 localStorage와 IndexedDB 언급 횟수다. 쓰기는 setItem 호출 위치 수이며 실제 저장 빈도와 다르다. API는 /api/ 문자열 또는 기록 모듈 참조이며 계정 저장을 보장하지 않는다. 기존 game-records Worker 허용 대상은 교실전쟁과 10초 기록이다.

A는 장기 저장 검토, B는 결과 검토다. 별도 제안이 없는 게임은 장르 기반 예비 분류다. 모든 게임의 음량·조작·캐시는 C로 기기에 둔다. 크기·빈도·계정 분리는 전 행 미측정이다. A는 양 기기 수정 충돌, B는 결과 재전송 중복을 우선 검증한다. 가입자 데이터 업로드 허용 목록으로 사용하지 않는다.

공통은 KidscadeStorage, 결과는 KidscadeGame.result 참조 수다. 직접 저장소 접근이 0인 경우도 공통 모듈을 확인한다.

## 시범 게임 확인 결과

- 큐브 아키텍트는 cubeArchitectWorldSaveV4_survival과 creative 슬롯을 분리한다. 내부 형식은 version 15다. 수정 블록, 위치, 가방과 동물 등을 포함한다. 로컬 지연 저장마다 서버에 올리지 않고 종료 및 체크포인트에서 변경분을 확인한다.
- 보글보글 분식집은 bunsikTycoonProgressV1을 공통 저장소로 읽고 쓴다. 같은 키를 사용하는 학생이 바뀔 때 이전 데이터의 소유자를 확인하기 전에는 자동 이관하지 않는다.
- 다리야 버텨줘!는 stage와 stars를 결과로 보낸다. 단계별 최고 별점과 성공한 단계 집합을 우선 보존한다.

## 전체 목록

|ID|게임|파일 수|LS|IDB|쓰기|공통|결과|API|후보|보존 또는 점수 제안|
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|
|click_to_best|Click to Best|1|2|0|1|0|0|0|A|진행 상태 확인|
|matter_playground|물질 놀이터|7|2|0|1|0|0|0|A|창작물만 · 경쟁 제외|
|another_earth|또 다른 지구|6|0|0|0|0|0|0|A|세계 저장본 · 경쟁 제외|
|hell_departure|지옥출발|1|0|0|0|0|1|0|B|모드별 최고 기록|
|picture_slide|그림 조각 탐험|3|0|0|0|0|1|0|B|단계별 성공|
|high_corn_maze|옥수수밭 탈출|3|0|0|0|0|1|0|B|단계별 성공|
|probability_dice_survival|운명의 주사위|4|2|0|1|0|0|0|B|시나리오별 달성|
|doodle_aquarium|낙서 바다 연구소|3|0|1|0|0|1|0|A|진행 상태 확인|
|low_parabola_battle|포물선 대작전|3|0|0|0|0|0|0|B|시나리오별 달성|
|physics_lab|와르르! 물리 연구소|3|5|0|2|0|1|0|B|모드별 최고 기록|
|high_air_traffic_control|관제탑 시뮬레이터|3|0|0|0|0|0|0|A|진행 상태 확인|
|western_quickdraw|정오의 결투|6|6|0|3|0|0|0|B|모드별 최고 기록|
|daily_english|하루 한 입 영어|6|6|0|3|0|2|0|B|문항 수별 정답률|
|dialect_tour|말맛 전국일주|3|3|0|2|0|2|0|B|문항 수별 정답률|
|yi_sun_sin|이순신|7|6|0|3|0|1|0|B|모드별 최고 기록|
|tod_mot_chatgetda_kkwaekkori|못 찾겠다 꾀꼬리|5|4|0|2|0|0|0|B|단계별 성공|
|molecule_workshop|분자 공방: 원자 타일 연구소|3|2|0|1|4|0|0|B|단계별 성공|
|number_maze|수의 미궁|3|2|0|1|0|0|0|B|단계별 성공|
|korean_farm|논두렁 너머|31|2|0|1|2|0|0|A|진행 상태 확인|
|squid_survival|꼴뚜기 게임|14|8|0|4|0|0|0|B|단계별 성공|
|high_ota_typographic_horror|오타 — 이름을 잃어버린 밤|13|5|0|4|0|1|0|B|단계별 성공|
|openmon_expedition|키즈몬|7|3|0|1|0|0|0|A|진행 상태 확인|
|sim_tidy_king|싹싹! 정리왕|2|2|0|1|0|1|0|A|진행 상태 확인|
|hanja_sichuan|한자 사천성|3|2|0|1|0|0|0|B|단계별 성공|
|high_midnight_diner|수상한 심야식당|6|2|0|1|0|1|0|B|단계별 성공|
|science_periodic_memory|원소주기율표 외우기|3|2|0|1|0|0|0|B|문항 수별 정답률|
|science_cosmic_growth|먼지에서 블랙홀까지|5|6|0|2|2|0|0|A|진행 상태 확인|
|kor_hand_twist_typing|손 꼬임 타자왕|1|0|0|0|0|2|0|B|모드별 최고 기록|
|math_pi_memory|원주율 외우기|1|0|0|0|0|3|0|B|연속 자릿수|
|high_human_history_cards|석기 시대에서 살아남기|14|2|0|1|4|0|0|A|진행 상태 확인|
|low_perfect_pitch|퍼펙트 피치|11|5|2|2|12|1|0|B|곡별 정확도|
|high_weathercaster_simulator|기상캐스터 시뮬레이터|1|4|0|2|0|0|0|A|진행 상태 확인|
|low_wordris|워드리스: 알파벳 낙하|3|2|0|1|0|1|0|B|단계별 성공|
|high_twelve_island|촌장 시뮬레이터|7|2|0|1|0|0|0|A|진행 상태 확인|
|high_little_world|작은 세계|3|3|0|1|0|0|0|A|진행 상태 확인|
|high_story_builder|이야기 조립소|3|2|0|1|0|1|0|A|진행 상태 확인|
|high_code_quest|버그월드: 코드 원정대|6|6|0|2|0|1|0|A|진행 상태 확인|
|high_factory_tycoon|공장 타이쿤|2|0|0|0|2|0|0|A|진행 상태 확인|
|low_blind_elephant|눈 감고 코끼리 만지기|2|2|0|1|0|1|0|B|문항 수별 정답률|
|low_math_number_tower|숫자 타워|1|0|0|0|0|0|0|B|시나리오별 달성|
|high_classroom_war_3d|교실전쟁 3D|1|2|0|1|0|0|0|B|score 최고값|
|high_byeokrando_voyage|벽란도 상행기|7|8|0|3|0|0|0|A|교역 진행과 자산|
|high_history_timebattle_live|역사 타임배틀 LIVE|4|4|0|3|0|0|1|B|문항 수별 정답률|
|low_bumper_roulette|범퍼 룰렛 레이스|1|2|0|1|0|0|0|A|진행 상태 확인|
|low_pong_battle|퐁퐁 배틀|2|0|0|0|0|1|0|B|난이도별 성적|
|high_pass_mafia|누가 마피아? : 한밤의 마을|2|0|0|0|4|2|0|B|시나리오별 달성|
|high_seed_volleyball|씨앗 배구|2|3|0|1|0|1|0|B|난이도별 승리 점수 차|
|high_seed_baseball|씨앗 베이스볼|2|3|0|2|0|1|0|B|난이도별 성적|
|high_seed_fc_manager|풋살 히스토리그|6|2|0|1|6|1|0|B|난이도별 성적|
|high_metro_planner|메트로 플래너|2|0|0|0|3|0|0|A|노선과 도시|
|high_quarantine_17|격리구역 17|10|10|0|5|0|0|0|A|진행 상태 확인|
|high_folklore_night_guard|괴담 야간경비|1|2|0|1|0|2|0|A|진행 상태 확인|
|high_haunted_school_exorcist|괴담 학교 퇴마|2|0|0|0|0|2|0|B|모드별 최고 기록|
|job_nail_artist|네일 아티스트 타이쿤|1|4|0|1|0|1|0|A|진행 상태 확인|
|job_police_car|경찰차 시뮬레이터|3|0|0|0|0|0|0|A|진행 상태 확인|
|job_drone_pilot|드론조종사 시뮬레이터|2|0|0|0|0|0|0|A|진행 상태 확인|
|job_driver_license|운전면허시험장|2|2|0|0|2|2|0|A|진행 상태 확인|
|job_takoyaki_simulator|빙글빙글 타코야키집|1|2|0|1|0|1|0|A|진행 상태 확인|
|job_scuba_diver|심해 다이버 시뮬레이터|3|7|0|2|0|1|0|A|진행 상태 확인|
|job_internal_medicine|오늘도 진료중!|1|3|0|1|0|1|0|A|진행 상태 확인|
|job_teacher_classroom|우리 반: 담임교사 업무 시뮬레이터|9|6|0|3|0|1|0|A|진행 상태 확인|
|math_timing_lcd|딱! 타임 LCD|1|2|0|1|0|0|0|B|정확히 10초 누적 횟수 · 랭크 제외|
|job_steak_master|그릴 마스터 3D DX|1|0|0|0|0|1|0|A|진행 상태 확인|
|high_rule_lab|내 말 좀 들어|17|5|0|2|0|2|0|B|단계별 성공|
|low_one_stroke|한붓쓱|1|3|0|1|0|1|0|B|단계별 성공|
|low_math_dog_runner|멍멍 곱셈 러너|1|2|0|1|0|0|0|B|모드별 최고 기록|
|music_neon_rift|NEON RIFT (네온 리프트)|1|6|0|3|0|0|0|B|곡별 정확도|
|low_sand_art_studio|모래 그림 공방|1|0|0|0|0|0|0|A|진행 상태 확인|
|high_melody_workshop|멜로디 공방|1|3|0|1|0|0|0|A|작곡 데이터 · 경쟁 제외|
|high_top_king|팽이왕: 불꽃 회전|1|6|0|2|0|0|0|B|난이도별 성적|
|high_kite_wind_rider|바람을 타고|1|3|0|1|0|0|0|B|모드별 최고 기록|
|job_bogle_bunsik|보글보글 분식집|2|0|0|0|2|1|0|A|가게 진행 상태|
|trivia_school_survival|초딩 시뮬레이터|1|2|0|1|0|0|0|A|진행 상태 확인|
|trivia_zoolympic|줄림픽 Zoolympic|1|3|0|1|0|0|0|B|문항 수별 정답률|
|math_icecream_division|아이스크림 나눗셈 가게|1|2|0|1|0|1|0|A|진행 상태 확인|
|sim_mosquito|한 입만 더 (모기 시뮬레이터)|2|2|0|1|0|0|0|A|진행 상태 확인|
|kor_handwriting_party|바른 글씨 파티|1|6|0|3|0|0|0|A|진행 상태 확인|
|toddler_muk_jji_ppa|묵찌빠!|1|2|0|1|0|2|0|B|시나리오별 달성|
|toddler_photo_coloring|찰칵! 색칠공방|2|0|0|0|0|2|0|A|진행 상태 확인|
|tod_shape_color|모양 색깔 친구들 집 찾기|1|2|0|1|0|0|0|B|문항 수별 정답률|
|kor_sentence_train|문장열차|1|0|0|0|0|0|0|A|진행 상태 확인|
|trivia_blockraft|블록래프트|1|3|0|1|0|0|0|A|진행 상태 확인|
|trivia_drift_survival|표류생존기|5|6|0|2|0|1|0|A|표류 진행 상태|
|math_stationery_boss|문방구 사장님|1|0|0|0|0|1|0|A|진행 상태 확인|
|tod_hidden_emoji|신나는 이모지 숨은그림찾기|3|0|0|0|0|0|0|B|단계별 성공|
|tod_heaven_stairs|천국의 계단 콩콩!|1|4|0|2|0|0|0|A|진행 상태 확인|
|chosung_bomb|시한폭탄 초성퀴즈|1|2|0|1|0|0|0|B|문항 수별 정답률|
|low_order_pang|순서대로 팡팡!|1|2|0|1|0|0|0|A|진행 상태 확인|
|infinite_gugudan|무한 연산: 무한루|3|17|0|6|0|2|0|B|모드별 최고 기록|
|low_big_puzzle_time|빅 퍼즐 타임|1|12|0|4|0|0|0|B|단계별 성공|
|hero_english|나의 영어 아카데미아|1|2|0|1|0|0|0|B|모드별 최고 기록|
|low_word_blaster|워드 블라스터|4|0|0|0|2|1|0|B|모드별 최고 기록|
|low_speak_jjoayo|스피크가 쪼아요!|4|0|0|0|2|1|0|B|문항 수별 정답률|
|tod_chick_shell|병아리는 어디에?|1|0|0|0|0|0|0|B|단계별 성공|
|tod_symbol_duel|딱 하나! 그림 대결|1|4|0|2|0|0|0|B|문항 수별 정답률|
|tod_antarctic_exploration|남극 탐험 대작전|1|2|0|1|0|0|0|B|모드별 최고 기록|
|tod_emoji_minesweeper|귀여운 이모지 지뢰찾기|1|2|0|1|0|0|0|B|단계별 성공|
|low_nyam_universe|냠냠 우주 여행|2|7|0|2|0|0|0|A|진행 상태 확인|
|low_juice_maker|과일 농장 주스 메이커|1|2|0|1|0|1|0|B|모드별 최고 기록|
|triangle_compare|삼각형 넓이 비교기|1|0|0|0|0|0|0|B|단계별 성공|
|lab_water_sort|연구소 물 정렬 퍼즐|2|6|0|3|0|0|0|B|단계별 성공|
|low_rubiks_cube|3D 루빅스 큐브|1|3|0|1|0|0|0|B|단계별 성공|
|high_3d_block_painter|3D 블록 색칠 놀이|1|2|0|1|0|0|0|A|진행 상태 확인|
|job_maratang_simulator|마라탕 한 그릇|2|0|0|0|0|1|0|A|진행 상태 확인|
|high_little_sculptor|꼬마 조각가 스튜디오|1|2|0|1|0|0|0|A|진행 상태 확인|
|geo_exorcist|도형퇴마왕|1|3|0|2|0|0|0|B|단계별 성공|
|math_base10_blocks|우리 동네 마트|10|5|0|2|0|1|0|A|진행 상태 확인|
|high_outbreak_korea|OUTBREAK KOREA|1|0|0|0|0|0|0|B|시나리오별 달성|
|high_history_match|한국사 솔리테어|1|4|0|2|0|0|0|B|시나리오별 달성|
|alien_pizza|외계인 피자 가게|1|3|0|1|0|0|0|A|진행 상태 확인|
|magic_scale|신비한 양팔저울|1|2|0|1|0|0|0|B|단계별 성공|
|hanja_survivors_8|한자 수호전: 8급|2|2|0|1|0|0|0|B|모드별 최고 기록|
|high_rhythm_dash|리듬 대시|1|6|0|2|0|0|0|B|곡별 정확도|
|korea_puzzle|K-퍼즐 지도 맞추기|1|0|0|0|0|0|0|B|문항 수별 정답률|
|laser_angle|거울아 각도기 써라|1|4|0|2|0|0|0|B|단계별 성공|
|kor_typing_tadak|타닥타닥 한글 타자연습|1|10|0|4|0|0|0|A|진행 상태 확인|
|math_quiz|사칙연산 퀴즈|1|6|0|3|0|0|0|B|문항 수별 정답률|
|fraction_quiz|약분과 통분 퀴즈|1|6|0|3|0|0|0|B|문항 수별 정답률|
|snake_math|혼합 계산 스네이크|1|3|0|1|0|0|0|A|진행 상태 확인|
|threes|1+2=3 퍼즐|1|0|0|0|0|0|0|B|단계별 성공|
|math_tower_defense|좀비 vs 약수 터렛|4|2|0|1|0|0|0|B|시나리오별 달성|
|high_gugudan_stairs|구구단 천국의 계단|1|2|0|1|0|0|0|B|모드별 최고 기록|
|joseon_janggu|신명나는 쿵덕장구!|1|0|0|0|0|1|0|B|곡별 정확도|
|alien_sandwich|우주 샌드위치 가게|1|2|0|1|0|1|0|A|진행 상태 확인|
|trash_runner|달려라! 분리수거 트럭|3|2|0|1|0|0|0|B|모드별 최고 기록|
|low_cleanup_squad|청소 특공대|2|0|0|0|2|0|0|B|모드별 최고 기록|
|korea_marble|K-트래블 마블|4|2|0|1|0|1|0|B|시나리오별 달성|
|code_breaker|코드 브레이커|1|0|0|0|0|0|0|B|단계별 성공|
|world_boardgames|월드 보드게임 컬렉션|1|0|0|0|0|0|0|B|시나리오별 달성|
|alkkagi_janggi|장기 알까기 대전|1|0|0|0|0|0|0|A|진행 상태 확인|
|burger_master|버거 마스터: 스피드 타이쿤|1|0|0|0|0|0|0|A|진행 상태 확인|
|word_snake|영어뱀: 지식 포식자|1|2|0|1|0|0|0|B|모드별 최고 기록|
|sudoku|나른한 스도쿠|1|8|0|3|0|0|0|B|단계별 성공|
|high_fraction_smith|프랙션 스미스|10|4|0|2|0|0|0|B|단계별 성공|
|polygon_area|(사-1)각형 넓이|1|0|0|0|0|0|0|B|단계별 성공|
|patience_tower|인내의 탑|1|2|0|1|0|0|0|A|진행 상태 확인|
|math_corner_clash|PIXEL KINGDOMS (코너 클래시)|1|2|0|1|0|0|0|B|시나리오별 달성|
|cube3d|큐브 아키텍트|19|6|0|3|8|0|0|A|월드 · 경쟁 제외|
|world_flag_master|세계 국기 마스터|1|6|0|4|0|2|0|B|문항 수별 정답률|
|jineung_bird|지능=새|1|3|0|2|0|0|0|B|모드별 최고 기록|
|triangle_situation|삼각한 상황|1|0|0|0|0|0|0|B|모드별 최고 기록|
|korean_vocab|초등 어휘력 퀴즈|1|6|0|3|0|0|0|B|문항 수별 정답률|
|swipe_spelling|마춤뻡 뀌주|1|12|0|6|0|1|0|B|첫 시도 정답률|
|language_arcade|월드 랭귀지 아케이드|1|4|0|2|0|0|0|B|문항 수별 정답률|
|math_rune_forest|넘버 시그널 (룬의 숲)|4|3|0|1|0|0|0|B|모드별 최고 기록|
|spelling_frog|스펠링 프로그|3|3|0|1|0|0|0|B|모드별 최고 기록|
|tod_puzzle_time|똑똑 숫자 퍼즐 타임|1|2|0|1|0|0|0|B|단계별 성공|
|hanja_test|한자 급수 테스트|3|15|0|5|0|1|0|B|문항 수별 정답률|
|piano_studio|피아노 작곡 교실|1|5|0|2|0|0|0|A|진행 상태 확인|
|school_tower|수식의 첨탑|1|5|0|2|0|0|0|B|시나리오별 달성|
|pixel_editor|픽셀 그림판|1|0|0|0|0|0|0|A|진행 상태 확인|
|tod_emoji_pang|말랑말랑 이모지 팡팡|1|2|0|1|0|0|0|B|단계별 성공|
|tod_puzzle_bobble|알록달록 퍼즐 버블|1|0|0|0|0|0|0|B|단계별 성공|
|high_omok_arena|오목 아레나|2|2|0|1|0|0|0|A|진행 상태 확인|
|high_star_hoppers|별빛 개척단|1|1|0|1|0|0|0|B|시나리오별 달성|
|toddler_monkey_vines|몽키 쏙쏙!|2|0|0|0|0|0|0|B|단계별 성공|
|toddler_penguin_ice_pop|펭귄 얼음 톡톡!|2|0|0|0|0|0|0|B|단계별 성공|
|toddler_color_stack|색깔 겹겹!|1|2|0|1|0|0|0|B|단계별 성공|
|toddler_traditional_play_yard|우리나라 전통놀이 마당|1|2|0|1|0|0|0|B|난이도별 성적|
|toddler_three_friends_set|셋 친구 찾기!|1|0|0|0|0|0|0|B|단계별 성공|
|low_wordchain_arena|끝말잇기 아레나|2|11|0|2|0|0|4|B|문항 수별 정답률|
|high_bridge_builder|다리야 버텨줘!|2|0|0|0|0|1|0|A|단계별 최고 별점|
|high_body_muscle_lab|내 몸아 움직여!|2|2|0|1|0|0|0|B|난이도별 성적|
|high_disaster_city|이머전시티|10|0|0|0|2|0|0|B|시나리오별 달성|
|high_emergency_escape|10초 위기탈출|3|0|0|0|0|0|0|A|진행 상태 확인|
|high_history_map|통일전쟁|9|5|0|3|0|0|0|B|시나리오별 달성|
|low_pattern_lock|패턴 락|2|2|0|1|3|1|0|B|단계별 성공|
|high_ecopolis|에코폴리스|3|6|0|2|0|0|0|B|시나리오별 달성|
|high_micro_evolution|마이크로 에볼루션|2|1|0|1|0|0|0|A|진행 상태 확인|
|language_word_siege|워드 시즈|6|0|0|0|1|2|0|B|시나리오별 달성|
|gigacity_lite|기가시티: 소수 추격전|10|0|0|0|0|0|0|B|모드별 최고 기록|
|high_one_life|단 하나의 인생|80|3|0|1|0|0|0|A|인물과 진행 상태|
|high_road_weaver|로타리클럽|3|2|0|1|0|0|0|A|진행 상태 확인|
|zombie_rescue|우리 동네 좀비 대소동|7|0|0|0|0|0|2|B|시나리오별 달성|
