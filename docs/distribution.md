# Unlisted distribution

Sluice is signed by Mozilla for personal use and self-distribution. It has no
public addons.mozilla.org (AMO) listing. Screenshots, promotional copy, a public
support contact and a homepage are not needed for this workflow. Mozilla's
add-on policies and review requirements still apply.

The permanent add-on ID is `sluice@kylepenfound.com`. Keep it stable across
releases. Sluice requires Firefox 142 or later and uses the MIT license in
`LICENSE`. `scripts/amo-metadata.json` supplies the license and reviewer build
instructions; the release includes the matching source archive.

Install the signed `.xpi` through **about:addons → gear menu → Install Add-on
From File**. Install each higher-version signed `.xpi` the same way without
uninstalling, preserving queues and settings. Updates are manual; Sluice has no
hosted update manifest. A temporary installation through `about:debugging` is
only for development and lasts until Firefox restarts.

Sluice replaces Firefox's new tab page with a queue launcher and closes inactive
web tabs after **two hours by default**. The timeout is configurable in Settings.
Firefox asks for confirmation of the new-tab replacement; only one extension can
own the new tab page at a time.

## Permissions

These are all the permissions in `src/manifest.json`:

| Permission | Why Sluice needs it |
| --- | --- |
| `alarms` | Run the once-a-minute check for queue badges, pauses and inactive tab auto-close. |
| `history` | Observe visits to queued URLs to reset their revisit timers. Browsing history is not uploaded or scanned into a separate history database. |
| `sessions` | Preserve tab tracking IDs and Keep open flags across Firefox restarts using tab values. |
| `storage` | Save buckets, queued items, pauses, settings, tab tracking and Recently closed in local extension storage. |
| `tabs` | Read tab URLs and titles for capture, triage and the launcher, and close tabs for Wash and auto-close. |

There are no host permissions or content scripts. Sluice does not read page
contents. Private windows are untouched. Wash skips audible and Keep open tabs;
automatic closing additionally protects active tabs in every window and applies
only to HTTP(S) tabs. Pausing freezes queue deadlines, not tab auto-close.

## Privacy statement

Sluice collects and transmits no user data to its developer or any analytics
service. This matches the manifest's Firefox data-collection declaration:
`data_collection_permissions.required` is `["none"]`.

Queues contain the URLs and titles you choose to save. Settings, pauses, tab
tracking and unqueued HTTP(S) pages in Recently closed stay in this Firefox
profile's local extension storage. Recently closed is deduplicated by normalized
URL and limited to seven days and 100 entries. Browser-internal pages and local
files are not retained there. There is no telemetry, sync or export. Favicons
may load from the sites that supplied them, causing ordinary requests to those
sites. Removing the extension removes its saved data.

## Owner checklist

- [ ] Confirm the permanent add-on ID `sluice@kylepenfound.com` and the correct AMO developer account. Keep API credentials in environment variables.
- [ ] Review the privacy statement, MIT license, data-collection declaration and permission explanations against the built extension.
- [ ] Run the Firefox smoke checks in `docs/release.md`: new-tab consent, popup capture, one Default bucket and renaming, queue actions, pauses, Wash, auto-close protections and Recently closed. Record the Firefox version and results.
- [ ] Use Node 24/npm 11 and dependencies from the lockfile. Run the validation gate and rebuild a source archive independently to compare `dist/` as described in `docs/release.md`.
- [ ] Run the unlisted release with an appropriate version bump. Keep matching source and output for [submission recovery](release.md#submission-and-recovery).
- [ ] Install the Mozilla-signed `.xpi` and perform signed-installation and restart checks. For subsequent releases, install the update without uninstalling and verify queued items and settings survive.
