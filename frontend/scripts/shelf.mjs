import {
	readFileSync,
	writeFileSync,
	mkdirSync,
	copyFileSync,
	readdirSync,
} from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
const root = "vendor/threeui/";
const bundle = JSON.parse(
	readFileSync(root + "complete-shelf-landing-page.json", "utf8"),
);
const volumes = JSON.parse(readFileSync("src/volumes.json", "utf8"));
const hashes = [
	"4d379461ad00eb4de7900df312878035383de7e1ed4e13283b8143a2eea9d30a",
	"61de2cc50888aac4ac5557420b07fa47ed3543bb57c1e0055fafdefa53dbaa78",
	"606f200fed8602c243f40a11c8c364f0e625c57f80e7c97dc76419da207f198e",
	"efe4447139f1358dd8e9be68edf6fa46cbefbd1de423a4d6c439ca61d2c8eccf",
];
if (bundle.files.length !== 4 || volumes.length !== 7)
	throw Error("Unexpected shelf manifest");
if (
	new Set(volumes.map((v) => v.id)).size !== volumes.length ||
	volumes.some((v) => typeof v.id !== "string" || !/^[a-z-]+$/.test(v.id))
)
	throw Error("Invalid volume route");
for (const [i, file] of bundle.files.entries()) {
	const bytes = readFileSync(root + file.path);
	if (createHash("sha256").update(bytes).digest("hex") !== hashes[i])
		throw Error(file.path);
}
const out = "public/landing-pages/";
const publicFiles = new Set([
	"robots.txt",
	"s.svg",
	"resume/Suruchi_Resume.pdf",
	"landing-pages/complete-shelf-v2.html",
	"landing-pages/threeui-license.txt",
]);
mkdirSync(out, { recursive: true });
function asset(path, dest) {
	publicFiles.add("landing-pages/" + dest);
	mkdirSync(out + dest.slice(0, dest.lastIndexOf("/") + 1), {
		recursive: true,
	});
	copyFileSync("../node_modules/" + path, out + dest);
}
for (const path of [
	"build/three.module.js",
	...[
		"controls/OrbitControls",
		"geometries/RoundedBoxGeometry",
		"environments/RoomEnvironment",
		"lights/RectAreaLightUniformsLib",
	].map((x) => "examples/jsm/" + x + ".js"),
	"LICENSE",
])
	asset("three/" + path, "three/" + path);
asset(
	"@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
	"inter.woff2",
);
asset("@fontsource-variable/inter/LICENSE", "inter-license.txt");
copyFileSync(root + "LICENSE", out + "threeui-license.txt");
let html = readFileSync(root + bundle.files[2].path, "utf8");
function swap(a, b) {
	if (!html.includes(a)) throw Error("Missing anchor " + a);
	html = html.replaceAll(a, () => b);
}
swap("https://cdn.jsdelivr.net/npm/three@0.165.0/", "./three/");
html = html.replace(
	/<link rel="preconnect"[\s\S]*?<style>/,
	"<style>@font-face{font-family:Inter;src:url(./inter.woff2);font-weight:100 900;font-display:swap}",
);
// Only replace editorial fields. Keep IDs, motif keys, palettes and seeds intact.
const encode = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
const escapeText = (value) =>
	value.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
let index = -1;
html = html.replace(
	/^ {8}(title|discipline|note|deck|binding|format|theme|motif|paletteLabel|chapters): .*,$/gm,
	(_, key) => {
		if (key === "title") index++;
		const volume = volumes[index];
		const copy = {
			...volume,
			binding: volume.summary,
			format: volume.note,
			theme: volume.caption,
			motif: volume.chapters[1],
			paletteLabel: volume.summary,
		};
		return "        " + key + ": " + encode(copy[key]) + ",";
	},
);
if (index !== 6) throw Error("Expected seven book titles");
swap(
	"const COVER_ATLAS_DATA =",
	`const entries = ${encode(volumes)};
    const COVER_ATLAS_DATA =`,
);
// Use the four authored cells for each volume’s own label and value pairs.
const cells = ["binding", "format", "theme", "motif"];
const facts = Object.entries(volumes[0].facts);
for (const [i, cell] of cells.entries()) {
	const name = cell[0].toUpperCase() + cell.slice(1);
	const field = "detail" + name;
	swap(
		field + ".textContent = book." + cell + ";",
		field +
			".previousElementSibling.textContent = facts[" +
			i +
			"][0];\n      " +
			field +
			".textContent = facts[" +
			i +
			"][1];",
	);
	html = html.replace(
		new RegExp(
			"<dt>" + name + '</dt>\\s*<dd id="detail-' + cell + '">[^<]*</dd>',
		),
		() =>
			"<dt>" +
			escapeText(facts[i][0]) +
			'</dt><dd id="detail-' +
			cell +
			'">' +
			escapeText(facts[i][1]) +
			"</dd>",
	);
}

swap("<strong>Working Volumes</strong>", "<strong>Suruchi's Library</strong>");
swap("Working Volumes", "The Engineering Library");
swap("WORKING VOLUMES", "SURUCHI");
swap("Seven field guides for making", "Suruchi · Seven volumes");
swap("Seven tools for making.", "Seven engineering volumes.");
swap("Seven Tools for Making", "Suruchi");
swap("Edition 02 · 2026", "University of Lucknow");
swap("Ultramarine · bone · copper", escapeText(volumes[0].summary));
swap("Volume I · Agentic craft", "Volume I · About Suruchi");
swap(
	"A field manual for turning clear intent into working software, with verification treated as part of the craft.",
	escapeText(volumes[0].deck),
);
swap(
	"The Engineering Library is an original interactive Three.js library of seven tactile field guides for contemporary creative tools.",
	"Suruchi’s projects, education, leadership and career interests.",
);
swap("Seven conceptual hardcovers", "Seven portfolio volumes");
swap(
	"All bindings, motifs, descriptions, geometry, and cover artworks are original to this conceptual study.",
	"Suruchi · University of Lucknow",
);
swap(
	"Product names are used editorially and remain the property of their respective owners.",
	"Open to engineering and business development opportunities",
);
swap("Binding the collection", "Loading portfolio");
let fallbackIndex = 0;
html = html.replace(
	/(<article class="fallback-book"[^>]*><span>[^<]+<\/span><strong>)[^<]+/g,
	(_, start) => start + escapeText(volumes[fallbackIndex++].title),
);
swap("PLATE 01  /  SYSTEM MOTIF", "FOCUS");
swap("PLATE 02  /  TECHNICAL SYSTEM", "OVERVIEW");
swap("COLOPHON", "KEY FACTS");
swap("Colophon", "Key facts");
swap(" · Plate", " · Overview");
swap(" · System", " · Summary");
swap(
	"`${book.binding}. ${book.format}. Conceived as an original editorial study for The Engineering Library.`",
	'Object.values(entries[BOOKS.indexOf(book)].facts).join(" · ")',
);
swap(
	"`SPECIMEN ${book.roman} / ${book.seed}  ·  IMAGINED EDITION`, 54, 676",
	"book.paletteLabel.toUpperCase(), 54, 676, 400",
);
swap(
	'"AN IMAGINED EDITION", 700, 1080',
	"book.paletteLabel.toUpperCase(), 700, 1080, 620",
);
swap(">Codex<", ">The Engineer<");
swap(
	"Precise intent, translated into tested systems.",
	escapeText(volumes[0].note),
);
swap(
	"ctx.fillText(book.title, 58, 1020);",
	"ctx.fillText(book.title, 58, 1020, 655);",
);
swap(
	"ctx.fillText(book.title, 68, 956);",
	"ctx.fillText(book.title, 68, 956, 630);",
);
swap(
	"ctx.fillText(book.title, 54, 230);",
	"ctx.fillText(book.title, 54, 230, 400);",
);
swap(
	"ctx.fillText(book.title.toUpperCase(), 84, 98);",
	"ctx.fillText(book.title.toUpperCase(), 84, 98, 550);",
);
swap(
	'<h2 class="detail-title"',
	'<button type="button" id="read-entry" class="text-button">Read chapter ↗</button><h2 class="detail-title"',
);
swap(
	"          resetButton\n",
	'          resetButton, document.getElementById("read-entry")\n',
);
swap(
	"function populateDetail(book) {",
	`function populateDetail(book) {
      const facts = Object.entries(entries[BOOKS.indexOf(book)].facts);\n      document.getElementById("read-entry").onclick = () => parent.postMessage({chapter:entries[BOOKS.indexOf(book)].id},location.origin);`,
);
swap(
	"function showFallback(message) {",
	'function showFallback(message) { parent.postMessage({shelf:"failed"},location.origin);',
);
swap(
	'experience.classList.add("webgl-ready");',
	'experience.classList.add("webgl-ready");observer.observe(experience);parent.postMessage({shelf:"ready"},location.origin);',
);
swap(
	"</head>",
	`<style>
#detail-deck{display:block;overflow:visible;margin-top:12px}
#detail-panel .meta-list,#detail-panel .page-navigation{margin-top:14px;padding-top:12px}
#detail-panel .detail-controls{margin-top:14px}
#detail-panel .meta-list dd{overflow-wrap:anywhere;white-space:normal}\n#read-entry{margin-block:8px;pointer-events:auto}
#selection-title{font-size:clamp(24px,3.45vw,60px);white-space:normal;overflow-wrap:anywhere}
#detail-title{font-size:clamp(32px,4vw,64px);overflow-wrap:anywhere}
#detail-panel{overflow-y:auto;padding:10px 6px}#detail-panel .close-button{right:1px;top:1px}#detail-eyebrow{padding-right:48px}#detail-title{line-height:1.06}#selection-title{line-height:1.06}
@media(max-width:390px){
 #browse-ui{left:12px;right:12px;column-gap:6px}
 #markers{gap:2px}
}
@media(max-width:355px){
 #browse-ui{grid-template-columns:1fr;row-gap:4px}
 #browse-ui .index-nav{justify-self:center;padding-bottom:0}
 #browse-ui .browse-actions{justify-content:center}
}
@media(max-width:760px){#selection-title{font-size:clamp(23px,6.5vw,36px)}#detail-title{font-size:32px}}
</style></head>`,
);
// Let ordinary vertical scrolling pass through until the shelf has focus.
swap(
	"function onWheel(event) {",
	`function onWheel(event) {
      if (!document.hasFocus() && Math.abs(event.deltaY) >= Math.abs(event.deltaX)) return;`,
);
swap("Wheel · arrows · select", "Select · wheel · arrows");
swap(
	"function onVisibilityChange() {",
	`let offscreen=false;
    const observer = new IntersectionObserver(([entry])=>{
      offscreen = !entry.isIntersecting;
      onVisibilityChange();
    });

    function onVisibilityChange() {`,
);
swap(
	"suspended = document.hidden;",
	"suspended = document.hidden || offscreen;",
);
// The frame may be removed while fonts and cover textures are decoding.
swap(
	"async function initialize() {",
	"let disposed = false;\n    async function initialize() {",
);
// Fetch the frame alongside the hero, but wait for the actual letter animations
// before allocating GPU resources. Standalone and reduced-motion loads skip this.
swap(
	'await document.fonts.load("600 82px Inter");',
	'await Promise.allSettled([document.fonts.load("600 82px Inter"), coverReady]);',
);
swap("const woodTexturePromise =", "const coverReady = coverAtlasImage.decode();\n      const woodTexturePromise =");
swap(
	"await coverAtlasImage.decode();",
	`const hero = window.frameElement?.ownerDocument.querySelector(".name-entrance");
        // React replaces the animated heading after all letters settle. Yield
        // through that commit so the first GPU draw cannot delay the swap.
        while (!disposed && hero?.isConnected) await new Promise(requestAnimationFrame);
        await coverReady;`,
);
// Each volume has eight printed faces. Keep the original geometry and paper,
// and generate the book-specific maps once, before its cover can move.
swap(
	"const interiorPageTextures = makeInteriorPageTextures(book);",
	"const interiorPageTextures = Array(8).fill(paperFaceTexture);",
);
swap(
	"        interiorPageTextures,",
	`        interiorPageTextures,
        preparePages() {
          if (interiorPageTextures[0] !== paperFaceTexture) return;
          makeInteriorPageTextures(book).forEach((texture, i) => {
            interiorPageTextures[i] = texture;
            interiorPageMaterials[i].map = texture;
          });
        },`,
);
swap("hoveredIndex = index;", "hoveredIndex = index; if (index >= 0) bookRigs[index].preparePages();");
swap("activeBook = bookRigs[selectedIndex];", "activeBook = bookRigs[selectedIndex]; activeBook.preparePages();");
swap(
	"renderer = new THREE.WebGLRenderer({",
	"if (disposed) return;\n        renderer = new THREE.WebGLRenderer({",
);
swap(
	"function disposeExperience() {",
	`function disposeExperience() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      if (!renderer) return;`,
);
swap(
	'window.addEventListener("beforeunload", disposeExperience, { once: true });',
	'window.addEventListener("pagehide", event => { if (!event.persisted) disposeExperience(); });',
);
if (
	fallbackIndex !== 7 ||
	volumes.some((v) => Object.keys(v.facts).length !== cells.length)
)
	throw Error("Incomplete volume facts");
if (
	/<dt>Binding|imagined edition|antique brass|ultramarine|colophon|system motif|working volumes|cloth ·|conceptual study/i.test(
		html,
	)
)
	throw Error("Demo copy detected in the shelf");
writeFileSync(out + "complete-shelf-v2.html", html);

// Vite copies public/ verbatim. Reject unreviewed additions and symlinks.
function checkPublic(prefix = "") {
	for (const entry of readdirSync(join("public", prefix), {
		withFileTypes: true,
	})) {
		const path = prefix + entry.name;
		if (entry.isDirectory()) checkPublic(path + "/");
		else if (!entry.isFile() || !publicFiles.has(path))
			throw Error(
				"Unapproved public file. Review the public directory before building.",
			);
	}
}
checkPublic();
