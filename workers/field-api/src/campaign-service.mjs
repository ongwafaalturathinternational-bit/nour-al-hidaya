import {createHash} from "node:crypto";
import {createCampaignReceipt,checkCampaignVisa} from "./campaign-receipt.mjs";
import {createStagingDistributionRegister} from "./distribution-register.mjs";
import {createStagingStaffContextVerifier} from "../../staff-api/src/verified-context.mjs";

const valid=s=>typeof s==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(s);
const reserved=["04","05","09","11"];
// Projection de recette. Ne ferme aucun constat et ne confère aucun mandat.
export function inspectLot14(records,review){
  if(!Array.isArray(records)||records.length!==11)return {ok:false};
  for(let n=1;n<=11;n++){
    const code=String(n).padStart(2,"0");
    const row=records.find(x=>x?.code===code);
    if(row?.state!==(reserved.includes(code)?"reserved":"favorable"))return {ok:false};
  }
  if(!review)return {ok:true,reserved:[...reserved]};
  const row=records.find(x=>x.code===review.code);
  if(!reserved.slice(0,3).includes(review.code)||!valid(row?.reference)||
     row.reference!==review.act?.reference||row.revision!==review.act.revision||
     row.submittedBy!==review.act.submittedBy||row.projectId!==review.projectId||
     review.opinion!=="independent"||!checkCampaignVisa(review).ok)return {ok:false};
  return {ok:true,reserved:[...reserved],eligibleForDecision:row.code,mandateActivated:false};
}

const origin="https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const actions=new Map(Object.entries({
  receive:"purchaseId expectedRevision",
  report:"lotId expectedRevision",
  distribute:"lotId trackingRef units expectedRevision expectedRequestRevision operationId",
  verifyReturnProof:"proofRef revision",
  returnUnits:"lotId distributionReference proofRef proofRevision units expectedRevision operationId",
  linkFinance:"movementReference financeId stockRevision financeRevision",
  reconcileFinance:"movementReference"
}));
const reply=(status,result={ok:false})=>Response.json(result,{status,headers:{"Cache-Control":"private, no-store"}});
// Adaptateur privé, sans route ni clé. L'autorité et la pièce sont lues côté serveur.
// readMandate doit employer le lecteur fourni, y compris lors d'un rejeu Firestore.
export function campaignAuthority({app,getFirestore,readMandate,clock=Date.now}){
  if(app?.options?.projectId!=="wat-connect-staging"||typeof readMandate!=="function")
    throw Error("campaign_authority_unavailable");
  const rights=async ({actorUid,projectId,read})=>{
    if(!valid(actorUid)||!valid(projectId)||typeof read!=="function")return [];
    const [staff,project,grant]=await Promise.all([
      read("staffAccess/"+actorUid),read("projects/"+projectId),readMandate({actorUid,projectId,read})
    ]);
    const now=clock();
    if(staff?.active!==true||!valid(project?.programId)||grant?.actorUid!==actorUid||
       grant.projectId!==projectId||grant.programId!==project.programId||grant.active!==true||
       !Number.isSafeInteger(now)||!Number.isSafeInteger(grant.startsAt)||!Number.isSafeInteger(grant.endsAt)||
       now<grant.startsAt||now>=grant.endsAt||!Array.isArray(grant.actions))return [];
    const allowed=[...actions.keys()].filter(k=>grant.actions.includes(k));
    return allowed.filter(k=>!(k==="linkFinance"||k==="reconcileFinance")||
      (allowed.includes("report")&&allowed.includes("reconcileFinance")));
  };
  const permit=k=>async info=>(await rights(info)).includes(k);
  return {
    authorize:permit("distribute"),authorizeReceipt:permit("receive"),authorizeReturn:permit("returnUnits"),
    authorizeReport:permit("report"),authorizeProofReview:permit("verifyReturnProof"),
    authorizeFinanceLink:permit("linkFinance"),authorizeFinanceReconciliation:permit("reconcileFinance"),
    async availableActions({actorUid,projectId}){
      const db=getFirestore(app);
      return db.runTransaction(tx=>rights({actorUid,projectId,read:async path=>(await tx.get(db.doc(path))).data()}),{readOnly:true});
    }
  };
}

// Construction pour le futur service privé. Refuse les vérificateurs fournis par le client.
// Le lecteur qualifié est obligatoire hors émulation.
export function preparePrivateCampaignService(deps){
  const verifyStaffContext=createStagingStaffContextVerifier(deps);
  const authority=campaignAuthority(deps);
  return createCampaignService({...deps,...authority,verifyStaffContext});
}

export function createCampaignService(deps){
  const verify=deps.verifyStaffContext??createStagingStaffContextVerifier(deps);
  return async function handle(request){
    if(request.url!==origin+"/api/field/campaign"||request.headers.get("Origin")!==origin)return reply(403);
    if(request.method!=="POST")return reply(405);
    if(request.headers.get("Content-Type")!=="application/json")return reply(415);
    if(request.headers.has("Content-Encoding")||Number(request.headers.get("Content-Length"))>4096)return reply(413);
    if(!request.headers.has("Authorization")||!request.headers.has("X-Firebase-AppCheck"))return reply(401);
    try{
      const context=await verify(request);
      const actorUid=context?.auth?.uid;
      if(!valid(actorUid)||!context.app?.appId)return reply(401);
      const reader=request.body?.getReader();
      if(!reader)return reply(400);
      const decoder=new TextDecoder("utf-8",{fatal:true});
      let bytes=0,body="";
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        if((bytes+=value.length)>4096){await reader.cancel();return reply(413)}
        try{body+=decoder.decode(value,{stream:true})}catch{return reply(400)}
      }
      let data;
      try{data=JSON.parse(body+decoder.decode())}catch{return reply(400)}
      const {action,projectId,...input}=data??{};
      if(action==="access"&&valid(projectId)&&!Object.keys(input).length){
        const permitted=await deps.availableActions({actorUid,projectId});
        return reply(200,{ok:true,actions:[...actions.keys()].filter(k=>permitted.includes(k))});
      }
      if(!actions.has(action)||!valid(projectId))return reply(400);
      const fields=actions.get(action).split(" ");
      if(Object.keys(input).length!==fields.length||fields.some(k=>
        /revision$|^units$/i.test(k)?!Number.isSafeInteger(input[k])||input[k]<1:!valid(input[k])))return reply(400);
      const gate=fn=>async info=>info.actorUid===actorUid&&info.projectId===projectId&&
        typeof fn==="function"&&await fn(info)===true;
      const finance=async info=>{
        const {read,evidenceRef,financeId,amountXof,financeRevision,movementReference}=info;
        if(!valid(evidenceRef))return false;
        const proof=await read("fieldFinancialEvidence/"+evidenceRef);
        if(proof?.projectId!==projectId||proof.financeId!==financeId||proof.movementReference!==movementReference||
           proof.amountXof!==amountXof||proof.financeRevision!==financeRevision||proof.status!=="verified"||
           !valid(proof.verifiedBy)||!valid(proof.submittedBy)||proof.verifiedBy===proof.submittedBy||
           !Number.isSafeInteger(proof.revision)||proof.revision<1)return false;
        const original=await deps.readFinancialOriginal({projectId,evidenceRef,revision:proof.revision});
        if(!(original instanceof Uint8Array)||!original.length||original.length>10485760||
           createHash("sha256").update(original).digest("hex")!==proof.digest)return false;
        return {revision:proof.revision,digest:proof.digest};
      };
      const receive=createCampaignReceipt({...deps,authorizeReceipt:gate(deps.authorizeReceipt)});
      const distribute=createStagingDistributionRegister({...deps,
        authorize:gate(deps.authorize),authorizeReturn:gate(deps.authorizeReturn),
        authorizeReport:gate(deps.authorizeReport),authorizeProofReview:gate(deps.authorizeProofReview),
        authorizeFinanceLink:gate(deps.authorizeFinanceLink),
        authorizeFinanceReconciliation:gate(deps.authorizeFinanceReconciliation),
        verifyFinancialEvidence:finance,requireReturnOriginal:true});
      const command={receive,distribute,...distribute}[action];
      const result=await command({...input,actorUid,projectId});
      return result.ok?reply(200,result):reply(result.reason==="permission_denied"?403:409);
    }catch{return reply(503)}
  };
}
