import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import {runInNewContext} from "node:vm";
const source=readFileSync(new URL("../lib/wat-pilotage.js",import.meta.url),"utf8");
const review=runInNewContext(source.slice(source.indexOf("  function reviewLot("),source.indexOf("  function campaignFile("))+";reviewLot",{ui:fr=>fr});
const d={received:25,counts:{issued:20,returned:4},gaps:[0,0,0,0,0,0],accepted:1,internal:{shared:0,finance:{difference:0,other:0}},invoiceHash:"a".repeat(64)};
const t={id:"a",amount:500,status:"validee",type:"depense",projectId:"TEST",date:"2026-04-02",accountId:"c",evidenceRef:"SHA256:"+d.invoiceHash};
const l={id:"r",date:"2026-04-03",accountId:"c",difference:0,status:"validee"};
test("Stock et retours rapprochés du constat",()=>{
 const r=review(d,t,[l],[t],false);
 assert.deepEqual([r.expected,r.counted,r.documented,r.reasons.length],[9,9,4,0]);
 const x=review({...d,gaps:[1,-1,2,1,-2,1]},t,[l],[t],false);
 assert.deepEqual([x.expected,x.counted,x.documented,x.reasons.length],[9,8,1,3]);
 assert.throws(()=>review({...d,gaps:[0,0,0,5,0,0]},t,[l],[t],false));
});
test("Réemploi ultérieur, pièces communes et registres indisponibles",()=>{
 assert.equal(review(d,t,[l],[t,{...t,id:"b",projectId:"TEST2"}],false).duplicates,1);
 assert.equal(review(d,t,[l],[t],true).reasons.length,1);
 assert.equal(review(d,t,null,null,false).reasons.length,2);
 assert.equal(review(d,t,[{...l,date:"2026-04-31"}],[t],false).difference,null);
 assert.equal(review({...d,risk:true},t,[l],[t],false).reasons.length,1);
});
