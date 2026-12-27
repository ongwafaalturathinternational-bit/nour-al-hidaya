import {createHash} from "node:crypto";
import {createCampaignReceipt} from "../workers/field-api/src/campaign-receipt.mjs";
const proofBytes = new TextEncoder().encode("WAT-CAMP-02 preuve fictive");
export const digest=createHash("sha256").update(proofBytes).digest("hex");
export const command={actorUid:"AGENT-A",projectId:"RAMADAN-TEST",purchaseId:"ACHAT-1",expectedRevision:1};
export function fixture(){
  const data = new Map(Object.entries({
    "fieldApprovedPurchases/ACHAT-1":{projectId:"RAMADAN-TEST",status:"approved",revision:1,preparedBy:"PREP",approvedBy:"APPROB",lotId:"LOT-1",budgetId:"BUDGET-1",evidenceRef:"PREUVE-1",units:12,amountXof:1200,evidenceRevision:1,budgetRevision:1},
    "fieldBudgetReservations/BUDGET-1":{projectId:"RAMADAN-TEST",purchaseId:"ACHAT-1",revision:1,status:"reserved",amountXof:1200},
    "fieldReceivingEvidence/PREUVE-1":{projectId:"RAMADAN-TEST",purchaseId:"ACHAT-1",revision:1,units:12,status:"verified",verifiedBy:"CONTROLEUR",submittedBy:"PREP",digest},
    "testMandates/AGENT-A":{active:true,projectId:"RAMADAN-TEST"},
    "testMandates/AGENT-B":{active:true,projectId:"RAMADAN-TEST"},
    "testMandates/AGENT-T":{active:true,projectId:"TABASKI-TEST"}
  }));
  let queue=Promise.resolve(), commits=0;
  const clone=x=>structuredClone(x);
  const db={doc:p=>p,runTransaction(fn,options={}){
    const task=queue.then(async()=>{
      const snapshot=clone(data), writes=new Map();
      const tx={get:async p=>({data:()=>clone(snapshot.get(p))}),create(p,v){
        if(options.readOnly)throw Error("readonly");
        if(snapshot.has(p)||writes.has(p))throw Error("already_exists");
        writes.set(p,clone(v));
      }};
      const result=await fn(tx);
      for(const [p,v] of writes)data.set(p,v);
      if(writes.size)commits++;
      return result;
    });
    queue=task.catch(()=>{});
    return task;
  }};
  const f={data,db,commits:()=>commits,snapshot:()=>clone(Object.fromEntries(data)),
    bytes:()=>proofBytes.slice(),hook:async()=>{},originalCalls:0};
  const deps={app:{options:{projectId:"wat-connect-staging"}},getFirestore:()=>db,
    authorizeReceipt:async({actorUid,projectId,read})=>{
      const m=await read("testMandates/"+actorUid);
      return m?.active===true&&m.projectId===projectId;
    },
    readOriginal:async({projectId,evidenceRef,evidenceRevision})=>{
      f.originalCalls++;
      if(projectId!=="RAMADAN-TEST"||evidenceRef!=="PREUVE-1"||evidenceRevision!==1)throw Error("inconnu");
      await f.hook();
      return f.bytes();
    },
    serverTimestamp:()=>123456789};
  f.deps=deps;
  f.receive=createCampaignReceipt(deps);
  return f;
}
