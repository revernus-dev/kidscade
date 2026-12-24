/* Wardrobe mappings and local selection checks. Student saves are filtered again by the Worker. */
((factory)=>{
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof window!=='undefined')window.KidscadeAvatarRewards=api;
})(()=>{
  'use strict';
  // Stable V4 slot and zero-based option ID; never use display names as keys.
  const SLOT_COUNTS=Object.freeze([24,24,16,24,16,24,16,16,16,8]);
  const rows=[
    [5,23,'워커','cube3d',['landmark_restorer'],'생존 탐험에서 랜드마크 설계실을 복원하세요.'],
    [1,3,'초록 눈','high_micro_evolution',['multicellular'],'초기 다세포 생물 단계에 진입하세요.'],
    [7,14,'번개','infinite_gugudan',['first_win','combo_10'],'CPU 대결에서 승리하고 한 경기 또는 연산 도전에서 10콤보를 달성하세요. 두 업적은 별도 도전에서 달성해도 됩니다.'],
    [4,6,'밤색 바지','high_human_history_cards',['iron_age'],'철기 생활 단계에 진입하세요.'],
    [3,18,'멜빵 셔츠','high_factory_tycoon',['zero_waste_30'],'폐기 없이 제품 30개를 연속 출고하세요.'],
    [3,17,'야구 점퍼','high_seed_baseball',['first_win'],'3이닝 야구 경기에서 승리하세요.'],
    [7,11,'물방울','high_weathercaster_simulator',['forecast_perfect'],'핵심 날씨·변화·생활 정보를 모두 맞히세요.'],
    [0,5,'바다 물결','job_scuba_diver',['hadal_mission'],'최심부 탐사 의뢰를 완료하고 무사히 귀환하세요.'],
    [3,4,'귤 후드','job_maratang_simulator',['campaign_15'],'15일 타이쿤 캠페인을 완주하세요.'],
    [8,15,'별빛 궤도','science_cosmic_growth',['black_hole'],'항성질량 블랙홀 단계에 도달하세요.'],
    [6,4,'데이지','high_little_world',['food_chain'],'식생·초식동물·포식동물이 공존하는 생태계를 만드세요.'],
    [7,9,'선글라스','job_driver_license',['first_mission'],'연습이 아닌 장내기능시험에 합격하세요.'],
    [7,1,"동글 안경","hanja_sichuan",["mastery"],"한자 사천성에서 10콤보를 달성하세요."],
    [8,7,"달빛 날개","low_perfect_pitch",["mastery"],"음정 도전에서 10콤보를 달성하세요."],
    [9,7,"로봇 손","low_wordris",["mastery"],"알파벳 낙하에서 5콤보를 달성하세요."],
    [6,5,"곰돌이 귀","low_blind_elephant",["mastery"],"한 판에서 동물 12마리의 이름을 맞히세요."],
    [1,10,"은빛 눈","science_periodic_memory",["mastery"],"원소비에서 원소 기호 10개를 연속으로 맞히세요."],
    [7,7,"네모 안경","math_pi_memory",["mastery"],"원주율을 50자리 이상 정확하게 기억해 입력하세요."],
    [5,20,"하이탑","low_pong_battle",["mastery"],"한 경기에서 최고 랠리 20회를 달성하세요."],
    [2,9,"휘파람","low_speak_jjoayo",["mastery"],"영단어 10콤보를 달성하세요."],
    [8,5,"별 망토","low_word_blaster",["mastery"],"한 판에서 영단어 10개를 완성하세요."],
    [1,16,"매서운 눈","low_pattern_lock",["clears_10"],"패턴 잠금을 10회 해결하세요."],
    [6,15,"무지개","world_flag_master",["mastery"],"한 대륙에서 국기 마스터 기준을 달성하세요(최대 10개국 숙달)."],
    [5,3,"검정 구두","low_one_stroke",["secret"],"한붓그리기 퍼즐 10개를 완료하세요."],
    [0,17,"포니테일","number_maze",["clears_10"],"수의 미궁 퍼즐을 10회 해결하세요."],
    [4,4,"초록 바지","high_rule_lab",["clears_10"],"규칙 퍼즐을 10회 해결하세요."],
    [3,16,"세일러복","korea_marble",["mastery"],"한 경기에서 6개 대륙을 방문하고 경기를 마치세요."],
    [7,3,"별 스티커","picture_slide",["clears_10"],"그림 퍼즐을 10회 완성하세요."],
    [3,10,"하늘 후드","daily_english",["clears_10"],"영어 레슨 또는 복습 활동을 10회 완료하세요."],
    [9,4,"줄무늬","low_parabola_battle",["mastery"],"연습 모드의 6개 과녁을 모두 맞혀 캠페인을 완주하세요."],
    [8,10,"용 날개","language_word_siege",["mastery"],"워드 시즈의 방어전에서 승리하세요."],
    [0,22,"스포츠 컷","high_seed_volleyball",["mastery"],"7점제 이상 CPU 경기에서 승리하세요."],
    [3,22,"축구 셔츠","high_seed_fc_manager",["mastery"],"풋살 히스토리그 1부 리그에서 우승하세요."],
    [7,5,"주근깨","swipe_spelling",["mastery"],"일반 20문제에서 첫 시도 정답 18개 이상을 맞히세요(90% 이상)."],
    [9,5,"별 장갑","high_bridge_builder",["distinct_crossings_20"],"서로 다른 다리 20개를 안전하게 건너세요."],
    [6,9,"작은 악마","hell_departure",["mastery"],"일반 모드에서 지옥출발 30단계를 모두 돌파하세요."],
    [6,2,"고양이 귀","high_corn_maze",["mastery"],"옥수수밭 미로에서 출구를 찾아 탈출하세요(괴물 없는 모드 포함)."],
    [5,22,"나막신","yi_sun_sin",["mastery"],"이순신 역사 캠페인의 해전 한 곳에서 승리하세요."],
    [3,14,"장미 후드","squid_survival",["mastery"],"혼자 하기에서 여섯 미니게임을 모두 통과하세요."],
    [8,3,"꼬마 악마","high_ota_typographic_horror",["mastery"],"오타의 엔딩에 도달해 탈출하세요."],
    [2,12,"우물우물","high_midnight_diner",["mastery"],"안전한 한입을 10회 이상 선택하고 식당에서 무사히 나오세요."],
    [1,5,"초승달","high_folklore_night_guard",["mastery"],"6일차 특별 근무를 무사히 마치세요."],
    [6,7,"천사 링","high_haunted_school_exorcist",["mastery"],"생존 모드에서 8회 이상 봉인하고 임무에 성공하세요."],
    [6,8,"토끼 귀","openmon_expedition",["discoveries_5"],"서로 다른 키즈몬 5종을 포획하세요."],
    [5,17,"샌들","trivia_drift_survival",["mastery"],"구조 또는 정착 엔딩 중 하나에 도달하세요."],
    [1,11,"청록 눈","high_code_quest",["mastery"],"버그월드 40개 임무를 모두 해결하세요."],
    [8,1,"천사 날개","high_air_traffic_control",["mastery"],"한 근무에서 항공기 6대 이상을 안전하게 안내하고 사고 없이 근무를 마치세요."],
    [5,16,"장화","korean_farm",["mastery"],"농장에서 수확한 작물을 처음 판매하세요."],
    [9,1,"벙어리장갑","sim_tidy_king",["mastery"],"두 번째 청소 의뢰인 주방을 완전히 정리하세요."],
    [3,21,"정장","high_twelve_island",["autonomous_village","trust_90"],"2단계 자치 마을로 발전하고 공동체 신뢰 90 이상을 달성하세요."],
    [8,4,"민트 요정","high_ecopolis",["mastery"],"생태 복원 완료 시 복원율 90% 이상을 달성하세요."],
    [6,13,"귤 한 알","low_juice_maker",["mastery"],"과일 주스 다섯 주문을 모두 처리하세요."],
    [0,23,"땋은 머리","job_nail_artist",["mastery"],"별 4개 이상 콤보 3회 이상을 달성하고 성공한 주문을 마치세요."],
    [5,12,"검정 슈즈","job_police_car",["distinct_missions_3"],"서로 다른 종류의 경찰 임무 3개를 성공하세요."],
    [7,8,"하늘 안경","job_drone_pilot",["distinct_missions_3"],"튜토리얼 외 서로 다른 드론 임무 3종을 성공하세요."],
    [7,2,"반창고","job_internal_medicine",["mastery"],"게임 속 진료 하루 6명 중 5명 이상을 성공적으로 진료하세요."],
    [3,20,"줄무늬 티","job_teacher_classroom",["mastery"],"8일 성장 캠페인에서 모든 학생의 성장 목표를 달성하세요."],
    [4,3,"보라 체크","math_stationery_boss",["mastery"],"문방구 하루 영업을 정확도 90% 이상으로 마치세요."],
    [3,15,"우유 니트","math_icecream_division",["mastery"],"나눗셈 아이스크림 주문 10개를 모두 해결하세요."],
    [6,14,"꼬마 행성","alien_sandwich",["mastery"],"우주 손님 8명의 샌드위치 주문을 모두 완성하세요."],
    [1,8,"호박 눈","job_takoyaki_simulator",["mastery"],"12구 타코야키 팬에서 주문을 한 개 이상 완성하고 영업을 마치세요."],
    [3,12,"먹물 후드","job_steak_master",["mastery"],"일반 영업 5라운드를 마치고 총점 360점 이상(A등급 이상)을 받으세요."],
    [3,5,"민트 니트","job_bogle_bunsik",["mastery"],"하루 분식집 영업에서 목표 매출 5,200원 이상을 달성하세요."],
    [2,13,"브이","alien_pizza",["mastery"],"정확한 분수 피자 주문을 5콤보로 완성하세요."],
    [2,8,"헤헤","burger_master",["mastery"],"정확한 버거 주문을 5연속 성공하세요."],
    [4,12,"먹물 바지","high_metro_planner",["mastery"],"5개 이상 도시를 운행하고 한 달 흑자를 달성하세요."],
    [4,9,"레몬 치마","math_base10_blocks",["mastery"],"게임 속 한 주 동안 직접 요리한 식사를 3회 이상 마치세요."],
    [3,2,"숲 후드","high_quarantine_17",["mastery"],"8주 작전을 ‘철벽과 신뢰’ 엔딩으로 마치세요."],
    [6,1,"금빛 왕관","high_byeokrando_voyage",["mastery"],"총자산 12,000 이상으로 대상인 이상에 승급하세요."],
    [1,15,"무지개 눈","high_outbreak_korea",["mastery"],"대응에 성공해 대한민국 회복 결말을 달성하세요."],
    [8,11,"오로라","another_earth",["mastery"],"교역 협정 후 10년 이상 지난 두 역사를 비교하세요."],
    [6,3,"별 핀","probability_dice_survival",["mastery"],"솔로 모드에서 5회 연속 생존하세요."],
    [1,6,"별빛 눈","tod_mot_chatgetda_kkwaekkori",["mastery"],"연속 찾기 도전에서 제한 시간 안에 3단계를 완료하세요."],
    // Phase 8
    [0,6,"은빛 숏컷","physics_lab",["mastery"],"실험 목표 달성."],
    [5,15,"은빛 구두","western_quickdraw",["mastery"],"솔로 결투 승리."],
    [0,19,"삐죽 머리","high_classroom_war_3d",["mastery"],"첫 보스 격파 후 경기 종료."],
    [1,22,"실눈","high_pass_mafia",["first_win"],"마을 팀 승리."],
    [5,2,"체리 슈즈","low_math_dog_runner",["mastery"],"곱셈 달리기 완주."],
    [8,14,"밤하늘","music_neon_rift",["mastery"],"리듬 스테이지 클리어."],
    [4,14,"체리 바지","high_top_king",["mastery"],"팽이 대회 우승."],
    [5,10,"하늘 슈즈","high_kite_wind_rider",["mastery"],"비행 중 고도 50 도달."],
    [4,2,"청반바지","trivia_school_survival",["mastery"],"직접 행복왕 우승 또는 공동 우승."],
    [5,21,"롤러화","trivia_zoolympic",["mastery"],"5연속 정답으로 경기 종료."],
    [8,6,"꿀벌 날개","sim_mosquito",["mastery"],"한 스테이지 성공."],
    [9,3,"권투 장갑","toddler_muk_jji_ppa",["first_win"],"묵찌빠 한 경기 승리."],
    [5,14,"분홍 슈즈","tod_heaven_stairs",["mastery"],"계단 20점 달성."],
    [1,23,"짝눈","tod_symbol_duel",["mastery"],"그림 대결 승리."],
    [1,4,"보랏빛","geo_exorcist",["mastery"],"300점 이상으로 도전 마치기."],
    [0,16,"칼단발","hanja_survivors_8",["mastery"],"한자 수호전 승리."],
    [5,19,"발레 슈즈","high_rhythm_dash",["mastery"],"연습 외 리듬 스테이지 클리어."],
    [4,13,"숲 체크","snake_math",["mastery"],"혼합 계산 30점 이상으로 종료."],
    [5,13,"숲 구두","math_tower_defense",["mastery"],"공격 3차례 방어."],
    [5,4,"민트 슈즈","trash_runner",["mastery"],"분리수거 5콤보 달성."],
    [0,12,"자두 숏컷","alkkagi_janggi",["mastery"],"상대 기물 모두 떨어뜨리기."],
    [8,13,"라임 나비","word_snake",["mastery"],"영어뱀 10점 이상으로 종료."],
    [1,14,"질끈","patience_tower",["mastery"],"인내의 탑 20m 도달."],
    [3,6,"체리 후드","math_corner_clash",["mastery"],"코너 클래시 단독 1위."],
    [8,2,"나비 날개","jineung_bird",["mastery"],"장애물 5개 통과."],
    [2,6,"삐죽","triangle_situation",["mastery"],"목표 넓이를 채워 단계 완료."],
    [3,13,"숲 니트","math_rune_forest",["mastery"],"룬의 숲 최종 정화 성공."],
    [1,12,"초코 눈","high_omok_arena",["mastery"],"AI 오목 승리."],
    [6,12,"사랑 안테나","high_star_hoppers",["mastery"],"AI 상대 별빛 개척단 승리."],
    [2,3,"고양이","low_wordchain_arena",["mastery"],"끝말잇기 승리."],
    [3,19,"태권도복","high_body_muscle_lab",["mastery"],"한 스테이지 승리."],
    [3,11,"산호 니트","high_disaster_city",["mastery"],"재난 6건 이상 해결 후 종료."],
    [9,2,"고양이 발","high_emergency_escape",["mastery"],"위기 상황 80% 이상 맞히고 종료."],
    [5,7,"바다 구두","high_history_map",["mastery"],"세 나라의 건국 수도를 모두 확보."],
    [2,5,"방긋","high_one_life",["mastery"],"한 생애를 끝까지 완료."],
    [7,6,"냥이 수염","high_road_weaver",["mastery"],"교차로가 있는 도로 건설."],
    [3,7,"눈꽃 니트","zombie_rescue",["mastery"],"구조 작전 승리."],
    // Phase 9
    [1,2,"바다 눈","doodle_aquarium",["first_creation"],"수족관 작품 한 개 저장."],
    [0,3,"벚꽃 웨이브","high_story_builder",["first_creation"],"이야기 한 편 완성."],
    [4,10,"바다 바지","low_sand_art_studio",["mastery"],"모래가 있는 그림 PNG 내보내기."],
    [0,15,"라벤더","high_melody_workshop",["mastery"],"5칸 이상 음표를 넣어 곡 저장."],
    [7,15,"꽃 스티커","toddler_photo_coloring",["mastery"],"색칠 진행률 100%로 작품 완성."],
    [3,8,"포도 후드","high_3d_block_painter",["mastery"],"블록 5개 이상 쌓은 작품 내보내기."],
    [0,8,"산호 숏컷","high_little_sculptor",["mastery"],"직접 수정한 조각 작품 PNG 내보내기."],
    [3,23,"저고리","joseon_janggu",["mastery"],"장구 한 곡 정확도 80% 이상."],
    [5,5,"포도 구두","piano_studio",["mastery"],"피아노 연주 정확도 80% 이상."],
    [7,10,"딸기 볼","pixel_editor",["mastery"],"픽셀 10칸 이상 채운 그림 내보내기."],
    // Phase 10
    [1,9,"분홍 눈","tod_shape_color",["mastery"],"모양과 색깔 5개 맞히기."],
    [1,21,"왕방울","tod_hidden_emoji",["mastery"],"숨은 그림 한 라운드 완료."],
    [5,6,"꿀벌 슈즈","low_order_pang",["mastery"],"순서대로 한 단계 성공."],
    [0,4,"꿀빛 숏컷","tod_chick_shell",["mastery"],"3라운드에서 병아리 찾기."],
    [5,18,"털 부츠","tod_antarctic_exploration",["mastery"],"탐험 중 500점 보너스 획득."],
    [2,2,"작은 O","tod_emoji_minesweeper",["mastery"],"지뢰찾기 성공."],
    [7,12,"달 스티커","low_nyam_universe",["mastery"],"한 여정에서 먹이 10개 먹기."],
    [6,6,"딸기 핀","tod_puzzle_time",["mastery"],"숫자 퍼즐 한 판 완성."],
    [1,13,"하트 눈","tod_emoji_pang",["mastery"],"이모지 500점 이상으로 종료."],
    [8,8,"복숭아 날개","tod_puzzle_bobble",["mastery"],"버블을 모두 제거."],
    [7,13,"분홍 코","toddler_monkey_vines",["mastery"],"혼자서 원숭이 7마리 이상 지키기."],
    [8,9,"얼음 나비","toddler_penguin_ice_pop",["mastery"],"펭귄 지키기 성공."],
    [4,7,"딸기 체크","toddler_color_stack",["mastery"],"색 순서를 정확히 쌓기."],
    [5,11,"살구 구두","toddler_traditional_play_yard",["mastery"],"전통놀이 도장 3개 모으기."],
    [7,4,"하트 볼","toddler_three_friends_set",["mastery"],"세 친구 10번 찾기."],
    // Phase 11
    [0,11,"꿀빛 웨이브","dialect_tour",["mastery"],"전국일주를 정답률 60% 이상으로 완주."],
    [0,9,"달빛 웨이브","molecule_workshop",["mastery"],"목표 분자 조합 성공."],
    [0,14,"초코 숏컷","kor_hand_twist_typing",["mastery"],"타자 한 판에서 30자 이상 입력."],
    [8,12,"체리 망토","low_math_number_tower",["mastery"],"숫자 탑 한 스테이지 클리어."],
    [1,19,"반쯤 뜬 눈","math_timing_lcd",["mastery"],"목표 시간 오차 0.2초 이내."],
    [0,18,"양갈래","kor_handwriting_party",["mastery"],"별 2개 이상 받은 글자 3개로 도전 마치기."],
    [4,8,"자주 바지","kor_sentence_train",["mastery"],"정답률 80% 이상으로 완주."],
    [2,10,"깜짝","chosung_bomb",["mastery"],"초성 5문제 이상 맞히고 종료."],
    [0,20,"만두 머리","low_big_puzzle_time",["mastery"],"퍼즐 한 판 완성."],
    [0,13,"은빛 웨이브","hero_english",["mastery"],"정답률 80% 이상으로 학습 완료."],
    [2,14,"시무룩","triangle_compare",["mastery"],"삼각형 3개 이상 넓이 비교."],
    [5,8,"보라 슈즈","lab_water_sort",["mastery"],"물 정렬 한 단계 클리어."],
    [0,21,"긴 생머리","low_rubiks_cube",["mastery"],"섞은 큐브 완성."],
    [4,15,"은빛 치마","high_history_match",["mastery"],"카드 52장 모두 정리."],
    [2,4,"일자 입","magic_scale",["mastery"],"저울 연구 8개 완료."],
    [4,5,"바다 치마","korea_puzzle",["mastery"],"지도 한 장 완성."],
    [1,18,"콩알 눈","laser_angle",["mastery"],"반사광으로 목표 맞히기."],
    [0,10,"민트 숏컷","kor_typing_tadak",["mastery"],"정확도 90% 이상과 50타 이상 달성."],
    [3,9,"레몬 니트","math_quiz",["mastery"],"사칙연산 승급전 50점 달성."],
    [0,7,"포도 웨이브","fraction_quiz",["mastery"],"분수 퀴즈 승급전 50점 달성."],
    [1,17,"멍한 눈","threes",["mastery"],"퍼즐 100점 이상으로 종료."],
    [5,9,"레몬 구두","high_gugudan_stairs",["mastery"],"구구단 10점 달성."],
    [9,6,"털장갑","low_cleanup_squad",["mastery"],"청소율 85% 이상으로 임무 완료."],
    [1,20,"고양이 눈","code_breaker",["mastery"],"암호 해독 성공."],
    [1,7,"졸린 눈","sudoku",["mastery"],"스도쿠 한 판 완성."],
    [3,3,"라일락","high_fraction_smith",["mastery"],"분수 주문 한 개 완성."],
    [4,11,"살구 치마","polygon_area",["mastery"],"사각형 넓이 정답 맞히기."],
    [2,15,"싱긋","korean_vocab",["mastery"],"어휘 퀴즈 80% 이상 정답."],
    [2,11,"새침","language_arcade",["mastery"],"언어 학습 한 과 통과."],
    [6,10,"수박 핀","spelling_frog",["mastery"],"영어 단어 3콤보 달성."],
    [2,7,"장난꾸러기","hanja_test",["mastery"],"한자 급수 시험 합격."],
    [0,2,"밤하늘","school_tower",["mastery"],"수식의 첨탑 최종 승리."],
    [6,11,"눈꽃 핀","gigacity_lite",["mastery"],"하늘 탐험가 발견."]
  ];
  const valid=(slot,option)=>Number.isInteger(slot)&&Number.isInteger(option)&&slot>=0&&slot<SLOT_COUNTS.length&&option>=0&&option<SLOT_COUNTS[slot];
  const isBasic=(slot,option)=>valid(slot,option)&&option<(slot<6?2:1);
  const rewards=Object.freeze(rows.map(([slot,option,label,gameId,suffixes,condition])=>Object.freeze({
    slot,option,label,gameId,condition,achievementIds:Object.freeze(suffixes.map(suffix=>gameId+'.'+suffix))
  })));
  const byItem=new Map(rewards.map(reward=>[reward.slot+':'+reward.option,reward]));
  const byGame=new Map(rewards.map(reward=>[reward.gameId,reward]));
  const getReward=(slot,option)=>valid(slot,option)?byItem.get(slot+':'+option)||null:null;
  const getGameReward=gameId=>byGame.get(gameId)||null;
  function inspect(slot,option,{achievementState,definitionFor}={}){
    if(!valid(slot,option))return Object.freeze({status:'invalid'});
    if(isBasic(slot,option))return Object.freeze({status:'basic'});
    const reward=getReward(slot,option);
    if(!reward)return Object.freeze({status:'unassigned'});
    const unlocked=achievementState?.unlocked;
    const checks=reward.achievementIds.map(id=>{
      const definition=typeof definitionFor==='function'?definitionFor(id):null;
      const supported=definition?.id===id&&definition.gameId===reward.gameId&&definition.enabled===true;
      const record=unlocked&&Object.hasOwn(unlocked,id)?unlocked[id]:null;
      const at=record?.unlockedAt;
      return Object.freeze({id,supported,complete:supported&&typeof at==='number'&&Number.isFinite(at)&&at>0});
    });
    const status=checks.some(check=>!check.supported)?'unavailable':checks.every(check=>check.complete)?'candidate':'incomplete';
    // A candidate is only a display/validation signal, not authorization or ownership.
    return Object.freeze({status,reward,checks:Object.freeze(checks)});
  }
  // Read-only detail: use the exact same supported definitions and unlocked checks as canWear.
  function progressFor(slot,option,{achievementState,definitionFor}={}){
    const result=inspect(slot,option,{achievementState,definitionFor});
    if(!result.checks)return result;
    const goals=result.checks.map(check=>{
      const def=check.supported?definitionFor(check.id):null;
      const target=Number(def?.target);
      const raw=Number(achievementState?.progress?.[check.id]);
      const measurable=Number.isFinite(target)&&target>1;
      return Object.freeze({id:check.id,supported:check.supported,complete:check.complete,
        title:def?.title||'업적 조건',
        target:measurable?target:null,
        // Only an actual unlock can display completion. Never infer progress from unrelated play counts.
        value:measurable?(check.complete?target:Number.isFinite(raw)?Math.max(0,Math.min(target,raw)):0):null});
    });
    return Object.freeze({status:result.status,reward:result.reward,goals:Object.freeze(goals)});
  }
  function canWear(slot,option){
    if(isBasic(slot,option))return true;
    const api=window.KidscadeAchievements;
    if(window.KidscadeAccount?.account?.role==='teacher')return true;
    if(!api)return false;
    return inspect(slot,option,{achievementState:api.loadAchievementState(),definitionFor:api.getDefinition}).status==='candidate';
  }
  return Object.freeze({SLOT_COUNTS,canWear,rewards,isBasic,getReward,getGameReward,inspect,progressFor});
});
