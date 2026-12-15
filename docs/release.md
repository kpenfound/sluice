# Release checks

The automated gate is `dagger check --progress=report`: all unit tests, TypeScript checking and `web-ext lint` on the built extension. The release script runs this gate before changing versions. Live Firefox checks below are owner steps; automated checks do not establish browser acceptance.

## Firefox smoke checks

Use a disposable Firefox 142+ profile with test tabs. With Node 24/npm 11, run `npm ci`, `npm run build` and `npm start` to load a temporary extension in an isolated profile. Temporary installations support the behavior checks but do not verify signed installation or persistence through a browser restart.

- Accept the new-tab override. Confirm one Default bucket followed by the Stale entry, Settings and a useful empty state. Open tabs and Recently closed both start collapsed and expand independently; after a page reload, both start collapsed again.
- Queue a web page into Default with Alt+Shift+S and Enter. Rename Default in Settings; confirm the new name in the launcher and popup, with its item and remembered selection intact. Reject a blank rename without changing the bucket.
- Add a second bucket in Settings. Queue the same URL with a tracking parameter into that bucket; confirm one item remains with its original age and the selected bucket is remembered.
- Queue items in different timed riffles. Confirm a single queue ordered by soonest due, with each item's riffle shown. Defer an item from 1mo to Stale; it leaves the timed queue and appears under the Stale entry with its bucket name. Search across buckets and Stale. Tab to Defer and Resolve and press Enter; each performs its labeled action. Check the displayed keyboard shortcuts and native select controls.
- Open the popup, launcher and options together. Add and revisit different items concurrently. Keep an unfinished settings form open while changing tabs; its draft should survive unrelated background updates.
- Add a past pause, schedule a pause, edit it, resume it and delete it. Confirm blanking a label clears it and a successful Save closes the edit form. Check the badge and frozen due times. Enable automatic weekend pauses and verify their local-midnight boundaries when a weekend occurs. Pausing does not stop tab auto-close timers.
- Set auto-close to one minute. Leave a web tab inactive, keeping one active tab in each of two windows. Check expiry on the next alarm, Keep open and audio protection. Expand Recently closed and reopen or File an unqueued page; File removes it from Recently closed and remembers the chosen bucket. Restore the two-hour setting.
- Bind Wash, review triage, file a tab, then confirm. Check both normal windows, audio and Keep open exemptions, one surviving launcher, and Recently closed. Repeat with a second shortcut press to skip triage.
- Check narrow windows, long titles, keyboard focus and accessible names for form controls. Confirm private tabs are excluded from tracking and Wash.

## Unlisted release and signing

Review the [distribution and owner checklist](distribution.md). Confirm the
permanent add-on ID `sluice@kylepenfound.com`. No public listing, screenshots or
public support contact are needed. `scripts/amo-metadata.json` supplies the MIT
license and reviewer build instructions.

Use Node 24/npm 11, Dagger with its container engine, and the platform's `tar`
tool. Set the AMO JWT issuer in `WEB_EXT_API_KEY` and JWT secret in
`WEB_EXT_API_SECRET` in the terminal used for release. Keep credentials out of
files and shell history; for zsh, prompt for them:

```zsh
read -rs 'WEB_EXT_API_KEY?AMO JWT issuer: '
printf '\n'
read -rs 'WEB_EXT_API_SECRET?AMO JWT secret: '
printf '\n'
export WEB_EXT_API_KEY WEB_EXT_API_SECRET
```

Install the locked dependencies, then submit when ready:

```sh
npm ci
npm run release minor     # initial release: 0.0.0 → 0.1.0
# npm run release         # subsequent patch release (default)
# npm run release major   # or choose minor/major as appropriate
```

This command uploads to Mozilla for unlisted signing; it is not a dry run. The
script runs the gate, bumps `package.json`, `package-lock.json` and
`src/manifest.json`, builds `dist/`, and creates a fresh directory named
`web-ext-artifacts/sluice-<version>-<unique>/`. That directory holds the
`sluice-<version>-source.tar.gz` archive and the signed `.xpi` when downloaded.
Fresh directories keep older artifacts separate from this release's result.

The script submits through `web-ext sign --channel=unlisted` with reviewer
metadata, the source archive and `--approval-timeout=900000`. It waits up to
15 minutes for approval and downloads the signed `.xpi`. Success requires a
nonempty downloaded `.xpi`; the script prints its path and retains the bumped
versions. Commit the three version-file changes after success. Keep output,
artifacts and credentials out of version control.

### Source reproducibility

Before submission, build and package the current version without credentials:

```sh
npm run build
node --input-type=module -e 'import { readFile } from "node:fs/promises"; import { packageSource } from "./scripts/package-source.mjs"; const { version } = JSON.parse(await readFile("package.json", "utf8")); console.log(await packageSource(version, "web-ext-artifacts"));'
```

Extract the printed archive into an empty directory and follow its README:
`npm ci`, then `npm run build`. Compare that `dist/` recursively with the original
build using `diff -r`; every file, including source maps, must match. The release
script packages the same working build inputs at the bumped version. The archive
includes source, versions, lockfile, build script and instructions, and excludes
credentials, dependencies, built output and signing artifacts.

## Submission and recovery

Failures at validation, versioning, building, packaging, submission, signing or
download restore all three local version files. Restoring local versions does
not remove a version already created on AMO. An approval timeout can mean manual
review is pending; a download failure can occur after signing succeeds.

If the script reached submission, inspect the version in the
[AMO Developer Hub](https://addons.mozilla.org/developers/) before retrying:

- If AMO has no version, correct the failure and rerun the release.
- If AMO created the version, do not resubmit that version. If necessary, attach
  its matching source archive under **Manage Status & Versions → version →
  Source code**, then monitor review. Download the signed `.xpi` from that
  version's page once available.
- To finish a recovered release locally, set `package.json`, `package-lock.json`
  (including `packages[""].version`) and `src/manifest.json` to the submitted
  version from the retained source archive, and commit those version changes.
  The next release must use a higher version.

Keep the matching release directory and built `dist/` until recovery is complete.
Do not rebuild over that output or edit the source archive while recovering it.

## Signed installation and updates

Install the **Mozilla-signed `.xpi`** into the disposable test profile through
**about:addons → gear menu → Install Add-on From File**. Confirm the displayed
version and new-tab consent, then repeat the behavior checks above. Unlisted
signing creates no public AMO installation page. For an update, install the next
signed `.xpi` over the existing installation and verify queued items and settings
survive. Do not uninstall first; uninstalling removes the saved data. Firefox
does not automatically fetch these unlisted releases.

Restart Firefox with session restore enabled. Verify queued items, renamed
buckets and settings persist, Keep open flags survive when Firefox restores tab
session values, and unmatched tabs are treated as new. In an isolated profile,
leave Firefox closed for over 72 hours to verify the gap offer and dismissal
across restarts. Record the Firefox version and results in the owner checklist.
