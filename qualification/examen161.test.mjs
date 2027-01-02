import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {comparer} from "./constat158.mjs";
const files=["stock","achat","réception","distribution","retour","preuve"].map(s=>Buffer.from(s));
const [stockHash,invoiceHash,receiptHash,distributionHash,back,proof]=files.map(b=>createHash("sha256").update(b).digest("hex"));
const dossier=Buffer.from(JSON.stringify({projectId:"P",expense:"X",amountXof:30,stockHash,invoiceHash,receiptHash,distributionHash,returns:[back]}));
const key=k=>"2027-01-01_"+k+"-"+stockHash.slice(0,20).toUpperCase();
const request={projectId:"P",lotId:key("DOSSIER"),replyId:key("SUIVI"),proofId:key("PREUVE"),reviewId:key("AVIS")};
const tx={get:async path=>({data:()=>({source:path.endsWith(request.proofId)?"SHA256 "+proof:"REF A",actual:1})})};
const db={projectId:"wat-connect-staging",doc:path=>path,runTransaction:(fn,opts)=>{assert.equal(opts.readOnly,true);return fn(tx)}};
let allowed=true;
const service={reviewRequest:s=>s.runTransaction(t=>{assert.equal(t,tx);return {mandates:true,decisionReferenceVerified:allowed,purchaseMatched:true}})};
const r={...request,expense:"X",amountXof:30,invoiceHash,opinion:"REF A",proof:"SHA256 "+proof,
 dossierHash:createHash("sha256").update(dossier).digest("hex"),institutional:false};
const test=change=>comparer(service,db,()=>true,{...r,...change},dossier,files);
assert.equal((await test({})).institutional,false);
for(const x of [{amountXof:31},{expense:"Y"},{invoiceHash:stockHash},{opinion:"REF B"},{proof:"SHA256 "+back},{dossierHash:proof},{institutional:true}])await assert.rejects(test(x));
console.log("Examen privé · correspondance et sept altérations contrôlées");
