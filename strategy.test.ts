import {test} from "node:test";
import assert from "node:assert/strict";
import {decide,targetForDecision,type Candle,type Decision} from "./racer.js";
import {profile,regimeOf} from "./regime.js";
import {sizeAndStops} from "./risk.js";
const make=(step:number,range:number):Candle[]=>Array.from({length:60},(_,i)=>{
  const o=100+i*step,c=o+step;
  return {t:i*14400000,o,c,h:Math.max(o,c)+range,l:Math.min(o,c)-range,v:100};
});
const snap=(step:number,range:number)=>({asset:"BTC",interval:"4h",candles:make(step,range)});
test("risk-normalized horizons agree in both directions",()=>{
  assert.ok(profile(snap(.12,.45))!.score>0);
  assert.ok(profile(snap(-.12,.45))!.score<0);
  assert.equal(regimeOf(snap(.2,.15)),"aligned");
});
test("both momentum directions and funding filters work",async()=>{
  const up=snap(.12,.45),down=snap(-.12,.45);
  assert.equal((await decide(up)).action,"long");
  assert.equal((await decide(down)).action,"short");
  assert.equal((await decide({...up,funding:.001})).action,"flat");
  assert.equal((await decide({...down,funding:-.001})).action,"flat");
});
test("no hard .10 floor and cap at 1",()=>{
  assert.ok(sizeAndStops(snap(.01,1.4),{bias:"long",strength:.10,reason:"fixture"}).size>0);
  assert.ok(sizeAndStops(snap(.01,1.4),{bias:"long",strength:.10,reason:"fixture"}).size<.10);
  assert.equal(sizeAndStops(snap(.06,.01),{bias:"long",strength:1,reason:"fixture"}).size,1);
});
test("invalid data holds, rather than closing",async()=>{
  assert.equal(targetForDecision(await decide({...snap(.2,.1),interval:"5m"}),.2),null);
  const s=snap(.2,.1);s.candles[1].h=0;
  assert.equal(targetForDecision(await decide(s),-.2),null);
});
test("target mapping and deadband",()=>{
  const d:Decision={action:"long",size:.07,stop:null,take:null,reason:"fixture"};
  assert.equal(targetForDecision(d,0),.07);
  assert.equal(targetForDecision(d,.08),null);
  assert.equal(targetForDecision(d,-.08),.07);
  assert.equal(targetForDecision({...d,action:"flat",exit:true},.08),0);
});
