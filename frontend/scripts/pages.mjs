import { adminPolicy, projectsOrigin } from "./headers.mjs";
import {
	readdirSync,
	readFileSync,
	writeFileSync,
	unlinkSync,
	existsSync,
} from "node:fs";
import assert from "node:assert/strict";

const read = (path) => readFileSync(path, "utf8");
const root = "dist/";
const header = read(root + "_headers").match(
	/Content-Security-Policy: (.+)/,
)?.[1];
assert(header?.includes("script-src 'self' 'sha256-"));
// Pages ignores _headers. Meta cannot enforce frame-ancestors.
const policy = header.replace("frame-ancestors 'self'; ", "");
const admin = existsSync(root + "admin/index.html") ? ["admin/index.html"] : [];
if (admin.length) assert(projectsOrigin);
for (const file of [
	...admin,
	"index.html",
	"studies/index.html",
	"landing-pages/complete-shelf-v2.html",
]) {
	const html = read(root + file);
	assert(/<head>/i.test(html));
	const protectedHtml = html.replace(
		/<head>/i,
		() =>
			`<head><meta http-equiv="Content-Security-Policy" content="${admin.includes(file) ? adminPolicy(projectsOrigin) : policy}">`,
	);
	assert(
		!/<(?:script|link|img)\b[^>]*(?:src|href)=["'](?:https?:)?\/\//i.test(html),
	);
	writeFileSync(root + file, protectedHtml);
}
unlinkSync(root + "_headers");
const licenses = [
	"react",
	"react-dom",
	"scheduler",
	"lucide-react",
	"@lucasmarkes/hairline",
	"@designcodeio/threeui",
	"three",
	"@fontsource-variable/inter",
	"@fontsource-variable/manrope",
].map((name) => name + "\n\n" + read("../node_modules/" + name + "/LICENSE"));
licenses.push(
	read("vendor/threeui/ASSET-LICENSES.md"),
	read("vendor/threeui/FONT-LICENSES.md"),
);
writeFileSync(root + "notices.txt", licenses.join("\n\n"));

const allowed = new Set([
	...admin,
	"index.html",
	"studies/index.html",
	"notices.txt",
]);
function visit(dir, fn, prefix = "") {
	for (const entry of readdirSync(dir + prefix, { withFileTypes: true })) {
		const path = prefix + entry.name;
		assert(!entry.isSymbolicLink() && !entry.name.startsWith("."));
		if (entry.isDirectory()) visit(dir, fn, path + "/");
		else fn(path);
	}
}
visit("public/", (path) => allowed.add(path));
visit(root, (path) => {
	assert(
		allowed.has(path) ||
			/^assets\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2)$/.test(path),
		"Unexpected Pages artifact",
	);
	if (path.endsWith(".html")) {
		for (const match of read(root + path).matchAll(
			/(?:src|href)="(\/[^"#?]+)"/g,
		))
			assert(existsSync(root + match[1].slice(1)), "Missing local asset");
	}
});
for (const file of allowed) assert(existsSync(root + file));
assert.deepEqual(
	readFileSync(root + "resume/Suruchi_Resume.pdf"),
	readFileSync("public/resume/Suruchi_Resume.pdf"),
);
console.log("Pages files, licenses, PDF and document policies verified");
