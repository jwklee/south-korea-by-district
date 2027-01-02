/* The R code of an analysis. It works with the files of the download (values_v01.csv and units_v01.csv) and gives the same numbers as the page.
   ai/check/check_tools.R runs this code for many analyses and compares the numbers. At the end, each script has the table `results`, which the check reads. */
(function () {
  "use strict";
  const AI = window.AI, W = window.AIWORDS.r, q = s => '"' + s + '"', list = a => "c(" + a.map(q).join(", ") + ")";

  /* one measure in one period: num("p_65", 2024). `at` is the name of the units in the data. */
  function num(m, i) {
    const k = App.M[m].t.k[i], e = /_(\d{4})$/.exec(k), y = e ? e[1] : k.slice(0, 4), p = e ? k : k.slice(4) || "Y", [mult, digits] = window.SCALE[m];
    if (m === "apt_index") return `apt(${y}, ${q(p)})`;
    const o = [q(m), y]; if (p !== "Y" || mult !== 100 || digits !== 2) o.push(q(p)); if (mult !== 100 || digits !== 2) o.push(mult); if (digits !== 2) o.push(digits);
    const t = App.M[m].times; return (t ? t + " * " : "") + `num(${o.join(", ")})`;
  }
  const code = v => v.form === "level" ? (v.log ? `log(${num(v.id, v.i)})` : num(v.id, v.i)) : v.form === "pct" ? `100 * (${num(v.id, v.i)} / ${num(v.id, v.from)} - 1)` : `round(${num(v.id, v.i)} - ${num(v.id, v.from)}, 3)`;
  const line = (name, v) => `d$${name} <- ${code(v)}   # ${v.title}${v.log ? W.log : ""}`;

  function head(a, packages) {
    const vars = [a.vars.y, a.vars.x, ...(a.vars.controls || [])].filter(Boolean), apt = vars.some(v => v.id === "apt_index"), g = a.spec.among;
    return [`# ${a.title}`, "# " + W.source, "# " + W.files, packages ? `# install.packages(c("sandwich", "lmtest"))   # ${W.once}` : null, packages ? "library(sandwich)\nlibrary(lmtest)" : null, "",
      'v <- read.csv("values_v01.csv", colClasses = c(unit_id = "character"), encoding = "UTF-8")',
      'units <- read.csv("units_v01.csv", colClasses = c(unit_id = "character", parent_id = "character"), encoding = "UTF-8")',
      'd <- units[units$level == "sigungu", c("unit_id", "name", "parent_id")]   # ' + W.districts,
      "d <- d[order(d$unit_id), ]", "", "# " + W.num,
      'raw <- function(id, year, period = "Y") {', '  a <- v[v$level == "sigungu" & v$var_id == id & v$year == year & v$period == period, ]', "  a$value[match(d$unit_id, a$unit_id)]", "}",
      'num <- function(id, year, period = "Y", times = 100, digits = 2) round(times * raw(id, year, period), digits)',
      apt ? 'apt <- function(year, period) round(100 * raw("apt_index", year, period) / raw("apt_index", 2006, "Q1"), 1)' : null, "",
      g ? (AI.REGIONS[g] ? `d <- d[d$parent_id %in% ${list(AI.REGIONS[g])}, ]` : AI.TYPES[g] ? `d <- d[grepl("${AI.TYPES[g]}$", d$name), ]` : `d <- d[d$parent_id == ${q(g)}, ]`) + `   # ${a.amongName || AI.amongName(g)}` : null];
  }
  const regionLine = r => `!d$parent_id %in% ${list(AI.REGIONS[r])}`;
  const done = l => l.filter(x => x != null).join("\n") + "\n";

  const MAKE = {
    relation(a) {
      const { y, x } = a.vars, rows = a.second.rows, has = k => rows.find(r => r.key === k), R = has("region"), pop = has("weight") ? App.M.pop.t.k[a.weightYear] : null, o = [];
      o.push(...head(a, true), line("y", y), line("x", x), pop ? `d$residents <- raw("pop", ${pop})` : null, 'd <- d[complete.cases(d[c("x", "y")]), ]', "",
        "plot(d$x, d$y)", "line <- lm(y ~ x, data = d)", "abline(line)", 'coeftest(line, vcov = vcovHC(line, type = "HC3"))   # ' + W.hc3, 'cor(d$x, d$y, method = "spearman")', "", "# " + W.second,
        "r <- function(d, w = rep(1, nrow(d))) cov.wt(d[c(\"x\", \"y\")], wt = w / sum(w), cor = TRUE)$cor[1, 2]", "results <- rbind(", `  data.frame(row = "all", value = r(d), n = nrow(d))`);
      const add = t => { o[o.length - 1] += ","; o.push("  " + t); };
      const pre = [];
      if (has("within")) { pre.push("several <- d[ave(d$x, d$parent_id, FUN = length) > 1, ]   # " + W.several, "centered <- data.frame(x = several$x - ave(several$x, several$parent_id), y = several$y - ave(several$y, several$parent_id))"); add('data.frame(row = "within provinces", value = r(centered), n = nrow(centered))'); }
      if (has("odd")) { pre.push("unusual <- cooks.distance(line) > 4 / nrow(d)   # " + W.cook); add('data.frame(row = "without unusual districts", value = r(d[!unusual, ]), n = sum(!unusual))'); }
      if (pop) add('data.frame(row = "weighted by residents", value = r(d, d$residents), n = nrow(d))');
      if (R) { pre.push(`kept <- d[${regionLine(R.region)}, ]   # ${window.AIWORDS.without(window.AIWORDS.regions[R.region])}`); add('data.frame(row = "without one region", value = r(kept), n = nrow(kept))'); }
      const at = o.indexOf("results <- rbind("); o.splice(at, 0, ...pre); o.push(")", "results");
      return done(o);
    },
    regression(a) {
      const { y, x, controls } = a.vars, rows = a.second.rows, has = k => rows.find(r => r.key === k), R = has("region"), cs = controls.map((_, j) => "z" + (j + 1)), pop = App.M.pop.t.k[a.weightYear];
      const f = ["y ~ x", ...cs].join(" + "), fe = " + factor(parent_id)", main = f + (a.province ? fe : ""), w = a.weight ? "residents" : "one", o = [];
      const call = (fo, d, we) => `estimate(${fo}, ${d}, ${q(we)})`;
      o.push(...head(a, true), line("y", y), line("x", x), ...controls.map((c, j) => line(cs[j], c)), `d$residents <- raw("pop", ${pop})`, "d$one <- 1", `d <- d[complete.cases(d[${list(["y", "x", ...cs, "residents"])}]), ]`, "",
        "# " + W.estimate, "estimate <- function(formula, d, weight) {", "  if (grepl(\"parent_id\", paste(deparse(formula), collapse = \"\"))) d <- d[ave(d$one, d$parent_id, FUN = sum) > 1, ]   # " + W.several, "  d$w <- d[[weight]]",
        "  environment(formula) <- environment()", "  lm(formula, data = d, weights = w)", "}", `model <- ${call(main, "d", w)}`, 'coeftest(model, vcov = vcovHC(model, type = "HC3"))   # ' + W.hc3, "summary(model)$r.squared", "", "# " + W.second,
        "row <- function(name, m) { b <- coefci(m, vcov. = vcovHC(m, type = \"HC3\"))[\"x\", ]; data.frame(row = name, value = coef(m)[[\"x\"]], low = b[[1]], high = b[[2]], n = nobs(m)) }",
        "results <- rbind(", '  row("all", model)');
      const add = t => { o[o.length - 1] += ","; o.push("  " + t); };
      if (has("bare")) add(`row("without control variables", ${call("y ~ x" + (a.province ? fe : ""), "d", w)})`);
      if (has("within")) add(`row("with province effects", ${call(f + fe, "d", w)})`);
      if (has("without")) add(`row("without province effects", ${call(f, "d", w)})`);
      if (has("odd")) { o.splice(o.indexOf("results <- rbind("), 0, "used <- d[names(fitted(model)), ]", "unusual <- cooks.distance(model) > 4 / nobs(model)   # " + W.cook); add(`row("without unusual districts", ${call(main, "used[!unusual, ]", w)})`); }
      if (has("weight")) add(`row("weighted by residents", ${call(main, "d", "residents")})`);
      if (has("unweighted")) add(`row("without weights", ${call(main, "d", "one")})`);
      if (R) { o.splice(o.indexOf("results <- rbind("), 0, `kept <- d[${regionLine(R.region)}, ]   # ${window.AIWORDS.without(window.AIWORDS.regions[R.region])}`); add(`row("without one region", ${call(main, "kept", w)})`); }
      o.push(")", "results");
      return done(o);
    },
    groups(a) {
      const { y, x } = a.vars, look = a.second, o = [...head(a, !!look), line("y", y)], s = a.by, pop = App.M.pop.t.k[a.weightYear], key = k => s === "kind" ? AI.TYPES[k] : s === "quarter" ? k.slice(1) : k;
      if (s === "kind") o.push('d$group <- substr(d$name, nchar(d$name), nchar(d$name))   # ' + W.kind);
      else if (s === "province") o.push("d$group <- d$parent_id");
      else if (s === "region") o.push(`region <- c(${Object.entries(AI.REGIONS).flatMap(([r, p]) => p.map(c => `"${c}" = "${r}"`)).join(", ")})`, "d$group <- region[d$parent_id]");
      else if (s === "quarter") o.push(line("x", x), 'd <- d[complete.cases(d[c("x", "y")]), ]', "cuts <- quantile(d$x, c(.25, .5, .75))", "d$group <- 1 + (d$x > cuts[1]) + (d$x > cuts[2]) + (d$x > cuts[3])   # " + W.quarter);
      else { const of = App.M[s].of; o.push(`parts <- sapply(${list(of)}, function(id) ${num(of[0], a.when).replace(q(of[0]), "id")})`, "d$group <- colnames(parts)[apply(parts, 1, function(p) if (all(is.na(p))) NA else which.max(p))]   # " + W.first); }
      o.push("d <- d[!is.na(d$y) & !is.na(d$group), ]", "", 'boxplot(y ~ group, data = d)', "results <- aggregate(y ~ group, data = d, FUN = function(y) c(n = length(y), mean = mean(y), median = median(y)))", "results", "summary(lm(y ~ factor(group), data = d))$r.squared   # " + W.share);
      if (look) {
        const [lo, hi] = look.pair, has = k => look.rows.find(r => r.key === k), rows = ['  row("all", lm(y ~ high, data = two))', '  data.frame(row = "medians", value = median(two$y[two$high == 1]) - median(two$y[two$high == 0]), low = NA, high = NA, n = nrow(two))'];
        o.push("", "# " + W.second + ": " + window.AIWORDS.ui.pair(lo.name, hi.name), `two <- d[d$group %in% ${list([key(lo.key), key(hi.key)])}, ]`, `two$high <- as.numeric(two$group == ${q(key(hi.key))})`,
          'row <- function(name, m) { b <- coefci(m, vcov. = vcovHC(m, type = "HC3"))["high", ]; data.frame(row = name, value = coef(m)[["high"]], low = b[[1]], high = b[[2]], n = nobs(m)) }');
        if (has("within")) { o.push("both <- two[ave(two$high, two$parent_id, FUN = function(h) length(unique(h))) == 2, ]   # " + W.both); rows.push('  row("within provinces", lm(y ~ high + factor(parent_id), data = both))'); }
        if (has("weight")) rows.push('  row("weighted by residents", lm(y ~ high, data = two, weights = residents))');
        o.push("second <- rbind(", rows.join(",\n"), ")", "second");
        o.splice(o.findIndex(t => /^d <- d\[!is\.na\(d\$y\)/.test(t)), 0, `d$residents <- raw("pop", ${pop})`);
      }
      return done(o);
    },
    ranking(a) {
      return done([...head(a, false), line("y", a.vars.y), "d <- d[!is.na(d$y), ]", "results <- d[order(-d$y, d$unit_id), ]", `head(results, ${a.top})`, `tail(results, ${a.top})`, "summary(d$y)"]);
    },
    trend(a) {
      const m = a.vars.y.id, [mult, digits] = window.SCALE[m], t = App.M[m].times, keys = a.idx.map(i => App.M[m].t.k[i]), vote = !!a.election, us = a.lines.map(l => l.u), mid = us.includes("median"), ids = us.filter(u => u !== "median");
      const o = [`# ${a.title}`, "# " + W.source, "# " + W.files, "", 'v <- read.csv("values_v01.csv", colClasses = c(unit_id = "character"), encoding = "UTF-8")', `a <- v[v$var_id == ${q(m)}, ]   # ${a.vars.y.title}`];
      if (vote) o.push(`a <- a[a$period %in% ${list(keys)}, ]`, "a$time <- a$year");
      else o.push('a$time <- ifelse(a$period == "Y", a$year, paste0(a$year, a$period))', keys.length > 12 ? `a <- a[a$time >= ${q(keys[0])} & a$time <= ${q(keys[keys.length - 1])}, ]` : `a <- a[a$time %in% ${list(keys)}, ]`);
      o.push(m === "apt_index" ? 'base <- v[v$var_id == "apt_index" & v$year == 2006 & v$period == "Q1", ]\na$value <- round(100 * a$value / base$value[match(paste(a$level, a$unit_id), paste(base$level, base$unit_id))], 1)' : `a$value <- ${t ? t + " * " : ""}round(${mult} * a$value, ${digits})`);
      o.push("results <- rbind(");
      const parts = []; if (ids.length) parts.push(`  a[a$unit_id %in% ${list(ids)}, c("unit_id", "time", "value")]`); if (mid) parts.push('  data.frame(unit_id = "median", aggregate(value ~ time, data = a[a$level == "sigungu", ], FUN = median))');
      o.push(parts.join(",\n"), ")", "results <- results[order(results$unit_id, results$time), ]", "results");
      if (a.index) o.push("# " + W.index, "results$index <- 100 * results$value / ave(results$value, results$unit_id, FUN = function(x) x[1])", "results");
      return done(o);
    }
  };
  AI.rcode = a => MAKE[a.type](a);
})();
