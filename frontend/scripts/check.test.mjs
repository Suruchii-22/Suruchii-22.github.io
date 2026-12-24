import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import volumes from "../src/volumes.json" with { type: "json" };
test("seven distinct deep links and three printed chapter labels per volume", () => {
	assert.equal(new Set(volumes.map((v) => v.id)).size, 7);
	for (const v of volumes) {
		assert.match(v.id, /^[a-z-]+$/);
		assert.equal(v.chapters.length, 3);
		assert.ok(v.title && v.deck && v.note);
	}
});
test("archived HTML matches the installed ThreeUI release byte for byte", () => {
	const path = "landing-pages/complete-shelf-v2.html";
	assert.deepEqual(
		readFileSync("vendor/threeui/public/" + path),
		readFileSync("../node_modules/@designcodeio/threeui/lib-dist/assets/" + path),
	);
});
test("resume is the approved source PDF", () => {
	const pdf = readFileSync("public/resume/Suruchi_Resume.pdf");
	const version = createHash("sha256").update(pdf).digest("hex").slice(0, 12);
	for (const path of ["index.html", "src/chapters.tsx"])
		assert.ok(readFileSync(path, "utf8").includes(`/resume/Suruchi_Resume.pdf?v=${version}"`));
	assert.equal(
		createHash("sha256").update(pdf).digest("hex"),
		"bc13d4aea0656a33b4363a24cb24effd60a0235e9def8efd2a4460a88c8c0f44",
	);
});
