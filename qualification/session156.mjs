import {bornerSession} from "./conservation158.mjs";
// Hôte privé sans écouteur. Seuls les ports sont exposables au poste, jamais les titres de session.
import {bindReview} from "./port-controle.mjs";
import {connecterRecette} from "./mandats-finance.mjs";

export function sessionPort(register,{uid,key,role,until,credentials,current}){
 if(!uid||!key||!Number.isSafeInteger(until)||!["prepare","validate","control"].includes(role)||
    typeof credentials!=="function"||typeof current!=="function")throw Error("session");
 let closed=false;
 const live=()=>!closed&&Date.now()<until&&current()===true;
 const guard=()=>{if(!live()){closed=true;throw Error("session")}};
 const session=Object.freeze({uid,key,role,until,credentials,live});
 const port=bindReview(register,session,key,role);
 async function run(fn){
  guard();
  try{const result=await fn();guard();return result}
  catch(error){
   if(["denied","session"].includes(error.message))closed=true;
   throw Error("operation_unconfirmed");
  }
 }
 const result={matchesScope:value=>live()&&value===key,list:cursor=>run(()=>port.list(cursor)),act:input=>{
  const data=structuredClone(input);
  return run(()=>port.act(data));
 },close(){closed=true},live};
 if(role==="prepare"){
  result.commit=({id,base,bytes})=>run(()=>register.commit(session,{id,base,key,bytes}));
  result.pull=()=>run(()=>register.read(session,key,"prepare"));
 }
 return Object.freeze(result);
}

export async function ouvrirPoste(source,path,config,recette,host){
 host=bornerSession(host);
 if(!Array.isArray(recette)||!recette.includes(host.uid))throw Error("denied");
 const register=await connecterRecette(source,path,config,recette);
 try{
  const port=sessionPort(register,host);
  return Object.freeze({...port,close(){if(port.live())port.close();register.close()}});
 }catch(e){register.close();throw e}
}
