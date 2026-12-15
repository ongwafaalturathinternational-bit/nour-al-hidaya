import { validFinanceDate } from "../../finance-api/src/register-validation.mjs";
import { activePortalGrant } from "./portal-firestore.mjs";

const project="wat-connect-staging";
const readScope="governance.correspondence.read";
const editScope="governance.correspondence.draft";
const fail=status=>({status});
const validId=value=>typeof value==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(value);
const bytes=a=>Array.isArray(a)&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
function envelope(value){
  if(typeof value!=="string"||value.length>700000)return false;
  try{
    const data=JSON.parse(value);
    return Array.isArray(data)&&data.length===3&&data.every(bytes)&&data[0].length===16&&
      data[1].length===12&&data[2].length>=17&&JSON.stringify(data)===value;
  }catch{return false}
}

// Même périmètre que le lecteur institutionnel. Aucun accès Firestore direct par le navigateur.
export function createCorrespondenceDraftStore({app,getFirestore,currentDate,serverTimestamp}){
  if(app?.options?.projectId!==project||!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??""))
    throw Error("Émulateur Firestore de recette requis");
  const db=getFirestore(app);
  return draftExchange(db,currentDate,serverTimestamp);
}

export function draftExchange(db,currentDate,serverTimestamp) {
  return async function exchange(uid,command){
    if(!validId(uid))return fail(403);
    if(command!==null&&(!command||Object.keys(command).sort().join()!=="expected,record"||
      !Number.isSafeInteger(command.expected)||command.expected<0||!envelope(command.record)))return fail(400);
    return db.runTransaction(async tx=>{
      const date=currentDate();
      if(!validFinanceDate(date))return fail(503);
      const load=async path=>(await tx.get(db.doc(path))).data();
      const staff=await load("staffAccess/"+uid);
      const grants=await load("governancePortalGrants/"+uid);
      if(staff?.active!==true||!validId(staff.role)||!Array.isArray(staff.scopes)||
          grants?.active!==true||!Array.isArray(grants.authorities)||grants.authorities.length>10)return fail(403);
      const allowed=grants.authorities.filter(g=>activePortalGrant(g,date)&&
        [readScope,editScope].every(s=>staff.scopes.includes(s)&&g.scopes.includes(s)));
      // Aucune sélection arbitraire d’autorité en cas de mandats multiples.
      if(allowed.length!==1)return fail(403);
      const authority=allowed[0].authority;
      const path="governanceDraftOwners/"+uid+"/authorities/"+authority+"/roles/"+staff.role;
      const head=await load(path);
      const revision=head?.revision??0;
      if(head&&(!Number.isSafeInteger(revision)||revision<1||!envelope(head.record)))return fail(503);
      if(command===null)return {status:200,revision,record:head?.record??null};
      if(command.expected!==revision)return fail(409);
      const next=revision+1;
      tx.set(db.doc(path),{revision:next,record:command.record,updatedAt:serverTimestamp()});
      tx.create(db.doc(path+"/history/"+next),{actor:uid,revision:next,authority,updatedAt:serverTimestamp()});
      return {status:200,revision:next};
    });
  };
}

export function createDraftHandler({verifyStaffContext,exchange}){
  return async (request,env)=>{
    const respond=(status,data={})=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
    if(env?.WAT_ENV!=="staging"||env.FIREBASE_PROJECT_ID!==project||env.WAT_ENABLE_DRAFTS!=="true")return respond(503);
    const url=new URL(request.url);
    if(url.pathname!=="/api/institutional/draft"||url.search)return respond(404);
    if(!["GET","POST"].includes(request.method))return respond(405);
    try{
      const ctx=await verifyStaffContext(request);
      if(!ctx?.auth?.uid||!ctx.app?.appId)return respond(403);
      let command=null;
      if(request.method==="POST"){
        if(request.headers.get("Content-Type")!=="application/json")return respond(415);
        const length=Number(request.headers.get("Content-Length"));
        if(!Number.isInteger(length)||length<=0||length>700100)return respond(413);
        try{command=await request.json()}catch{return respond(400)}
        if(!command)return respond(400);
      }
      const {status,...result}=await exchange(ctx.auth.uid,command);
      return respond(status,status===200?result:{});
    }catch{return respond(503)}
  };
}
