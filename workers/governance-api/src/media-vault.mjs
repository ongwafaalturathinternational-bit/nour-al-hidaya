// Local, sans accès réseau. Aucun point de diffusion HTTP.
import {createHash,randomBytes,createCipheriv,createDecipheriv} from "node:crypto";
import {spawn} from "node:child_process";
const sha=b=>createHash("sha256").update(b).digest("hex");
const formats={
  "application/pdf":b=>b.subarray(0,5).toString()==="%PDF-",
  "image/jpeg":b=>b.subarray(0,3).toString("hex")==="ffd8ff",
  "image/png":b=>b.subarray(0,8).toString("hex")==="89504e470d0a1a0a",
  "video/mp4":b=>b.subarray(4,8).toString()==="ftyp" && ["isom","mp41","mp42"].includes(b.subarray(8,12).toString())
};
export function scanLocal(bytes){
  return new Promise(resolve=>{
    const proc=spawn("clamscan",["--stdout","--no-summary","--alert-exceeds-max=yes","-"],{timeout:30000});
    let log="",failed=false;
    proc.stdout.on("data",b=>{log=(log+b).slice(-1024)});
    proc.stderr.on("data",()=>{failed=true});
    proc.on("error",()=>resolve("unavailable"));
    proc.stdin.on("error",()=>{failed=true});
    proc.on("close",n=>resolve(n===1?"blocked":n===0&&!failed&&/^stdin: OK$/.test(log.trim())?"clean":"unavailable"));
    proc.stdin.end(bytes);
  });
}
export function seal({key,bytes,type,reference}){
  if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>20*1024*1024||
     !Object.hasOwn(formats,type)||!formats[type](bytes)||!/^[-A-Za-z0-9]{8,80}$/.test(reference))throw Error("Format ou référence refusé");
  const iv=randomBytes(12),digest=sha(bytes),cipher=createCipheriv("aes-256-gcm",key,iv);
  cipher.setAAD(Buffer.from(JSON.stringify([reference,type,digest])));
  const encrypted=Buffer.concat([cipher.update(bytes),cipher.final()]);
  return {reference,type,digest,iv,encrypted,tag:cipher.getAuthTag(),state:"quarantine"};
}
export async function inspect(key,entry,rights,scanner=scanLocal){
  const {iv,tag,reference,type,digest,encrypted}=entry;
  const decipher=createDecipheriv("aes-256-gcm",key,iv);
  decipher.setAAD(Buffer.from(JSON.stringify([reference,type,digest])));
  decipher.setAuthTag(tag);
  const bytes=Buffer.concat([decipher.update(encrypted),decipher.final()]);
  try{
    if(sha(bytes)!==digest)throw Error("Empreinte incorrecte");
    const scan=await scanner(bytes);
    const reviewed=rights?.digest===digest && rights.reference===reference &&
      rights.diffusion===true && rights.independentReview===true && rights.formatVerified===true;
    return {digest,scan,state:scan==="clean"&&reviewed?"awaiting-editorial-approval":"quarantine"};
  }finally{bytes.fill(0)}
}
