import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import { parseTimestamp, fromObservation, fromEndpoints, classify, deltaBounds, formatWindow, MAX_ADJUSTMENT_MS } from "../src/index.js";
const base = "2026-12-26T12:00:00.000Z";
const exact = {offsetMinMs:0, offsetMaxMs:0, uncertaintyBeforeMs:0, uncertaintyAfterMs:0};
const point = fromObservation(base, exact);
const w=(a,b)=>({earliestMs: a,latestMs:b});
test("explicit UTC milliseconds",()=>assert.equal(parseTimestamp(base), Date.UTC(2026,11,26,12)));
test("zone conversion and fraction",()=>{
  assert.equal(parseTimestamp("2026-12-26T17:30:00+05:30"),parseTimestamp(base));
  assert.equal(parseTimestamp("2026-12-26T11:00:00-01:00"),parseTimestamp(base));
  assert.equal(parseTimestamp("2026-12-26T12:00:00.1Z")-parseTimestamp(base),100);
});
test("leap day accepted",()=>assert.equal(parseTimestamp("2000-02-29T00:00:00Z"),Date.UTC(2000,1,29)));
for(const invalid of ["2026-02-29T00:00:00Z","2100-02-29T00:00:00Z","2026-04-31T00:00:00Z",
  "2026-12-26T24:00:00Z","2026-12-26T00:00:60Z","2026-12-26T00:00:00","2026-12-26",
  "2026-12-26T00:00:00.1234Z","2026-12-26T00:00:00-00:00","2026-12-26T00:00:00+14:01",
  "2026-12-26T00:00:00+00:60","1970-01-01T00:00:00+00:01","9999-12-31T23:59:59-01:00",
  "2026-12-26T12:00:00Z\n",42, {}, "Z".repeat(128)]) {
  test("reject invalid ISO "+JSON.stringify(invalid).slice(0,45),()=>assert.throws(()=>parseTimestamp(invalid)));
}
test("fast clock corrected earlier",()=>{
 const x=fromObservation(base,{...exact,offsetMinMs:100,offsetMaxMs:200,uncertaintyBeforeMs:50,uncertaintyAfterMs:25});
 assert.deepEqual(x,w(point.earliestMs-250,point.latestMs-75));
 assert.ok(Object.isFrozen(x));
});
test("slow clock corrected later",()=>{
 const x=fromObservation(base,{...exact,offsetMinMs:-200,offsetMaxMs:-100});
 assert.deepEqual(x,w(point.earliestMs+100,point.latestMs+200));
});
test("null unknown propagates",()=>{
 assert.equal(fromObservation(base,null),null);assert.equal(classify(point,null),"undetermined");
 assert.equal(deltaBounds(null,point),null);assert.equal(formatWindow(null),null);
});
test("unknown does not hide malformed timestamp or window",()=>{
 assert.throws(()=>fromObservation("bad",null));assert.throws(()=>classify(null,{}));
});
for (const invalid of [
 {...exact,offsetMinMs:5,offsetMaxMs:4}, {...exact,uncertaintyBeforeMs:-1}, {...exact,offsetMaxMs:MAX_ADJUSTMENT_MS+1},
 {...exact,offsetMinMs:0.5}, {...exact,offsetMinMs:NaN}, {...exact,uncertaintyAfterMs:Infinity},
 {...exact,offsetMinMs:"0"}, {...exact,extra:1}, {}, undefined
]) test("reject malformed calibration "+JSON.stringify(invalid),()=>assert.throws(()=>fromObservation(base,invalid)));
test("reject accessor calibration without invoking accessor",()=>{
 const malicious={...exact}; let called=false;
 Object.defineProperty(malicious,"offsetMinMs",{get(){called=true;return 0}, enumerable:true});
 assert.throws(()=>fromObservation(base,malicious));assert.equal(called,false);
});
test("reject out of range window after adjustment",()=>assert.throws(()=>fromObservation("1970-01-01T00:00:00Z",{...exact,offsetMaxMs:1})));
test("explicit endpoints and ISO display",()=>{
 const win=fromEndpoints(base,"2026-12-26T12:00:01Z");
 assert.deepEqual(formatWindow(win),{earliest:base,latest:"2026-12-26T12:00:01.000Z"});
});
test("conservative inclusive boundaries",()=>{
 assert.equal(classify(w(0,1),w(2,3)),"before");
 assert.equal(classify(w(2,3),w(0,1)),"after");
 assert.equal(classify(w(0,1),w(1,3)),"overlap");
 assert.equal(classify(w(1,1),w(1,1)),"overlap");
 assert.equal(classify(w(0,3),w(1,2)),"overlap");
});
test("delta interval and polarity",()=>{
 assert.deepEqual(deltaBounds(w(5,7),w(8,10)),{minMs:1,maxMs:5});
 assert.deepEqual(deltaBounds(w(8,10),w(5,7)),{minMs:-5,maxMs:-1});
 assert.deepEqual(deltaBounds(w(1,4),w(2,5)),{minMs:-2,maxMs:4});
});
test("invalid windows",()=>{
 for(const x of [w(1,0),w(-1,1),w(0,Infinity),w(0,1.5),{},[],{...w(0,1),extra:1}]) assert.throws(()=>classify(x,point));
 assert.throws(()=>fromEndpoints("2026-12-26T12:00:01Z", base));
});
test("exhaustive small integer endpoint property",()=>{
 for(let a=0;a<6;a++)for(let b=a;b<6;b++)for(let c=0;c<6;c++)for(let d=c;d<6;d++){
   const result=classify(w(a,b),w(c,d)), diffs=[];
   for(let x=a;x<=b;x++)for(let y=c;y<=d;y++)diffs.push(y-x);
   assert.deepEqual(deltaBounds(w(a,b),w(c,d)),{minMs:Math.min(...diffs), maxMs:Math.max(...diffs)});
   assert.equal(result,diffs.every(v=>v>0)?"before":diffs.every(v=>v<0)?"after":"overlap");
 }
});
test("CommonJS parity",()=>{
 const cjs=createRequire(import.meta.url)("../src/index.cjs");
 assert.deepEqual(cjs.fromObservation(base,exact),point);
});
