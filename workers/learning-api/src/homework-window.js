// Only for the private NH-DO-01 test namespace. Never take the window from the browser.
const valid=id=>typeof id==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
export const scopeKey=g=>JSON.stringify(["recette",g.group,g.enrollment,g.lesson,g.teacher,g.learner,g.mandate]);
export function trialWindow(namespace,links,start,end){
 const rows=structuredClone(links);
 if(!Array.isArray(rows)||rows.length!==2||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||
    end<=start||end-start>7200000||rows.some(g=>g.lesson!=="1"||g.testOnly!==true||
    ![g.teacher,g.learner,g.group,g.enrollment,g.mandate].every(valid)||g.teacher===g.learner)||
    rows[0].teacher!==rows[1].teacher||["group","learner","enrollment","mandate"].some(k=>rows[0][k]===rows[1][k]))throw Error("trial_scope");
 const keys=rows.map(scopeKey);
 // Stable per dedicated trial namespace, even if the operator changes the roster.
 const counter=namespace.idFromName("NH-DO-01/0");
 async function charge(kind,bytes=0){
  if(Date.now()<start||Date.now()>=end)throw Error("expired");
  const response=await namespace.get(counter).fetch("https://private.invalid/budget",{
   method:"POST",body:JSON.stringify({kind,bytes,start,end,keys})
  });
  if(response.status!==204)throw Error("trial_refused");
 }
 return {end,enter:()=>charge("call"),keys:new Set(keys),target:key=>{
  const slot=keys.indexOf(key);
  if(slot<0)throw Error("trial_scope");
  return namespace.idFromName("NH-DO-01/"+slot);
 },mutate:n=>charge("write",n)};
}
export function reserve(storage,{kind,bytes,start,end,keys},now=Date.now){
 return storage.transaction(async tx=>{
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end-start>7200000||
     now()<start||now()>=end||!Number.isSafeInteger(bytes)||bytes<0||bytes>24576||
     !["call","write"].includes(kind))return false;
  const scope=JSON.stringify([start,end,keys]);
  const b=await tx.get("trial-budget")??{scope,calls:0,writes:0,bytes:0};
  if(scope!==b.scope)return false;
  if(kind==="call")b.calls++;
  else {b.writes++;b.bytes+=bytes}
  if(b.calls>100||b.writes>20||b.writes>b.calls||b.bytes>1048576)return false;
  await tx.put("trial-budget",b);
  return true;
 });
}
