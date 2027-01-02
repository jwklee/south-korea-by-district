/* The words and sentences of the analyses in the AI mode, in Korean. words_en.js has the same entries in English, so a change here needs the same change there.
   The sentences have no 저희, 우리 or 내가. `j` chooses the particle that fits the last sound: 비율이, 인구가. Names of places stand without one. */
(function () {
  "use strict";
  const last = s => { const c = s.replace(/\s*\([^()]*\)$/, "").slice(-1).charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : 0; };
  const j = (s, a, b) => s + (last(s) ? a : b), 이 = s => j(s, "이", "가"), 과 = s => j(s, "과", "와"), 은 = s => j(s, "은", "는"), 을 = s => j(s, "을", "를");
  const SHARE = /직$/;                                                                          /* 생산직, 서비스직: in a sentence, 생산직 비율 */
  const label = (m, form) => { const l = App.M[m].label; return l + (SHARE.test(l) ? " 비율" : "") + (form === "pct" ? " 변화율" : form === "diff" ? " 변화" : ""); };
  const inPercent = " (%)", inNumber = " (증감 수)";
  const many = v => App.isCount(v.id) && v.form === "level";
  /* higher and lower: 높은/낮은, for numbers of people 많은/적은, for changes 큰/작은 */
  const W3 = v => many(v) ? ["많", "적"] : v.form === "diff" ? ["크", "작"] : ["높", "낮"];
  const is = (v, e) => { const w = W3(v)[e < 0 ? 1 : 0]; return w === "크" ? "큽니다" : w + "습니다"; }, that = (v, e) => { const w = W3(v)[e < 0 ? 1 : 0]; return w === "크" ? "큰" : w + "은"; };
  const L = v => v.label + (v.form === "level" ? "" : v.form === "pct" ? " 변화율" : " 변화");
  const when = (x, e) => x.log ? `${이(x.text)} 2배인 시군구` : `${이(x.text)} ${e.stepSize} ${that(x, 1)} 시군구`;
  const strength = r => { const a = Math.abs(r); return a < .3 ? "약한 관계" : a < .5 ? "중간 정도의 관계" : "강한 관계"; };
  const regions = { capital: "수도권", gangwon: "강원", chungcheong: "충청", honam: "호남", daegu: "대구·경북", busan: "부산·울산·경남", jeju: "제주" };
  const PHRASE = { within: () => "같은 시도 안에서 비교하면", odd: r => `영향이 큰 시군구 ${r.out}곳을 제외하면`, weight: () => "인구가 많은 시군구에 가중치를 주면", unweighted: () => "가중치를 없애면",
    region: r => `${을(regions[r.region])} 제외하면`, bare: () => "통제변수를 빼면", without: () => "시도 효과를 빼면", median: () => "평균 대신 중앙값을 쓰면" };

  const W = window.AIWORDS = {
    inPercent, inNumber,
    label, regions, kinds: { gu: "구", si: "시", gun: "군" },
    without: r => r + " 제외",
    title: {
      relation: (x, y) => `${과(L(x))} ${L(y)}`, regression: (x, y) => `${과(L(x))} ${L(y)}: 회귀분석`,
      groups: (y, by) => `${by} ${L(y)}`, trend: (l, elections) => l + " 추이" + (elections ? ", " + elections : "")
    },
    sub: (parts, n, of, among) => [...parts, (of == null ? "" : n === of ? `시군구 ${n}곳` : `시군구 ${of}곳 중 ${n}곳`) + (among ? `(${among}만 분석)` : "")].filter(Boolean).join(" · "),
    by: { kind: "시·군·구별", region: "권역별", province: "시도별", first_vote: "득표 1위 정당 계열별", first_occ: "취업자가 가장 많은 직업군별" },
    byQuarter: x => `${L(x)} 4개 집단별`,
    quarter: (k, x, lo, hi) => ["하위 25%", "중하위 25%", "중상위 25%", "상위 25%"][k - 1] + `(${lo}~${hi})`,

    say: {
      relation: (x, y, r, shown) => Math.abs(r) < .1 ? `${과(x.text)} ${y.text} 사이에는 뚜렷한 관계가 없습니다(상관계수 ${shown}).`
        : `${이(x.text)} ${that(x, 1)} 시군구일수록 ${이(y.text)} ${that(y, r)} 경향이 있습니다. ${strength(r)}입니다(상관계수 ${shown}).`,
      effect: (x, y, e) => `${when(x, e)}는 ${이(y.text)} 평균 ${e.size} ${is(y, e.value)}.`,
      regression: (x, y, e, clear, controls, o) => {
        const c = controls.map(v => v.text), a = o.province ? "같은 시도에 속하고 " : "", lead = c.length ? `${a}${이(c.join(", "))} 비슷한 시군구끼리 비교하면, ` : o.province ? "같은 시도의 시군구끼리 비교하면, " : "";
        return `${lead}${when(x, e)}는 ${이(y.text)} 평균 ${e.size} ${is(y, e.value)}(95% 신뢰구간 ${e.range[0]} ~ ${e.range[1]}${e.unit || ""}).`;
      },
      unclear: "신뢰구간에 0이 포함되어 있어 뚜렷한 관계로 보기 어렵습니다.",
      fit: p => `회귀분석에 포함된 변수 전체로 시군구 간 차이의 ${p}%가 설명됩니다.`,
      groups: (y, x, hi, lo, a, b, small) => x ? `${이(x.text)} 가장 ${that(x, 1)} 상위 25% 시군구의 ${은(y.text)} 평균 ${a}, 하위 25% 시군구는 평균 ${b}입니다.`
        : `${y.text} 평균이 가장 ${that(y, 1)} 집단은 ${hi}(${a}), 가장 ${that(y, -1)} 집단은 ${lo}(${b})입니다.${small ? " 시군구가 5곳 미만인 집단은 이 비교에서 제외했습니다." : ""}`,
      between: p => `시군구 간 전체 차이 중 ${p}%가 집단 간 차이입니다.`,
      /* a change in points or in the number: who rose and who fell most; a and b are the highest and the lowest */
      ranking: (y, a, av, b, bv) => { if (y.form !== "diff") return `${이(y.text)} 가장 ${that(y, 1)} 곳은 ${a}(${av}), 가장 ${that(y, -1)} 곳은 ${b}(${bv})입니다.`; const s = 이(label(y.id, "level")), fell = v => v[0] === "\u2212";
        return fell(av) ? `${s} 가장 많이 감소한 곳은 ${b}(${bv}), 가장 적게 감소한 곳은 ${a}(${av})입니다.` : fell(bv) ? `${s} 가장 많이 증가한 곳은 ${a}(+${av}), 가장 많이 감소한 곳은 ${b}(${bv})입니다.` : `${s} 가장 많이 증가한 곳은 ${a}(+${av}), 가장 적게 증가한 곳은 ${b}(+${bv})입니다.`; },
      middle: v => `시군구 중앙값은 ${v}입니다.`,
      rose: (a, b) => `증가한 시군구는 ${a}곳, 감소한 시군구는 ${b}곳입니다.`,
      trend: (name, a, av, b, bv, c) => `${name}: ${a} ${av} → ${b} ${bv}(${c})`
    },

    row: (r, a) => ({ all: a.type === "relation" ? "전체 시군구" : a.type === "groups" ? "두 집단의 평균 차이" : "위의 회귀분석", within: a.type === "regression" ? "시도 효과 포함" : "같은 시도 안에서 비교", without: "시도 효과 제외", bare: "통제변수 제외",
      odd: `영향이 큰 시군구 ${r.out}곳 제외`, weight: "인구 가중치 적용", unweighted: "가중치 미적용", region: regions[r.region] + " 제외", median: "평균 대신 중앙값" })[r.key],
    rowNote: r => r.names ? r.names.join(", ") + (r.out > r.names.length ? ` 외 ${r.out - r.names.length}곳` : "") : r.key === "within" ? "같은 시도에 속한 시군구끼리만 비교한 결과입니다." : r.key === "region" ? "7개 권역 중 제외했을 때 결과가 가장 크게 달라지는 권역입니다." : "",
    verdict: (code, rows, row, f, isR) => {
      const v = rows.filter(r => r.v != null && r.key !== "bare").map(r => r.v), what = isR ? "상관계수는 " : "결과는 ";
      return code === "unclear" ? "어떤 방법으로 계산해도 뚜렷한 관계가 나타나지 않습니다." : code === "same" ? `다른 방법으로 계산해도 결과가 비슷합니다(${f(Math.min(...v))} ~ ${f(Math.max(...v))}).`
        : (code === "sign" ? "계산 방법에 따라 결과의 방향이 바뀝니다. " : code === "gone" ? "일부 계산에서는 결과가 뚜렷하지 않습니다. " : "계산 방법에 따라 결과의 크기가 달라집니다. ") + `${PHRASE[row.key](row)} ${what}${f(row.v)}${code === "gone" ? "이며 신뢰구간에 0이 포함됩니다" : "입니다"}(기본 분석 ${f(rows[0].v)}).`;
    },

    places: "개인이 아니라 지역을 비교한 결과이며, 원인과 결과를 보여 주지는 않습니다.",
    each: "인구 규모와 관계없이 시군구마다 같은 비중으로 계산했습니다.",
    overlap: (x, y, same) => same ? `두 변수는 같은 지표(${x.label})의 서로 다른 시점 값이므로 관계가 강한 것이 자연스럽습니다.` : `‘${x.label}’ 지표와 ‘${y.label}’ 지표는 서로 겹치거나 같은 전체를 나눈 값입니다. 관계의 일부는 여기에서 비롯됩니다.`,
    years: (x, a, b, later) => `‘${x.label}’의 시점은 ${a}이고, 비교한 결과의 시점은 ${b}입니다.${later ? " 결과보다 나중에 측정된 값입니다." : ""}`,
    cuts: (v, t) => `${v.label}: ${t}`,
    aptIndex: "아파트 가격지수는 2006년 초 대비 가격 변화를 나타내며, 가격이 비싼 지역을 보여 주지는 않습니다.",
    imprecise: (v, n) => `${v.label}: 시군구 ${n}곳의 값은 오차가 큰 추정치입니다.`, partial: (v, n) => `${v.label}: 시군구 ${n}곳의 값은 현재 시군구의 일부 지역만 포함합니다.`,
    impreciseLines: l => `${l.join(", ")}의 일부 값은 오차가 큰 추정치입니다.`,
    missing: (n, of, l) => `시군구 ${of}곳 중 ${n}곳을 분석했습니다. 나머지는 일부 변수의 자료가 없습니다${l ? `(${l.join(", ")})` : ""}.`,
    alone: l => `${l.join(", ")}: 같은 시도에 비교할 다른 시군구가 없어 제외했습니다.`,
    few: n => `분석한 시군구가 ${n}곳으로 적어, 한 곳의 값만으로도 결과가 달라질 수 있습니다.`,
    shape: (rho, r) => `순위로 계산한 상관계수(${rho})와 기본 상관계수(${r})에 차이가 있습니다. 관계가 직선이 아니거나 일부 시군구의 값이 매우 큽니다.`,
    strong: (l, main) => `${은(l.map(v => v.text).join(", "))} 다른 변수와 매우 밀접하게 움직여, 이 회귀분석에서 각각의 역할을 구분하기 어렵습니다.${main ? "" : " 통제변수이므로 주요 독립변수의 결과에는 큰 영향이 없습니다."}`,
    weighted: when => `시군구별 비중은 ${when} 주민등록인구에 비례합니다.`,
    firstWhen: when => `집단은 ${when} 기준으로 나눴습니다.`,
    indexed: "각 지역의 첫 값을 100으로 놓은 지수입니다.",

    errors: {
      type: () => "지원하지 않는 분석 종류입니다.", measure: o => `‘${o.id || ""}’ 지표는 이 웹사이트에 없습니다.`, period: o => `‘${o.label}’에는 ${o.when} 시점의 자료가 없습니다. 선택 가능한 시점: ${o.keys.join(", ")}`,
      from: o => o.keys.length ? `‘${o.label}’의 ${o.from} 시점과는 비교할 수 없습니다. 선택 가능한 시점: ${o.keys.join(", ")}` : `‘${o.label}’에는 비교할 수 있는 이전 시점이 없습니다.`, log: o => `‘${o.label}’에는 로그를 적용할 수 없습니다.`,
      among: o => `‘${o.a}’에 해당하는 시군구 집단이 없습니다.`, few: o => `모든 자료가 있는 시군구가 ${o.n}곳뿐입니다. 이 분석에는 ${o.least}곳 이상이 필요합니다.`, flat: o => `${은(o.label)} 선택한 시군구에서 모두 같은 값입니다.`,
      same: () => "같은 변수를 두 번 선택했습니다.", controls: () => "통제변수는 6개까지 선택할 수 있습니다.", province: () => "같은 시도 안에서 비교하려면 시군구가 2곳 이상인 시도가 2개 이상 필요합니다.",
      collinear: o => `${은(o.label)} 다른 변수들과 정보가 완전히 겹칩니다. 변수 하나를 제외해야 합니다.`, by: () => "집단을 나누는 기준을 선택해야 합니다.", onegroup: () => "선택한 시군구가 모두 한 집단에 속합니다.",
      election: () => "지원하지 않는 선거 종류입니다.", places: () => "지역은 5곳까지 선택할 수 있습니다.", place: o => `‘${o.u}’에 해당하는 지역이 없습니다.`, span: o => `‘${o.label}’의 자료가 이 기간에 2개 미만입니다.`, index: o => `‘${o.label}’에는 첫 값을 100으로 놓는 지수를 적용하지 않습니다.`,
      noseries: o => `${o.name}에는 ‘${o.label}’ 자료가 없습니다.`
    },

    r: { source: "시군구로 보는 한국, 버전 1 (https://jwklee.github.io/south-korea-by-district/ko/)", files: "내려받은 자료의 values_v01.csv와 units_v01.csv를 작업 폴더에 둡니다.", once: "처음 한 번만 실행",
      districts: "시군구마다 한 행", num: "웹사이트에 표시되는 값: 비율은 100을 곱하고 반올림", log: ", 자연로그", hc3: "이분산에 강건한 표준오차", second: "다시 확인",
      several: "시군구가 1곳뿐인 시도 제외", both: "두 집단의 시군구가 모두 있는 시도", cook: "영향이 큰 시군구(쿡의 거리)", estimate: "회귀분석 1회: 식, 시군구, 가중치 열", kind: "이름의 마지막 글자: 구, 시, 군",
      quarter: "1: 하위 25%, 4: 상위 25%", first: "비율이 가장 높은 집단", share: "전체 차이 중 집단 간 차이의 비율", index: "각 지역의 첫 값 = 100" },

    /* ---------- the parts of an answer ---------- */
    ui: {
      when: "시점", index: "각 지역의 첫 값 = 100",
      chart: "그래프", map: "지도", table: "표", adjusted: "관계", effects: "변수별 결과", second: "다시 확인: 다른 방법으로 계산해도 같은가?", secondMore: "계산 결과 모두 보기", cautions: "해석할 때 유의할 점", how: "계산 방법", copy: "R 코드 복사", copied: "복사됨", csv: "자료 다운로드(CSV)", link: "링크 복사", close: "삭제", find: "시군구 찾기", working: "계산 중",
      heads: { row: "계산 방법", value: "상관계수", result: "결과", range: "95% 신뢰구간", n: "시군구 수", variable: "변수", b: "계수", se: "표준오차", p: "p값", beta: "표준화 계수", group: "집단", mean: "평균", median: "중앙값", low: "최솟값", high: "최댓값", rank: "순위", district: "시군구", fit: "예측값", res: "차이" },
      constant: "상수", log: "(로그)", fe: n => `시도 효과: 시도 ${n}개`, model: (n, r2, adj) => `시군구 ${n}곳 · 결정계수 ${r2} · 수정 결정계수 ${adj}`, others: "그 외 시군구", all229: "전체 시군구", lineAll: "전체 시군구", lineWithout: r => r + " 제외", adjustedAxis: ", 조정값", logAxis: "(로그 눈금)",
      adjustedNote: "두 축의 값은 다른 변수로 설명되는 부분을 뺀 조정값입니다. 선의 기울기가 위의 결과입니다.", effectsNote: "점은 해당 변수가 1 표준편차 높을 때 종속변수가 몇 표준편차 다른지를 나타냅니다. 선은 95% 신뢰구간입니다.",
      residual: y => `실제 ${이(y.text)} 이 분석의 예측값보다 높은지 낮은지를 나타냅니다.`, classes: ["훨씬 낮음", "낮음", "예측과 비슷", "높음", "훨씬 높음"], noData: "자료 없음", expected: "예측값", stripNote: "점 하나가 시군구 한 곳입니다. 진한 선은 평균, 회색 띠는 집단의 가운데 50% 범위입니다.", highest: "상위", lowest: "하위",
      range: (a, b) => a + " ~ " + b, count: n => n + "곳",
      perStep: (x, e) => x.log ? "주요 독립변수가 2배일 때의 차이" : `주요 독립변수가 ${e.stepSize} 높을 때의 차이`, pair: (a, b) => `${b} - ${a}`,
      method: {
        relation: ["피어슨 상관계수와 최소제곱법으로 구한 직선입니다.", "같은 시도 안에서 비교: 각 값에서 시도 평균을 뺐습니다.", "영향이 큰 시군구: 쿡의 거리가 4/시군구 수보다 큰 곳입니다."],
        regression: ["최소제곱법 선형 회귀분석입니다. 표준오차는 이분산에 강건한 HC3 방식입니다.", "시도 효과: 시도마다 상수를 하나씩 둡니다. 시군구가 1곳뿐인 시도는 제외됩니다.", "영향이 큰 시군구: 쿡의 거리가 4/시군구 수보다 큰 곳입니다."],
        groups: ["집단별 시군구의 평균과 중앙값입니다.", "4개 집단: 지표 값의 25%, 50%, 75% 지점에서 나눴습니다."], ranking: ["값이 같은 시군구는 순위가 같습니다."], trend: ["웹사이트에 표시되는 값입니다. 선거는 같은 종류의 선거끼리 비교합니다."]
      },
      logNote: "인구, 종사자, 출생아 수는 일부 시군구의 값이 매우 커서 로그로 변환했습니다.", period: v => `${v.label}: ${v.period}`, codeNote: "이 R 코드를 실행하면 같은 결과가 나옵니다. 내려받은 자료 중 values_v01.csv와 units_v01.csv가 필요합니다."
    }
  };
})();
