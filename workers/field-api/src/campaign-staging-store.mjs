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
    readOriginal:({projectId,evidenceRef,evidenceRevision})=>original("receiving",projectId,evidenceRef,evidenceRevision),
    readProofOriginal:({projectId,proofRef,revision})=>original("returns",projectId,proofRef,revision),
    readFinancialOriginal:({projectId,evidenceRef,revision})=>original("finance",projectId,evidenceRef,revision)};
}
