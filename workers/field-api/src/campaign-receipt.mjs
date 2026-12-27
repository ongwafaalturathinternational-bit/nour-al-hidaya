import {isPrivateStagingReader} from "./campaign-staging-store.mjs";
// Lot 14 — adaptateur interne, sans route HTTP. L'identité est fournie par le serveur.
import {createHash} from "node:crypto";
const id=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
const positive=x=>Number.isSafeInteger(x)&&x>0;
const no=reason=>({ok:false,reason});

// Les références du justificatif et du budget proviennent de l'achat approuvé.
// Une pièce de réception et un achat ne peuvent créer qu'un lot chacun.
export function createCampaignReceipt({app,getFirestore,authorizeReceipt,readOriginal,serverTimestamp}){
  if(app?.options?.projectId!=="wat-connect-staging"||
    (!isPrivateStagingReader(app,getFirestore) && !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??"")))
    throw Error("Émulateur local de recette requis ou lecteur privé dédié");
  const db=getFirestore(app);
  return async function receive({actorUid,projectId,purchaseId,expectedRevision}={}){
    if(![actorUid,projectId,purchaseId].every(id)||!positive(expectedRevision))return no("invalid_request");
    const inspect=async tx=>{
      const read=async path=>(await tx.get(db.doc(path))).data();
      if(await authorizeReceipt({actorUid,projectId,purchaseId,read})!==true)return no("permission_denied");
      const p=await read("fieldApprovedPurchases/"+purchaseId);
      if(!p||p.projectId!==projectId||p.status!=="approved"||p.revision!==expectedRevision||
        ![p.preparedBy,p.approvedBy,p.lotId,p.budgetId,p.evidenceRef].every(id)||
        p.preparedBy===p.approvedBy||!positive(p.units)||!positive(p.amountXof)||
        !positive(p.evidenceRevision)||!positive(p.budgetRevision))return no("approval_required");
      const budget=await read("fieldBudgetReservations/"+p.budgetId);
      const proof=await read("fieldReceivingEvidence/"+p.evidenceRef);
      if(!budget||budget.projectId!==projectId||budget.purchaseId!==purchaseId||
        budget.revision!==p.budgetRevision||budget.status!=="reserved"||budget.amountXof!==p.amountXof)
        return no("budget_changed");
      if(!proof||proof.projectId!==projectId||proof.purchaseId!==purchaseId||
        proof.revision!==p.evidenceRevision||proof.units!==p.units||proof.status!=="verified"||
        !id(proof.verifiedBy)||!id(proof.submittedBy)||proof.verifiedBy===proof.submittedBy||proof.verifiedBy===actorUid||
        !/^[a-f0-9]{64}$/.test(proof.digest))return no("proof_unverified");
      return {ok:true,projectId,purchaseId,revision:p.revision,lotId:p.lotId,units:p.units,
        amountXof:p.amountXof,budgetId:p.budgetId,budgetRevision:p.budgetRevision,
        evidenceRef:p.evidenceRef,evidenceRevision:p.evidenceRevision,digest:proof.digest};
    };
    const before=await db.runTransaction(inspect,{readOnly:true});
    if(!before.ok)return before;
    const {evidenceRef,evidenceRevision}=before;
    let bytes;
    try{bytes=await readOriginal({projectId,evidenceRef,evidenceRevision})}catch{return no("proof_unavailable")}
    if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>10485760||
      createHash("sha256").update(bytes).digest("hex")!==before.digest)return no("proof_changed");
    return db.runTransaction(async tx=>{
      const current=await inspect(tx);
      if(!current.ok)return current;
      if(JSON.stringify(current)!==JSON.stringify(before))return no("revision_changed");
      const {lotId,units,digest,ok,...trace}=current;
      const receipt=db.doc("fieldPurchaseReceipts/"+purchaseId);
      const lot=db.doc("fieldStockLots/"+lotId);
      const used=db.doc("fieldReceiptDigests/"+digest);
      const prior=(await tx.get(receipt)).data(), stock=(await tx.get(lot)).data(), seen=(await tx.get(used)).data();
      if(prior){
        if(prior.actorUid!==actorUid||!stock||stock.projectId!==projectId||stock.received!==units||seen?.purchaseId!==purchaseId||
          prior.lotId!==lotId||prior.units!==units||prior.digest!==digest||
          Object.keys(trace).some(k=>trace[k]!==prior[k]))return no("receipt_conflict");
        return {ok:true,lotId,units,replayed:true};
      }
      if(stock||seen)return no("receipt_conflict");
      const at=serverTimestamp();
      tx.create(lot,{projectId,status:"open",received:units,remaining:units,openingRevision:1,revision:1});
      tx.create(used,{purchaseId});
      tx.create(receipt,{...trace,digest,lotId,units,actorUid,at});
      return {ok:true,lotId,units,replayed:false};
    });
  };
}

// Précontrôle sans pouvoir de signature ni de clôture. Entrées relues par le service.
export function checkCampaignVisa({actorUid,projectId,mandate,act,visa,today}){
  if(![actorUid,projectId,act?.reference].every(id)||!positive(act.revision)||
    ![today,mandate?.from,mandate?.to].every(x=>typeof x==="string"&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x)||
    mandate.active!==true||mandate.actorUid!==actorUid||mandate.projectId!==projectId||
    mandate.scope!=="campaign.visa"||today<mandate.from||today>mandate.to||
    act.projectId!==projectId||!id(act.submittedBy)||act.submittedBy===actorUid)return no("permission_denied");
  if(visa?.actorUid!==actorUid||visa.reference!==act.reference||visa.revision!==act.revision||
    visa.projectId!==projectId||visa.status!=="signed")return no("visa_required");
  return {ok:true};
}
