import learningWorker, { createLearningWorker } from "../workers/learning-api/src/index.js";
import assert from "node:assert/strict";
import test from "node:test";
import { persistVerifiedRegistration, submitAgentRegistration, submitAssistedIntake } from "../workers/learning-api/src/registration-service.js";

test("reuses an atomic receipt after a lost response and rejects changed content", async () => {
  const key = await crypto.subtle.generateKey({name:"HMAC",hash:"SHA-256"},false,["sign"]);
  let batch, commits=0;
  const firestore = {
    async getDocument(collection,id) {
      const row = batch?.find(write=>write.collection===collection && write.id===id);
      if (!row) throw Error("firestore_document_not_found");
      return {fields:Object.fromEntries(Object.entries(row.fields).map(([name,value])=>[
        name, value === null ? {nullValue:null} : {stringValue:value}
      ]))};
    },
    async commitDocuments(writes) {
      commits++;
      batch=writes;
      throw Error("response lost");
    }
  };
  const input={firestore,key,namespace:"test:agent",operationId:"a87160d1-1f0a-4d4c-92b0-63e79f5322bc",
    enrollment:{beneficiaryId:"b",programId:"p",structureId:"s",periodId:"t",status:"active"}};
  const result=await persistVerifiedRegistration(input);
  assert.equal(result.ok,true);
  assert.equal(result.status,"pending");
  assert.deepEqual(batch.map(row=>row.collection),["learningEnrollments","learningRegistrationReceipts","learningAuditLogs"]);
  assert.ok(batch.every(row=>row.operation==="create" && row.precondition.exists===false));
  assert.equal(batch[0].fields.status,"pending");
  assert.deepEqual(await persistVerifiedRegistration(input),result);
  assert.equal((await persistVerifiedRegistration({...input,enrollment:{...input.enrollment,programId:"other"}})).status,409);
  assert.equal(commits,1);
});

test("assisted intake needs no beneficiary account and replays the same private dossier after interruption", async () => {
  const encode = value => value === null ? { nullValue: null }
    : typeof value === "string" ? { stringValue: value }
    : typeof value === "boolean" ? { booleanValue: value }
    : Array.isArray(value) ? { arrayValue: { values: value.map(encode) } }
    : typeof value === "number" ? { integerValue: String(value) }
    : { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)])) } };
  const document = value => encode(value).mapValue;
  const store = new Map();
  const commits = [];
  const scopes = ["learning.beneficiaries.create"];
  const assignment = { assignmentId: "affectation-fictive", active: true, scopeGrants: scopes,
    validFrom: null, validUntil: null, groupIds: ["groupe-fictif"], programIds: ["programme"], structureIds: ["site"] };
  let authorizedGroups = assignment.groupIds;
  let validConsent = false;
  let actor = "agent-fictif";
  const config = { environment: "staging", firebaseProjectId: "wat-connect-staging" };
  const options = {
    assistedIntakeEnabled: true,
    registrationKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    authorizeStaff: async () => ({ ok: true, principal: { uid: actor } }),
    resolveGroup: async (_, groupId) => ({ groupId, programId: "programme", structureId: "site",
      siteId: null, periodId: "periode" }),
    async resolveIntakeConsent({ reference, groupId, actorUid }) {
      assert.equal(groupId, "groupe-fictif");
      assert.equal(actorUid, actor);
      return validConsent ? { verified: true, reference, revision: 2 } : null;
    },
    firestore: {
      runRegistrationTransaction(callback) { return callback(this); },
      async getDocument(collection, id) {
        if (collection === "learningStaffAssignments") return document({ active: true, assignments: [
          { ...assignment, groupIds: authorizedGroups }
        ] });
        const record = store.get(collection + "/" + id);
        if (!record) throw new Error("firestore_document_not_found");
        return document(record);
      },
      async commitDocuments(batch) {
        commits.push(batch);
        for (const row of batch) store.set(row.collection + "/" + row.id, row.fields);
        if (commits.length === 1) throw Error("confirmation perdue");
      }
    }
  };
  const request = new Request("https://example.invalid/intake");
  const input = { displayName: "Bénéficiaire fictif", groupId: "groupe-fictif", consentRef: "consentement-fictif",
    operationId: "a87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
  const submit = (data = input, environment = config) => submitAssistedIntake(request, environment, data, options);
  const url = "http://127.0.0.1:8789/api/learning/registrations/assisted-intake";
  const assistedIntakeRecipe = {
    enabled: true, config, options: {
      ...options,
      authorizeStaff: request => request.headers.get("Authorization") === "Bearer attestation-fictive"
        ? options.authorizeStaff()
        : { ok: false, status: 401, error: "authentication_required" }
    }
  };
  const worker = createLearningWorker({ assistedIntakeRecipe });
  const requestBody = (address = url, data = input, headers = {}) => new Request(address, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer attestation-fictive", ...headers },
    body: JSON.stringify(data)
  });
  assert.equal((await learningWorker.fetch(requestBody(), { WAT_ENABLE_ASSISTED_INTAKE: "true" })).status, 404);
  assert.equal((await worker.fetch(requestBody(url.replace("127.0.0.1", "staging.invalid")))).status, 404);
  assert.equal((await worker.fetch(requestBody(url, input, { Origin: "http://localhost:8789" }))).status, 403);
  assert.equal((await worker.fetch(requestBody(url, input, { Authorization: "" }))).status, 401);
  assert.equal((await worker.fetch(requestBody(url + "?consent=externe"))).status, 400);
  assert.equal((await worker.fetch(new Request(url))).status, 405);
  assert.equal((await worker.fetch(requestBody(url, { ...input, email: "fictif-sans-adresse" }))).status, 400);
  assert.equal((await worker.fetch(requestBody())).status, 409);
  assert.equal((await submit(input, { ...config, environment: "production" })).status, 503);
  assert.equal((await submit({ ...input, email: "exemple@example.invalid" })).status, 409);
  assert.equal((await submit()).error, "registration_consent_unverified");
  assert.equal(commits.length, 0);
  validConsent = true;
  const response = await worker.fetch(requestBody());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const first = await response.json();
  assert.equal(first.status, "pending");
  assert.deepEqual(Object.keys(first).sort(), ["enrollmentId", "status"]);
  assert.deepEqual(await (await worker.fetch(requestBody())).json(), first);
  assert.deepEqual(await submit(), { ok: true, ...first });
  assert.equal(commits.length, 1);
  const [minimal, confidential, enrollment, receipt, audit] = commits[0];
  assert.equal(minimal.collection, "learningBeneficiaries");
  assert.deepEqual(minimal.fields, { status: "active" });
  assert.equal(confidential.collection, "learningBeneficiaryPrivate");
  assert.equal(confidential.fields.displayName, input.displayName);
  assert.equal(confidential.fields.consentProofRevision, 2);
  assert.equal(enrollment.fields.beneficiaryId, confidential.id);
  assert.equal(receipt.fields.enrollmentId, first.enrollmentId);
  assert.doesNotMatch(JSON.stringify([minimal, enrollment, receipt, audit]), /Bénéficiaire fictif|consentement-fictif/);
  assert.equal((await submit({ ...input, displayName: "Autre personne fictive" })).status, 409);
  authorizedGroups = ["groupe-different"];
  assert.equal((await submit()).status, 403);
  assert.equal((await worker.fetch(requestBody())).status, 403);
  authorizedGroups = assignment.groupIds;
  actor = "autre-agent-fictif";
  const distinct = await submit({ ...input, email: "contact@example.invalid" });
  assert.equal(distinct.ok, true);
  assert.notEqual(distinct.enrollmentId, first.enrollmentId);
  assert.equal(commits.length, 2);
  assert.equal(commits[1][1].fields.email, "contact@example.invalid");
  assert.doesNotMatch(JSON.stringify(commits[1].filter(row => row.collection !== "learningBeneficiaryPrivate")),
    /contact@example\.invalid/);
});

test("agent registration checks both perimeters and uses the server group period", async () => {
  const read = "learning.beneficiaries.read", create = "learning.beneficiaries.create";
  const encode = value => value === null ? {nullValue:null}
    : typeof value === "string" ? {stringValue:value}
    : typeof value === "boolean" ? {booleanValue:value}
    : Array.isArray(value) ? {arrayValue:{values:value.map(encode)}}
    : {mapValue:{fields:Object.fromEntries(Object.entries(value).map(([k,v])=>[k,encode(v)]))}};
  const doc = value => encode(value).mapValue;
  const scopes=[read,create];
  const assignment={assignmentId:"assignment",active:true,scopeGrants:scopes,validFrom:null,validUntil:null,
    groupIds:["source-group","target"],programIds:["p"],structureIds:["s"]};
  const documents={
    learningGroups:doc({name:"Group",status:"active",programId:"p",structureId:"s",periodId:"trusted-period"}),
    learningStructures:doc({name:"Center",status:"active",type:"center"}),
    programs:doc({status:"active"}),
    learningStaffAssignments:doc({active:true,assignments:[assignment]})
  };
  let writes;
  const options={
    registrationKey:await crypto.subtle.generateKey({name:"HMAC",hash:"SHA-256"},false,["sign"]),
    authorizeStaff:async (_request,_config,scope)=>scopes.includes(scope)?
      {ok:true,principal:{uid:"agent"}}:{ok:false,status:403,error:"scope_denied"},
    resolveBeneficiary:async()=>({beneficiaryId:"b",enrollmentId:"source",groupId:"source-group",programId:"p",structureId:"s"}),
    firestore:{runRegistrationTransaction(callback){return callback(this)},
      async getDocument(collection){if(documents[collection])return documents[collection];throw Error("firestore_document_not_found")},
      async commitDocuments(batch){writes=batch}}
  };
  const request=new Request("https://example.invalid/agent");
  const input={beneficiaryId:"b",sourceEnrollmentId:"source",groupId:"target",
    operationId:"a87160d1-1f0a-4d4c-92b0-63e79f5322bc"};
  assert.equal((await submitAgentRegistration(request,{}, {...input,periodId:"forged"},options)).status,400);
  documents.learningStaffAssignments=doc({active:true,assignments:[{...assignment,groupIds:["source-group"]}]});
  assert.equal((await submitAgentRegistration(request,{},input,options)).status,403);
  assert.equal(writes,undefined);
  documents.learningStaffAssignments=doc({active:true,assignments:[assignment]});
  assert.equal((await submitAgentRegistration(request,{},input,options)).status,"pending");
  assert.equal(writes[0].fields.periodId,"trusted-period");
  assert.equal(writes[0].fields.groupId,"target");
  assert.equal(writes[2].fields.actorUid,"agent");

  const routeRequest = (route, body = JSON.stringify(input)) =>
    new Request(`https://example.invalid/api/learning/registrations/${route}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });
  const config = { environment: "staging", firebaseProjectId: "wat-connect-staging" };
  writes = undefined;
  for (const agentRegistration of [
    { config, options },
    { enabled: true, config: { ...config, environment: "production" }, options },
    { enabled: true, config: { ...config, firebaseProjectId: "wat-connect" }, options },
    { enabled: true, config, options: {} },
  ]) {
    const disabled = createLearningWorker({ agentRegistration });
    assert.equal((await disabled.fetch(routeRequest("agent"))).status, 503);
  }
  assert.equal(writes, undefined);
  const worker = createLearningWorker({ agentRegistration: { enabled: true, config, options } });
  assert.equal((await worker.fetch(routeRequest("public"))).status, 503);
  assert.equal((await worker.fetch(routeRequest("agent", "{"))).status, 400);
  assert.equal(writes, undefined);
  const response = await worker.fetch(routeRequest("agent"));
  assert.equal(response.status, 200);
  const { enrollmentId, ...body } = await response.json();
  assert.ok(enrollmentId);
  assert.deepEqual(body, { status: "pending" });
  assert.equal(writes[2].fields.actorUid, "agent");

  const firstTransaction = options.firestore.runRegistrationTransaction;
  options.firestore.runRegistrationTransaction = () => assert.fail("Invalid operation opened a transaction");
  const invalid = await worker.fetch(routeRequest("agent", JSON.stringify({
    ...input, operationId: "invalid",
  })));
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: "registration_operation_id_invalid" });
  options.firestore.runRegistrationTransaction = firstTransaction;

  const [savedEnrollment, receipt] = writes;
  const getDocument = options.firestore.getDocument;
  let enrollment = { ...savedEnrollment.fields, status: "active" };
  options.firestore.getDocument = function (collection, id) {
    if (collection === receipt.collection && id === receipt.id) return doc(receipt.fields);
    if (collection === savedEnrollment.collection && id === savedEnrollment.id && enrollment) return doc(enrollment);
    return getDocument.call(this, collection, id);
  };
  writes = undefined;
  const replay = await worker.fetch(routeRequest("agent"));
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), { enrollmentId, status: "pending" });
  assert.equal(writes, undefined);
  enrollment = { ...enrollment, beneficiaryId: "autre-beneficiaire" };
  const mismatched = await worker.fetch(routeRequest("agent"));
  assert.equal(mismatched.status, 503);
  assert.deepEqual(await mismatched.json(), { error: "registration_unavailable" });
  enrollment = null;
  const missing = await worker.fetch(routeRequest("agent"));
  assert.equal(missing.status, 503);
  assert.deepEqual(await missing.json(), { error: "registration_unavailable" });
  assert.equal(writes, undefined);
  options.firestore.getDocument = getDocument;

  let attempts=0, commits=0;
  options.firestore.runRegistrationTransaction=function(callback){attempts++;return callback(this)};
  options.firestore.commitDocuments=async()=>{
    commits++;
    documents.learningStaffAssignments=doc({active:true,assignments:[{...assignment,groupIds:["source-group"]}]});
    throw Error("firestore_document_conflict");
  };
  assert.equal((await submitAgentRegistration(request,{},input,options)).status,403);
  assert.equal(attempts,2);
  assert.equal(commits,1);

  attempts=0;
  documents.learningStaffAssignments=doc({active:true,assignments:[assignment]});
  options.firestore.commitDocuments=async()=>{throw Error("firestore_document_conflict")};
  assert.equal((await submitAgentRegistration(request,{},input,options)).error,"registration_transaction_conflict");
  assert.equal(attempts,2);
});
