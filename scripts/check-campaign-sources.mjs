// Diagnostic hors ligne. Aucune connexion, aucun contenu ni identifiant en sortie.
// Les documents proviennent exclusivement d'une copie synthétique, jamais d'une requête HTTP.
import {campaignAuthority} from "../workers/field-api/src/campaign-service.mjs";
import {campaignSources} from "../workers/field-api/src/campaign-staging-store.mjs";
import {createCampaignReceipt} from "../workers/field-api/src/campaign-receipt.mjs";
export async function inspectCampaignSources({records,originals,command,now}) {
  if(!(records instanceof Map)||!(originals instanceof Map)||!Number.isSafeInteger(now)||
      process.env.FIRESTORE_EMULATOR_HOST!=="127.0.0.1:9999")throw Error("offline_fixture_required");
  const docs=structuredClone(records), files=structuredClone(originals);
  const missing=new Set(), clock=()=>now;
  const sources=campaignSources({clock,originals:{get:async key=>{
    const bytes=files.get(key);
    if(!(bytes instanceof Uint8Array)){missing.add("campaigns/receiving");return null}
    return {key,size:bytes.length,arrayBuffer:async()=>bytes.slice().buffer};
  }}});
  const planned=new Set();
  const tx={
    get:async path=>{
      if(!docs.has(path)&&!["governanceOriginalWithdrawals","fieldPurchaseReceipts","fieldStockLots","fieldReceiptDigests"].includes(path.split("/")[0])){
        missing.add(path.split("/").at(-2));
      }
      return {data:()=>docs.get(path)};
    },
    create:path=>{planned.add(path.split("/")[0])}
  };
  const app={options:{projectId:"wat-connect-staging"}};
  const db={doc:path=>path,runTransaction:async callback=>callback(tx)};
  const deps={app,getFirestore:()=>db,clock,...sources,serverTimestamp:clock};
  const rights=campaignAuthority(deps);
  const result=await createCampaignReceipt({...deps,...rights})(command);
  return {simulation:true,activation:false,outcome:result.ok?(result.replayed?"replay":"would_create"):result.reason,
    missing:[...missing].sort(),planned:result.ok?[...planned].sort():[]};
}
