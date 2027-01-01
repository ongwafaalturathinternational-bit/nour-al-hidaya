import {mandateCovers} from "../../finance-api/src/institutional-approval.mjs";
import {readVerifiedGovernanceOriginal} from "../../governance-api/src/meeting-firestore.mjs";

const staging="wat-connect-staging";
const valid=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(id);
const actions=["receive","distribute","verifyReturnProof","returnUnits","report","linkFinance","reconcileFinance"];
const privateReaders=new WeakMap();
const limit=10*1024*1024;

// Seule la fabrique privée peut fournir le lecteur distant. Les commandes HTTP
// ne choisissent ni la base ni le projet Firebase, ni le chemin d'un original.
export function isPrivateStagingReader(app,reader){
  return !!app && privateReaders.get(reader)===app && app.options?.projectId===staging;
}

export function privateStagingReader(app,db,configuration){
  if(app?.options?.projectId!==staging||db?.projectId!==staging||
     configuration?.WAT_ENV!=="staging"||configuration.FIREBASE_PROJECT_ID!==staging||
     configuration.WAT_ENABLE_CAMPAIGNS!=="true"||configuration.WAT_CAMPAIGN_COST_CEILING_XOF!=="0"||
     typeof db.runTransaction!=="function"||typeof db.doc!=="function"||typeof db.collection!=="function"||
     process.env.FIRESTORE_EMULATOR_HOST)throw Error("campaign_service_disabled");
  const reader=target=>{
    if(target!==app)throw Error("campaign_project_mismatch");
    return db;
  };
  privateReaders.set(reader,app);
  return reader;
}

// Un mandat valable ne suffit pas. L'affectation au projet et la portée exacte
// de chaque opération doivent également être présentes dans la transaction.
export function campaignSources({originals,clock=Date.now}){
  if(typeof originals?.get!=="function")throw Error("private_originals_required");
  async function readMandate({actorUid,projectId,read}){
    if(!valid(actorUid)||!valid(projectId))return null;
    const assignment=await read("projects/"+projectId+"/campaignMandates/"+actorUid);
    if(assignment?.active!==true||assignment.actorUid!==actorUid||assignment.projectId!==projectId||
       ![assignment.mandateId,assignment.authority,assignment.meetingId,assignment.programId,assignment.role].every(valid)||
       !Array.isArray(assignment.actions))return null;
    const [mandate,staff]=await Promise.all([read("governanceMandates/"+assignment.mandateId),read("staffAccess/"+actorUid)]);
    if(staff?.active!==true||staff.role!==assignment.role||!Array.isArray(staff.scopes)||
       mandate?.verificationStatus!=="verified"||mandate.delegation!=null||
       !Array.isArray(mandate.authorities)||!mandate.authorities.includes(assignment.authority)||
       !Number.isSafeInteger(mandate.authorityActRevision)||mandate.authorityActRevision<1||
       mandate.authorityActRevision!==assignment.actRevision||mandate.authorityActDigest!==assignment.actDigest)return null;
    const now=clock();
    const today=new Date(now+3600000).toISOString().slice(0,10);
    const allowed=actions.filter(action=>{
      const scope="campaign."+action;
      return assignment.actions.includes(action)&&staff.scopes.includes(scope)&&
        mandateCovers(mandate,{actorUid,function:staff.role,recordedOn:today},
          {id:projectId,action:scope,actDate:today},today);
    });
    if(!allowed.length)return null;
    const act=await readVerifiedGovernanceOriginal(read,mandate.authorityActId,{
      revision:assignment.actRevision,kind:"mandate",authority:assignment.authority,meetingId:assignment.meetingId});
    if(!act||act.digest!==assignment.actDigest)return null;
    const start=Date.parse(mandate.startsOn+"T00:00:00+01:00");
    const end=Date.parse(mandate.endsOn+"T00:00:00+01:00")+86400000;
    if(!Number.isSafeInteger(assignment.startsAt)||!Number.isSafeInteger(assignment.endsAt))return null;
    return {actorUid,projectId,programId:assignment.programId,active:true,actions:allowed,
      startsAt:Math.max(start,assignment.startsAt),endsAt:Math.min(end,assignment.endsAt)};
  }

  async function original(kind,projectId,id,revision){
    if(!valid(projectId)||!valid(id)||!Number.isSafeInteger(revision)||revision<1)throw Error("invalid_original");
    const key=["campaigns",projectId,kind,id,String(revision)].join("/");
    const blob=await originals.get(key);
    if(blob?.key!==key||!Number.isSafeInteger(blob.size)||blob.size<=0||blob.size>limit||
       typeof blob.arrayBuffer!=="function")throw Error("original_unavailable");
    const bytes=new Uint8Array(await blob.arrayBuffer());
    if(bytes.length!==blob.size)throw Error("original_incomplete");
    return bytes;
  }
  return {readMandate,
    inspectReview:input=>inspectCampaignReview({...input,readMandate,clock}),
    reviewRequest:async(db,request,dossierBytes)=>{
      if(db?.projectId!==staging||!valid(request?.projectId))throw Error("scope");
      const {projectId,lotId,replyId,proofId,reviewId}=request;
      return db.runTransaction(async tx=>{
        const rows=await tx.get(db.collection("projects/"+projectId+"/milestones").limit(201));
        const read=async path=>(await tx.get(db.doc(path))).data();
        const snapshot=rows.docs.map(doc=>({...doc.data(),id:doc.id}));
        const result=await inspectCampaignReview({projectId,lotId,replyId,proofId,reviewId,clock,readMandate,read,snapshot});
        if(dossierBytes===undefined)return result;
        const lot=snapshot.find(r=>r.id===lotId);
        return {...result,purchaseMatched:result.decisionReferenceVerified===true&&
          await matchReviewedPurchase(read,projectId,lot,dossierBytes)};
      },{readOnly:true});
    },
    readOriginal:({projectId,evidenceRef,evidenceRevision})=>original("receiving",projectId,evidenceRef,evidenceRevision),
    readProofOriginal:({projectId,proofRef,revision})=>original("returns",projectId,proofRef,revision),
    readFinancialOriginal:({projectId,evidenceRef,revision})=>original("finance",projectId,evidenceRef,revision)};
}

// Lecture privée dans une seule transaction de confiance, sans effet sur les stocks.
import {decisionAuthorizationInEffect,decisionMinutesAreCurrent,decisionAdoptionIsCurrent,
  readDecisionAdoptionRecord,decisionAuthorizationEvidenceIsCurrent} from "../../governance-api/src/meeting-firestore.mjs";
export async function inspectCampaignReview({read,readMandate,projectId,lotId,replyId,proofId,reviewId,snapshot,clock=Date.now}){
  const blocked={mandates:false,institutional:false};
  if(![projectId,lotId,replyId,proofId,reviewId].every(valid))return blocked;
  const root="projects/"+projectId,ids=[lotId,replyId,proofId,reviewId];
  const [lot,reply,proof,review]=await Promise.all(ids.map(id=>read(root+"/milestones/"+id)));
  const key=lot?.code?.slice(8);
  if(!/^[A-F0-9]{20}$/.test(key)||![lot,reply,proof,review].every((s,i)=>s&&valid(s.createdBy)&&
    s.code===["DOSSIER","SUIVI","PREUVE","AVIS"][i]+"-"+key&&s.date+"_"+s.code===ids[i]&&s.target===1&&
    (i?s.actual===1&&s.response?.trim():s.actual===0||s.risk))||
    !/^SHA256 [a-f0-9]{64}$/.test(lot.source)||reply.source!==lot.source||!/^SHA256 [a-f0-9]{64}$/.test(proof.source)||
    proof.source===lot.source||lot.date>reply.date||reply.date>proof.date||proof.date>review.date||
    [lot,reply,proof].some(s=>s.createdBy===review.createdBy)||!/^REF [A-Z0-9_-]{2,80}$/.test(review.source))return blocked;
  const objective=[lot.code,lot.date,lot.source,reply.code,reply.date].join(" / ");
  if(proof.objective!==objective||review.objective!==objective+" / "+proof.date+" / "+proof.source)return blocked;
  const project=await read(root),now=clock(),today=new Date(now+3600000).toISOString().slice(0,10);
  if(!valid(project?.programId)||review.date>today||!["planifie","en_cours"].includes(project.status))return blocked;
  for(const step of [lot,reply,proof,review]){
    const actorUid=step.createdBy;
    const grant=await readMandate({actorUid,projectId,read});
    const assignment=await read(root+"/campaignMandates/"+actorUid);
    const time=step.createdAt?.toMillis?.();
    if(!grant||grant.actorUid!==actorUid||grant.programId!==project.programId||grant.projectId!==projectId||
       !grant.active||!grant.actions.includes("report")||!Number.isSafeInteger(time)||time>now||
       !(grant.startsAt<=time&&now<grant.endsAt)||!Array.isArray(assignment?.lots)||!assignment.lots.includes(lot.code)||
       assignment.revoked===true||assignment.revokedAt!=null)return blocked;
  }
  const result={mandates:true,institutional:false};
  if(!currentCampaignChain(snapshot,ids,proof.source,review.source))return result;
  const id=review.source.slice(4),head=await read("governanceDecisionHeads/"+id);
  if(!Number.isSafeInteger(head?.revision)||head.revision<1)return result;
  const d=await read("governanceDecisionAuthorizations/"+id+"_"+head.revision);
  if(d?.id!==id||d.revision!==head.revision||d.responsibleUid!==reply.createdBy||
     d.projectId!==projectId||d.campaignReview!==reviewId||d.campaignEvidence!==review.objective||
     !decisionAuthorizationInEffect(d,today))return result;
  if(!valid(d.adoptionId)||!valid(d.authorizationId)||!valid(d.deciderUid)||!valid(d.mandateId)||
     [lot,reply,proof,review].some(x=>x.createdBy===d.deciderUid)||d.operation!=="regularisation"||
     d.lotCode!==lot.code||d.revokedAt!=null||d.revokedOn!=null||d.revoked===true||head.revoked===true||
     head.revokedAt!=null||head.revokedOn!=null||d.effectiveOn<review.date)return result;
  const staff=await read("staffAccess/"+d.deciderUid),mandate=await read("governanceMandates/"+d.mandateId);
  const scope="campaign.regularisation";
  if(staff?.active!==true||!Array.isArray(staff.scopes)||!staff.scopes.includes(scope)||
     mandate?.verificationStatus!=="verified"||mandate.delegation!=null||mandate.projectId!==projectId||
     !Array.isArray(mandate.lots)||!mandate.lots.includes(lot.code)||!Array.isArray(mandate.authorities)||
     !mandate.authorities.includes(d.authority)||![d.effectiveOn,today].every(day=>mandateCovers(mandate,
       {actorUid:d.deciderUid,function:staff.role,recordedOn:day},{id:lot.code,action:scope,actDate:day},day)))return result;
  const original=await readVerifiedGovernanceOriginal(read,mandate.authorityActId,{revision:mandate.authorityActRevision,kind:"mandate",authority:d.authority});
  if(!original||original.digest!==mandate.authorityActDigest)return result;
  const adoption=await readDecisionAdoptionRecord(read,id,d.minutesRevision);
  if(adoption&&await decisionAdoptionIsCurrent(read,d)&&await decisionAuthorizationEvidenceIsCurrent(read,d,adoption)&&
     await decisionMinutesAreCurrent(read,d))result.decisionReferenceVerified=true;
  // L'actualité du constat et la décision finale nécessitent le visa institutionnel.
  return result;
}

// Les quatre références doivent encore désigner les derniers jalons de leur série.
export function currentCampaignChain(rows,ids,proof,review){
  if(!Array.isArray(rows)||rows.length>200||ids.length!==4)return false;
  return ids.every(id=>{
    const code=id.slice(11),series=rows.filter(r=>r.code===code);
    return series.some(r=>r.id===id)&&series.every(r=>r.date+"_"+code===r.id&&r.id<=id);
  })&&rows.filter(r=>r.code.startsWith("PREUVE-")&&r.source===proof).length===1&&
    rows.filter(r=>r.code.startsWith("AVIS-")&&r.source===review).length===1;
}

// Corrélation en lecture seule après vérification des actes, jamais un visa de paiement.
export async function matchReviewedPurchase(read,projectId,lot,bytes){
  if(!valid(projectId)||!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>65536)return false;
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  if(lot?.source!=="SHA256 "+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join(""))return false;
  let d;
  try{d=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}catch{return false}
  const sha=h=>typeof h==="string"&&/^[a-f0-9]{64}$/.test(h);
  if(d?.projectId!==projectId||!valid(d.expense)||!sha(d.stockHash)||!sha(d.invoiceHash)||
     lot.code!=="DOSSIER-"+d.stockHash.slice(0,20).toUpperCase()||
     !Number.isSafeInteger(d.amountXof)||d.amountXof<1||d.amountXof>1e12)return false;
  const t=await read("financeTransactions/"+d.expense);
  return t?.projectId===projectId&&t.type==="depense"&&t.status==="validee"&&t.amount===d.amountXof&&
    /(?:^| · )SHA256:([0-9a-f]{64})$/.exec(t.evidenceRef||"")?.[1]===d.invoiceHash;
}
