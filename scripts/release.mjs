// Bumps the version and signs an unlisted release. Usage: npm run release [patch|minor|major].
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { packageSource } from "./package-source.mjs";

const VALID_KINDS = ["patch", "minor", "major"];
const SNAPSHOT_FILES = ["package.json", "package-lock.json", "src/manifest.json"];
const ARTIFACTS_DIR = "web-ext-artifacts";
const METADATA_FILE = "scripts/amo-metadata.json";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const kind = process.argv[2] ?? "patch";
if (!VALID_KINDS.includes(kind)) {
  fail(`Usage: npm run release [${VALID_KINDS.join("|")}] (default: patch)`);
}

if (!process.env.WEB_EXT_API_KEY || !process.env.WEB_EXT_API_SECRET) {
  fail(
    "WEB_EXT_API_KEY and WEB_EXT_API_SECRET must be set to the AMO API keys before running the release.",
  );
}

// Catch missing or malformed reviewer metadata before changing any version file.
JSON.parse(await readFile(METADATA_FILE, "utf8"));

const snapshots = new Map();
for (const file of SNAPSHOT_FILES) {
  snapshots.set(file, await readFile(file, "utf8"));
}

async function restoreSnapshots() {
  for (const [file, contents] of snapshots) {
    await writeFile(file, contents);
  }
}

function run(command, args) {
  execFileSync(command, args, { stdio: "inherit" });
}

let version;
let releaseDir;
let signedFiles;
let submissionStarted = false;
try {
  // Validate the exact source being released before changing any version files.
  run("dagger", ["check", "--progress=report"]);

  const versionOutput = execFileSync("npm", ["version", kind, "--no-git-tag-version"], {
    encoding: "utf8",
  }).trim();
  version = versionOutput.replace(/^v/, "");

  const manifest = JSON.parse(await readFile("src/manifest.json", "utf8"));
  manifest.version = version;
  await writeFile("src/manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);

  run("npm", ["run", "build"]);
  // Isolate each attempt so an older signed file cannot count as this release's result.
  await mkdir(ARTIFACTS_DIR, { recursive: true });
  releaseDir = await mkdtemp(path.join(ARTIFACTS_DIR, `sluice-${version}-`));
  const sourcePackage = await packageSource(version, releaseDir);
  submissionStarted = true;
  run("npx", [
    "web-ext",
    "sign",
    "--channel=unlisted",
    "--amo-metadata",
    METADATA_FILE,
    "--upload-source-code",
    sourcePackage,
    "--approval-timeout=900000",
    "--source-dir",
    "dist",
    "--artifacts-dir",
    releaseDir,
  ]);
  signedFiles = (await readdir(releaseDir))
    .filter((file) => file.endsWith(".xpi"))
    .map((file) => path.join(releaseDir, file));
  if (signedFiles.length === 0) throw new Error("No signed .xpi was downloaded.");
  for (const file of signedFiles) {
    const info = await stat(file);
    if (!info.isFile() || info.size === 0) throw new Error(`Signed .xpi is missing or empty: ${file}`);
  }
} catch (error) {
  await restoreSnapshots();
  if (submissionStarted) {
    console.error(`AMO may already have version ${version}. Inspect it in the Developer Hub before retrying. Keep ${releaseDir} and dist/ for recovery; see docs/release.md.`);
  }
  fail(`Release failed, restored previous version: ${error.message}`);
}

console.log(`Version ${version} signed for unlisted distribution.`);
for (const file of signedFiles) console.log(`Signed .xpi: ${file}`);
console.log("Install in Firefox: about:addons → gear menu → Install Add-on From File. Install future versions the same way without uninstalling.");
