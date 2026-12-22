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
		readFileSync("node_modules/@designcodeio/threeui/lib-dist/assets/" + path),
	);
});
test("resume is the approved source PDF", () => {
	const pdf = readFileSync("public/resume/Suruchi_Resume.pdf");
	assert.equal(
		createHash("sha256").update(pdf).digest("hex"),
		"57cea09ecda0cd5c8bc09917b397d4e492601d26a1159f313065bd869ca60962",
	);
});
