import { createAgendaSessionVerifier } from "../../agenda-api/src/firebase-session.mjs";

const project = "wat-connect-staging";
const keys = (o,s) => o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).sort().join(",") === s;
const localized = (o,n) => keys(o,"ar,en,fr") && Object.values(o).every(v => typeof v === "string" && v.trim() && v.length<=n);
const programmes = ["nour-al-hidaya","ramadan-solidaire","tabaski","soutien-scolaire","sante-communautaire","seminaire-jeunes-filles","couture"];
const valid = c => keys(c,"body,date,programme,title,type") && localized(c.title,120) && localized(c.body,2500)
  && /^\d{4}-\d{2}-\d{2}$/.test(c.date) && Number.isFinite(Date.parse(c.date)) && new Date(c.date).toISOString().slice(0,10)===c.date
  && (c.type==="programme" ? programmes.includes(c.programme) : ["news","partnership","volunteer"].includes(c.type) && c.programme==="");
const steps = {
  draft:[null,"draft","submitted","approved","published","archived"],
  submit:["draft"], approve:["submitted"], publish:["approved"], archive:["published","draft","submitted","approved"], restore:["archived","published","draft"]
};
const states = {draft:"draft",submit:"submitted",approve:"approved",publish:"published",archive:"archived",restore:"draft"};
const deny = status => ({status});
const identifier = x => typeof x==="string" && /^[A-Za-z0-9-]{8,80}$/.test(x);
export function editorialTransition(head, command, uid, scopes, prior) {
  const {action,id,expected} = command;
  const shape = action==="draft" ? "action,content,expected,id" : action==="restore" ? "action,expected,id,source" : "action,expected,id";
  if ((head && head.id!==id) || typeof action!=="string" || !keys(command,shape) || !identifier(id) || !Object.hasOwn(steps,action) ||
      !Number.isSafeInteger(expected) || expected<0 || expected>=Number.MAX_SAFE_INTEGER) return deny(400);
  if (!scopes.includes("editorial."+action)) return deny(403);
  if ((head?.revision ?? 0)!==expected || !steps[action].includes(head?.state ?? null)) return deny(409);
  if (["submit","draft"].includes(action) && head && head.author!==uid) return deny(403);
  if (["approve","publish"].includes(action) && (head.author===uid || head.originator===uid)) return deny(403);
  const edit = action==="draft" || action==="restore";
  if (action==="restore" && (!Number.isSafeInteger(command.source) || command.source<1 || command.source>=expected ||
      prior?.id!==id || prior?.revision!==command.source)) return deny(409);
  const content = action==="draft" ? command.content : action==="restore" ? prior.content : head.content;
  if (!valid(content)) return deny(400);
  if (action==="publish" && (!head.reviewer || uid===head.reviewer || head.reviewer===head.author)) return deny(403);
  return {status:200,next:{id,revision:expected+1,state:states[action],content,
    author:edit?uid:head.author, originator:action==="restore" ? (prior.originator??prior.author) : action==="draft" ? uid : (head.originator??head.author), reviewer:edit?null:action==="approve"?uid:head.reviewer,
    actor:uid,action,source:command.source??null}};
}

export function createEditorialStore({app,getFirestore,clock=()=>new Date()}) {
  if (app?.options?.projectId!==project || !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??""))
    throw new Error("Émulateur staging requis");
  const db=getFirestore(app), feed=db.doc("editorialPublic/current");
  const empty=()=>({schema:"wat-editorial-public/v2",revision:0,records:[]});
  return {
    async read(){ return (await feed.get()).data() ?? empty(); },
    async execute(uid,cmd) {
      if (!identifier(cmd?.id) || !/^[\w-]{1,128}$/.test(uid)) return deny(400);
      return db.runTransaction(async tx=>{
        const at=clock().toISOString(), id=cmd.id;
        const ref=db.doc("editorialHeads/"+id);
        const version=n=>db.doc("editorialHistory/"+id+"_"+n);
        const staff=(await tx.get(db.doc("staffAccess/"+uid))).data();
        const grant=(await tx.get(db.doc("editorialGrants/"+uid))).data();
        if (staff?.active!==true || grant?.active!==true || !Array.isArray(staff.scopes) || !Array.isArray(grant.scopes) ||
           !(Date.parse(grant.start)<=Date.parse(at) && Date.parse(at)<Date.parse(grant.end))) return deny(403);
        const scopes=staff.scopes.filter(s=>grant.scopes.includes(s));
        const head=(await tx.get(ref)).data();
        if(cmd.action==="read"){
          if(!scopes.includes("editorial.read")) return deny(403);
          if(!keys(cmd,"action,id") && !keys(cmd,"action,id,revision")) return deny(400);
          if(!head) return deny(404);
          const n=cmd.revision??head.revision;
          if(!Number.isSafeInteger(n)||n<1||n>head.revision) return deny(400);
          const record=n===head.revision?head:(await tx.get(version(n))).data();
          if(record?.id!==id || record.revision!==n || !valid(record.content)) return deny(409);
          return {status:200,id,revision:n,current:head.revision,state:record.state,content:record.content,at:record.at};
        }
        const prior=cmd.action==="restore" && Number.isSafeInteger(cmd.source) ? (await tx.get(version(cmd.source))).data() : null;
        if(cmd.action==="publish" && head?.state==="approved"){
          if(!/^[A-Za-z0-9_-]{1,128}$/.test(head.reviewer)) return deny(403);
          const reviewer=(await tx.get(db.doc("staffAccess/"+head.reviewer))).data();
          const approval=(await tx.get(db.doc("editorialGrants/"+head.reviewer))).data();
          if(![reviewer,approval].every(g=>g?.active===true && Array.isArray(g.scopes) && g.scopes.includes("editorial.approve")) ||
             !(Date.parse(approval.start)<=Date.parse(at) && Date.parse(at)<Date.parse(approval.end))) return deny(403);
        }
        const result=editorialTransition(head,cmd,uid,scopes,prior);
        if (!result.next) return result;
        const next={...result.next,at};
        if (["publish","archive"].includes(cmd.action)) {
          const current=(await tx.get(feed)).data() ?? empty();
          if (cmd.action==="archive" && !current.records.some(r=>r.id===id)) return deny(409);
          const records=current.records.filter(r=>r.id!==id);
          if(cmd.action==="publish") records.push({id,revision:next.revision,...next.content});
          if(records.length>40 || new TextEncoder().encode(JSON.stringify(records)).length>850000) return deny(409);
          tx.set(feed,{...empty(),revision:current.revision+1,records});
        }
        tx.create(version(next.revision),next);
        tx.set(ref,next);
        return {status:200,revision:next.revision,state:next.state};
      });
    }
  };
}

export function createEditorialHandler({store,verifyAppCheck,...session}) {
  const authenticate=createAgendaSessionVerifier(session);
  return async (req,env)=>{
    const url=new URL(req.url);
    const respond=(status,data={})=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
    if(env?.WAT_ENV!=="staging" || env.FIREBASE_PROJECT_ID!==project || env.WAT_ENABLE_EDITORIAL!=="true") return respond(503);
    try{
      if(url.pathname==="/api/editorial/public" && req.method==="GET") return respond(200,await store.read());
      if(url.pathname!=="/api/editorial/manage" || req.method!=="POST") return respond(404);
      const token=req.headers.get("X-Firebase-AppCheck");
      if(!token || await verifyAppCheck(token,project)!==true) return respond(403);
      const user=await authenticate(req);
      if(!user) return respond(401);
      if(req.headers.get("content-type")?.split(";")[0]!=="application/json") return respond(415);
      const body=await req.text();
      if(body.length>32000) return respond(413);
      let cmd;
      try{cmd=JSON.parse(body)}catch{return respond(400)}
      const result=await store.execute(user.uid,cmd);
      return respond(result.status,result);
    }catch{return respond(503)}
  };
}
