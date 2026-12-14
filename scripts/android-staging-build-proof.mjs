import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const stagingPackage = "org.wafaalturath.watconnect.staging";

export function androidStagingBuildProof({ gitSha, badging, signatures, apk }) {
  if (!/^[0-9a-f]{40}$/.test(gitSha)) throw new Error("Révision du paquet Android invalide.");
  const applicationId = badging.match(/^package: name='([^']+)'/m)?.[1];
  const required = process.env.GITHUB_ACTIONS==="true" && process.argv[1]?.endsWith("/android-staging-build-proof.mjs")
    ? stagingPackage+".essai"+process.env.GITHUB_RUN_NUMBER+"r"+process.env.GITHUB_RUN_ATTEMPT : stagingPackage;
  if (applicationId !== required || !/^application-debuggable\s*$/m.test(badging)) {
    throw new Error("Le paquet ne correspond pas à l’application Android de recette.");
  }
  const certificateLines = signatures.split(/\r?\n/).filter(line => /^Signer #\d+ certificate SHA-256 digest: /.test(line));
  const signingCertificateSha256 = certificateLines.map(line => line.split(": ").at(-1).toLowerCase());
  if (!signingCertificateSha256.length || signingCertificateSha256.some(hash => !/^[a-f0-9]{64}$/.test(hash))) {
    throw new Error("Empreinte du certificat Android indisponible.");
  }
  const minimum = badging.match(/^sdkVersion:'(\d+)'/m)?.[1];
  const target = badging.match(/^targetSdkVersion:'(\d+)'/m)?.[1];
  const version = badging.match(/^package: .*versionCode='(\d+)'/m)?.[1];
  const abis = badging.match(/^native-code: (.*)$/m)?.[1]?.replaceAll("'", "").trim().split(/ +/) ?? [];
  if (minimum && Number(minimum)>31) throw new Error("Android 12 exclu par le SDK minimum");
  return {
    ...(minimum ? {minSdk:Number(minimum), targetSdk:target?Number(target):null,
      versionCode:version?Number(version):null, nativeAbis:abis} : {}),
    gitSha, applicationId, buildType: "debug",
    apkSha256: createHash("sha256").update(apk).digest("hex"),
    signingCertificateSha256
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [gitSha, badgingPath, signaturePath, apkPath, outputPath] = process.argv.slice(2);
  const metadata = androidStagingBuildProof({
    gitSha, badging: readFileSync(badgingPath, "utf8"), signatures: readFileSync(signaturePath, "utf8"),
    apk: readFileSync(apkPath)
  });
  writeFileSync(outputPath, JSON.stringify(metadata, null, 2) + "\n");
}
