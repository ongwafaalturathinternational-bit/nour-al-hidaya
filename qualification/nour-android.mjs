// Adaptation exclusive du paquet Capacitor après vérification du manifeste Web V72.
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
writeFileSync(file,html);
