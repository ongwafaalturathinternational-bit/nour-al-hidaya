// Harnais isolé : persistance SQLite et point d’entrée HTTP. Non déployé.
import {DatabaseSync} from 'node:sqlite';
import {HomeworkError} from './homework-service.js';

export function sqliteStore(file){
  const sql=new DatabaseSync(file); let queue=Promise.resolve();
  sql.exec('PRAGMA busy_timeout=0; CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  const db={
    get:k=>{ const r=sql.prepare('SELECT v FROM kv WHERE k=?').get(k); return r?JSON.parse(r.v):undefined; },
    has:k=>Boolean(sql.prepare('SELECT 1 FROM kv WHERE k=?').get(k)),
    set:(k,v)=>sql.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,JSON.stringify(v))
  };
  async function begin(){ for(let i=0;;i++){ try{ return sql.exec('BEGIN IMMEDIATE'); }catch(e){ if(i>200) throw e; await new Promise(r=>setTimeout(r,5)); } } }
  return {
    transaction(fn){ const run=queue.then(async()=>{ await begin(); try{ const out=await fn(db); sql.exec('COMMIT'); return out; }catch(e){ sql.exec('ROLLBACK'); throw e; } }); queue=run.catch(()=>{}); return run; },
    close:()=>sql.close()
  };
}

const status={FORBIDDEN:403,NOT_FOUND:404,ALREADY_EXISTS:409,ALREADY_SUBMITTED:409,ALREADY_CORRECTED:409,REQUEST_REUSED:409,NOT_SUBMITTED:409};
export function homeworkHandler({service,verify}){
  const reply=(code,body)=>new Response(JSON.stringify(body),{status:code,headers:{'content-type':'application/json','cache-control':'no-store'}});
  return async request=>{
    const action=new URL(request.url).pathname.match(/^\/api\/learning\/homework\/(assign|submit|correct|publish|list|result)$/)?.[1];
    if(!action||request.method!=='POST') return reply(404,{error:'NOT_FOUND'});
    const actor=await verify(request).catch(()=>null);
    if(!actor?.uid) return reply(401,{error:'UNAUTHENTICATED'});
    try{
      const raw=await request.text(); if(raw.length>16000) return reply(413,{error:'TOO_LARGE'});
      const body=JSON.parse(raw); if(!body||typeof body!=='object') return reply(400,{error:'INVALID_BODY'});
      return reply(200,await service[action](actor,body));
    }catch(e){
      if(e instanceof HomeworkError) return reply(status[e.code]??400,{error:e.code});
      if(e instanceof SyntaxError) return reply(400,{error:'INVALID_BODY'});
      return reply(500,{error:'UNAVAILABLE'});
    }
  };
}
