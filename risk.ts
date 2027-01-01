import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";
import { profile,regimeOf } from "./regime.js";

export const BASE_TARGET=.20,MAX_TARGET=1;
export function sizeAndStops(s:Snapshot,sig:Signal):{size:number;stop:number|null;take:number|null}{
  const p=profile(s),regime=regimeOf(s);
  if(!p||sig.bias==="flat"||regime==="expansion"||!Number.isFinite(sig.strength))
    return {size:0,stop:null,take:null};
  const conviction=Math.max(0,Math.min(1,sig.strength));
  const vol=Math.min(3.4,.012/p.ratio);
  const state=regime==="balanced"?.65:1;
  // Continuous sizing; no 0.10x floor. Arena precision is two decimals.
  const size=Math.round(Math.min(MAX_TARGET,BASE_TARGET*(.5+conviction)*vol*state)*100)/100;
  const price=s.candles.at(-1)!.c,d=sig.bias==="long"?1:-1;
  const distance=p.atr*(regime==="aligned"?1.85:1.45);
  return {size,stop:price-d*distance,take:price+d*distance*1.9};
}
