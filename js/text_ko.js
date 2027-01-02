/* The words and sentences that the program writes on the Korean pages (the folder ko/). text_en.js has the same entries in English,
   so a change here needs the same change there. The text of "About" and of the buttons is in ko/index.html and ko/parties.html,
   and the texts about the measures come from build/korean.csv.
   Names of places end in different sounds, so we avoid particles such as 은/는 and 이/가 after a name.
   The sentences have no 저희, 우리 or 내가: they say what was done, as Korean statistics sites do. */
(function () {
  "use strict";
  const TYPES = { na_pr: "국회의원선거", pres: "대통령선거", local_pr: "지방선거" };
  const FIVE = " 정당은 자체 기준에 따라 다섯 계열로 분류했습니다.";

  const T = window.TEXT = {
    lang: "ko",
    brackets: false,                                            /* only the Korean names */

    /* ---------- numbers, places and periods ---------- */
    noNumber: "자료 없음",
    gap: "",                                                    /* between a number and its unit: 4,434만원 */
    points: "%p",
    place: p => p.ko,
    withProvince: (name, province) => province + " " + name,
    nation: "전국", nationIn: "전국",
    median: "시군구 중앙값", medianKorean: "시군구 중앙값",
    province: "시도", provinceOf: n => "시도(시군구 " + n + "곳)", both: "시도이자 시군구",
    types: TYPES,
    year: y => y + "년",
    election: (type, year) => year + " " + type,
    when: (type, year) => year + "년 " + TYPES[type],
    elections: type => TYPES[type],
    at: when => when,
    since: (change, when) => when + " 대비 " + change,
    span: (a, b) => a.replace(/년$/, "") + "~" + b,             /* "2004~2024년" */
    fromTo: (a, b) => a + " → " + b,
    rowName: l => l.replace(/^(\d{4}년) \S+선거$/, "$1"),        /* the tabs name the kind of election */
    big: (v, step, max, suffix) => max >= 1e4 && suffix !== "만원" ? App.num(v / 1e4, App.places(step / 1e4)) + (v ? "만" : "") : null,      /* large numbers on the axis of a chart */
    rank: (r, n, count) => n + "개 시군구 중 " + r + "위(" + (count ? "많은" : "높은") + " 순)",
    flags: { 1: "오차가 큰 추정치", 2: "현재 시군구의 일부 지역만 포함", 3: "선거구 단위 투표수를 시군구별로 배분한 값 포함", 4: "통합 전 여러 시군구를 합한 값" },

    /* ---------- the group that came first ---------- */
    firstVote: "득표 1위 정당 계열", firstOcc: "취업자가 가장 많은 직업군",
    group: label => label.replace(/ 득표율$/, ""),
    inside: s => s,
    shortGroup: tile => tile,
    ahead: (n, bare) => (n == null ? (bare ? "0.1" : "0.1%p") + " 미만" : n + (bare ? "" : "%p")),
    then: (group, v) => "2위 " + group + " " + v,
    firstSay: (v, when, ahead, next) => `${when} ${v}, 2위 ${next}과의 격차 ${ahead}`,                  /* the names of all groups end in a consonant, so 과 fits */
    firstHead: "1위를 한 시군구 수",
    firstDesc: vote => vote ? "득표율이 가장 높은 정당 계열입니다." + FIVE : "여섯 직업군 중 취업자가 가장 많은 직업군입니다. 취업자의 거주지 기준입니다.",
    firstNote: vote => `작은 글씨는 2위와의 격차(%p)입니다. ${vote ? "선거" : "연도"}를 클릭하면 지도에 표시됩니다.`,
    firstLegend: vote => "숫자는 1위를 한 시군구 수입니다." + (vote ? " 2위와의 격차가 10%p 이상이면 더 진한 색, 30%p 이상이면 가장 진한 색으로 표시됩니다." : ""),

    /* ---------- the map, the list and the search ---------- */
    mapTitle: (label, when) => label + ", " + when,
    changeTitle: (label, elections, span) => `${label}, ${span} ${elections ? elections + " " : ""}변화`,
    mapSub: o => [o.change ? `증가 ${o.up}곳, 감소 ${o.down}곳.` : "",
      o.none ? (o.change ? `229개 시군구 중 ${o.n}곳만 두 시점의 자료가 모두 있습니다.` : `229개 시군구 중 ${o.n}곳의 자료가 있습니다.`) : "",
      o.bad ? `${o.bad}곳은 오차가 큰 추정치입니다.` : ""].filter(Boolean).join(" "),
    ways: ["감소", "비슷함", "증가"],
    oneElection: "선거별", oneYear: "연도별",
    heads: { rank: "순위", district: "시군구", province: "시도", first: "1위", votes: "득표율", share: "비율", ahead: "2위와의 격차(%p)", changePoints: "변화(%p)", change: "변화" },
    imprecise: " (오차 큼)", impreciseAfter: ", 오차 큼",
    notFound: "검색 결과가 없습니다",

    /* ---------- the panel ---------- */
    hint: "지도에서 시군구를 선택하거나 이름으로 검색하면 해당 지역의 통계를 볼 수 있습니다.",
    whereIs: "상위 지역",
    compare: "다른 지역과 비교", compareWith: "비교할 지역", comparedWith: "비교 대상", comparePlaces: "비교할 지역 목록",
    comparePlaceholder: "검색: 울산 동구", cancel: "취소", change: "변경", remove: "비교 해제",
    asChart: "차트로 보기", asTable: "표로 보기",
    tabs: { sum: ["요약"], votes: ["선거"], work: ["일·소득"], people: ["인구·주거"], all: ["전체 지표"] },
    firstTile: when => "득표 1위, " + when,
    kindOfElection: "선거 종류", censusYear: "조사 연도", years: "연도", themes: "주제",
    download: "데이터 다운로드(CSV)",
    source: x => `출처: ${x}. `,
    partyLink: "계열별 정당 목록 보기",
    /* the titles of the cards: what stands before and after the name of the place */
    votesIn: ["", " 정당 계열별 득표율"], ageIn: ["", " 연령별 인구 비율과 성비"], occIn: ["", " 직업별 취업자 비율"], 
    listFor: { votes: ["", " 선거 지표"], work: ["", " 일·소득 지표"], people: ["", " 인구·주거 지표"], all: ["", " 전체 지표"] },
    hollow: "속이 빈 점(표 보기에서는 *)은 오차가 큰 추정치입니다(상대표준오차 25% 이상).",
    divided: "일부 투표는 둘 이상의 시군구에 걸친 선거구 단위로만 집계되었습니다. 이 투표수는 각 시군구의 읍면동에서 집계된 투표수에 비례해 배분했습니다(표 보기에서는 *로 표시).",
    partialProvince: "2012년 7월 세종특별자치시가 출범하면서 공주시, 청주시, 세종시 사이의 행정구역이 조정되었습니다. 그 이전의 수치는 현재 시도의 구역과 일치하지 않습니다.",
    partialDistrict: "2012년 7월 세종특별자치시가 출범하면서 공주시, 청주시, 세종시 사이의 행정구역이 조정되었습니다. 그 이전의 수치는 현재 시군구의 일부 지역만 포함합니다.",
    lack: { sigungu: "이 시군구의 자료가 없습니다.", province: "이 지표는 시도별 자료가 없습니다.", nation: "이 지표는 전국 자료가 없습니다." },
    inPoints: "비율의 변화는 퍼센트포인트(%p)로 표시합니다. 예를 들어 20%에서 25%로 바뀌면 5%p 증가입니다.",
    middle: cities => "전국 수치가 없어 시군구 중앙값을 함께 표시합니다. 중앙값은 시군구를 값의 순서대로 나열했을 때 가운데에 있는 값입니다." + (cities ? " 2020년까지는 9개 도의 시·군만으로 계산한 중앙값입니다." : ""),
    middleApt: "점선은 95개 시군구의 중앙값입니다.",
    mapStill: (label, counts) => `지도에는 ‘${label}’ 지표가 계속 표시됩니다. ${counts ? "인구나 종사자 수 같은 절대 수치를 지도에 표시하면 규모가 큰 시군구만 두드러지기 때문입니다" : "이 지수로는 시군구 간 가격 수준을 비교할 수 없기 때문입니다"}.`,
    counted: where => /지$/.test(where) ? where + " 기준 통계입니다." : null,
    chartLabel: (label, a, b, place, second) => `${label}, ${a}~${b}, ${place}${second ? ", " + second : ""}. 화살표 키로 시점을 이동할 수 있으며, 표로도 볼 수 있습니다.`,
    votesTitle: "정당 계열별 득표율",
    votesText: { na_pr: "유효투표 대비 득표율(%)입니다. 국회의원선거는 비례대표 선거의 정당 득표율입니다." + FIVE,
      pres: "유효투표 대비 득표율(%)입니다. 대통령선거는 후보의 득표율을 정당 계열별로 합산했습니다." + FIVE,
      local_pr: "유효투표 대비 득표율(%)입니다. 지방선거는 광역의회 비례대표 선거의 정당 득표율입니다." + FIVE },
    votesLabel: (place, type) => `${place} 정당 계열별 득표율, ${type}. 화살표 키로 선거를 이동할 수 있으며, 표로도 볼 수 있습니다.`,
    /* who came first and second */
    winTitle: "선거별 1위와 2위", winIn: ["", " 선거별 1위와 2위"],
    party: ko => ko, person: w => w[0],
    ballot: "구분", first: "1위", second: "2위",
    /* the races between candidates: the constituencies of the National Assembly, and mayors and county heads */
    race: {
      na_pr: { name: ko => ko, head: () => "지역구", one: "지역구", won: n => `정당별 지역구 당선자 수(총 ${n}명)`, short: "지역구 당선자 수",
        unit: "명", list: "비례대표 정당 득표",
        text: "선거구는 시군구 하나와 일치하기도 하고, 시군구의 일부이거나 여러 시군구를 묶은 것이기도 합니다. 인구가 많은 시군구에는 갑, 을, 병 등으로 나뉜 선거구가 여러 개 있습니다.",
        count: "지역구 당선자 수는 선거 당시의 시도를 기준으로 집계했습니다." },
      local_pr: { name: ko => ko + { 시: "장", 구: "청장", 군: "수" }[ko.slice(-1)], head: () => "시장·군수·구청장", one: "시장·군수·구청장", won: (n, who = "시장·군수·구청장 당선자") => `정당별 ${who} 수(총 ${n}명)`, short: "시장·군수·구청장 당선자 수",
        unit: "명", winners: "당선자", heads: l => (l.length ? l.map(k => ({ 시: "시장", 군: "군수", 구: "구청장" }[k])).join("·") : "시장·군수·구청장") + " 당선자", about: "지방선거 당일의 당선자입니다. 재·보궐선거 결과는 포함하지 않으므로 현직과 다를 수 있습니다.", list: "광역의회 비례대표 정당 득표",
        text: null,
        count: "시장·군수·구청장 당선자 수는 선거 당시의 시도를 기준으로 집계했습니다.",
        several: "이 사이트의 시군구는 2026년 6월 3일의 행정구역을 기준으로 합니다. 이 지역은 선거 당시의 행정구역이 이와 달라, 선거구가 시군구의 일부이거나 다른 시군구를 포함합니다.",
        none: sejong => sejong ? "세종특별자치시장은 시도지사 선거에서 선출하며, 이 사이트에는 시도지사 선거 결과가 없습니다." : "제주시장과 서귀포시장은 선거로 선출하지 않고 제주특별자치도지사가 임명합니다." }
    },
    listShort: "비례대표", candidates: "후보", seats: n => n + "명",
    alsoCovers: l => "이 선거구에 속한 다른 시군구: " + l.join(", "),
    uncontested: "무투표 당선",
    winText: { na_pr: "국회의원선거에서 유권자는 지역구 후보와 비례대표 정당에 한 표씩 투표합니다. 지역구에서는 1위 후보가 당선됩니다. 지역구 득표율은 선거구 전체의 유효투표, 비례대표 득표율은 해당 지역의 유효투표를 기준으로 한 비율(%)입니다. 재·보궐선거는 포함하지 않습니다.",
      pres: "해당 지역에서 득표율이 가장 높은 대통령선거 후보 두 명입니다. 유효투표 대비 득표율(%)입니다.",
      local_pr: "시장·군수·구청장 선거에서 득표율이 가장 높은 두 후보와 광역의회 비례대표 선거에서 득표율이 가장 높은 두 정당입니다. 유효투표 대비 득표율(%)이며, 시장·군수·구청장 선거에서는 1위 후보가 당선됩니다. 시도지사 선거, 지방의회 지역구 선거, 재·보궐선거 결과는 포함하지 않습니다." },
    winColors: { na_pr: "색은 다섯 정당 계열을 나타냅니다. 무소속 후보는 기타 정당과 같은 색입니다.",
      pres: "색은 다섯 정당 계열을 나타냅니다.", local_pr: "색은 다섯 정당 계열을 나타냅니다. 무소속 후보는 기타 정당과 같은 색입니다." },
    votesOnMap: "시군구별 득표 1위 정당 계열을 지도에서 보기",
    occOnMap: "시군구별로 취업자가 가장 많은 직업군을 지도에서 보기",
    ageText: (table, later) => "주민등록인구 중 비율(%)이며, 외국인은 포함하지 않습니다. "
      + (table ? "" : `연령대를 클릭하면 변화 추이와 시군구별 ${later ? "증감 " : ""}지도를 볼 수 있습니다. `) + "성비는 여성 100명당 남성 수로, 100보다 크면 남성이 더 많다는 뜻입니다.",
    occText: (table, rest, later) => "거주지 기준 취업자 중 비율(%)입니다. " + (table ? "그 밖의 직업은 제외했으며, 대부분 군인으로 추정됩니다."
      : `그 밖의 직업(${rest}%)은 제외했으며, 대부분 군인으로 추정됩니다. 직업군을 클릭하면 변화 추이와 시군구별 ${later ? "증감 " : ""}지도를 볼 수 있습니다.`),
    upIn: n => "229개 시군구 중 " + n + "곳 증가",
    browseHint: (nation, second) => (nation ? "지표별 최신 수치입니다." : `지표별 최신 수치를 ${second ? second + " 수치와" : "전국 수치 또는 시군구 중앙값과"} 함께 표시합니다.`) + " 지표를 클릭하면 변화 추이를 볼 수 있습니다.",

    /* ---------- the AI mode of the question box (ai.js) ---------- */
    ai: {
      open: "AI 분석", on: "AI 사용 중", login: "로그인", logout: "로그아웃", close: "닫기", key: "이용 키", title: "AI 분석",
      about: "이용 키가 있으면 ‘질문하기’에 자유롭게 질문할 수 있습니다. 현재는 이용 키를 받은 사람만 이용할 수 있습니다. AI가 분석 방법을 고르고, 이 사이트의 통계로 계산한 결과를 설명합니다. 외부 자료는 검색하지 않습니다. AI 모델은 Anthropic의 Claude Sonnet 5.6입니다.",
      privacy: "이 기능을 이용하면 입력한 질문이 서버와 AI 서비스 제공 회사(Anthropic)로 전송됩니다. 개인정보는 입력하지 않는 것이 좋습니다.",
      ask: "AI에게 질문하기", placeholder: "시군구에 대한 질문을 자유롭게 입력", hint: "AI는 이 사이트에 있는 통계만 이용합니다. 입력한 질문은 AI 서비스로 전송되며, 답변에 오류가 있을 수 있어 확인이 필요합니다. 한국어와 영어로 질문할 수 있습니다.",
      left: (n, of, until) => `오늘 남은 질문: ${n}개(하루 ${of}개)${until ? `. 이용 기한: ${until}` : ""}`,
      thinking: "AI가 분석하고 있습니다.", note: model => `설명은 AI${model ? `(${model})` : ""}가 작성했습니다. 아래 분석은 사이트의 통계로 직접 계산한 결과입니다.`, noteText: model => `AI${model ? `(${model})` : ""}가 작성한 설명입니다.`,
      errors: { key: "사용할 수 없는 키입니다. 키를 확인한 뒤 다시 입력해 주세요.", ended: "이용 기한이 지난 키입니다.", limit: "오늘 이용할 수 있는 질문을 모두 사용했습니다. 내일 다시 질문할 수 있습니다.", none: "AI가 아직 연결되지 않았습니다.", server: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
        ai: "AI가 답변하지 못했습니다. 다시 시도해 주세요.", setup: "AI에 연결할 수 없습니다. 서버의 API 키 또는 계정 확인이 필요합니다.", busy: "지금은 AI에 연결할 수 없습니다. 1분 뒤 다시 시도해 주세요.", refused: "AI가 답변하지 않은 질문입니다. 질문을 다르게 입력해 주세요.", full: "이번 달 AI 분석 이용 한도가 모두 소진되었습니다.", rounds: "분석 단계가 너무 많은 질문입니다. 질문을 나누어 입력해 주세요.", long: "질문이 너무 깁니다.", request: "질문을 전송하지 못했습니다. 다시 시도해 주세요.", stopped: "답변 시간이 초과되었습니다. 다시 시도해 주세요." }
    },

    /* ---------- the question box (ask.js): what it understands is in ask_words.js ---------- */
    ask: {
      title: "질문하기", go: "질문", clear: "지우기", placeholder: "지역, 선거, 통계에 대한 질문 입력", more: "질문 예시:",
      hint: "답변은 이 사이트에 있는 통계만으로 만들어집니다. 입력한 질문은 외부로 전송되지 않습니다. 한국어와 영어로 질문할 수 있습니다.",
      examples: ["2010년 이후 인구가 가장 많이 줄어든 시군구는?", "2022년 대선에서 춘천 1위는 누구?", "부산과 인천 고령화율 비교", "관악구의 특징은?"],
      copy: "링크 복사", copied: "복사 완료", linkLabel: "이 답변의 링크", enlarge: "크게 보기", narrow: "지도로 돌아가기",
      showing: "표시 내용",
      place: (label, place) => place + " " + label,
      within: names => names + " 내 비교",
      top: (dir, n, place, v, count) => `${n}개 시군구 중 가장 ${count ? (dir > 0 ? "많은" : "적은") : dir > 0 ? "높은" : "낮은"} 곳은 ${place}(${v})입니다.`,
      topProvince: (dir, n, place, v, count) => `${n}개 시도 중 가장 ${count ? (dir > 0 ? "많은" : "적은") : dir > 0 ? "높은" : "낮은"} 곳은 ${place}(${v})입니다.`,
      most: (dir, place, d) => `가장 많이 ${dir > 0 ? "증가" : "감소"}한 곳은 ${place}(${d})입니다.`,
      both: (d, percent) => d + ", " + percent,
      moved: (up, down, n, province) => `${n}개 ${province ? "시도" : "시군구"} 중 ${up}곳에서 증가하고 ${down}곳에서 감소했습니다.`,
      nobody: dir => `${dir > 0 ? "증가" : "감소"}한 곳이 없습니다.`,
      rankOf: (r, n) => `${n}곳 중 ${r}위`,
      changed: (a, x, b, y) => `${a} ${x}, ${b} ${y}`,
      byPercent: "증감률 기준",
      gain: (dir, n, place, v, province) => `${n}개 ${province ? "시도" : "시군구"} 중 ${dir > 0 ? "순유입" : "순유출"} 규모가 가장 큰 곳은 ${place}(${v})입니다.`,
      average: (label, a, b) => `${label}, ${a.replace(/년$/, "")}~${b} 평균`,
      total: (label, a, b) => `${label}, ${a.replace(/년$/, "")}~${b} 합계`,
      than: (a, b, d, count) => `${a}의 수치가 ${d} 더 ${count ? "많습니다" : "높습니다"}.`,
      same: "두 곳의 수치가 같습니다.",
      highLow: (a, x, b, y, count) => `가장 ${count ? "많은" : "높은"} 곳은 ${a}(${x}), 가장 ${count ? "적은" : "낮은"} 곳은 ${b}(${y})입니다.`,
      peak: (a, x, b, y, count) => `가장 ${count ? "많았던" : "높았던"} 시점은 ${a}(${x}), 가장 ${count ? "적었던" : "낮았던"} 시점은 ${b}(${y})입니다.`,
      count: (k, n, province) => `${n}개 ${province ? "시도" : "시군구"} 중 ${k}곳`,
      condition: (op, v) => v + { ">": " 초과", ">=": " 이상", "<": " 미만", "<=": " 이하" }[op],
      wentUp: "증가", wentDown: "감소",
      groupFirst: (group, k, n) => `${group}: ${n}개 시군구 중 ${k}곳에서 1위입니다.`,
      partyFirst: (party, k, n, list) => `${party}: ${list ? "비례대표 투표에서 " : ""}${n}개 시군구 중 ${k}곳에서 1위입니다.`,
      seatsWon: (party, k, n) => `지역구 ${n}곳 중 ${k}곳에서 당선되었습니다.`,
      mayorsWon: (party, k, n) => `${party ? party + ": " : ""}당선자 ${n}명 중 ${k}명입니다.`,
      mayorsToo: (k, n) => `시장·군수·구청장 당선자는 ${n}명 중 ${k}명입니다.`,
      noGovernor: "이 사이트에는 서울특별시장 등 시도지사 선거 결과가 없습니다. 대신 해당 지역의 시장·군수·구청장 선거 결과를 표시합니다.",
      mapLists: "지도는 같은 날 실시된 광역의회 비례대표 선거의 결과입니다.",
      partyShare: place => place + " 득표율",
      partyRank: k => k + "위",
      partyLacks: "이 사이트에는 해당 지역에서 1위나 2위를 한 정당의 득표율만 있습니다. 대신 이 정당이 속한 계열의 득표율을 표시합니다.",
      noRanking: name => `${name}의 시군구별 순위 자료가 없어 전국 득표율을 표시합니다.`,
      onlyTwo: "이 사이트에는 해당 지역에서 1위나 2위를 한 후보의 득표율만 있습니다.",
      partyRanks: "개별 정당의 시군구별 순위 자료가 없어 이 정당이 속한 계열의 득표율을 표시합니다.",
      personText: "지역구 후보와 시장·군수·구청장 후보는 1위와 2위의 자료만 있습니다. 이름이 같은 다른 사람이 포함될 수 있습니다.",
      won: "당선", lost: "2위",
      measure: label => "지표 설명: " + label,
      overview: place => place + " 주요 지표", standout: place => place + "의 특징",
      standoutText: (n, province) => `전체 지표 중 ${n}개 ${province ? "시도" : "시군구"} 내 순위가 가장 높거나 가장 낮은 지표입니다.`,
      groups: { votes: "정당 계열별 득표율", occ: "직업별 취업자 비율", age: "연령별 인구 비율" },
      nearest: year => `${year}년 자료가 없어 가장 가까운 시점의 자료를 표시합니다.`,
      startsIn: year => `이 지표의 자료는 ${year}년부터 있어 해당 기간의 변화를 표시할 수 없습니다.`,
      firstElection: "이전에 실시된 같은 종류의 선거 자료가 없어 변화를 표시할 수 없습니다.",
      nearestElection: (type, year) => `${year}년에는 ${TYPES[type]}가 없어 가장 가까운 선거의 결과를 표시합니다.`,
      assumed: place => `질문에 지역 이름이 없어 현재 선택된 지역(${place})의 자료를 표시합니다.`,
      sameGroup: (asked, shown) => `이 선거에는 ‘${asked}’ 이름으로 나온 후보나 명부가 없어, 같은 계열에서 득표율이 가장 높은 정당(${shown})의 결과를 표시합니다.`,
      listName: name => `비례대표 투표용지의 정당 이름: ${name}`,
      missing: n => `1위나 2위가 아니어서 득표율 자료가 없는 시군구: ${n}곳`,
      monthly: (a, b) => `이 사이트의 급여는 연간 금액이므로 월 ${a}을 연 ${b}으로 환산했습니다.`,
      why: "이 사이트의 통계로는 변화의 원인을 알 수 없습니다.",
      relation: "두 지표의 관계를 묻는 질문에는 답할 수 없습니다. 지표별 자료는 볼 수 있습니다.",
      absent: words => `이 사이트에는 ‘${words}’ 관련 통계가 없습니다.`,
      unused: words => `이해하지 못해 답변에 반영하지 않은 표현: ‘${words}’`,
      none: "질문에서 지표, 지역, 선거를 찾지 못했습니다. 이 사이트에는 다음 주제의 통계가 있습니다.",
      which: "어느 지역을 찾으십니까?",
      instead: "다른 자료 보기:", showAll: n => `${n}곳 모두 보기`, fewer: "간단히 보기", asList: "시군구 전체 목록 보기",
      noMap: "이 지표는 지도에 표시되지 않습니다.",
      aptOnly: "이 지수로는 아파트가 더 비싼 곳을 알 수 없으며, 가격이 더 많이 오른 곳을 알 수 있습니다."
    },

    /* ---------- "About": the source tables and the citation ---------- */
    table: s => [s.ko, [s.survey, s.periods && often(s.periods), s.got && s.got + " 다운로드"].filter(Boolean).map(x => ". " + x).join("") + "."],
    cited: (url, date) => ` ${url} (${date.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })} 접속).`,

    /* ---------- the page of the party groups ---------- */
    parties: {
      groups: { cons: "보수정당", lib: "민주당계 정당", prog: "진보정당", third: "제3정당", other: "기타 정당" },
      person: w => w[0],
      withdrew: "사퇴", tiny: "0.01% 미만",
      all: "17개 선거 전체, 2002~2026년",
      party: "정당", candidate: "후보", votes: "득표율", votesNation: "전국 득표율",
      sum: (n, people, share) => (people ? "후보 " + n + "명" : "정당 " + n + "개") + ", 득표율 " + share,
      nobody: "이 선거에는 해당 계열의 정당이 없습니다.",
      notFound: one => (one ? "이 선거에는 " : "") + "해당하는 정당이나 후보가 없습니다.",
      hint: one => "계열을 클릭하면 목록을 펼치거나 접을 수 있습니다." + (one ? "" : " 득표율이 높은 순서로 표시됩니다.")
    },

    /* ---------- the downloaded tables: a year as a plain number, and the names of the columns; null leaves a column out ---------- */
    inTable: l => l.replace(/^(\d{4})년$/, "$1"),
    columns: { place_code: "지역코드", place_korean: "지역", place_english: null, province_korean: "시도", province_english: null,
      measure: "지표", period: "시점", value: "값", unit: "단위", note: "비고", source: "출처",
      from_period: "시작 시점", to_period: "끝 시점", from_value: "시작 값", to_value: "끝 값", change: "변화", unit_of_values: "값의 단위", unit_of_change: "변화의 단위",
      vote: "구분", covers: "선거구에 속한 시군구", rank: "순위", candidate: "후보", party: "정당",
      first_group: "1위", first_value: "1위 값", second_group: "2위", second_value: "2위 값", points_ahead: "격차(%p)" }
  };

  /* ---------- put the Korean texts of data/korean.js in place of the English ones in the data ---------- */
  const ko = s => window.KOREAN[s] || s;
  /* "twice a year, 2013–2026" */
  const OFTEN = { monthly: "월간", quarterly: "분기", "twice a year": "반기", yearly: "연간" };
  function often(x) { return x.split("; ").map(p => p.replace(/^(\D+), /, (_, k) => OFTEN[k] + " ").replace("–", "~") + "년").join(", "); }
  /* "April 2013", "2006 Q1", "President 2002", "2005" */
  const KIND = { "National Assembly": "na_pr", President: "pres", Local: "local_pr" };
  const period = l => {
    const m = /^(?:(\D+) )?(\d{4})(?: Q(\d))?$/.exec(l);
    return m[3] ? `${m[2]}년 ${m[3]}분기` : !m[1] ? m[2] + "년" : KIND[m[1]] ? T.when(KIND[m[1]], m[2]) : `${m[2]}년 ${m[1] === "April" ? 4 : 10}월`;
  };
  const P = window.PANEL, Q = window.PARTIES;
  if (P) {
    P.measures.forEach(m => {
      ["theme", "label", "tile", "desc", "note", "where", "agency"].forEach(k => { m[k] = m[k] && ko(m[k]); });
      (m.cuts || []).forEach(c => { c.text = ko(c.text); });
      m.t.l = m.t.l.map(period);
      if (m.suffix === "points") m.suffix = T.points;
      /* Korean readers count pay in 만원 (10,000 won), not in million won */
      if (m.suffix === "million won") {
        Object.assign(m, { suffix: "만원", dec: 0, times: 100, breaks: m.breaks.map(b => b * 100) });
        const v = P.values[m.id]; for (const u in v) v[u] = v[u].map(x => x == null ? null : Math.round(x * 1000) / 10);
      }
    });
    P.places.forEach(p => { p.kind = p.kind && ko(p.kind); });
    P.sources.forEach(s => { s.agency = ko(s.agency); });
  }
  if (Q) Q.parties.forEach(p => { p.note = p.note && ko(p.note); });
})();
