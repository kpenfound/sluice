# Development dependencies

Sluice has no runtime npm dependencies. Build, test and Firefox extension tools
are installed from `package-lock.json`; Dagger checks use Node 24.

`package.json` scopes two security overrides to `web-ext`:

- `css-what` 8.1.0 fixes selector parsing and serialization vulnerabilities.
  Cheerio's selector dependencies constrain it to an affected major version.
  The patched package is ESM-only; Node 24 supports loading it from those
  CommonJS consumers. See the [upstream security release](https://github.com/fb55/css-what/releases/tag/v8.1.0).
- `multimatch` uses `minimatch` 11.0.13 for patched glob matching and escaping.
  Its declared range selects the affected 10.x line. See the advisories for
  [glob amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249) and
  [literal escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4).

`src/tooling.test.ts` exercises HTML selectors through the linter's Cheerio
dependency and file exclusions through `web-ext`'s packaging filter. These
compatibility checks run in the normal Dagger gate.

When updating `web-ext`, remove an override once its dependency tree selects a
patched version without it. Verify with `npm audit`, and run the complete
`dagger check --progress=report` gate before committing dependency changes.
