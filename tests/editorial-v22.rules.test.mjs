import test from "node:test";
import assert from "node:assert/strict";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import {createEditorialStore} from "../workers/governance-api/src/editorial.mjs";

test("Émulateur : publication atomique, retrait de droit, concurrence et retrait public",async()=>{
  const app=initializeApp({projectId:"wat-connect-staging"},"editorial-v22");
  try{
    const store=createEditorialStore({app,getFirestore,clock:()=>new Date("2027-05-01T00:00:00Z")});
    const db=getFirestore(app), id="redaction-0001", author="redaction-a", reviewer="redaction-b",publisher="redaction-c";
    for(const uid of [author,reviewer,publisher]){
      const scopes=["read","draft","submit","approve","publish","archive","restore"].map(x=>"editorial."+x);
      await db.doc("staffAccess/"+uid).set({active:true,scopes});
      await db.doc("editorialGrants/"+uid).set({active:true,scopes,start:"2027-01-01",end:"2028-01-01"});
    }
    const send=(uid,action,expected,extra={})=>store.execute(uid,{id,action,expected,...extra});
    const title={fr:"Exemple",ar:"مثال",en:"Example"};
    const content={type:"news",programme:"",title,body:title,date:"2027-05-01"};
    assert.equal((await send(author,"draft",0,{content})).revision,1);
    const read=async revision=>store.execute(reviewer,{action:"read",id,revision});
    assert.deepEqual((await read(1)).content,content);
    assert.equal((await read(2)).status,400);
    await send(author,"submit",1);
    assert.equal((await send(author,"approve",2)).status,403);
    await send(reviewer,"approve",2);
    assert.equal((await store.read()).records.length,0);
    const access=db.doc("staffAccess/"+reviewer);
    await access.update({active:false});
    assert.equal((await read(1)).status,403);
    assert.equal((await send(reviewer,"publish",3)).status,403);
    assert.equal((await send(publisher,"publish",3)).status,403);
    await access.update({active:true});
    assert.equal((await send(reviewer,"publish",3)).status,403);
    const results=await Promise.all([send(publisher,"publish",3),send(publisher,"publish",3)]);
    assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
    assert.deepEqual((await store.read()).records,[{...content,id,revision:4}]);
    await send(author,"draft",4,{content:{...content,title:{...title,fr:"Révision"}}});
    assert.equal((await store.read()).records[0].title.fr,"Exemple");
    await send(reviewer,"archive",5);
    assert.equal((await store.read()).records.length,0);
    assert.equal((await send(author,"restore",6,{source:4})).state,"draft");
    assert.equal((await store.read()).records.length,0);
    assert.equal((await read(4)).current,7);
    assert.equal((await read(4)).actor,undefined);
    assert.equal((await db.doc("editorialHistory/"+id+"_4").get()).data().state,"published");
  }finally{await deleteApp(app)}
});
