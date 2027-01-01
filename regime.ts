import type { Snapshot } from "./racer.js";

export type Regime="aligned"|"balanced"|"expansion"|"unknown";
const average=(a:number[])=>a.reduce((x,y)=>x+y,0)/a.length;
export function profile(s:Snapshot){
  const b=s.candles;
  if(s.interval!=="4h"||b.length<48)return null;
  const c=b.map(x=>x.c),price=c.at(-1)!;
  const returns=c.slice(1).map((x,i)=>Math.log(x/c[i]));
  const r=returns.slice(-30),mu=average(r);
  const sigma=Math.sqrt(average(r.map(x=>(x-mu)**2)));
  const tr=b.slice(-24).map((x,i)=>{
    const p=b[b.length-25+i].c;
    return Math.max(x.h-x.l,Math.abs(x.h-p),Math.abs(x.l-p));
  });
  const atr=average(tr);
  if(!(atr>0)||!(price>0)||!Number.isFinite(sigma))return null;
  const scale=Math.max(sigma,atr/price*.22,1e-8);
  const momentum=(n:number)=>Math.log(price/c[c.length-1-n])/(scale*Math.sqrt(n));
  const fast=momentum(5),medium=momentum(15),slow=momentum(35);
  const score=.45*fast+.35*medium+.20*slow;
  const ratio=atr/price, burst=average(tr.slice(-4))/atr;
  const agreement=Math.sign(fast)===Math.sign(medium)&&Math.sign(medium)===Math.sign(slow);
  const sample=c.slice(-25,-1);
  const rank=sample.filter(x=>x<price).length/sample.length;
  const priorPrice=c.at(-2)!;
  const previousSample=c.slice(-26,-2);
  const priorRank=previousSample.filter(x=>x<priorPrice).length/previousSample.length;
  return {atr,ratio,burst,fast,medium,slow,score,agreement,rank,priorRank};
}
export function regimeOf(s:Snapshot):Regime{
  const p=profile(s);
  if(!p)return "unknown";
  if(p.ratio>=.034||p.burst>=2.15)return "expansion";
  if(p.agreement&&Math.abs(p.score)>=.65)return "aligned";
  return "balanced";
}
