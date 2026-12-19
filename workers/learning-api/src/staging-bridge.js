// Staging only. Reuse the institutional runtime unchanged; no implicit route activation.
import learning, { privateLearningRoute, historyPattern, sessionRegisterPattern } from "./index.js";
import { readServerConfig } from "./config.js";
import { readLearningAppIds } from "./app-check.js";

export const origin = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
export const account = "wat-staging-nour@wat-connect-staging.iam.gserviceaccount.com";
export const writeAccount = "wat-staging-nour-write@wat-connect-staging.iam.gserviceaccount.com";
const writeFlags = new Set(["WAT_ENABLE_NOUR_CONSENT_CAPTURE","WAT_ENABLE_NOUR_CONSENT_VERIFY","WAT_ENABLE_ASSISTED_INTAKE","WAT_ENABLE_ADMISSION_DECISION","WAT_ENABLE_LEARNING_SESSIONS","WAT_ENABLE_LEARNING_ATTENDANCE"]);
const project = "wat-connect-staging";
const flagsToScope = Object.freeze({
  WAT_ENABLE_ASSISTED_INTAKE:"learning.beneficiaries.create",
  WAT_ENABLE_NOUR_CONSENT_CAPTURE:"learning.beneficiaries.consent.capture",
  WAT_ENABLE_NOUR_CONSENT_VERIFY:"learning.beneficiaries.consent.verify",
  WAT_ENABLE_ADMISSION_REVIEW:"learning.enrollments.review",
  WAT_ENABLE_ADMISSION_DECISION:"learning.enrollments.decide",
  WAT_ENABLE_ADMISSION_DUPLICATES:"learning.enrollments.duplicate.review",
  WAT_ENABLE_LEARNING_SESSIONS:"learning.sessions.manage",
  WAT_ENABLE_LEARNING_ATTENDANCE:"learning.attendance.manage",
  WAT_ENABLE_NOUR_DIRECTORY:"learning.enrollments.read",
});
const readFlags = new Set(["WAT_ENABLE_ADMISSION_REVIEW","WAT_ENABLE_NOUR_DIRECTORY"]);
const keyFlags = new Set(["WAT_ENABLE_AGENT_REGISTRATION","WAT_ENABLE_ASSISTED_INTAKE",
  "WAT_ENABLE_NOUR_CONSENT_CAPTURE","WAT_ENABLE_NOUR_CONSENT_VERIFY",
  "WAT_ENABLE_LEARNING_SESSIONS","WAT_ENABLE_LEARNING_ATTENDANCE"]);
const headers = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const empty = status => new Response(null,{status,headers});
function isolated(env,flag,pedagogyRead=false) {
  if (env?.WAT_ENV !== "staging" || env.FIREBASE_PROJECT_ID !== project || env[flag] !== "true") return null;
  const writing = !readFlags.has(flag) && !pedagogyRead;
  if(pedagogyRead && (!["WAT_ENABLE_LEARNING_ATTENDANCE","WAT_ENABLE_LEARNING_SESSIONS"].includes(flag) || env.WAT_NOUR_RECIPE_WRITE !== "true")) return null;
  if(writing && (!writeFlags.has(flag) || env.WAT_NOUR_RECIPE_WRITE !== "true")) return null;
  const expected = writing ? writeAccount : account;
  const email = String((writing ? env.WAT_LEARNING_WRITE_CLIENT_EMAIL : env.WAT_LEARNING_FIREBASE_CLIENT_EMAIL) ?? "").trim();
  if(email !== expected || email === String(env.WAT_GOVERNANCE_FIREBASE_CLIENT_EMAIL ?? "").trim() ||
      email === String(env.WAT_GOVERNANCE_READ_CLIENT_EMAIL ?? "").trim()) return null;
  const input = {
    WAT_ENV:"staging", FIREBASE_PROJECT_ID:project, FIREBASE_CLIENT_EMAIL:expected,
    FIREBASE_PRIVATE_KEY:writing ? env.WAT_LEARNING_WRITE_PRIVATE_KEY : env.WAT_LEARNING_FIREBASE_PRIVATE_KEY,
    ...((writing || pedagogyRead) ? {WAT_NOUR_RECIPE_WRITE:"true"} : {}),
    WAT_LEARNING_APPCHECK_APP_IDS:env.WAT_LEARNING_APPCHECK_APP_IDS,
    WAT_REGISTRATION_HMAC_HEX:writing ? env.WAT_REGISTRATION_HMAC_HEX : undefined,
    [flag]:"true",
  };
  if(!readServerConfig(input,{requireTurnstile:false}).ok ||
      !readLearningAppIds(input.WAT_LEARNING_APPCHECK_APP_IDS).length ||
      (!pedagogyRead && keyFlags.has(flag) && !/^[a-f0-9]{64}$/i.test(input.WAT_REGISTRATION_HMAC_HEX ?? ""))) return null;
  return Object.freeze(input);
}
export function createNourStagingBridge(fallback, learningApi=learning) {
  return { async fetch(request,env) {
    const url=new URL(request.url);
    const flag=privateLearningRoute(url.pathname);
    const config=url.pathname==="/api/learning/office-config.js";
    if(!flag&&!config) return fallback.fetch(request,env);
    if(url.origin!==origin || (request.headers.has("Origin")&&request.headers.get("Origin")!==origin)) return empty(403);
    if(config) {
      if(request.method!=="GET")return empty(405);
      if(url.search)return empty(400);
      const scopes=Object.entries(flagsToScope).filter(([f])=>isolated(env,f)).map(([,s])=>s);
      return new Response("window.WAT_NOUR_AVAILABLE_SCOPES=Object.freeze("+JSON.stringify(scopes)+");window.WAT_ENABLE_NOUR_OFFICE=window.WAT_NOUR_AVAILABLE_SCOPES.length>0;",
        {headers:{...headers,"Content-Type":"application/javascript; charset=utf-8"}});
    }
    const pedagogyRead=historyPattern.test(url.pathname)||sessionRegisterPattern.test(url.pathname);
    if(url.search&&!readFlags.has(flag)&&!pedagogyRead)return empty(400);
    if(!env || env[flag]!=="true")return empty(404);
    const expected=readFlags.has(flag)||pedagogyRead?"GET":"POST";
    if(request.method!==expected)return empty(405);
    if(Number(request.headers.get("Content-Length"))>65536)return empty(413);
    const input=isolated(env,flag,pedagogyRead);
    if(!input)return empty(503);
    try { return await learningApi.fetch(request,input); } catch {return empty(503);}
  }};
}

