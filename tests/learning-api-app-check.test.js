import test from "node:test";
import assert from "node:assert/strict";
import { readLearningAppIds, verifyLearningAppCheck } from "../workers/learning-api/src/app-check.js";

const project = "180737630773";
const web = "1:" + project + ":web:abc123";
const android = "1:" + project + ":android:abc789";
const now = 1787313600000;
const seconds = now / 1000;

test("only staging Web and Android app IDs can be configured", () => {
  assert.deepEqual(readLearningAppIds(web + "," + android), [web, android]);
  assert.deepEqual(readLearningAppIds(web + ",1:595497756883:android:abc789"), []);
  assert.deepEqual(readLearningAppIds(undefined), []);
});

test("App Check requires a signed, current token for the authorized staging app", async () => {
  const pair = await crypto.subtle.generateKey({
    name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256",
  }, true, ["sign", "verify"]);
  const jwk = { ...await crypto.subtle.exportKey("jwk", pair.publicKey), kid: "fictitious-key" };
  const claims = {
    iss: "https://firebaseappcheck.googleapis.com/" + project,
    aud: ["projects/" + project],
    sub: web,
    iat: seconds - 5,
    exp: seconds + 300,
  };
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  async function signed(overrides = {}) {
    const data = encode({ alg: "RS256", typ: "JWT", kid: jwk.kid }) + "." + encode({ ...claims, ...overrides });
    const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, Buffer.from(data));
    return data + "." + Buffer.from(signature).toString("base64url");
  }
  const verify = token => verifyLearningAppCheck(token, [web], { keys: [jwk], now });
  const valid = await signed();
  assert.equal(await verify(valid), true);
  assert.equal(await verify(await signed({ sub: android })), false);
  assert.equal(await verify(await signed({ aud: ["projects/595497756883"] })), false);
  assert.equal(await verify(await signed({ exp: seconds })), false);
  assert.equal(await verify(await signed({ iss: "https://example.invalid" })), false);
  assert.equal(await verify(valid.replace(/\.[^.]+$/, ".aW52YWxpZA")), false);
});
