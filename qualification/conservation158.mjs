// L’hôte fournit une décision en lecture synchrone, jamais le navigateur.
// Échéances absolues déjà décidées. Pas de prolongation implicite ni de purge.
export function bornerSession(host,clock=Date.now){
 const {uid,key,role,until,current,retention}=host;
 const deny=()=>{throw Error("denied")};
 if(typeof retention!=="function"||typeof current!=="function"||!Number.isSafeInteger(until))deny();
 function stamp(){
  const p=retention();
  if(!p||p.testOnly!==true||p.active!==true||p.approved!==true||p.revoked!==false||p.revokedAt!=null||
     p.scope!==key||p.uid!==uid||p.role!==role||!Number.isSafeInteger(p.revision)||p.revision<1||
     typeof p.reference!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(p.reference))deny();
  const windows=[p.revisionsUntil,p.receiptsUntil,p.auditUntil,p.originalsUntil];
  if(!windows.every(Number.isSafeInteger)||!Number.isSafeInteger(p.start)||
    p.start>clock()||clock()>=Math.min(...windows,until)||
    (role==="prepare"&&p.encryptedOriginals!==true))deny();
  return [p.reference,p.revision,p.start,...windows];
 }
 const initial=stamp(),expiry=Math.min(until,...initial.slice(3));
 let closed=false;
 return Object.freeze({...host,until:expiry,current(){
  if(closed)return false;
  try{
   if(current()===true&&stamp().every((v,i)=>v===initial[i]))return true;
  }catch{}
  closed=true;return false;
 }});
}
