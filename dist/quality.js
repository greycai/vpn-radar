/* Evidence-based screening indicators, not measured service quality. */
(function(root){
  'use strict';
  const bands=[{min:0,max:10,label:'¥10以下'},{min:10,max:20,label:'¥10–20'},{min:20,max:30,label:'¥20–30'},{min:30,max:50,label:'¥30–50'},{min:50,max:100,label:'¥50–100'},{min:100,max:Infinity,label:'¥100以上'}];
  const tier=price=>typeof price==='number'&&Number.isFinite(price)?bands.find(b=>price>=b.min&&price<b.max)||null:null;
  function history(item,year=new Date().getFullYear()){
    const reports=item.records.filter(r=>r.year).map(r=>({source:r.source,quote:String(r.year)}));
    const years=reports.flatMap(r=>/未公开|不详|未知/.test(r.quote)?[]:(r.quote.match(/(?:19|20)\d{2}/g)||[]).map(Number)).filter(y=>y>=1990&&y<=year);
    if(!years.length)return {known:false,reports};
    const earliest=Math.min(...years),latest=Math.max(...years),minAge=year-latest,maxAge=year-earliest;
    return {known:true,earliest,latest,minAge,maxAge,reports};
  }
  function peerGroups(items,getMeta,basis,year){
    const groups=new Map(bands.map(b=>[b.label,[]]));
    for(const x of items){
      const h=history(x,year);if(!h.known)continue;
      const matched=new Set(getMeta(x).plans.filter(p=>p.monthly!==null&&(basis==='effective'||p.mode==='month')).map(p=>tier(p.monthly)?.label).filter(Boolean));
      for(const band of matched)groups.get(band).push({id:x.id,age:h.minAge});
    }
    return groups;
  }
  function assess(item,meta,plan,groups,year){
    const h=history(item,year),band=tier(plan?.monthly),peers=band?(groups.get(band.label)||[]):[];
    const rank=h.known?1+peers.filter(p=>p.age>h.minAge).length:null;
    const comparable=Boolean(h.known&&band&&peers.length>=4);
    const candidate=comparable&&h.minAge>=5&&meta.sources>=2&&rank<=Math.ceil(peers.length/4);
    const benchmark=!comparable?'unknown':candidate?'candidate':'not-qualified';
    // Transparent information-based score. No latency, throughput, uptime, or service claims.
    let score=null,components=null;
    if(h.known&&plan?.monthly!==null&&plan?.monthly!==undefined){
      components={history:Math.min(40,h.minAge*5),sources:Math.min(30,meta.sources*10),price:plan.mode==='month'?20:15,traffic:plan.traffic===null?0:10};
      score=Object.values(components).reduce((a,b)=>a+b,0);
    }
    return {history:h,band,peerCount:peers.length,rank,benchmark,score,components};
  }
  const api={bands,tier,history,peerGroups,assess};
  if(typeof module!=='undefined')module.exports=api;else root.RadarQuality=api;
})(typeof globalThis!=='undefined'?globalThis:this);
