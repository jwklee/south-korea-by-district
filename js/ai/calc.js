/* Statistics for the analysis page: averages, correlations and regressions.
   Nothing here knows about districts or about the page, so the checks in ai/check/ can run it without a browser.
   ai/check/check_tools.R compares the results with lm(), sandwich::vcovHC() and quantile() in R. */
(function () {
  "use strict";
  const C = window.Calc = {};

  const sum = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const ones = n => new Array(n).fill(1);
  C.mean = (a, w) => w ? dot(a, w) / sum(w) : sum(a) / a.length;
  C.sd = a => { const m = C.mean(a); return Math.sqrt(sum(a.map(x => (x - m) ** 2)) / (a.length - 1)); };
  /* the same rule as quantile() in R (type 7) */
  C.quantile = (a, p) => {
    const s = a.slice().sort((x, y) => x - y), at = (s.length - 1) * p, lo = Math.floor(at), h = at - lo;
    return h && s[lo + 1] !== s[lo] ? (1 - h) * s[lo] + h * s[lo + 1] : s[lo];
  };
  C.median = a => C.quantile(a, .5);

  /* Pearson's correlation, with weights if given */
  C.cor = (x, y, w) => {
    w = w || ones(x.length); const mx = C.mean(x, w), my = C.mean(y, w);
    let xy = 0, xx = 0, yy = 0;
    for (let i = 0; i < x.length; i++) { const a = x[i] - mx, b = y[i] - my; xy += w[i] * a * b; xx += w[i] * a * a; yy += w[i] * b * b; }
    return xx > 0 && yy > 0 ? xy / Math.sqrt(xx * yy) : null;
  };
  /* ranks; equal values share the average of their ranks */
  C.ranks = a => {
    const o = a.map((v, i) => i).sort((i, j) => a[i] - a[j]), r = new Array(a.length);
    for (let i = 0; i < o.length;) { let j = i; while (j + 1 < o.length && a[o[j + 1]] === a[o[i]]) j++; for (let k = i; k <= j; k++) r[o[k]] = (i + j) / 2 + 1; i = j + 1; }
    return r;
  };
  C.spearman = (x, y) => C.cor(C.ranks(x), C.ranks(y));
  /* each value minus the average of its group */
  C.within = (a, g) => { const n = {}, s = {}; a.forEach((v, i) => { s[g[i]] = (s[g[i]] || 0) + v; n[g[i]] = (n[g[i]] || 0) + 1; }); return a.map((v, i) => v - s[g[i]] / n[g[i]]); };

  /* ---------- the t distribution ---------- */
  const lgamma = z => {
    const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5];
    let x = z, t = z + 5.5; t -= (x + .5) * Math.log(t); let s = 1.000000000190015; g.forEach(c => { s += c / ++z; });
    return -t + Math.log(2.5066282746310005 * s / x);
  };
  /* the incomplete beta function, by its continued fraction */
  const beta = (x, a, b) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    if (x > (a + 1) / (a + b + 2)) return 1 - beta(1 - x, b, a);
    const tiny = 1e-300, fix = v => Math.abs(v) < tiny ? tiny : v;
    let c = 1, d = 1 / fix(1 - (a + b) * x / (a + 1)), h = d;
    for (let m = 1; m < 500; m++) {
      let n = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
      d = 1 / fix(1 + n * d); c = fix(1 + n / c); h *= d * c;
      n = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
      d = 1 / fix(1 + n * d); c = fix(1 + n / c); const k = d * c; h *= k; if (Math.abs(k - 1) < 1e-14) break;
    }
    return Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)) * h / a;
  };
  C.pvalue = (t, df) => beta(df / (df + t * t), df / 2, .5);                                     /* two-sided */
  C.tcrit = df => { let lo = 0, hi = 700; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (C.pvalue(m, df) > .05) lo = m; else hi = m; } return (lo + hi) / 2; };      /* for the 95% range */

  /* ---------- least squares ----------
     X: a list of columns; the first one is usually all 1. w: weights.
     We write X as Q times R (each step twice, which keeps the columns of Q at right angles), and get all results from Q and R.
     Standard errors: HC3, which stays valid when the spread differs between districts. Without a solution: {bad: number of the column}. */
  C.ols = (X, y, w) => {
    const n = y.length, k = X.length, s = (w || ones(n)).map(Math.sqrt), Q = [], R = X.map(() => new Array(k).fill(0));
    const Y = y.map((v, i) => v * s[i]);
    for (let j = 0; j < k; j++) {
      const q = X[j].map((v, i) => v * s[i]), size = Math.sqrt(dot(q, q));
      for (let twice = 0; twice < 2; twice++) for (let i = 0; i < j; i++) { const c = dot(Q[i], q); R[i][j] += c; for (let r = 0; r < n; r++) q[r] -= c * Q[i][r]; }
      const left = Math.sqrt(dot(q, q)); if (!(left > 1e-7 * size)) return { bad: j };
      R[j][j] = left; Q.push(q.map(v => v / left));
    }
    const V = R.map(() => new Array(k).fill(0));                                                  /* V: R turned around (its inverse) */
    for (let j = 0; j < k; j++) { V[j][j] = 1 / R[j][j]; for (let i = j - 1; i >= 0; i--) { let t = 0; for (let m = i + 1; m <= j; m++) t += R[i][m] * V[m][j]; V[i][j] = -t / R[i][i]; } }
    const c = Q.map(q => dot(q, Y)), b = V.map(r => dot(r, c));
    const fitted = y.map((_, i) => { let t = 0; for (let j = 0; j < k; j++) t += X[j][i] * b[j]; return t; });
    const resid = y.map((v, i) => v - fitted[i]), e = resid.map((v, i) => v * s[i]);
    const h = y.map((_, i) => { let t = 0; for (let j = 0; j < k; j++) t += Q[j][i] ** 2; return t; });
    const df = n - k, rss = dot(e, e), W = s.map(v => v * v), my = C.mean(y, W), tss = sum(y.map((v, i) => W[i] * (v - my) ** 2));
    const u = e.map((v, i) => (v / (1 - h[i])) ** 2);
    const se = V.map(r => { const a = y.map((_, i) => { let t = 0; for (let j = 0; j < k; j++) t += r[j] * Q[j][i]; return t; }); return Math.sqrt(sum(a.map((v, i) => v * v * u[i]))); });
    const crit = C.tcrit(df), s2 = rss / df;
    return { n, k, df, b, se, lo: b.map((v, j) => v - crit * se[j]), hi: b.map((v, j) => v + crit * se[j]), p: b.map((v, j) => C.pvalue(v / se[j], df)),
      r2: 1 - rss / tss, adj: 1 - rss / df / (tss / (n - 1)), fitted, resid, h, cook: e.map((v, i) => v * v / (s2 * k) * h[i] / (1 - h[i]) ** 2) };
  };
})();
