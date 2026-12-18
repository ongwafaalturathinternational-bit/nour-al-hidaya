import { decodeJson, verifyRs256Signature } from "./google-auth.js";

// This is the public project number of wat-connect-staging.
const projectNumber = "180737630773";
const project = "projects/" + projectNumber;
const issuer = "https://firebaseappcheck.googleapis.com/" + projectNumber;
const jwksUrl = "https://firebaseappcheck.googleapis.com/v1/jwks";
const stagingAppId = /^1:180737630773:(?:web|android):[a-f0-9]{6,64}$/;
let cached;
let refresh;

export function readLearningAppIds(value) {
  if (typeof value !== "string" || value.length > 1024) return [];
  const ids = value.split(",").map(item => item.trim());
  return ids.every(id => stagingAppId.test(id)) ? [...new Set(ids)] : [];
}

async function getKeys(now, fetcher) {
  if (cached && cached.until > now) return cached.keys;
  refresh ??= (async () => {
    const response = await fetcher(jwksUrl, {
      // Refuse redirects via response.ok; compatible with the staging Worker runtime.
      redirect: "manual", signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error("app_check_keys_unavailable");
    const result = await response.json();
    if (!Array.isArray(result.keys)) throw new Error("app_check_keys_invalid");
    const maxAge = Number((response.headers.get("cache-control") ?? "").match(/(?:^|,)\s*max-age=(\d+)/i)?.[1] ?? 300);
    cached = { keys: result.keys, until: now + Math.min(maxAge, 3600) };
    return cached.keys;
  })();
  try {
    return await refresh;
  } finally {
    refresh = undefined;
  }
}

export async function verifyLearningAppCheck(token, appIds, options = {}) {
  if (typeof token !== "string" || token.length > 8192 || !Array.isArray(appIds)) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts.every(part => /^[A-Za-z0-9_-]+$/.test(part))) return false;

  const now = Math.floor((options.now ?? Date.now()) / 1000);
  try {
    const header = decodeJson(parts[0]);
    const claims = decodeJson(parts[1]);
    if (header.alg !== "RS256" || header.typ !== "JWT" ||
        typeof header.kid !== "string" || !header.kid || header.kid.length > 256 ||
        claims.iss !== issuer || !Array.isArray(claims.aud) || !claims.aud.includes(project) ||
        !stagingAppId.test(claims.sub ?? "") || !appIds.includes(claims.sub) ||
        !Number.isSafeInteger(claims.exp) || claims.exp <= now ||
        !Number.isSafeInteger(claims.iat) || claims.iat > now || claims.exp <= claims.iat ||
        (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > now))) return false;
    const keys = options.keys ?? await getKeys(now, options.fetch ?? fetch);
    const key = keys.find(item => item?.kid === header.kid && item.kty === "RSA" &&
      (item.use === undefined || item.use === "sig") && (item.alg === undefined || item.alg === "RS256"));
    return Boolean(key) && await verifyRs256Signature(parts, key);
  } catch {
    return false;
  }
}
