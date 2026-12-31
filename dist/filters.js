/* Normalize only explicitly quoted CNY plans. Unknown amounts remain unknown. */
(function (root) {
  'use strict';
  const number = '(\\d+(?:\\.\\d+)?)';
  const cash = '(?:[¥￥]\\s*'+number+'|'+number+'\\s*元)';
  const amountRe = new RegExp(cash);
  const trafficRe = /(\d+(?:\.\d+)?)\s*(TB|GB)/i;
  const getTraffic = (s) => { const m=s.match(trafficRe); return m ? Number(m[1])*(m[2].toUpperCase()==='TB'?1024:1):null; };
  function parsePlans(value, field='price') {
    const result=[];let inherited=null;
    for (const original of String(value||'').split(/[；;\n]/)) {
      const text=original.trim();if(!text)continue;
      const amount=text.match(amountRe);if(!amount)continue;
      const price=Number(amount[1]||amount[2]);
      if (!Number.isFinite(price)||price<0)continue;
      const end=amount.index+amount[0].length;
      const after=text.slice(end).replace(/^[\s起约]+/,'');
      const before=text.slice(0,amount.index);
      let mode=null,months=null,monthly=null;
      if (/不过期|不限时|买断|按量|按流量/i.test(text)) {mode='prepaid';}
      else if (/年付折合|年付.*折合/.test(before)||(/\/\s*月/.test(after)&&/年付\s*\d/.test(text)&&amount.index===0)) {mode='year';months=12;monthly=price;}
      else if (/半年付/.test(before)||/^\/\s*半年/.test(after)) {mode='halfyear';months=6;}
      else if (/年付|年包/.test(before)||/^\/\s*年/.test(after)||field==='annual') {mode='year';months=12;}
      else if (/季付/.test(before)||/^\/\s*季/.test(after)||/^\/\s*90\s*天/.test(after)) {mode='quarter';months=3;}
      else if (/^\/\s*(\d+)\s*个?月/.test(after)) {months=Number(after.match(/^\/\s*(\d+)\s*个?月/)[1]);mode=months===1?'month':'otherperiod';}
      else if (/月付/.test(before)&&!/不支持月付/.test(before)||/^\/\s*月/.test(after)||/^\d+(?:\.\d+)?\s*(GB|TB)\s*\/\s*月/i.test(after)) {mode='month';months=1;}
      else if(inherited==='month'&&/^\s*\/\s*\d+(?:\.\d+)?\s*(GB|TB)/i.test(after)) {mode='month';months=1;}
      if(!mode)continue;
      // Annual equivalent quotes must not appear as month-to-month payment offers.
      if (mode==='month' && /年付\s*\d+(?:\.\d+)?\s*元/.test(text)) {mode='year';months=12;monthly=price;}
      if(months&&monthly===null)monthly=price/months;
      if(monthly!==null&&!Number.isFinite(monthly))monthly=null;
      const traffic=mode==='prepaid'?null:getTraffic(text);
      result.push({mode,monthly,traffic,quote:text,amount:price});
      inherited=mode;
    }
    return result;
  }
  function providerMeta(item) {
    const cycles={month:1,quarter:3,halfyear:6,year:12,prepaid:null};
    const cycleLabels={month:'月付',quarter:'季付',halfyear:'半年付',year:'年付',prepaid:'不限时'};
    const plans=Array.isArray(item.profile?.plans)&&item.profile.plans.length?item.profile.plans.map(p=>({mode:p.cycle,monthly:(!p.currency||p.currency==='CNY')&&cycles[p.cycle]?p.price/cycles[p.cycle]:null,traffic:p.cycle==='prepaid'||p.gb==null?null:p.gb*(p.unit==='GiB'?1.073741824:1),currency:p.currency||'CNY',amount:p.price,source:p.source,quote:p.name+' · '+cycleLabels[p.cycle]+' '+(p.currency==='USD'?'US$':'¥')+p.price+(p.gb==null?' · 流量未公开':' / '+p.gb+(p.unit||'GB')+(p.cycle==='prepaid'?' 总量':'/月'))})):item.records.flatMap(r=>['price','plan','annual'].flatMap(k=>parsePlans(r[k],k).map(p=>({...p,source:r.source}))));
    const lines=item.records.map(r=>r.line||'').join(' ').toLowerCase();
    const regions=item.records.map(r=>r.regions||'').join(' ');
    const bills=item.records.map(r=>r.billing||'').join(' ');
    const types=new Set(plans.map(p=>p.mode));
    if(!item.profile?.plans?.length&&/月付/.test(bills))types.add('month');if(/季付/.test(bills))types.add('quarter');if(/年付/.test(bills))types.add('year');if(/不限时|按流量|按量/.test(bills))types.add('prepaid');
    return {plans,lines,regions,types,sources:new Set(item.records.map(r=>r.source)).size};
  }
  const eligible=(meta,basis)=>meta.plans.filter(p=>p.monthly!==null&&(basis==='effective'||p.mode==='month'));
  const floor=(meta,basis)=>{const prices=eligible(meta,basis).map(p=>p.monthly);return prices.length?Math.min(...prices):null;};
  function matchingPlans(meta,c) {
    let candidates=eligible(meta,c.basis).filter(p=>!c.billing||p.mode===c.billing);
    if(c.budget==='unknown')return [];
    if(c.budget||c.traffic){
      const [lo,hi]=(c.budget||'0:Infinity').split(':').map(Number);
      candidates=candidates.filter(p=>p.monthly>=lo&&p.monthly<hi&&(!c.traffic||p.traffic!==null&&p.traffic>=Number(c.traffic)));
    }
    return candidates.sort((a,b)=>a.monthly-b.monthly);
  }
  function matches(meta,c) {
    if(c.line&&!meta.lines.includes(c.line.toLowerCase()))return false;
    if(c.region&&!meta.regions.includes(c.region))return false;
    if(c.billing&&!meta.types.has(c.billing))return false;
    if(c.sources==='multi'&&meta.sources<2)return false;
    if(c.sources==='single'&&meta.sources!==1)return false;
    const candidates=eligible(meta,c.basis).filter(p=>!c.billing||p.mode===c.billing);
    if(c.budget==='unknown'&&candidates.length)return false;
    if(c.budget==='unknown'&&c.traffic)return false;
    if(c.budget&&c.budget!=='unknown'||c.traffic) {
      if(!matchingPlans(meta,c).length)return false;
    }
    return true;
  }
  const api={parsePlans,providerMeta,eligible,floor,matchingPlans,matches};
  if(typeof module!=='undefined')module.exports=api;
  else root.RadarFilters=api;
})(typeof globalThis!=='undefined'?globalThis:this);
