/* The words that the question box (ask.js) understands, in Korean and in English. Both work on both pages.
   Each entry lists patterns, divided by |. A space stands for any space, and in Korean the space may be missing.
   A pattern that begins with ^ must stand at the beginning of a Korean word. The program always takes the longest pattern that fits,
   so "여성 고용률" wins over "고용률".
   To teach the box a new word, add it here. Nothing here holds a number: all numbers come from data/. */
window.ASK_WORDS = {
  /* [measure, other measures that the visitor may have meant, Korean, English] */
  measures: [
    ["turnout", "", "투표율|투표 참여율|투표 참가율", "turnout|turn out|voter participation|(more |fewer |most |fewest )?people (who )?voted?|went to the polls"],
    ["pct_cons", "", "보수 정당|보수 계열|보수 진영|보수당|보수|우파|우익", "conservatives?( part(y|ies))?|(the )?right wing( part(y|ies))?|the right"],
    ["pct_lib", "", "민주당계 정당|민주당계|민주 계열|민주 진영|리버럴", "liberals?( part(y|ies))?|cent(er|re) left"],
    ["pct_prog", "pct_lib", "진보 정당|진보 계열|진보 진영|진보|노동자 정당|노동 정당|좌파", "labou?r left( part(y|ies))?|progressives?( part(y|ies))?|(the )?left wing( part(y|ies))?|the left|labou?r part(y|ies)"],
    ["pct_third", "", "제?3 정당|제?3당|제?3지대|중도 정당", "third part(y|ies)|cent(er|re) part(y|ies)"],
    ["pct_other", "", "기타 정당|군소 정당", "other part(y|ies)|minor part(y|ies)|small part(y|ies)"],

    ["emp_rate", "emp_rate_f emp_rate_m", "고용률|취업률", "employment rates?|employment|employed (people|residents)"],
    ["emp_rate_f", "emp_gap", "여성의? 고용률|여자 고용률|여성의? 취업률|일하는 여성|여성 고용", "employment rates? (of |for |among )?women|(female|women'?s?) employment( rates?)?|women'?s employment( rates?)?|(share of )?women (who )?work|working women"],
    ["emp_rate_m", "emp_gap", "남성의? 고용률|남자 고용률|남성의? 취업률|남성 고용", "employment rates? (of |for |among )?men|(male|men'?s?) employment( rates?)?|men who work|working men"],
    ["emp_rate_1529", "emp_rate p_2039", "15~29세 (청년 )?(고용률|취업률)|(청년층|청년)의? (고용률|취업률|고용|취업자|취업)|(20대|이십대)의? (고용률|취업률)|젊은 층의? 고용률|일하는 청년", "employment rates? (of |for |among )?((people|residents) )?(aged |ages? )?15~29|employment rates? (of|for|among) (the )?(young|youth)( people| adults| residents)?|(youth|young people'?s?|young adults'?) employment( rates?)?|working young (people|adults)|young (people|adults) (who )?work"],
    ["emp_rate_65", "emp_rate p_65", "65세 이상의? (고용률|취업률)|(노인|노년층|고령자|고령층|어르신)의? (고용률|취업률|고용|취업자|취업)|일하는 (노인|어르신)", "employment rates? (of |for |among )?((people|residents) )?(aged |ages? )?(over 65|65 plus|65 (or|and) (older|over|above|up))|employment rates? (of|for|among) (the )?(elderly|seniors|(older|old) (people|residents|adults))|(elderly|senior|older people'?s?|old age) employment( rates?)?|working (seniors|elderly( people)?|older people)|(older people|seniors|elderly people) (who )?work"],
    ["emp_gap", "emp_rate_f emp_rate_m", "고용률 성별 격차|고용률 남녀 격차|고용률 남녀 차이|성별 고용률 격차|성별 고용률 차이|남녀 고용률 격차|남녀 고용률 차이|고용 성별 격차|성별 고용 격차|남녀 고용 격차", "employment rate men minus women|(gender )?employment gap|gender gap( in employment( rates?)?)?|(employment )?gap between men and women"],
    ["unemp_rate", "", "실업률|실업자 비율|실업자|실업", "unemployment( rates?)?|unemployed( (people|residents))?|jobless(ness)?( rates?)?"],
    ["p_regular", "p_temp", "상용 근로자|상용 노동자|상용직|정규직", "regular (employees|workers|jobs|employment)( among residents)?|permanent (employees|workers|jobs)"],
    ["p_temp", "p_regular p_temp_work", "임시 일용 근로자|임시 일용직|임시직|일용직|일용 근로자|임시 근로자|비정규직", "temporary and daily workers( among residents)?|temporary (workers|jobs|employees)( among residents)?|daily workers|day labou?rers|irregular workers"],
    ["p_self_cen", "", "자영업자|자영업", "self employed( (people|workers|residents))?|self employment"],
    ["hire_rate", "sep_rate", "입직률|채용률|신규 채용|채용", "hiring rates?( at workplaces( in the district)?)?|hiring|hires|new hires"],
    ["sep_rate", "hire_rate", "이직률|이직자|이직|퇴사율|퇴사자|퇴사|퇴직률|퇴직자|퇴직|사직|해고|그만두는 사람|그만둔 사람", "separation rates?( at workplaces( in the district)?)?|separations?|(job |labou?r |staff )?turnover( rates?)?|quit(s|ting)?( rates?)?|(people |workers )?(leave|leaving|left) (their )?(jobs?|work)|layoffs?|dismissals?|dismissed"],
    ["vac_rate", "hire_rate sep_rate", "빈 일자리율|빈 일자리 비율|빈 일자리|구인난|인력난|일손 부족|인력 부족", "vacancy rates?( at workplaces( in the district)?)?|vacanc(y|ies)|job openings?|open jobs|unfilled jobs|(labou?r|worker|staff) shortages?"],

    ["p_office", "p_info", "관리전문사무직|사무 전문직|사무직|관리직|전문직|화이트 칼라", "office( and professional)? workers|professionals|professional workers|white collar( workers)?|office jobs"],
    ["p_serv", "p_hotel", "서비스직|서비스 종사자|서비스업 종사자|서비스 노동자|서비스업", "service workers|service jobs|service sector|services"],
    ["p_sales", "", "판매직|판매 종사자|판매원", "sales workers|sales ?people|sales jobs|shop assistants"],
    ["p_prod", "p_mfg", "생산직 노동자|생산직 근로자|생산직|생산 노동자|블루 칼라|공장 노동자|공장 근로자|^노동자|^근로자", "production workers|(factory|industrial) workers|blue collar( workers)?|working class|craft workers"],
    ["p_elem", "", "단순 노무직|단순 노무|단순 노동자|단순 노동", "simple manual( workers)?|manual workers|elementary (occupations?|workers)|unskilled workers|cleaners"],
    ["p_farm", "", "농림어업직|농림어업|농어업|농어민|농업|어업|농민|농부|어민", "farm( and fishing)?( workers)?|farmers?|farming|agriculture|agricultural workers|fishing|fishers"],
    ["p_mfg_res", "p_mfg p_prod", "제조업 취업자( 비율)?|거주지 기준 제조업|제조업에서 일하는 (주민|거주자|사람)|제조업에 종사하는 (주민|거주자|사람)", "(residents|people) (who )?(work|working) in manufacturing|residents in manufacturing|manufacturing workers among residents"],

    ["jobs", "emp_rate p_mfg", "종사자 수|종사자|일자리 수|일자리", "(number of )?jobs|(number of )?workplaces?"],
    ["p_mfg", "p_mfg_res p_prod", "제조업 종사자|제조업 일자리|제조업|공장 일자리|공장", "manufacturing( jobs)?|jobs in manufacturing|factory jobs|jobs in factories|factories|industrial jobs"],
    ["p_ship", "p_mfg", "조선업 종사자|조선업 일자리|조선 산업|조선업|조선소|^조선", "shipbuilding( jobs)?|jobs in shipbuilding|ship ?yards?( jobs)?|ship building"],
    ["p_auto", "p_mfg", "자동차 제조업 종사자|자동차 제조업|자동차 산업|자동차 일자리|자동차", "jobs in making motor vehicles|motor vehicles?( jobs)?|jobs in the car industry|car (industry|makers?|making|factories|jobs)|auto(mobile|motive)?( industry| jobs)?|cars"],
    ["p_elec", "p_mfg", "전자 전기 장비( 제조업)?( 종사자)?|전기 전자|전자 전기|전자 산업|전자 업계|전자업|전자 제품|전기 장비|반도체( 산업| 업계| 공장| 일자리| 종사자)?|디스플레이|배터리|가전 제품|가전", "jobs in making electronics and electrical equipment|(jobs in )?electronics?( industry| jobs| factories| makers?)?|electrical equipment|semi ?conductors?( industry| jobs| factories)?|(computer )?chips?( industry| jobs| makers?| factories)|(home )?appliances|batter(y|ies)( industry| jobs| makers?)?"],
    ["p_metal", "p_mfg", "1차 금속( 제조업)?( 종사자)?|철강 산업|철강 업계|철강업|철강|제철소|제철업|제철|금속 산업|금속", "jobs in making basic metals|(jobs in )?basic metals?( industry| jobs)?|(jobs in )?steel( ?making| ?makers?| ?mills?| ?works| industry| jobs)?|metals?( industry| jobs)?"],
    ["p_chem", "p_mfg", "화학 의약품( 제조업)?( 종사자)?|석유 화학( 산업| 단지)?|화학 산업|화학 업계|화학 공장|화학업|화학|의약품|제약 산업|제약업|제약 회사|제약", "jobs in making chemicals and medicines|(jobs in )?chemicals?( industry| jobs| plants?| factories)?|petro ?chemicals?|pharma(ceuticals?)?( industry| jobs| companies)?|medicines?|drug makers?"],
    ["p_constr", "", "건설업 종사자|건설업 일자리|건설업|건설", "jobs in construction|construction( jobs| workers)?"],
    ["p_hotel", "p_serv", "숙박음식점업|숙박 음식업|음식점업|음식점|식당|호텔|숙박업|외식업|요식업", "jobs in hotels and restaurants|hotels?( and restaurants?)?( jobs)?|restaurants?( jobs)?|hospitality( jobs)?"],
    ["p_info", "p_office", "정보전문서비스업|정보통신업|정보 통신|전문 서비스업|전문 서비스|it 업종|it 산업|it 업계|it 일자리", "jobs in information and professional services|information and professional services|professional services|(it|tech) (jobs|industry|sector)|tech"],
    ["p_health", "", "보건사회복지업|보건 복지업|보건 복지|사회 복지업|사회 복지|의료업|의료|돌봄 일자리", "jobs in health and social care|health( and social)? ?care( jobs)?|health( jobs)?|social care( jobs)?|care jobs|nursing homes?"],
    ["p_300", "", "300인 이상 사업체|300인 이상 사업장|300인 이상|300명 이상|대규모 사업체|대규모 사업장|대기업 일자리|대기업 종사자|대기업", "(jobs in )?workplaces (of|with) 300 or more( people| workers)?|300 or more (people|workers|employees)|(over|at least|more than) 300 (people|workers|employees)|300 plus( people| workers| employees)?|(jobs in )?(large|big) (workplaces|companies|firms|employers)"],
    ["p_temp_work", "p_temp", "임시 일용 (근로자|직)( 비율)? (사업체|직장)( 소재지)? 기준|(사업체|직장|회사)의? 임시 일용 근로자|(사업체|직장|회사)의? 임시 일용직|임시 일용 일자리|임시 일자리|일용 일자리|단기 일자리|비정규직 일자리|비정규 일자리", "temporary and daily (workers at workplaces( in the district)?|jobs)|temporary workers at workplaces|temp jobs|short term jobs"],
    ["inj_rate", "", "(종사자|근로자|노동자) 1000명당 (산재 사고|산재|업무상 사고)|산업 재해율?|산재 사고율?|산재율|산재|업무상 사고|업무상 재해|작업 중 사고|직장 내 사고|노동 재해|일하다 다친 사람|일하다 다친|일하다 다치는", "work(place)? accidents?( per 1000 (jobs|workers))?|accidents? at work|work(place)? injur(y|ies)|injur(y|ies) at work|industrial (accidents?|injur(y|ies))|occupational (accidents?|injur(y|ies))|(people |workers )?(injured|hurt) at work|work related injur(y|ies)"],

    ["wage_avg", "pay_work_avg inc_avg", "(거주지|거주자|주민|사는 곳) 기준 (평균 )?(급여|임금|월급|연봉)|평균 급여|평균 임금|평균 월급|평균 연봉|급여|임금|월급|연봉|봉급", "average (pay|wages?|salar(y|ies)|earnings)( of residents)?|pay|wages?|salar(y|ies)|earnings"],
    ["pay_work_avg", "wage_avg", "(평균 )?(급여|임금|월급|연봉) (직장|사업체)( 소재지)? 기준|직장 소재지 기준 (평균 )?(급여|임금|월급|연봉)|직장 기준 (평균 )?(급여|임금|월급|연봉)|(직장|사업체|회사|일터)의? (평균 )?(급여|임금|월급|연봉)", "(average )?(pay|wages?|salar(y|ies)) (at|in) (the )?(workplaces?|companies|firms)( in the district)?|workplace (pay|wages?|salar(y|ies))|(average )?(pay|wages?|salar(y|ies)) by (the )?(employer'?s?|workplace)( address)?|(companies|firms|employers|workplaces) (that )?pay"],
    ["inc_avg", "wage_avg", "종합소득세 신고자 평균 소득|종합 소득세?|평균 소득|소득", "average incomes?( of tax filers)?|incomes?|tax filers"],
    ["wage_n_rate", "emp_rate wage_avg", "(15~64세 )?(인구 )?100명당 근로 소득자( 수)?|근로 소득자( 수| 비율)?|급여 소득자|봉급 생활자|월급쟁이|월급 받는 사람", "wage earners?( per 100( residents( aged 15~64)?)?)?|salaried (workers|people|employees|residents)|people (on|with) (a )?(salary|wages)"],
    ["fiscal_new", "", "지방자치단체 재정 자립도|지방 재정|재정 자립도|재정", "(local )?fiscal independence( of (the )?local governments?)?|fiscal|local finances|local governments?|budget"],

    ["p_college", "", "대학 이상 학력|대학 졸업자|대학 졸업|대졸자|대졸|고학력자|고학력|학력|대학교|대학", "attended (a )?college|college( educated| educations?| graduates?| degrees?)?|university( graduates?| educated| degrees?)?|higher education|graduates|educated( people)?|education"],
    ["p_own", "p_rent", "자가 거주 가구|자가 거주|자가 점유율|자가 보유율|자가|내 집|주택 소유|집주인", "households in a home they own|home ?owners?|home ?ownership|(own|owned|owning) (their|a|an) (own )?homes?|(own|owned) homes"],
    ["p_rent", "p_own", "월세 거주 가구|월세 가구|월세", "households that pay monthly rent|(pay )?monthly rent|rent(ers|ing|al|als)?|tenants"],
    ["p_apt", "apt_index", "아파트 거주 가구|아파트 거주|아파트 비율|아파트에 사는|아파트", "households in an apartment|(liv(e|ing) in )?(an )?apartments?|flats"],
    ["apt_index", "p_apt", "아파트 가격 지수|아파트 매매 가격|아파트 가격|아파트 값|주택 가격|집값|부동산 가격|부동산", "apartment prices?|(house|housing|home|property) prices?|real estate( prices?)?|prices? of (apartments|homes|houses)"],

    ["pop", "mig_net_rate", "주민등록 인구|주민 등록|거주 인구|총인구|인구 수|인구|주민 수|주민|거주자|사는 사람", "(registered )?(residents|population)|populations?|inhabitants|people (who )?(live|living|lived)|people|how (big|large)"],
    ["sex_ratio", "sex_ratio_2039", "남녀 성비|남녀 비율|^성비", "sex ratios?|gender ratios?|men per 100 women|ratio of men to women"],
    ["sex_ratio_2039", "sex_ratio", "20~39세 성비|2030 성비|20 30대 성비|청년 성비|청년층 성비|젊은 층 성비", "(sex|gender) ratios? (of|among|for) (the )?(young|youth|adults aged 20~39|people in their 20s and 30s)( adults| people)?|men per 100 women aged 20~39"],
    ["p_hh1", "", "1인 가구|일인 가구|나홀로 가구|독신 가구|혼자 사는 사람|혼자 사는 가구|혼자 사는", "(one|single|1) person households?|single households?|(people )?(liv(e|ing) )alone"],

    ["p_0019", "p_2029", "0~19세( 인구)?|19세 이하|20세 미만|미성년자|아동 청소년|청소년|아동|어린이|아이들|10대", "(residents )?(aged )?0~19|under 20|children|kids|teenagers?|minors"],
    ["p_2029", "p_2039", "20~29세( 인구)?|이십대|20대( 인구)?", "(residents )?(aged )?20~29|(people )?in their (20s|twenties)|20s|twenties"],
    ["p_3039", "p_2039", "30~39세( 인구)?|삼십대|30대( 인구)?", "(residents )?(aged )?30~39|(people )?in their (30s|thirties)|30s|thirties"],
    ["p_4049", "", "40~49세( 인구)?|사십대|40대( 인구)?", "(residents )?(aged )?40~49|(people )?in their (40s|forties)|40s|forties"],
    ["p_5059", "", "50~59세( 인구)?|오십대|50대( 인구)?", "(residents )?(aged )?50~59|(people )?in their (50s|fifties)|50s|fifties"],
    ["p_6069", "", "60~69세( 인구)?|육십대|60대( 인구)?", "(residents )?(aged )?60~69|(people )?in their (60s|sixties)|60s|sixties"],
    ["p_70", "p_65", "70세 이상( 인구)?|70대 이상( 인구)?|칠십대|70대( 인구)?", "(residents )?(aged )?70 (or|and) (older|over|above|up)|(aged )?over 70|70 plus|70s"],
    ["p_65", "p_70", "65세 이상( 인구)?|노인 인구|노인층|노인|고령 인구|고령자|고령층|고령화율|고령화|노령 인구|노령|노년층|어르신", "(residents |people )?(aged )?65 (or|and) (older|over|above|up)|(aged )?over 65|65 plus|elderly( people| residents)?|(older|old) (people|residents|adults)|seniors?( citizens?)?|ag(e)?ing( population)?|aged population"],
    ["p_2039", "p_2029 p_3039", "성인 중 20~39세|20~39세( 인구)?|2030 세대|2030 청년|2030 인구|2030(?! ?년)|20 30대( 인구)?|이삼십대|청년 인구|청년층|청년|젊은 층|젊은 사람|젊은 인구|젊은이", "(adults |residents )?(aged )?20~39|(people )?in their 20s and 30s|20s and 30s|young (adults|people|residents)|younger (adults|people|residents)|youth"],
    ["extinction", "", "지방소멸위험지수|소멸위험지수|지방 소멸|소멸 지수", "young women per older resident|(local )?extinction index"],

    ["mig_net", "mig_net_rate mig_net_2039_rate", "순이동 인구|순이동자|순이동|인구 이동|전입|전출", "net (moves?|migration)|migration|moves|moving"],
    ["mig_net_rate", "mig_net", "인구 100명당 순이동|순이동률|순이동 비율", "net (moves|migration) per 100( residents)?|net (moving|migration|move) rates?|migration rates?"],
    ["mig_net_2039_rate", "mig_net_rate p_2039", "20~39세 인구 100명당 순이동|20~39세 순이동|청년 순이동률?|청년 인구 이동|청년 이동|청년층 이동", "net (moves|migration) of (the )?(young|youth|people aged 20~39)( people| adults)?|(young|youth) (net )?migration|moves of young (people|adults)"],
    ["births", "tfr", "출생아 수|출생아|출생|신생아|태어난 아기|태어난 아이", "(number of )?births|babies( were| are)?( born)?|newborns?"],
    ["tfr", "births", "합계 출산율|출산율|출생률", "(total )?fertility( rates?)?|birth ?rates?"],

    ["p_frn", "p_frn_worker p_frn_marriage", "외국인 주민|외국인 인구|외국인|이주민", "(share of )?foreign(ers| residents| people| population)|immigrants?"],
    ["p_frn_worker", "p_frn", "외국인 근로자|외국인 노동자|이주 노동자|이주 근로자", "(foreign|migrant|immigrant) workers?|foreign labou?r"],
    ["p_frn_marriage", "p_frn", "결혼 이민자|결혼 이주 여성|결혼 이주민|결혼 이민|국제 결혼|다문화 가정|다문화 가구|다문화", "marriage (migrants?|immigrants?|migration)|international marriages?|foreign (wives|spouses|brides)"]
  ],

  /* words that carry a measure and a direction: [measure, 1 for the highest or -1 for the lowest, others, Korean, English] */
  leaning: [
    ["inc_avg", 1, "wage_avg", "부유한|부유하|부자 동네|잘사는|잘 사는", "rich(er|est)?|wealth(y|ier|iest)?|affluent"],
    ["inc_avg", -1, "wage_avg", "가난한|가난하|못사는|못 사는", "poor(er|est)?"],
    ["p_65", 1, "p_70", "늙었|늙은|늙어|나이 든|나이 많은", "oldest|older|how old (is|are) (the )?(population|people|residents)|how old"],
    ["p_2039", 1, "p_65", "젊은|젊어|젊다|젊나", "how young|youngest|younger|young"],
    ["extinction", -1, "", "소멸 위험이 높은|소멸 위험이 큰|소멸 위험|소멸될|소멸할|사라질", "(at )?(risk of |the risk of )extinction|extinction( risk)?|at risk of disappearing|disappear(ing)?|dying out|dying"],
    ["sex_ratio", 1, "sex_ratio_2039", "남초|남자가 더 많은|남성이 더 많은|남자가 많은|남성이 많은|남자가 가장 많은|남성이 가장 많은", "(more|most) men( than women)?"],
    ["sex_ratio", -1, "sex_ratio_2039", "여초|여자가 더 많은|여성이 더 많은|여자가 많은|여성이 많은|여자가 가장 많은|여성이 가장 많은", "(more|most) women( than men)?"],
    ["mig_net_2039_rate", -1, "mig_net_rate p_2039", "청년 인구 유출|청년층 유출|청년 유출|청년이 떠나는|청년이 떠난|청년들이 떠나는|청년이 빠져나가는|젊은이가 떠나는|젊은 사람이 떠나는", "young (people|adults|residents) (are |is )?(leav(e|ing)|mov(e|ing) (out|away))|(leaving|losing|lost|lose) (the )?(most )?young (people|adults|residents)"],
    ["mig_net_2039_rate", 1, "mig_net_rate p_2039", "청년 인구 유입|청년층 유입|청년 유입|청년이 들어오는|청년이 모이는", "young (people|adults|residents) (are |is )?(mov(e|ing) (in|to)|coming)|(attract|attracts|attracting|gaining|gained) (the )?(most )?young (people|adults|residents)"],
    ["mig_net", -1, "mig_net_rate pop", "떠나는 사람|떠나는|떠난 사람|떠난|빠져나간|빠져나가는|순유출|유출", "(people )?(moved?|moving) (out|away)|(people )?leaving|(people )?leave|(people )?left"],
    ["mig_net", 1, "mig_net_rate pop", "들어온 사람|들어오는|들어온|순유입|유입", "(people )?(moved?|moving) in"]
  ],

  /* a whole set of measures: [set, Korean, English] */
  sets: [
    ["votes", "정당 계열별 득표율|정당 계열별|계열별 득표율|정당별 득표율|정당별|득표율|정치 성향|투표 성향|찍었|찍은|지지하|지지한|지지했|지지", "votes? by party( groups?)?|party votes?|political leaning|vote shares?|share of (the )?votes?|voted?|votes|voting"],
    ["occ", "직업별 취업자|직업별|직업 구성|직업 구조|직업군|직업", "occupations?|kinds? of (work|jobs)|(most )?common (jobs|occupations)|what jobs|what (kinds? of )?(jobs|work) (do )?people"],
    ["age", "연령별 인구|연령별|연령대별|연령 구성|연령 구조|연령대|인구 구조|인구 구성", "age (groups?|structure|distribution|composition)|ages of|by age"]
  ],

  /* kinds of election */
  elections: { na_pr: ["국회의원 선거|국회의원|총선|국회|비례대표", "national assembly( elections?)?|general elections?|parliamentary( elections?)?|parliament|legislative( elections?)?|assembly elections?"],
    pres: ["대통령 선거|대선|대통령", "presidential( elections?)?|presidents?( elections?)?"],
    local_pr: ["전국동시지방선거|지방 선거|지선|광역의회|광역의원", "local (elections?|council elections?|votes?)|provincial councils?( elections?)?"] },
  /* the number of an election and its year: the 17th National Assembly was elected in 2004 */
  nth: { na_pr: { 17: 2004, 18: 2008, 19: 2012, 20: 2016, 21: 2020, 22: 2024 }, pres: { 16: 2002, 17: 2007, 18: 2012, 19: 2017, 20: 2022, 21: 2025 }, local_pr: { 5: 2010, 6: 2014, 7: 2018, 8: 2022, 9: 2026 } },

  /* parties under a shorter or another name, as [name in the data, short names] */
  parties: [["더불어민주당", "민주당|더민주|democratic party( of korea)?|democrats?"], ["국민의힘", "국힘|people power party|ppp"], ["새누리당", "saenuri( party)?"], ["한나라당", "grand national party|gnp"], ["열린우리당", "우리당|uri party"],
    ["정의당", "justice party"], ["민주노동당", "민노당|democratic labou?r party"], ["통합진보당", "통진당|unified progressive party"], ["진보당", "jinbo party"], ["국민의당", "people'?s party"], ["조국혁신당", "rebuilding korea party"], ["개혁신당", "reform party"], ["자유한국당", "liberty korea party"], ["더불어민주연합", "democratic alliance of korea"], ["국민의미래", "people future party"], ["미래통합당", "united future party"]],

  /* In 2020 and 2024, the two largest parties ran on the party-list ballot under other names. [name on that ballot, name in the constituencies] */
  lists: { na_pr_2020: [["미래한국당", "미래통합당"], ["더불어시민당", "더불어민주당"]], na_pr_2024: [["국민의미래", "국민의힘"], ["더불어민주연합", "더불어민주당"]] },
  /* When these two did not run in an election, we take the party of their group with the most votes, and say so */
  today: ["더불어민주당", "국민의힘"],

  /* provinces and larger regions */
  provinces: { "11": "서울특별시|서울시|서울|seoul", "26": "부산광역시|부산시|부산|busan|pusan", "27": "대구광역시|대구시|대구|daegu|taegu", "28": "인천광역시|인천시|인천|incheon|inchon", "29": "광주광역시|광주|gwangju|kwangju", "30": "대전광역시|대전시|대전|daejeon|taejon",
    "31": "울산광역시|울산시|울산|ulsan", "36110": "세종특별자치시|세종시|세종|sejong( si| city)?", "41": "경기도|경기|gyeonggi( do| province)?", "43": "충청북도|충북|chungcheongbuk( do)?|chungbuk|north chungcheong( province)?", "44": "충청남도|충남|chungcheongnam( do)?|chungnam|south chungcheong( province)?",
    "46": "전라남도|전남|jeollanam( do)?|jeonnam|south jeolla( province)?", "47": "경상북도|경북|gyeongsangbuk( do)?|gyeongbuk|north gyeongsang( province)?", "48": "경상남도|경남|gyeongsangnam( do)?|gyeongnam|south gyeongsang( province)?", "50": "제주특별자치도|제주도|제주|jeju( do| island| province)?",
    "51": "강원특별자치도|강원도|강원|gangwon( do| province)?", "52": "전북특별자치도|전라북도|전북|jeollabuk( do)?|jeonbuk|north jeolla( province)?" },
  regions: [[["11", "28", "41"], "수도권", "seoul (metropolitan )?area|(greater|metropolitan) seoul|capital (area|region)"], [["29", "46", "52"], "호남|전라도", "honam|jeolla"], [["26", "27", "31", "47", "48"], "영남|경상도", "yeongnam|gyeongsang"],
    [["30", "36", "43", "44"], "충청권|충청도|충청", "chungcheong"], [["26", "31", "48"], "부울경", ""]],
  nation: "전국|대한민국|한국|우리나라|전체 평균|(south )?korea|korean|nationwide|nationally|national|whole country|entire country|the country",
  here: "여기|이 지역|이곳|이 시군구|우리 지역|우리 동네|(in |of )?this (place|district|city|county|area)|(in )?here",

  /* what the visitor wants to know */
  ask: {
    change: { up: "늘어났|늘어난|늘어|늘었|늘고|늘린|증가한|증가했|증가하|증가|오른|올랐|오르|상승한|상승했|상승|성장한|성장|높아진|높아졌|많아진|많아졌|커진|커졌|좋아진|좋아졌|ris(e|en|es|ing)|rose|increas(e|ed|es|ing)|gr(ew|ow|own|ows|owing|owth)|gain(ed|s|ing)?|went up|go(ne|ing) up|climb(ed)?",
      down: "줄어들었|줄어드는|줄어든|줄어들|줄어|줄었|줄고|감소한|감소했|감소하|감소|떨어진|떨어졌|떨어|하락한|하락했|하락|낮아진|낮아졌|적어진|작아진|작아졌|잃은|나빠진|나빠졌|fall(s|en|ing)?|fell|drop(ped|s|ping)?|declin(e|ed|es|ing)|decreas(e|ed|es|ing)|los(t|e|es|ing|ses)|shr(ink|ank|unk|inking)|went down|go(ne|ing) down",
      any: "변화|변했|변한|변해|변동|추이|추세|달라졌|달라진|바뀌었|바뀐|바뀌|chang(e|ed|es|ing)|trends?|over time|over the years|history|develop(ed|ment)?|evol(ve|ved|ution)" },
    top: { high: "몰려|몰린|concentrated|높았|많았|컸|강세|strong(est|er|holds?)?|가장 높았던|가장 많았던|가장 컸던|높았던|많았던|가장 높은|가장 많은|가장 많이|가장 큰|가장 크게|가장 비싼|가장 활발한|제일 높은|제일 많은|제일 많이|제일 큰|제일|가장|최고|최대|최다|최상위|상위|높은 순|많은 순|높은|많은|큰 곳|비싼|highest|most|largest|biggest|greatest|top|best|high|expensive",
      low: "낮았|적었|작았|약세|weak(est|er)?|가장 낮았던|가장 적었던|가장 작았던|낮았던|적었던|가장 낮은|가장 적은|가장 적게|가장 작은|가장 싼|가장 저렴한|제일 낮은|제일 적은|제일 작은|최저|최소|최하위|하위|꼴찌|낮은 순|적은 순|낮은|적은|작은 곳|lowest|least|fewest|smallest|bottom|cheapest|low" },
    where: "regions?|시군구별|시군구|시군|어디에?서|어디|어느 곳|어느 지역|어떤 지역|어떤 곳|지역|도시|곳은|곳|순위|which|where|districts?|cities|city|counties|county|places?|areas?|rank(ed|ing|ings)?",
    provinces: "어느 시도|어떤 시도|시도별|시도 중|시도|광역자치단체|provinces?",
    count: "몇 곳|몇 군데|몇 개 시군구|몇 개 지역|몇 개|시군구 수|지역 수|how many (districts|places|cities|counties|areas)|number of districts",
    when: "언제|몇 년도|몇 년|어느 해|어느 선거|when|(in )?(which|what) (year|election)",
    winner: "누가 이겼|누가 이긴|누가 1위|누가 됐|누가 당선|누가|누구였|누구|당선자|당선된|당선|이긴|이겼|승리한|승리|승자|1위는|1위와 2위|1위를|1위한|1위였|1위|2위|1등|2등|차지한|who (won|win|wins|came first|got elected|was elected|were elected|is|was)|who|represents?|representatives?|members? of (the )?(parliament|national assembly)|won|win(s|ner|ners|ning)?|winner and runner up|runner ?ups?|c(a|o)me first|first and second|c(a|o)me second|first place|in first|elected",
    mayor: "(?<!(노동|주택|부동산|취업|고용|구직|전통|재래|금융|주식|시도) ?)시장님?( ?선거)?|시군구청장( ?선거)?|군수(?! ?산업|품|물자)님?( ?선거)?|구청장님?( ?선거)?|구시군의 ?장|기초단체장( ?선거)?|기초자치단체장( ?선거)?|지자체장( ?선거)?|자치단체장( ?선거)?|단체장( ?선거)?|mayors?( and county heads?)?|mayoral( elections?| races?| candidates?)?|county heads?|district heads?|heads? of (the |a )?(county|counties|district|districts|city|cities)|local government heads?",
    compare: "비교해|비교|차이|대비|vs|versus|compare(d)?( to| with)?|comparison|difference( between)?|differ",
    why: "왜|이유|원인|때문|why|reasons?|caused?|because",
    relation: "관계|상관관계|상관|연관|영향|할수록|일수록|을수록|수록|relationship|relate(d)?|correlat(e|ed|ion|es)|associat(ed|ion)|affect(s|ed)?|influence(s|d)?|depend(s)? on",
    meaning: "무슨 뜻|뜻이|뜻|의미|정의|무엇인가요|무엇인가|무엇을 말|what (is|are) (the )?(meaning|definition) of|meaning|definition|define|mean",
    special: "특징|특색|눈에 띄는|유명한|stands? out|special|unusual|distinctive|characteristics?|known for|remarkable",
    percent: "비율로|비율 기준|율로|퍼센트로|in percent(age)?|percentage ?wise|in relative terms|relative to|proportionally",
    fast: "빠르게|빠른|빨리|급격히|급격하게|급속히|급속하게|fast(er|est)?|quick(ly|er|est)?|rapid(ly)?"
  },

  /* time: "latest" means the last number that we have; "since" makes one year the start of a change */
  time: {
    latest: "가장 최근|최근|최신|현재|지금|요즘|오늘날|올해|latest|most recent|recent(ly)?|current(ly)?|now(adays)?|today|this year",
    since: "년 이후|년 이래|년부터|년에 비해|년 대비|년보다|년과 비교",
    half: { H1: "상반기|4월|first half|april", H2: "하반기|10월|second half|october" }
  },

  /* things that people may ask for and that the site does not have */
  absent: ["범죄율?|치안|미세먼지|공기질|날씨|기온|교통사고|교통|코로나|확진자|자살률?|사망률|사망자|사망|기대 수명|수명|이혼율?|혼인율?|혼인|학교 수|학교|학생 수|학생|사교육|병원 수|의사 수|의사|전세|땅값|토지|지역내총생산|총생산|경제 성장률|물가|빈곤율?|기초생활|노동조합|노조 조직률|노조|조합원|파업|출퇴근|통근|면적|평균 연령|평균 나이|종교|언어|관광객|관광|수출|지지율|여론조사|(?<![가-힣])특별시장( ?선거)?|(?<![가-힣])광역시장( ?선거)?|(?<=제주|경기|강원|충북|충남|전북|전남|경북|경남)지사( ?선거)?|광역단체장|광역자치단체장|도지사 선거|도지사|시도지사|교육감|시의원|도의원|구의원|재보궐|보궐 선거|보궐",
    "crimes?( rates?)?|murders?|air quality|pollution|weather|temperature|traffic( accidents?)?|covid|suicides?( rates?)?|deaths?( rates?)?|mortality|life expectancy|divorces?( rates?)?|schools?|students?|doctors?|hospitals?|jeonse|land prices?|grdp|gdp|economic growth|inflation|poverty( rates?)?|(labou?r |trade )?unions?( members?| membership)?|strikes?|commut(e|es|ers|ing)|average age|median age|religions?|tourists?|tourism|exports?|opinion polls?|polls?|approval ratings?|governors?|by elections?|superintendents?"],

  /* words that change nothing. A word that is not here and that the box did not use is shown to the visitor.
     In Korean, endings and particles may stand before and after such a word. */
  filler: {
    endings: "률|어|은|는|이|가|을|를|의|에|에서|에게|에는|에서는|에선|에서의|와|과|랑|이랑|하고|도|만|로|으로|부터|까지|보다|이나|나|엔|들|인가요|인가|인지|인데|일까요|일까|이야|야|이에요|예요|에요|입니까|입니다|였나요|였나|였지|였어|였습니까|였을까요?|였는지|이었나요|이었어|이었을까|인|한|하는|했나요|했어요?|했나|했는지|했습니까|했을까|된|되는|됐나요|됐어|되었나요|있는|있나요|있어요?|있었나요|있었어|있을까요?|있습니까|있는지|나요|어요|았어|었어|었나요|았나요|습니까|졌나요|졌어|졌나|졌는지|요|이고|이며|이면서|간|씩|쯤|별로?",
    words: "지난|역대|거주지 ?기준|거주지|이렇게|그렇게|텃밭|가구|세대|오늘|어제|내일|그리고|및|또는|또|중|가운데|순|순서|다|난|수|곳|것|거|건|게|그|저|시|군|구|위|표|당|년|년도|해|때|살|세|차|몇|왜|좀|제발|더|덜|두|둘|세|약|총|각|각각|명|데|하면|보면|알려 ?줘|알려 ?주세요|알려|보여 ?줘|보여 ?주세요|보여|말해 ?줘|찾아 ?줘|찾아|궁금해|궁금|해 ?줘|해 ?주세요|주세요|줘|대해서?|대한|관해서?|관한|어때|어떤가|어떤|어떻게|어떨까|어떠|얼마나|얼마|얼만큼|몇명|몇위|몇번째|번째|위치|지역|당시|동안|사이|기준|정도|대략|전체|모든|비율|비중|율|수준|값|통계|자료|데이터|숫자|수치|수가|결과|선거|득표|투표|정당|후보|후보자|지역별|그럼|그러면|이것|무엇|뭐|뭔가|무슨|평균|많이|많아|많|높아|높|낮아|낮|적어|적|크게|도시|동네|사람|사람들|인원|연도|나타난|나타나|차지하|살고|사는|살아|상황|현황|동향|말|수도|큰|작은|된|됐|되|같은|다른|여러|주로|실제|한국의|대략적|전국적|이후|이전|이래|초과|이상|이하|미만|명이|좋은|한지|있",
    english: "work|works|working|worker|workers|household|households|a|an|the|of|in|on|at|to|for|from|by|with|and|or|than|as|is|are|was|were|be|been|being|do|does|did|has|have|had|having|can|could|would|will|should|may|might|i|i'm|you|we|me|my|us|our|it|its|it's|they|them|their|that|this|these|those|there|there's|what|what's|whats|which|how|how's|much|many|show|tell|give|find|see|list|get|got|know|like|want|please|about|share|shares|rate|rates|percent|percentage|percentages|number|numbers|level|levels|value|values|figure|figures|data|statistics|stats|average|total|size|amount|per|each|every|all|any|some|most|more|less|fewer|very|really|so|also|just|only|between|during|through|until|over|up|out|year|years|time|period|election|elections|electoral|vote|votes|voted|voters|voter|voting|party|parties|candidate|candidates|results?|people|person|place|places|district|districts|town|region|regions|then|if|no|where|where's|when|who|who's|whose|hi|hello|thanks|ok|happened|happen|happens|look|looks|go|goes|went|gone|come|came|other|same|different|s|t|re|ve|live|lives|lived|living|resident|residents|one|ones|two|both|terms|recorded|among|within|across|around|near|here|made|make|makes|let's|since|last|past|ago|before|after|against|now|into|say|use|using|city|cities|county|counties|province|provinces|local|own|has|having|good|bad|fast|faster|fastest|much|korean|share"
  }
};
