import {lecteur,connecterRecette} from "./mandats-finance.mjs";
import {DatabaseSync} from "node:sqlite";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const {createFirestoreRestClient}=await import(pathToFileURL(resolve(process.argv[2],"workers/learning-api/src/firestore-rest.js")));
const db=new DatabaseSync(":memory:");
db.exec("create table mandates(actor text,scope text,role text,start integer,stop integer,active integer,primary key(actor,scope))");
const now=Date.now();
db.prepare("insert into mandates values(?,?,?,?,?,1)").run("TEST-FICTIF","ESSAI","validate",now-1000,now+60000);
const fields={active:{booleanValue:true},testOnly:{booleanValue:true},scopes:{arrayValue:{values:["finance.manage","finance.validate","finance.control.read"].map(stringValue=>({stringValue}))}}};
const doc={name:"projects/wat-connect-staging/databases/(default)/documents/staffAccess/TEST-FICTIF",fields};
let calls=0;
const client=createFirestoreRestClient({environment:"staging",firebaseProjectId:"wat-connect-staging"},{
 getAccessToken:async()=>({accessToken:"fictif",expiresAt:now/1000+120}),
 fetch:async(url,init)=>{
  assert.equal(init.method??"GET","GET");assert(url.endsWith("/staffAccess/TEST-FICTIF"));calls++;
  return Response.json(doc);
 }
});
const read=lecteur(db,client,["TEST-FICTIF"]);
await assert.rejects(read("autre","ESSAI"));assert.equal(calls,0);
const run=()=>read("TEST-FICTIF","ESSAI");
assert.deepEqual((await run()).scopes,["finance.validate"]);
await assert.rejects(read("TEST-FICTIF","autre"));
fields.testOnly.booleanValue=false;await assert.rejects(run());fields.testOnly.booleanValue=true;
doc.name+="X";await assert.rejects(run());doc.name=doc.name.slice(0,-1);
db.exec("update mandates set stop=0");await assert.rejects(run());
await assert.rejects(connecterRecette("",":memory:",{environment:"production"},[]));
db.close();console.log("Lecture REST isolée, identité, mandat et refus OK");
