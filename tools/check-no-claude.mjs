// Run with node tools/check-no-claude.mjs after npm run build.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import { licenses } from "../site/_lib/no-claude/catalog.js";

const read = file => readFileSync(new URL("../_site/no-claude/" + file, import.meta.url));
const html = read("index.html").toString();
const index = JSON.parse(read("index.json"));
const zip = unzipSync(read("no-claude.zip"));
const guide = strFromU8(zip["README.md"]);
assert.equal(strFromU8(zip["index.json"]), read("index.json").toString());
assert.equal(index.licenses.length, licenses.length);
assert.equal(Object.keys(zip).length, licenses.length + 2);
for (const field of ["id", "base", "file", "slug"]) {
  assert.equal(new Set(licenses.map(item => item[field])).size, licenses.length, field);
}
for (const { text, ...item } of licenses) {
  const indexed = index.licenses.find(row => row.id === item.id);
  assert.equal(new URL(indexed.url).hash, "#" + item.slug);
  assert.equal(new URL(indexed.download).pathname, "/no-claude/" + item.file);
  assert.equal(indexed.source, item.source);
  assert.ok(guide.includes(item.id) && guide.includes(item.source));
  assert.match(item.id, /^LicenseRef-[a-zA-Z0-9.-]+$/);
  assert.ok(html.includes('data-slug="' + item.slug + '"'));
  assert.ok(text.includes("SPDX-License-Identifier: " + item.id));
  assert.ok(text.includes("Copyright (c) [year] [copyright holder]"));
  assert.ok(text.includes("2. NO CLAUDE EXCLUSION") && text.includes("Anthropic, PBC"));
  assert.equal(read(item.file).toString(), text, item.file);
  assert.equal(strFromU8(zip[item.file]), text, item.file);
}
assert.doesNotMatch(read("../index.html").toString(), /href=["'][^"']*no-claude/iu);
console.log(`Verified ${licenses.length} No Claude templates, index, archive and homepage.`);
