const assert=require('node:assert/strict');
const Q=require('../dist/quality.js'), F=require('../dist/filters.js');
const item=(id,year,price='¥15 / 月 · 100GB',more=true)=>({id,name:id,records:[{source:'A',year,price},...(more?[{source:'B'}]:[])]});
const a=item('A','2017 年'), b=item('B','2021 年'),c=item('C','2023'),d=item('D','2025'),e=item('E','未公开（2026 年前后）');
assert.equal(Q.history(item('X','2019 – 2022 年'),2026).minAge,4);
assert.equal(Q.history(e,2026).known,false);
const peers=Q.peerGroups([a,b,c,d,e],F.providerMeta,'monthly',2026);
const assess=x=>Q.assess(x,F.providerMeta(x),F.eligible(F.providerMeta(x),'monthly')[0],peers,2026);
assert.equal(assess(a).benchmark,'candidate');
assert.equal(assess(b).benchmark,'not-qualified');
assert.equal(assess(e).score,null);
assert.equal(assess(a).score,null);
assert.equal(assess(a).evidenceScore,90);
assert.equal(Q.assess(a,F.providerMeta(a),null,peers,2026).score,null);
const catalog=require('../dist/catalog.json');
const prof=id=>catalog.items.find(x=>x.id===id);
const metas=id=>F.providerMeta(prof(id));
const g=Q.peerGroups(catalog.items,F.providerMeta,'monthly',2026);
const evaluated=id=>Q.assess(prof(id),metas(id),F.matchingPlans(metas(id),{basis:'monthly'})[0],g,2026);
assert.equal(F.floor(metas('ouonetwork'),'monthly'),13);
assert.equal(F.floor(metas('魔戒'),'monthly'),null);
assert.equal(F.floor(metas('wgetcloud'),'monthly'),null);
assert.equal(F.floor(metas('wgetcloud'),'effective'),99);
assert.equal(evaluated('wgetcloud').score,83);
assert.equal(evaluated('wgetcloud').qualityBenchmark,true);
assert.ok(evaluated('wgetcloud').score>evaluated('ouonetwork').score);
assert.ok(evaluated('ouonetwork').score>evaluated('魔戒').score);
assert.equal(evaluated('魔戒').history.minAge,5);
assert.equal(evaluated('魔戒').history.maxAge,6);
assert.equal(Q.assess(prof('wgetcloud'),metas('wgetcloud'),null,g,2026).score,83);
console.log('Quality evidence tests passed');
// USD quotes are transparent price evidence but cannot be treated as CNY.
const quick=prof('quickqvpn'),qm=F.providerMeta(quick);
assert.equal(F.floor(qm,'monthly'),null);
assert.equal(F.floor(qm,'effective'),null);
assert.equal(F.matches(qm,{basis:'monthly',budget:'0:200'}),false);
assert.equal(evaluated('quickqvpn').score,66);
assert.equal(evaluated('quickqvpn').qualityBenchmark,false);
assert.equal(qm.plans[0].traffic,null);

// The catalog-wide review is review metadata, not newly measured node performance.
assert.equal(new Set(catalog.items.map(x=>x.id)).size,catalog.items.length);
assert.equal(catalog.items.filter(x=>x.review?.date===catalog.research.asOf).length,catalog.items.length);
for(const x of catalog.items.filter(x=>x.riskReview?.status==='pending')){
  assert.equal(evaluated(x.id).score,null);
  assert.equal(evaluated(x.id).qualityBenchmark,false);
}
const flower=prof('flowercloud花云');
assert.equal(F.providerMeta(flower).plans[0].traffic,150*1.073741824);
assert.equal(F.floor(F.providerMeta(flower),'monthly'),39);
assert.equal(F.providerMeta(prof('bywave')).plans.find(p=>p.mode==='year').traffic,null);
