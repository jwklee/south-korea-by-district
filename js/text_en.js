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
    kindOfElection: "Kind of election", censusYear: "Census year", years: "Year", themes: "Themes",
    download: "Download these numbers (CSV)",
    source: x => `Source: ${x}. `,
    partyLink: "See which parties are in each group",
    /* the titles of the cards: what stands before and after the name of the place */
    votesIn: ["Votes in ", " by party group"], ageIn: ["Age and sex of residents in ", ""], occIn: ["Occupations of residents in ", ""], allFor: ["All measures for ", ""],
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
    party: (ko, en) => en + " (" + ko + ")", person: w => w[0] + " (" + w[1] + ")", seat: (ko, en) => ko + " (" + en + ")",
    ballot: "Vote", first: "First", second: "Second",
    seatVote: n => (n === 1 ? "Constituency" : "Constituencies") + " (지역구)", seatOne: "Constituency", seatsWon: n => `Constituencies won by each party, of ${n}`, seatsShort: "Constituencies won",
    listVote: "Party lists (비례대표)", listShort: "Party lists", candidates: "Candidates",
    seats: n => String(n), seatUnit: "constituencies",
    alsoCovers: l => "Also covers " + (l.length > 1 ? l.slice(0, -1).join(", ") + " and " : "") + l[l.length - 1],
    uncontested: "won without a vote",
    winText: { na_pr: "Each voter has two votes: one for a candidate in the constituency, and one for a party list. The candidate with the most votes in a constituency becomes its member of the National Assembly. The numbers are percent of the valid votes in the constituency, and for party lists, in the place itself. By-elections are not included.",
      pres: "The two candidates for president with the most votes in this place, in percent of the valid votes.",
      local_pr: "The two party lists for the provincial council with the most votes in this place, in percent of the valid votes. We do not show the elections of governors and mayors." },
    seatText: "A constituency can be a whole district, a part of one, or several districts together. Large districts have several constituencies, which we mark with the letters A to E (갑, 을, 병, 정 and 무 in Korean). We write the names of these candidates only in Korean, because we do not know how each of them writes it in English.",
    countText: "We count a constituency in the province to which it belonged on election day.",
    winColors: { na_pr: "The colors are those of the five party groups. Independent candidates have the color of the other parties.",
      pres: "The colors are those of the five party groups.", local_pr: "The colors are those of the five party groups." },
    votesOnMap: "Show on the map which group came first in each district",
    occOnMap: "Show on the map which group is the most common in each district",
    ageText: (table, later) => "Percent of all registered residents. Foreign residents register separately and are not included. "
      + (table ? "The last two rows are numbers of men per 100 women, so a number above 100 means more men than women."
        : `Click an age group to see its trend and ${later ? "to see on the map where its share grew and where it shrank" : "to put it on the map"}. The last two rows are numbers of men per 100 women, so a number above 100 means more men than women.`),
    occText: (table, rest, later) => "Percent of the employed residents, counted where they live. We leave out a group of others" + (table ? ", who are probably mostly soldiers."
      : ` (${rest}% here), who are probably mostly soldiers. Click a group to see its trend and ${later ? "to see on the map where it grew and where it shrank" : "to put it on the map"}.`),
    upIn: n => "up in " + n + " of 229 districts",
    browseHint: (nation, second) => "The latest number of each measure" + (nation ? "" : " and, for comparison, that of " + (second || "the whole country or of the middle district")) + ". Click a measure to see how it changed.",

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
