// Module serveur privé. Aucun point d'entrée public et aucune activation à l'import.
import {getFirestore,FieldValue} from "firebase-admin/firestore";
import {getAuth} from "firebase-admin/auth";
import {getAppCheck} from "firebase-admin/app-check";
import {privateStagingReader,campaignSources} from "./campaign-staging-store.mjs";
import {preparePrivateCampaignService} from "./campaign-service.mjs";

export function createStagingCampaignService({app,configuration,originals,allowedAppIds,receiptKey}={}){
  if(configuration?.WAT_ENABLE_CAMPAIGNS!=="true"||app?.options?.projectId!=="wat-connect-staging"||
     receiptKey?.type!=="secret"||receiptKey.algorithm?.name!=="HMAC"||
     receiptKey.algorithm.hash?.name!=="SHA-256"||receiptKey.algorithm.length<256||
     receiptKey.extractable!==false||!receiptKey.usages.includes("sign"))throw Error("campaign_service_disabled");
  const reader=privateStagingReader(app,getFirestore(app),configuration);
  const fetch=preparePrivateCampaignService({app,getFirestore:reader,getAuth,getAppCheck,allowedAppIds,
    serverTimestamp:FieldValue.serverTimestamp,receiptKey,...campaignSources({originals})});
  return Object.freeze({fetch});
}
