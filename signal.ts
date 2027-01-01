import type { Snapshot } from "./racer.js";
import { profile,type Regime } from "./regime.js";

export type Signal={bias:"long"|"short"|"flat";strength:number;reason:string;exit?:boolean};
export function signal(s:Snapshot,regime:Regime):Signal{
  const neutral=(reason:string,exit=true):Signal=>({bias:"flat",strength:0,reason,exit});
  const p=profile(s);
  if(!p||regime==="unknown")return neutral("Not enough valid 4h observations",false);
  if(regime==="expansion")return neutral("Volatility expansion: reduce exposure");
  const c=s.candles,bar=c.at(-1)!,previous=c.at(-2)!;
  const funding=Number(s.funding??0);
  const longAllowed=!Number.isFinite(funding)||funding<=.0007;
  const shortAllowed=!Number.isFinite(funding)||funding>=-.0007;
  const emit=(bias:"long"|"short",strength:number,reason:string):Signal=>({bias,strength:Math.max(0,Math.min(1,strength)),reason});
  // Multi-horizon log returns are scaled by realized volatility. Medium and slow
  // horizons define direction; a resuming short-horizon pullback confirms entry.
  if(p.fast>-.70&&p.fast<1.4&&p.medium>.25&&p.slow>.05&&bar.c>previous.c&&p.score>-.05&&longAllowed)
    return emit("long",.38+.30*Math.min(1,p.score)+.15*Number(p.agreement),"4h positive horizon consensus, pullback resumes");
  if(p.fast<.70&&p.fast>-1.4&&p.medium<-.25&&p.slow<-.05&&bar.c<previous.c&&p.score<.05&&shortAllowed)
    return emit("short",.38+.30*Math.min(1,-p.score)+.15*Number(p.agreement),"4h negative horizon consensus, pullback resumes");
  // Rank reversion in a balanced market: a previous tail must turn inward.
  if(regime==="balanced"&&Math.abs(p.slow)<.85){
    if(p.priorRank<=.18&&bar.c>previous.c&&p.rank>p.priorRank&&p.rank<.58&&longAllowed)
      return emit("long",.44+.14*(1-p.priorRank),"4h rank reversal from lower tail");
    if(p.priorRank>=.82&&bar.c<previous.c&&p.rank<p.priorRank&&p.rank>.42&&shortAllowed)
      return emit("short",.44+.14*p.priorRank,"4h rank reversal from upper tail");
  }
  return neutral("Momentum consensus lost");
}
