import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const html=readFileSync("nour-al-hidaya.html","utf8");
const src="({"+html.slice(html.indexOf("async signup(){"),html.indexOf("  mode(){",html.indexOf("async signup(){")))+"}).signup()";
for(const [code,expected,failDelete] of [
 ["permission-denied","NH-WRITE-DENIED · NH-CANCELLED"],
 ["permission-denied","NH-WRITE-DENIED · NH-CHECK-AUTH",true],
 ["session","NH-SESSION · NH-CHECK-AUTH"],
 ["unavailable","NH-WRITE-NET · NH-CHECK-AUTH"],
 ["unauthenticated","NH-WRITE-AUTH · NH-CHECK-AUTH"],
 ["private","NH-WRITE-UNKNOWN · NH-CHECK-AUTH"]
])test(expected,async()=>{
 let message="",deleted=0,mails=0,writes=0;
 const user={uid:"test",delete:async()=>{deleted++;if(failDelete)throw Error()},sendEmailVerification:async()=>mails++};
 const auth={currentUser:null,async createUserWithEmailAndPassword(){if(code!=="session")this.currentUser=user;return {user}},async signOut(){this.currentUser=null}};
 const db={collection:()=>({doc:()=>({set:async()=>{writes++;throw {code,message:"private"}}})})};
 const WATFirebase={auth,db,ready:true};
 await vm.runInNewContext(src,{window:{WATFirebase},WATFirebase,checkingProfile:false,signupBusy:false,loginBusy:false,
 $:id=>({value:id==="#se"?"test@example.invalid":"synthetic"}),firebase:{firestore:{FieldValue:{serverTimestamp:()=>0}}},
 R:{},render(){},profileMessage:m=>message=m,workLabel:x=>x});
 assert.ok(message.startsWith(expected+" · "),message);
 assert.doesNotMatch(message,/private|example.invalid/);
 assert.equal(deleted,Number(code==="permission-denied"));assert.equal(mails,0);
 assert.equal(writes,Number(code!=="session"));assert.equal(auth.currentUser,null);
});
