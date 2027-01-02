/* The words and sentences that the program writes on the English pages. text_ko.js has the same entries in Korean,
   so a change here needs the same change there. The text of "About" and of the buttons is in index.html and parties.html,
   and the texts about the measures come from build/measures.csv. */
(function () {
  "use strict";
  const ordinal = n => {
    const r = n % 100, s = r > 10 && r < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
    return n + s;
  };
  const WHICH = { na_pr: "National Assembly", pres: "presidential", local_pr: "local" };

  window.TEXT = {
    lang: "en",
    brackets: true,                                             /* the English name follows the Korean one in brackets: 거제시 (Geoje-si) */

    /* ---------- numbers, places and periods ---------- */
    noNumber: "no number",
    gap: " ",                                                   /* between a number and its unit: 44.3 million won */
    points: "points",
    place: p => p.ko + " (" + p.en + ")",
    withProvince: (name, province) => name + ", " + province,
    nation: "Whole country", nationIn: "the whole country",
    median: "Middle district", medianKorean: "",
    province: "province", provinceOf: n => "province of " + n + " districts", both: "province and district",
    types: { na_pr: "National Assembly", pres: "President", local_pr: "Local" },
    year: y => String(y),
    election: (type, year) => type + " " + year,
    when: (type, year) => "the " + WHICH[type] + " election of " + year,
    elections: type => WHICH[type] + " elections",
    at: when => "in " + when,
    since: (change, when) => change + " since " + when,
    span: (a, b) => "from " + a + " to " + b,
    fromTo: (a, b) => "from " + a + " to " + b,
    rowName: l => l.replace(/^\D+ (?=\d{4}$)/, m => m === "April " || m === "October " ? m : ""),      /* the tabs name the kind of election */
    big: (v, step, max) => max >= 1e6 ? App.num(v / 1e6, App.places(step / 1e6)) + (v ? "M" : "")
      : max >= 1e4 ? App.num(v / 1e3, App.places(step / 1e3)) + (v ? "K" : "") : null,                     /* large numbers on the axis of a chart */
    rank: (r, n, count) => (r === 1 ? "highest" : ordinal(r) + " highest") + " of " + n + " districts",
    flags: { 1: "imprecise estimate", 2: "covers only part of the district", 3: "includes votes that we divided between districts", 4: "covers several former districts" },

    /* ---------- the group that came first ---------- */
    firstVote: "Party group with the most votes", firstOcc: "Most common occupation group",
    group: label => label.replace(/^Votes for ./, c => c.slice(-1).toUpperCase()),                     /* "Conservative parties", "Service workers" */
    inside: s => s[0].toLowerCase() + s.slice(1),                                                      /* the same inside a sentence */
    shortGroup: tile => tile.replace(/ workers$/, "").replace("Office and professional", "Office"),
    ahead: (n, bare) => n == null ? (bare ? "under 0.1" : "less than 0.1 points") : n + (bare ? "" : " points"),
    then: (group, v) => "then " + group + " " + v,
    firstSay: (v, when, ahead, next) => `${v} in ${when}, ${ahead} more than ${next}`,
    firstHead: "Districts where each group came first",
    firstDesc: vote => vote ? "The party group that got the most votes. We sorted the parties into five groups ourselves." : "The largest of the six occupation groups among the employed residents, counted where they live.",
    firstNote: vote => `The small number is the lead over the next group, in points. Click ${vote ? "an election" : "a year"} to see it on the map.`,
    firstLegend: vote => "The number after each group is the number of districts where it came first." + (vote ? " The color is darker where the group was at least 10 points ahead of the next one, and darkest where it was at least 30 points ahead." : ""),

    /* ---------- the map, the list and the search ---------- */
    mapTitle: (label, when) => label + ", " + when.replace(/^the /, ""),
    changeTitle: (label, elections, span) => `${label}${elections ? " in " + elections : ""}, change ${span}`,
    mapSub: o => [o.change ? `The number rose in ${o.up} districts and fell in ${o.down}.` : "",
      o.none ? `We have ${o.change ? "both numbers" : "a number"} for ${o.n} of the 229 districts.` : "",
      o.bad ? `In ${o.bad} of them, ${o.change ? "an" : "the"} estimate is imprecise.` : ""].filter(Boolean).join(" "),
    ways: ["fell", "about the same", "rose"],
    oneElection: "One election", oneYear: "One year",
    heads: { rank: "Rank", district: "District", province: "Province", first: "First group", votes: "Its votes", share: "Its share", ahead: "Points ahead", changePoints: "Change in points", change: "Change" },
    imprecise: " (imprecise)", impreciseAfter: ", imprecise",
    notFound: "No place with this name",

    /* ---------- the panel ---------- */
    hint: "Click a district on the map, or search for one, to see its numbers.",
    whereIs: "Where this place is",
    compare: "Compare with another place", compareWith: "Compare with", comparedWith: "Compared with", comparePlaces: "Places to compare",
    comparePlaceholder: "Search: 울산 동구 or Ulsan", cancel: "Cancel", change: "Change", remove: "Remove",
    asChart: "Show as chart", asTable: "Show as table",
    tabs: { sum: ["Summary"], votes: ["Elections"], work: ["Work", " and pay"], people: ["People", " and homes"], all: ["All", " measures"] },      /* a phone shows only the first part */
    firstTile: when => "Most votes, " + when,
    kindOfElection: "Kind of election", censusYear: "Census year", years: "Year", themes: "Themes",
    download: "Download these numbers (CSV)",
    source: x => `Source: ${x}. `,
    partyLink: "See which parties are in each group",
    /* the titles of the cards: what stands before and after the name of the place */
    votesIn: ["Votes in ", " by party group"], ageIn: ["Age and sex of residents in ", ""], occIn: ["Occupations of residents in ", ""], 
    listFor: { votes: ["Measures of the elections in ", ""], work: ["Measures of work and pay in ", ""], people: ["Measures of people and homes in ", ""], all: ["All measures for ", ""] },
    hollow: "Hollow dots (marked * in the table) are imprecise estimates: the relative standard error is 25% or more.",
    divided: "The commission counted some votes only for a constituency that covers parts of two or more districts. We divided these votes in proportion to the votes counted in each district's own neighborhoods (marked * in the table).",
    partialProvince: "Before July 2012, the numbers do not match the area that this province has today, because the government moved land between 공주시 (Gongju-si), 청주시 (Cheongju-si) and 세종 (Sejong).",
    partialDistrict: "Before July 2012, the numbers cover only part of this district, because the government moved land between 공주시 (Gongju-si), 청주시 (Cheongju-si) and 세종 (Sejong) when it created 세종 (Sejong).",
    lack: { sigungu: "We have no number for this district.", province: "This measure has no number for provinces.", nation: "This measure has no number for the whole country." },
    inPoints: "We give the change of a percentage in points. A change from 20% to 25%, for example, is 5 points.",
    middle: cities => "We have no number for the whole country, so we show the middle district: half of the districts have a higher value and half a lower one." + (cities ? " Before 2021, it is the middle one of the cities and counties in the nine provinces (도) only." : ""),
    middleApt: "The dashed line is the middle one of the 95 districts.",
    mapStill: (label, counts) => `The map still shows “${label}”, because ${counts ? "counts mostly show which districts are big" : "this index does not say which district is more expensive"}.`,
    counted: where => /^where/.test(where) ? "Counted " + where + "." : null,
    chartLabel: (label, a, b, place, second) => `${label}, ${a} to ${b}, ${place}${second ? " and " + second : ""}. Use the arrow keys to move through the years, or show the table.`,
    votesTitle: "Votes by party group",
    votesText: { na_pr: "Percent of the valid votes. National Assembly: the votes for party lists. We sorted the parties into the five groups ourselves.",
      pres: "Percent of the valid votes. President: the votes for candidates, by the party group of the candidate. We sorted the parties into the five groups ourselves.",
      local_pr: "Percent of the valid votes. Local elections: the votes for party lists for the provincial council. We sorted the parties into the five groups ourselves." },
    votesLabel: (place, type) => `Votes by party group in ${place}, ${type} elections. Use the arrow keys to move through the elections, or show the table.`,
    /* who came first and second */
    winTitle: "Who came first and second", winIn: ["Who came first and second in ", ""],
    party: (ko, en) => en + " (" + ko + ")", person: w => w[0] + " (" + w[1] + ")",
    ballot: "Vote", first: "First", second: "Second",
    /* the races between candidates: the constituencies of the National Assembly, and mayors and county heads */
    race: {
      na_pr: { name: (ko, en) => ko + " (" + en + ")", head: n => (n === 1 ? "Constituency" : "Constituencies") + " (지역구)", one: "Constituency", won: n => `Constituencies won by each party, of ${n}`, short: "Constituencies won",
        unit: "constituencies", list: "Party lists (비례대표)",
        text: "A constituency can be a whole district, a part of one, or several districts together. Large districts have several constituencies, which we mark with the letters A to E (갑, 을, 병, 정 and 무 in Korean). We write the names of these candidates only in Korean, because we do not know how each of them writes it in English.",
        count: "We count a constituency in the province to which it belonged on election day." },
      local_pr: { name: (ko, en) => ko + { 시: "장", 구: "청장", 군: "수" }[ko.slice(-1)] + " (" + (ko.slice(-1) === "군" ? "Head of " : "Mayor of ") + en + ")", head: () => "Mayor or county head (시장·군수·구청장)", one: "Mayor or county head", won: (n, who = "Mayors and county heads") => `${who} elected by party, of ${n}`, short: "Mayors and county heads",
        unit: "mayors and county heads", winners: "Winners", heads: l => l.length ? l.map(k => ({ 시: "Mayors of cities (시장)", 군: "County heads (군수)", 구: "Mayors of districts (구청장)" }[k])).join(", ") : "Mayors and county heads", about: "These are the winners on the day of the local elections. By-elections are not included, so somebody else may hold the office today.", list: "Party lists for the provincial council (광역의회 비례대표)",
        text: "We write the names of these candidates only in Korean, because we do not know how each of them writes it in English.",
        count: "We count a mayor or county head in the province to which the place belonged on election day.",
        several: "The districts on this site have the borders of 3 June 2026. In this election, the borders here were different, so an office covers only a part of this district or also covers another one.",
        none: sejong => sejong ? "세종 (Sejong) elects its mayor together with the governors of the provinces, and those elections are not on this site." : "제주시 (Jeju-si) and 서귀포시 (Seogwipo-si) do not elect a mayor. The governor of 제주 (Jeju) appoints them." }
    },
    listShort: "Party lists", candidates: "Candidates", seats: n => String(n),
    alsoCovers: l => "Also covers " + (l.length > 1 ? l.slice(0, -1).join(", ") + " and " : "") + l[l.length - 1],
    uncontested: "won without a vote",
    winText: { na_pr: "Each voter has two votes: one for a candidate in the constituency, and one for a party list. The candidate with the most votes in a constituency becomes its member of the National Assembly. The numbers are percent of the valid votes in the constituency, and for party lists, in the place itself. By-elections are not included.",
      pres: "The two candidates for president with the most votes in this place, in percent of the valid votes.",
      local_pr: "Voters elect the head of their city, county or district, and they vote for a party list for the provincial council. For both votes, you see the first two in percent of the valid votes. The candidate with the most votes becomes the mayor or county head. The elections of governors and of the mayors of the metropolitan cities, council members in constituencies, and by-elections are not included." },
    winColors: { na_pr: "The colors are those of the five party groups. Independent candidates have the color of the other parties.",
      pres: "The colors are those of the five party groups.", local_pr: "The colors are those of the five party groups. Independent candidates have the color of the other parties." },
    votesOnMap: "Show on the map which group came first in each district",
    occOnMap: "Show on the map which group is the most common in each district",
    ageText: (table, later) => "Percent of all registered residents. Foreign residents register separately and are not included. "
      + (table ? "The last two rows are numbers of men per 100 women, so a number above 100 means more men than women."
        : `Click an age group to see its trend and ${later ? "to see on the map where its share grew and where it shrank" : "to put it on the map"}. The last two rows are numbers of men per 100 women, so a number above 100 means more men than women.`),
    occText: (table, rest, later) => "Percent of the employed residents, counted where they live. We leave out a group of others" + (table ? ", who are probably mostly soldiers."
      : ` (${rest}% here), who are probably mostly soldiers. Click a group to see its trend and ${later ? "to see on the map where it grew and where it shrank" : "to put it on the map"}.`),
    upIn: n => "up in " + n + " of 229 districts",
    browseHint: (nation, second) => "The latest number of each measure" + (nation ? "" : " and, for comparison, that of " + (second || "the whole country or of the middle district")) + ". Click a measure to see how it changed.",

    /* ---------- the AI mode of the question box (ai.js) ---------- */
    ai: {
      open: "AI analysis", on: "AI is on", login: "Log in", logout: "Log out", close: "Close", key: "Access key", title: "AI analysis",
      about: "With an access key, you can ask questions in your own words in the box “Ask a question”. At the moment, only people who got a key from us can use this mode. The AI chooses an analysis, the website calculates it with its own numbers, and the AI explains the result. It does not search other sources. The AI is Claude Sonnet 5.6 from Anthropic.",
      privacy: "In this mode, your question goes to our server and to Anthropic, the company that runs the AI. Please do not type personal information.",
      ask: "Ask the AI", placeholder: "Type any question about the districts", hint: "The AI uses only the numbers on this site. Your question is sent to an AI service, and the answer can be wrong, so please check it. You can ask in English or in Korean.",
      left: (n, of, until) => `You can ask ${n} more ${n === 1 ? "question" : "questions"} today, of ${of} a day.${until ? ` The key works until ${until}.` : ""}`,
      thinking: "The AI is working on your question.", note: model => `The AI${model ? ` (${model})` : ""} wrote this text. The website calculated the analyses below.`, noteText: model => `The AI${model ? ` (${model})` : ""} wrote this text.`,
      errors: { key: "This key does not work. Please check it and try again.", ended: "This key has ended.", limit: "You have used all questions for today. You can ask again tomorrow.", none: "The AI is not connected yet.", server: "The server does not answer. Please try again later.",
        ai: "The AI could not answer. Please try again.", setup: "The connection to the AI does not work: the API key or the account of the server needs a check.", busy: "The AI cannot be reached at the moment. Please try again in a minute.", refused: "The AI did not answer this question. Please ask it in another way.", full: "The AI mode has used its budget for this month.", rounds: "This question needs too many steps. Please ask for less at once.", long: "The question is too long.", request: "The question could not be sent. Please try again.", stopped: "The answer took too long. Please try again." }
    },

    /* ---------- the question box (ask.js): what it understands is in ask_words.js ---------- */
    ask: {
      title: "Ask a question", go: "Ask", clear: "Clear", placeholder: "Type a question about a place, an election or a topic", more: "Try one of these:",
      hint: "The answers come only from the numbers on this site. Your question stays in your browser: the site does not send it anywhere. You can ask in English or in Korean.",
      examples: ["Which districts lost the most residents since 2010?", "Who won in 춘천 in the 2022 presidential election?", "Compare the share of older residents in 부산 and 인천", "What stands out in 관악구?"],
      copy: "Copy link", copied: "Link copied", linkLabel: "Link to this answer", enlarge: "Enlarge", narrow: "Back to the map",
      showing: "Showing",
      place: (label, place) => label + ", " + place,
      within: names => "Only " + names,
      top: (dir, n, place, v) => `${dir > 0 ? "Highest" : "Lowest"} of ${n} districts: ${place}, ${v}.`,
      topProvince: (dir, n, place, v) => `${dir > 0 ? "Highest" : "Lowest"} of ${n} provinces: ${place}, ${v}.`,
      most: (dir, place, d) => `${dir > 0 ? "Largest rise" : "Largest fall"}: ${place}, ${d}.`,
      both: (d, percent) => `${d} (${percent})`,
      moved: (up, down, n, province) => `The number rose in ${up} and fell in ${down} of ${n} ${province ? "provinces" : "districts"}.`,
      nobody: dir => `The number ${dir > 0 ? "rose" : "fell"} in no place.`,
      rankOf: (r, n) => `rank ${r} of ${n}`,
      changed: (a, x, b, y) => `${x} in ${a}, ${y} in ${b}`,
      byPercent: "in percent",
      gain: (dir, n, place, v, province) => `${dir > 0 ? "Largest net gain" : "Largest net loss"} of ${n} ${province ? "provinces" : "districts"}: ${place}, ${v}.`,
      average: (label, a, b) => `${label}, average from ${a} to ${b}`,
      total: (label, a, b) => `${label}, total from ${a} to ${b}`,
      than: (a, b, d) => `${a.replace(/^Whole/, "The whole")} has the higher number. The difference is ${d}.`,
      same: "The two numbers are the same.",
      highLow: (a, x, b, y) => `Highest: ${a}, ${x}. Lowest: ${b}, ${y}.`,
      peak: (a, x, b, y) => `Highest in ${a}: ${x}. Lowest in ${b}: ${y}.`,
      count: (k, n, province) => `${k} of ${n} ${province ? "provinces" : "districts"}`,
      condition: (op, v) => ({ ">": "more than ", ">=": "at least ", "<": "less than ", "<=": "at most " })[op] + v,
      wentUp: "the number rose", wentDown: "the number fell",
      groupFirst: (group, k, n) => `${group} came first in ${k} of ${n} districts.`,
      partyFirst: (party, k, n, list) => `${party} came first in ${k} of ${n} districts${list ? " in the vote for party lists" : ""}.`,
      seatsWon: (party, k, n) => `It won ${k} of the ${n} constituencies.`,
      mayorsWon: (party, k, n) => `${party ? party + ": " : ""}${k} of ${n} offices.`,
      mayorsToo: (k, n) => `Its candidates won ${k} of the ${n} elections for mayor or county head.`,
      noGovernor: "The elections of governors and of the mayors of metropolitan cities, such as 서울 (Seoul), are not on this site. These are the mayors and county heads of the districts.",
      mapLists: "The map shows the votes for the party lists on the same day.",
      partyShare: place => "of the valid votes in " + place,
      partyRank: k => k === 1 ? "first" : "second",
      partyLacks: "For a single party in one place, the site has a number only when the party came first or second there. This is its party group instead:",
      noRanking: name => `The site has no ranking of districts for ${name}, so this is the share in the whole country.`,
      onlyTwo: "For a single candidate in one place, the site has a number only when the candidate came first or second there.",
      partyRanks: "The site has no ranking of districts for a single party, so this is its party group.",
      personText: "For constituencies, mayors and county heads, the site has only the two candidates with the most votes, and two people can have the same name.",
      won: "won", lost: "second",
      measure: label => "About the measure: " + label,
      overview: place => "Main numbers for " + place, standout: place => "What stands out in " + place,
      standoutText: (n, province) => `Of all measures, these are the ones where this place ranks closest to the top or to the bottom of the ${n} ${province ? "provinces" : "districts"}.`,
      groups: { votes: "Votes by party group", occ: "Occupations of residents", age: "Residents by age" },
      nearest: year => `There is no number for ${year}, so this is the nearest one.`,
      startsIn: year => `Our numbers for this measure start in ${year}, so we cannot show a change for these years.`,
      firstElection: "The site has no earlier election of the same kind, so we cannot show a change.",
      nearestElection: (type, year) => `There was no ${type === "pres" ? "presidential" : type === "na_pr" ? "National Assembly" : "local"} election in ${year}, so this is the nearest one.`,
      assumed: place => `Your question names no place, so this is about ${place}, the place that you chose.`,
      sameGroup: (asked, shown) => `${asked} did not run in this election under this name. This is ${shown}, the party of the same group with the most votes.`,
      listName: name => `On the ballot for party lists, this party ran as ${name}.`,
      missing: n => `In ${n} ${n === 1 ? "district" : "districts"} it was neither first nor second, and the site has no number for it there.`,
      monthly: (a, b) => `Pay on this site is for a whole year, so ${a} a month counts here as ${b} a year.`,
      why: "The site shows what happened, but it cannot say why.",
      relation: "This box does not answer questions that link two measures. You can look at each of them:",
      absent: words => `The site has no numbers on “${words}”.`,
      unused: words => `Not understood, and left out of the answer: “${words}”.`,
      none: "The site could not find a measure, a place or an election in this question. It has numbers on these themes:",
      which: "Which place do you mean?",
      instead: "Show instead:", showAll: n => `Show all ${n}`, fewer: "Show fewer", asList: "See every district in the list",
      noMap: "The map cannot show this measure.",
      aptOnly: "The index cannot say where apartments are more expensive. It shows where prices rose more."
    },

    /* ---------- "About": the source tables and the citation ---------- */
    table: s => [s.en, " (" + s.ko + ")" + [s.survey && "From " + s.survey_en + " (" + s.survey + ")", s.periods && s.periods[0].toUpperCase() + s.periods.slice(1), s.got && "Downloaded " + s.got]
      .filter(Boolean).map(x => ". " + x.replace(/\.$/, "")).join("") + "."],
    cited: (url, date) => ` ${url} (accessed ${date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}).`,

    /* ---------- the page of the party groups ---------- */
    parties: {
      groups: { cons: "Conservative parties", lib: "Liberal parties", prog: "Labor-left parties", third: "Third parties", other: "Other parties" },
      person: w => w[0] + " (" + w[1] + ")",
      withdrew: "withdrew", tiny: "under 0.01%",
      all: "All 17 elections, 2002 to 2026",
      party: "Party", candidate: "Candidate", votes: "Votes", votesNation: "Votes in the whole country",
      sum: (n, people, share) => n + " " + (people ? (n === 1 ? "candidate" : "candidates") : n === 1 ? "party" : "parties") + ", " + share + " of the votes",
      nobody: "No party of this group ran in this election.",
      notFound: one => "We found no party or candidate with this name" + (one ? " in this election." : "."),
      hint: one => "Click a group to open or fold it." + (one ? "" : " The largest parties come first.")
    },

    /* ---------- the downloaded tables: the name of a period, and the names of the columns ---------- */
    inTable: l => l,
    columns: {}                                                 /* as in the program: place_code, place_korean, ... */
  };
})();
