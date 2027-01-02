// Postes de recette privés. Aucune route. Aucune validation ou transaction métier.
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
const hash=x=>createHash("sha256").update(x).digest("hex");
const check=b=>{if(!b)throw Error("constat_non_confirme")};
const id=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
export async function verifierConstat(root,{db,originals,current},request,dossier,files){
 const {campaignSources}=await import(pathToFileURL(resolve(root,"workers/field-api/src/campaign-staging-store.mjs")));
 const service=campaignSources({originals});
 return comparer(service,db,current,request,dossier,files);
}
export async function comparer(service,db,current,request,dossier,files){
 const r=structuredClone(request);
 check(db.projectId==="wat-connect-staging"&&id(r.projectId)&&current(r.projectId)===true);
 check(dossier instanceof Uint8Array&&dossier.length>0&&dossier.length<=65536);
 const bytes=Uint8Array.from(dossier),d=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
 check(d.projectId===r.projectId&&id(d.expense)&&Array.isArray(d.returns)&&d.returns.length<=200);
 const expected=[d.stockHash,d.invoiceHash,d.receiptHash,d.distributionHash,...d.returns];
 check(expected.every(h=>typeof h==="string"&&/^[a-f0-9]{64}$/.test(h))&&new Set(expected).size===expected.length);
 const suffix=d.stockHash.slice(0,20).toUpperCase();
 const ids=[r.lotId,r.replyId,r.proofId,r.reviewId];
 for(const [i,k] of ["DOSSIER","SUIVI","PREUVE","AVIS"].entries()){
  const v=ids[i];
  check(typeof v==="string"&&/^20\d\d-\d\d-\d\d_/.test(v)&&v.slice(11)===k+"-"+suffix&&
   new Date(v.slice(0,10)).toISOString().slice(0,10)===v.slice(0,10)&&(!i||v.slice(0,10)>=ids[i-1].slice(0,10)));
 }
 check(Array.isArray(files)&&files.length===expected.length+1);
 const fingerprints=new Set();
 for(const file of files){
  check(file instanceof Uint8Array&&file.length>0&&file.length<=10485760);
  fingerprints.add(hash(file));
 }
 check(fingerprints.size===files.length&&expected.every(h=>fingerprints.delete(h)));
 const [proof]=fingerprints;
 // La preuve de régularisation doit provenir de la même lecture que les actes.
 return db.runTransaction(async tx=>{
  const snapshot={projectId:db.projectId,collection:path=>db.collection(path),doc:path=>db.doc(path),runTransaction:fn=>fn(tx)};
  const item=await tx.get(db.doc("projects/"+r.projectId+"/milestones/"+r.proofId));
  check(item.data()?.source==="SHA256 "+proof&&proof!==hash(bytes)&&current(r.projectId)===true);
  if(Object.hasOwn(r,"dossierHash")){
   const review=(await tx.get(db.doc("projects/"+r.projectId+"/milestones/"+r.reviewId))).data();
   check(r.institutional===false&&r.dossierHash===hash(bytes)&&r.proof==="SHA256 "+proof&&
    r.expense===d.expense&&r.invoiceHash===d.invoiceHash&&Number.isSafeInteger(r.amountXof)&&
    r.amountXof>0&&r.amountXof===d.amountXof&&typeof r.opinion==="string"&&r.opinion.trim()&&
    review?.source===r.opinion&&review.actual===1&&current(r.projectId)===true);
  }
  const result=await service.reviewRequest(snapshot,r,bytes);
  check(current(r.projectId)===true&&result.mandates===true&&result.decisionReferenceVerified===true&&result.purchaseMatched===true);
  return {dossier:hash(bytes),proof,documents:files.length,referenceChecked:true,institutional:false};
 },{readOnly:true});
}
