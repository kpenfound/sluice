import { expect, test } from "vitest";
import { readFile } from "node:fs/promises";

test("unlisted submission metadata provides reviewer instructions and the project's MIT license", async () => {
  const metadata = JSON.parse(await readFile(new URL("../scripts/amo-metadata.json", import.meta.url), "utf8"));
  expect(Object.keys(metadata)).toEqual(["version"]);
  expect(metadata.version.license).toBe("MIT");
  expect(await readFile(new URL("../LICENSE", import.meta.url), "utf8")).toMatch(/^MIT License/);
  expect(metadata.version.approval_notes).toContain("README.md");
  expect(metadata).not.toHaveProperty("homepage");
  expect(metadata).not.toHaveProperty("support_email");

  const distribution = await readFile(new URL("../docs/distribution.md", import.meta.url), "utf8");
  const manifest = JSON.parse(await readFile(new URL("./manifest.json", import.meta.url), "utf8"));
  for (const permission of manifest.permissions) expect(distribution).toContain(`| \`${permission}\` |`);
  expect(manifest.browser_specific_settings.gecko.data_collection_permissions.required).toEqual(["none"]);
  expect(manifest.browser_specific_settings.gecko).not.toHaveProperty("update_url");
});
