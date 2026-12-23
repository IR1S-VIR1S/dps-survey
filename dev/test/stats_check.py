import json, subprocess, numpy as np
from scipy import stats
rng=np.random.default_rng(7)
x=list(rng.integers(0,12,40).astype(float)); y=list((np.array(x)*0.3+rng.normal(0,2,40)).round(1))
g=[list(rng.integers(1,6,12).astype(float)),list(rng.integers(2,6,15).astype(float)),list(rng.integers(1,4,9).astype(float))]
items=[list(rng.integers(1,6,30).astype(float)) for _ in range(7)]
js=subprocess.run(['node','-e','''
const S=require(require("path").join(process.argv[2],"..","src","stats.js"));const d=JSON.parse(process.argv[1]);
console.log(JSON.stringify({sp:S.correlate(d.x,d.y,"spearman"),pe:S.correlate(d.x,d.y,"pearson"),kw:S.kruskal(d.g),al:S.alpha(d.items),de:S.describe(d.x)}));''',json.dumps({"x":x,"y":y,"g":g,"items":items}), __import__("os").path.dirname(__import__("os").path.abspath(__file__))],capture_output=True,text=True).stdout
j=json.loads(js)
sp=stats.spearmanr(x,y); pe=stats.pearsonr(x,y); kw=stats.kruskal(*g)
it=np.array(items).T; k=it.shape[1]; al=k/(k-1)*(1-it.var(axis=0,ddof=1).sum()/it.sum(axis=1).var(ddof=1))
ok=lambda a,b,t=1e-6: abs(a-b)<t
res=[ok(j['sp']['r'],sp.statistic),ok(j['sp']['p'],sp.pvalue,1e-6),ok(j['pe']['r'],pe.statistic),ok(j['pe']['p'],pe.pvalue,1e-6),
 ok(j['kw']['H'],kw.statistic),ok(j['kw']['p'],kw.pvalue,1e-6),ok(j['al']['alpha'],al),ok(j['de']['median'],float(np.median(x))),ok(j['de']['sd'],float(np.std(x,ddof=1)))]
ci=pe.confidence_interval(); res.append(ok(j['pe']['lo'],ci.low,1e-4) and ok(j['pe']['hi'],ci.high,1e-4))
print("stats checks: %d/%d" % (sum(bool(r) for r in res), len(res)))
