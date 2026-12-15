import { expect, test } from "vitest";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const webExtEntry = require.resolve("web-ext");
const webExtRequire = createRequire(webExtEntry);

test("the extension linter's HTML parser supports its selector dependency overrides", () => {
  const linterRequire = createRequire(webExtRequire.resolve("addons-linter"));
  const { load } = linterRequire("cheerio");
  const html = load(`
    <html><head>
      <script src="popup.js"></script>
      <script src="https://example.com/remote.js"></script>
      <script>window.inline = true;</script>
    </head><body>
      <section><button class="action" disabled>Save</button><button class="action">Open</button></section>
    </body></html>
  `);
  expect(html('script[src^="https://"]').attr("src")).toBe("https://example.com/remote.js");
  expect(html("script:not([src])").text()).toBe("window.inline = true;");
  expect(html("section:has(button[disabled]) > button.action:not([disabled])").text()).toBe("Open");
  expect(html("button.action:eq(0)").text()).toBe("Save");
});

test("web-ext packaging excludes secrets, dependencies and artifacts with its glob override", async () => {
  const { FileFilter } = await import(new URL("./lib/util/file-filter.js", pathToFileURL(webExtEntry)).href);
  const sourceDir = path.join(tmpdir(), "sluice-package-filter");
  const filter = new FileFilter({
    sourceDir,
    artifactsDir: path.join(sourceDir, "artifacts"),
    ignoreFiles: ["**/*.map"],
  });
  for (const file of [".env", ".secrets/key", "nested/.env", "node_modules/dependency/index.js",
    "nested/node_modules/dependency/index.js", "old.xpi", "nested/old.zip", "artifacts/signed.xpi",
    "artifacts/source.tar.gz", "popup.js.map"]) {
    expect(filter.wantFile(file), file).toBe(false);
  }
  for (const file of ["manifest.json", "popup.js", "newtab.html", "assets/icon.svg"]) {
    expect(filter.wantFile(file), file).toBe(true);
  }
});
