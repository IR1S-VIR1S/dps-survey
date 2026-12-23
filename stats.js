// Small statistics library for the PI app's Data tab. Plain functions, no libraries; checked against SciPy in the tests.
'use strict';
const STATS = (function () {
  const num = (a) => a.filter((v) => v !== '' && v !== null && v !== undefined && !isNaN(Number(v))).map(Number);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const variance = (a) => { if (a.length < 2) return NaN; const m = mean(a); return a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1); };
  const sd = (a) => Math.sqrt(variance(a));
  // Quantile, Hyndman and Fan type 7 (SPSS uses type 6 by default; the difference is small and noted on screen).
  function quantile(a, p) { const s = a.slice().sort((x, y) => x - y), h = (s.length - 1) * p, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[lo + 1] === undefined ? s[lo] : s[lo + 1]) - s[lo]); }
  function describe(a) {
    a = num(a);
    if (!a.length) return { n: 0 };
    return { n: a.length, mean: mean(a), sd: sd(a), median: quantile(a, 0.5), q1: quantile(a, 0.25), q3: quantile(a, 0.75), min: Math.min(...a), max: Math.max(...a) };
  }
  function ranks(a) {
    const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = new Array(a.length);
    for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1; }
    return r;
  }
  // log gamma (Lanczos), regularised incomplete beta and gamma (Numerical Recipes)
  function gammaln(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015;
    for (let j = 0; j < 6; j++) s += c[j] / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function betacf(a, b, x) {
    const MAXIT = 300, EPS = 3e-14, FPMIN = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  function gammq(a, x) {                       // upper regularised gamma Q(a, x)
    if (x <= 0) return 1;
    if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 3e-14) break; } return 1 - sum * Math.exp(-x + a * Math.log(x) - gammaln(a)); }
    let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-14) break; }
    return Math.exp(-x + a * Math.log(x) - gammaln(a)) * h;
  }
  const tTwoSided = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5);
  function pairs(x, y) { const px = [], py = []; for (let i = 0; i < x.length; i++) { const a = x[i], b = y[i]; if (a !== '' && b !== '' && a !== null && b !== null && a !== undefined && b !== undefined && !isNaN(Number(a)) && !isNaN(Number(b))) { px.push(Number(a)); py.push(Number(b)); } } return [px, py]; }
  function pearsonR(x, y) { const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN; }
  // Correlation with a two-sided p (t on n - 2 df) and a 95% CI by Fisher z (Spearman: SE = sqrt(1.06 / (n - 3)), Fieller et al. 1957).
  function correlate(x0, y0, method) {
    const [x, y] = pairs(x0, y0), n = x.length;
    if (n < 4) return { n };
    const r = method === 'pearson' ? pearsonR(x, y) : pearsonR(ranks(x), ranks(y));
    if (isNaN(r)) return { n, r: NaN };
    const rr = Math.max(-0.999999, Math.min(0.999999, r)), t = rr * Math.sqrt((n - 2) / (1 - rr * rr)), p = tTwoSided(t, n - 2);
    const z = 0.5 * Math.log((1 + rr) / (1 - rr)), se = Math.sqrt((method === 'pearson' ? 1 : 1.06) / (n - 3));
    return { n, r, p, lo: Math.tanh(z - 1.959964 * se), hi: Math.tanh(z + 1.959964 * se) };
  }
  // Kruskal-Wallis H with tie correction; p from chi-square on k - 1 df.
  function kruskal(groups) {
    groups = groups.map(num).filter((g) => g.length);
    const k = groups.length, all = [].concat(...groups), N = all.length;
    if (k < 2 || N < 4) return { k, n: N };
    const r = ranks(all); let off = 0, H = 0;
    groups.forEach((g) => { let s = 0; for (let i = 0; i < g.length; i++) s += r[off + i]; off += g.length; H += s * s / g.length; });
    H = 12 / (N * (N + 1)) * H - 3 * (N + 1);
    const cnt = {}; all.forEach((v) => { cnt[v] = (cnt[v] || 0) + 1; });
    const T = Object.values(cnt).reduce((s, t) => s + t * t * t - t, 0), C = 1 - T / (N * N * N - N);
    if (C > 0) H /= C;
    return { k, n: N, H, df: k - 1, p: gammq((k - 1) / 2, H / 2) };
  }
  // Cronbach's alpha over complete cases.
  function alpha(items) {
    const n = items[0].length, keep = [];
    for (let i = 0; i < n; i++) if (items.every((c) => c[i] !== '' && c[i] !== undefined && c[i] !== null && !isNaN(Number(c[i])))) keep.push(i);
    if (keep.length < 3) return { n: keep.length };
    const cols = items.map((c) => keep.map((i) => Number(c[i]))), tot = keep.map((_, j) => cols.reduce((s, c) => s + c[j], 0));
    const k = cols.length, sv = cols.reduce((s, c) => s + variance(c), 0), vt = variance(tot);
    return { n: keep.length, k, alpha: vt ? (k / (k - 1)) * (1 - sv / vt) : NaN };
  }
  return { describe, correlate, kruskal, alpha, ranks, quantile, tTwoSided, gammq };
}());
if (typeof module !== 'undefined') module.exports = STATS;
