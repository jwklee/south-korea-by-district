/* The words and sentences of the analyses in the AI mode, in English. words_ko.js has the same entries in Korean, so a change here needs the same change there. */
(function () {
  "use strict";
  const low = s => s[0].toLowerCase() + s.slice(1), and = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
  const up = s => s[0].toUpperCase() + s.slice(1), districts = n => n === 1 ? "1 district" : n + " districts";
  /* a measure inside a sentence: "the share of residents aged 65 or older", "the employment rate" */
  const OWN = { turnout: "turnout", emp_gap: "the gap between the employment rates of men and women", apt_index: "the index of apartment prices", mig_net: "the number of net moves" };
  const label = (m, form) => {
    const l = App.M[m].label, s = OWN[m] || (/^Votes for /.test(l) ? "the vote share of " + l.slice(10)
      : /rate\b/i.test(l) || /^(Average|Fiscal)/.test(l) ? "the " + low(l) : App.M[m].suffix === "%" ? "the share of " + low(l) : "the number of " + low(l));
    return form === "pct" ? "the percent change in " + s : form === "diff" ? "the change in " + s : s;
  };
  const inPercent = " (percent)", inNumber = " (number)";
  const way = (v, e) => (e < 0 ? "lower" : "higher");
  const L = v => v.label + (v.form === "level" ? "" : ", change");
  const when = (x, e) => `where ${x.text} is ${x.log ? "twice as large" : e.stepSize + " higher"}`;
  const strength = r => { const a = Math.abs(r); return a < .3 ? "weak" : a < .5 ? "moderate" : "strong"; };
  const regions = { capital: "Seoul area (수도권)", gangwon: "Gangwon (강원)", chungcheong: "Chungcheong (충청)", honam: "Honam (호남)", daegu: "Daegu and Gyeongbuk (대구·경북)", busan: "Busan, Ulsan and Gyeongnam (부산·울산·경남)", jeju: "Jeju (제주)" };
  const PHRASE = { within: () => "within provinces", odd: r => "without the " + r.out + " unusual districts", weight: () => "when districts with more residents count more", unweighted: () => "when every district counts the same",
    region: r => "without " + (r.region === "capital" ? "the " : "") + regions[r.region], bare: () => "without the control variables", without: () => "without province effects", median: () => "with medians in place of averages" };

  const W = window.AIWORDS = {
    inPercent, inNumber,
    label, regions, kinds: { gu: "districts (구)", si: "cities (시)", gun: "counties (군)" },
    without: r => "without " + r,
    title: {
      relation: (x, y) => `${L(x)} and ${low(L(y))}`, regression: (x, y) => `${L(x)} and ${low(L(y))}: regression`,
      groups: (y, by) => `${L(y)}, by ${by}`, trend: (l, elections) => l + (elections ? ", " + elections : "") + ", over time"
    },
    sub: (parts, n, of, among) => [...parts, (of == null ? "" : n === of ? districts(n) : `${n} of ${of} districts`) + (among ? ` (only ${among})` : "")].filter(Boolean).join(" · "),
    by: { kind: "kind of district", region: "region", province: "province", first_vote: "party group with the most votes", first_occ: "most common occupation group" },
    byQuarter: x => `${low(x.label)}${x.form === "level" ? "" : ", change"} (four groups)`,
    quarter: (k, x, lo, hi) => ["Lowest quarter", "Second quarter", "Third quarter", "Highest quarter"][k - 1] + ` (${lo} to ${hi})`,

    say: {
      relation: (x, y, r, shown) => Math.abs(r) < .1 ? `${up(x.text)} and ${y.text} hardly go together (correlation ${shown}).`
        : `Where ${x.text} is higher, ${y.text} tends to be ${way(y, r)}. The relation is ${strength(r)} (correlation ${shown}).`,
      effect: (x, y, e) => `On average, ${when(x, e)}, ${y.text} is ${e.size} ${way(y, e.value)}.`,
      regression: (x, y, e, clear, controls, o) => {
        const c = controls.length ? "Among districts with similar numbers for " + and(controls.map(v => low(v.label))) + (o.province ? ", and within the same province, " : ", ") : o.province ? "Within the same province, " : "";
        return up(`${c}${when(x, e)}, ${y.text} is ${e.size} ${way(y, e.value)} on average (95% range: ${e.range[0]} to ${e.range[1]}${e.unit === "%" ? "%" : e.unit ? " " + e.unit : ""}).`);
      },
      unclear: "This range includes 0, so these numbers do not show a clear relation.",
      fit: p => `All variables of this regression together account for ${p}% of the differences between the districts.`,
      groups: (y, x, hi, lo, a, b, small) => x ? `In the quarter of the districts where ${x.text} is highest, ${y.text} is ${a} on average. In the quarter where it is lowest, the average is ${b}.`
        : `The average of ${y.text} is highest in the group “${hi}” (${a}) and lowest in the group “${lo}” (${b}).${small ? " This sentence leaves out groups with fewer than 5 districts." : ""}`,
      between: p => `The differences between the groups account for ${p}% of all differences between the districts.`,
      /* a change in points or in the number: who rose and who fell most; a and b are the highest and the lowest */
      ranking: (y, a, av, b, bv) => { if (y.form !== "diff") return `${up(y.text)} is highest in ${a} (${av}) and lowest in ${b} (${bv}).`; const s = up(label(y.id, "level")), fell = v => v[0] === "\u2212";
        return fell(av) ? `${s} fell in all of these districts: most in ${b} (${bv}), least in ${a} (${av}).` : fell(bv) ? `${s} rose most in ${a} (+${av}) and fell most in ${b} (${bv}).` : `${s} rose most in ${a} (+${av}) and least in ${b} (+${bv}).`; },
      middle: v => `The middle district has ${v}.`,
      rose: (a, b) => `The number rose in ${districts(a)} and fell in ${districts(b)}.`,
      trend: (name, a, av, b, bv, c) => `${name}: from ${av} (${a}) to ${bv} (${b}), ${c}.`
    },

    /* ---------- the second look ---------- */
    row: (r, a) => ({ all: a.type === "relation" ? "All districts" : a.type === "groups" ? "Difference between the two averages" : "The regression above",
      within: a.type === "relation" ? "Within provinces" : a.type === "groups" ? "Within provinces" : "With province effects", without: "Without province effects", bare: "Without the control variables",
      odd: `Without ${districts(r.out)} that pull the line most`, weight: "Districts with more residents count more", unweighted: "Every district counts the same", region: "Without " + regions[r.region], median: "With medians in place of averages" })[r.key],
    rowNote: r => r.names ? r.names.join(", ") + (r.out > r.names.length ? ` and ${r.out - r.names.length} more` : "") : r.key === "within" ? "Compares districts of the same province only." : r.key === "region" ? "Of the seven regions, leaving out this one changes the result most." : "",
    verdict: (code, rows, row, f, isR) => {
      const v = rows.filter(r => r.v != null && r.key !== "bare").map(r => r.v), what = isR ? "the correlation is" : "the result is";
      return code === "unclear" ? "None of these calculations shows a clear relation." : code === "same" ? `The result stays about the same in every calculation (between ${f(Math.min(...v))} and ${f(Math.max(...v))}).`
        : (code === "sign" ? "The direction of the result changes: " : code === "gone" ? "The result is not clear in every calculation: " : "The size of the result depends on the calculation: ") + `${PHRASE[row.key](row)}, ${what} ${f(row.v)}${code === "gone" ? ", and its range includes 0" : ""}. In the main analysis, it is ${f(rows[0].v)}.`;
    },

    /* ---------- cautions ---------- */
    places: "These numbers describe places, not people, and they do not show what causes what.",
    each: "Each district counts once, whatever its number of residents.",
    overlap: (x, y, same) => same ? `Both are the same measure at two points in time (${low(x.label)}), so a close relation is no surprise.` : `“${x.label}” and “${y.label}” overlap or are parts of the same whole. Part of the relation follows from that alone.`,
    years: (x, a, b, later) => `“${x.label}” is from ${a.replace(/^the /, "the ")}, but the result we look at is from ${b}.${later ? " It was measured after the result." : ""}`,
    cuts: (v, t) => `${v.label}: ${t}`,
    aptIndex: "The apartment index shows how much prices changed since early 2006. It does not show where apartments are expensive.",
    imprecise: (v, n) => `${v.label}: in ${districts(n)}, the estimate is imprecise.`, partial: (v, n) => `${v.label}: in ${districts(n)}, the number covers only part of the district.`,
    impreciseLines: l => `Some numbers of ${and(l)} are imprecise estimates.`,
    missing: (n, of, l) => `The analysis uses ${n} of ${districts(of)}. The others have no number for at least one of the variables${l ? ": " + l.join(", ") : ""}.`,
    alone: l => `${and(l)} ${l.length > 1 ? "are" : "is"} left out, because no other district of the same province is in the comparison.`,
    few: n => `${districts(n)} are few. A single district can change the result.`,
    shape: (rho, r) => `The ranks of the districts give a correlation of ${rho}, not ${r}. The relation is not a straight line, or a few districts have extreme numbers.`,
    strong: (l, main) => `${up(and(l.map(v => low(v.label))))} ${l.length > 1 ? "go" : "goes"} together with the other variables so closely that this regression can hardly tell their roles apart.${main ? "" : " They are only control variables, so this matters little for the main variable."}`,
    weighted: when => `Districts count in proportion to their registered residents in ${when}.`,
    firstWhen: when => `The groups come from ${when}.`,
    indexed: "The first number of each place is set to 100.",

    errors: {
      type: () => "This kind of analysis does not exist.", measure: o => `The website has no measure “${o.id || ""}”.`, period: o => `“${o.label}” has no number for ${o.when}. It has: ${o.keys.join(", ")}.`,
      from: o => o.keys.length ? `“${o.label}” cannot be compared with ${o.from}. Possible earlier periods: ${o.keys.join(", ")}.` : `“${o.label}” has no earlier period to compare with.`, log: o => `“${o.label}” cannot be used as a logarithm.`,
      among: o => `There is no group of districts “${o.a}”.`, few: o => `Only ${districts(o.n)} have all the numbers. This analysis needs at least ${o.least}.`, flat: o => `${up(o.label)} is the same in all of these districts.`,
      same: () => "The same variable is used twice.", controls: () => "Please choose at most 6 control variables.", province: () => "To compare within provinces, at least two provinces need two or more districts.",
      collinear: o => `The other variables already contain all the information in ${o.label}. Please leave one of them out.`, by: () => "Please choose how to group the districts.", onegroup: () => "All of these districts are in one group.",
      election: () => "This kind of election does not exist.", places: () => "Please choose at most five places.", place: o => `There is no place “${o.u}”.`, span: o => `“${o.label}” has fewer than two numbers in these years.`, index: o => `“${o.label}” can only be shown as it is, not with its first number as 100.`,
      noseries: o => `“${o.label}” has no numbers for ${o.name}.`
    },

    /* ---------- the comments in the R code ---------- */
    r: { source: "South Korea by District, version 1 (https://jwklee.github.io/south-korea-by-district/)", files: "Put values_v01.csv and units_v01.csv from the download in your working directory.", once: "only once",
      districts: "one row per district", num: "the values as the website shows them: shares times 100, rounded", log: ", natural logarithm", hc3: "standard errors that allow for unequal spread", second: "the second look",
      several: "leave out provinces with one district", both: "provinces with districts of both groups", cook: "districts that pull the line most (Cook's distance)", estimate: "one regression: formula, districts, and the column with the weights", kind: "구, 시 or 군: the last letter of the name",
      quarter: "1: lowest quarter, 4: highest quarter", first: "the group with the largest share", share: "share of all differences that lies between the groups", index: "the first number of each place = 100" },

    /* ---------- the parts of an answer ---------- */
    ui: {
      when: "Year", index: "First number of each place = 100",
      chart: "Chart", map: "Map", table: "Table", adjusted: "Relation", effects: "All variables", second: "Second look: does the result stay?", secondMore: "All calculations", cautions: "Keep in mind", how: "How this was calculated", copy: "Copy the R code", copied: "Copied", csv: "Download the numbers (CSV)", link: "Copy a link", close: "Remove", find: "Find a district", working: "Calculating",
      heads: { row: "Calculation", value: "Correlation", result: "Result", range: "95% range", n: "Districts", variable: "Variable", b: "Coefficient", se: "Standard error", p: "p-value", beta: "Standardized", group: "Group", mean: "Average", median: "Middle", low: "Lowest", high: "Highest", rank: "Rank", district: "District", fit: "Expected", res: "Difference" },
      constant: "Constant", log: " (log)", fe: n => `Province effects: ${n} provinces`, model: (n, r2, adj) => `${n} districts · R² ${r2} · adjusted R² ${adj}`, others: "Other districts", all229: "All districts", lineAll: "All districts", lineWithout: r => "Without " + r, adjustedAxis: ", adjusted", logAxis: " (log scale)",
      adjustedNote: "Both axes show the numbers after taking out what the other variables explain. The slope of the line is the result above.", effectsNote: "Each dot shows by how many standard deviations the result differs when the variable is one standard deviation higher. The line is the 95% range.",
      residual: y => `Is ${y.text} higher or lower than this analysis expects?`, classes: ["much lower", "lower", "as expected", "higher", "much higher"], noData: "No number", expected: "expected", stripNote: "Each dot is one district. The dark line is the average. The gray band holds the middle half of the group.", highest: "Highest", lowest: "Lowest",
      range: (a, b) => a + " to " + b, count: n => n + (n === 1 ? " district" : " districts"),
      perStep: (x, e) => x.log ? "Difference where the main variable is twice as large" : `Difference where the main variable is ${e.stepSize} higher`, pair: (a, b) => `${b} minus ${a}`,
      method: {
        relation: ["Pearson's correlation and a straight line by least squares.", "Within provinces: each number minus the average of its province.", "Districts that pull the line most: Cook's distance above 4 / number of districts."],
        regression: ["Linear regression by least squares. Standard errors: HC3, which allow for unequal spread.", "Province effects: one constant for each province. Provinces with a single district drop out.", "Districts that pull the line most: Cook's distance above 4 / number of districts."],
        groups: ["Averages and medians of the districts in each group.", "Four groups: cut at the quarter, half and three-quarter points of the measure."], ranking: ["Districts with equal numbers share a rank."], trend: ["The numbers as the website shows them. For elections, we compare elections of the same kind."]
      },
      logNote: "Numbers of residents, jobs and births enter as logarithms, because a few districts are very large.", period: (v) => `${v.label}: ${v.period}`, codeNote: "This R code gives the same numbers. It needs two files from the download: values_v01.csv and units_v01.csv."
    }
  };
})();
