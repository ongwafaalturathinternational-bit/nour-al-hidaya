// Adaptation exclusive du paquet Capacitor après vérification du manifeste Web V76.
import {readFileSync,writeFileSync} from "node:fs";
const file="web-dist/nour-al-hidaya.html";
let html=readFileSync(file,"utf8");
function change(before,after){
  if(html.split(before).length!==2)throw Error("Source inattendue : "+before);
  html=html.replace(before,()=>after);
}
change('function offlineReadiness(){',`function bundledNour(){
 return recipeProfile() && location.origin==="https://localhost" &&
   location.pathname==="/nour-al-hidaya.html" &&
   window.Capacitor?.isNativePlatform?.()===true &&
   window.Capacitor?.getPlatform?.()==="android";
}
function offlineReadiness(){`);
change('     const sw=navigator.serviceWorker?.controller;',`     if(bundledNour()){
       show("NH-READY · "+workLabel("Profil local confirmé et page intégrée à l’application.","Local profile confirmed and page bundled.","تم تأكيد الملف المحلي والصفحة مدمجة في التطبيق."));
       return;
     }
     const sw=navigator.serviceWorker?.controller;`);
change('     const reg=await navigator.serviceWorker.getRegistration();',`     const bundled=bundledNour();
     const reg=bundled?null:await navigator.serviceWorker.getRegistration();`);
change('if(!reg?.active){toast("Cache en préparation.', 'if(!bundled&&!reg?.active){toast("Cache en préparation.');
change('history.replaceState(null,"","./nour-al-hidaya#nowelcome");','history.replaceState(null,"",bundled?"./nour-al-hidaya.html#nowelcome":"./nour-al-hidaya#nowelcome");');
change('if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js")','if(!window.Capacitor?.isNativePlatform?.()&&"serviceWorker" in navigator){navigator.serviceWorker.register("sw.js")');
// Use the same connection state for profile, learning, progress and queues.
html=html.replaceAll('globalThis.navigator?.onLine','online()').replaceAll('navigator.onLine','online()');
change('const online=()=>online()!==false;',`let androidDisconnected=false;
const online=()=>!androidDisconnected && navigator.onLine!==false;
async function androidNetworkAbsent(){
 try{
   const bridge=window.Capacitor.Plugins.WatConnectivity;
   const result=await bridge.state();
   return result.absent===true;
 }catch{return null}
}
let monitorNetwork;
window.addEventListener("online",()=>{androidDisconnected=false;clearInterval(monitorNetwork)});
function watchAndroidNetwork(){
 clearInterval(monitorNetwork);
 monitorNetwork=setInterval(async()=>{
   if(!androidDisconnected){clearInterval(monitorNetwork);return}
   if(document.hidden||navigator.onLine===false)return;
   const absent=await androidNetworkAbsent();
   if(absent===false&&androidDisconnected)window.dispatchEvent(new Event("online"));
 },5000);
}
`);
change('  if(online()!==false)try{await user.reload()}catch(e){}',`  const localAllowed=()=>bundledNour()&&WATFirebase.trustedNour===true&&!check&&!loginBusy&&
    current()&&WATFirebase.auth.currentUser?.emailVerified===true;
  const androidRestore=localAllowed();
  if(androidRestore){
    const absent=await androidNetworkAbsent();
    if(!current())return false;
    androidDisconnected=absent===true;
    if(androidDisconnected)watchAndroidNetwork();
  }
  if(online()!==false)try{await user.reload()}catch(e){
    if(bundledNour()&&e?.code!=="auth/network-request-failed"){
      if(current())profileMessage("NH-AUTH · Vérification de session impossible.");
      return false;
    }
  }`);
change('  const offline=online()===false;', '  let offline=online()===false;');
change('    if(offline&&!check&&WATFirebase.trustedNour)await WATFirebase.persistenceReady;',`    const readLocal=async()=>{
      if(!localAllowed())throw Error("session");
      if(!await WATFirebase.persistenceReady)throw Error("storage");
      if(!localAllowed())throw Error("session");
      const doc=await WATFirebase.db.collection("users").doc(id).get({source:"cache"});
      if(!localAllowed()||doc.id!==id||!doc.exists||doc.metadata.hasPendingWrites||
         doc.data().role!=="apprenant"||(doc.data().uid&&doc.data().uid!==id))throw Error("cache");
      return doc;
    };
    if(offline&&!check&&WATFirebase.trustedNour&&!bundledNour())await WATFirebase.persistenceReady;`);
change('    snap=await WATFirebase.db.collection("users").doc(id).get({source:offline&&!check?"cache":"server"});',`    if(offline&&bundledNour()){
      snap=await readLocal();
    }else try{
      snap=await WATFirebase.db.collection("users").doc(id).get({source:offline&&!check?"cache":"server"});
    }catch(err){
      if(!androidRestore||!localAllowed()||!["unavailable","deadline-exceeded"].includes(err?.code))throw err;
      offline=true;
      snap=await readLocal();
      androidDisconnected=true;
    }`);
change('    if(check)return report("NH-UNKNOWN",workLabel("Serveur indisponible.',`    if(offline&&bundledNour()&&!check){
      offlineRestore=error.message==="storage"?"NH-STORAGE":WATFirebase.trustedNour?"NH-CACHE":"NH-DEVICE";
      profileMessage(offlineRestore+" · Profil local non confirmé. Rétablissez le réseau et rouvrez Nour.");
      render();return false;
    }
    if(check)return report("NH-UNKNOWN",workLabel("Serveur indisponible.`);
writeFileSync(file,html);
