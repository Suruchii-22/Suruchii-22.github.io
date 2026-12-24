import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { drawGame } from "./identity.mjs";

const { files } = JSON.parse(
	brotliDecompressSync(readFileSync("vendor/threeui/3d-paper.json.br")),
);
const hashes = [
	"8ec1b71c0dbcafbadf908100ae2a08045d0a1087c00a09d28245ef19366c7353",
	"fdef93fa96a3927430ef35411af70568c56b9488921aead8f36be36800689b7d",
	"4e929b9c3feaa635c6bc45e5c556243395318d4d7feb4d6a85190768b3b9f738",
	"0cb83da723e1a54f1a2e1124bc26a27d608afc3ba42ec0b116807e2e2ae5fb32",
	"c2c8d1e9a0baf69c9e477e270ccde0254d6270918c106b62dffb5c7931223b20",
	"efe4447139f1358dd8e9be68edf6fa46cbefbd1de423a4d6c439ca61d2c8eccf",
];
assert.deepEqual(
	files.map((f) => createHash("sha256").update(f.code).digest("hex")),
	hashes,
);
assert(files[1].path.endsWith("3d-paper-site-of-the-year.html"));
const font = readFileSync(
	"../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
	"base64",
);
const original = files[1].code;
const stage = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Suruchi</title>
<style>@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font})}
html,body,#gl{width:100%;height:100%;margin:0;overflow:hidden;touch-action:pan-y pinch-zoom}
#gl{display:block;pointer-events:none}</style>
<canvas id="gl"></canvas><div hidden id="grain"></div><div hidden id="grain2"></div><div hidden id="hint"></div>
`;
// Keep the registered runtime, lights, shaders, mesh and drag physics unchanged.
const paper =
	stage +
	original
		.slice(original.indexOf("<script>"))
		.replace(
			/function drawGame[\s\S]*?function makeCertTexture\(\)\{/,
			() => drawGame.toString() + "\nfunction makeCertTexture(existing, time){",
		)
		.replace(
			"const c = document.createElement('canvas'); c.width=CW; c.height=CH;",
			"const c = existing?.image || document.createElement('canvas'); if(!existing){c.width=CW; c.height=CH;}",
		)
		.replace("drawGame(ctx);", "drawGame(ctx, time);")
		.replace("new T.CanvasTexture(c)", "existing || new T.CanvasTexture(c)")
		.replace(
			"let intro = 0;",
			`const skip = REDUCED || window.name === "settled";
let intro = skip ? 1 : 0;
let painted = skip ? 1.5 : -1;
window.addEventListener("pointercancel",()=>{dragging=false;hoverTarget=0;});
canvas.addEventListener("webglcontextlost",()=>parent.postMessage("paper-lost","*"));
window.addEventListener("pagehide",event=>{
  if(event.persisted)return;
  mat.map.dispose(); mat.dispose(); mesh.geometry.dispose();
  renderer.dispose(); renderer.forceContextLoss();
});`,
		)
		.replace(
			"const t  = clock.elapsedTime;",
			`const t = clock.elapsedTime;
  if(painted < 1.5 && (t-painted >= 1/24 || t>=1.5)){
    painted=t;
    makeCertTexture(mat.map,t);
  }`,
		)
		.replace(
			/if\(document.fonts &&[\s\S]*?else boot\(\);/,
			`document.fonts.load('500 58px Inter').catch(()=>{}).then(()=>{
  boot();
  parent.postMessage("paper-ready","*");
});`,
		);
mkdirSync("generated", { recursive: true });
writeFileSync("generated/paper.html", paper);
// Narrow the registered React wrapper to one variant. Signal readiness only after WebGL renders.
const wrapper = files[4].code
	.replace(
		/import threeDPaperSource[\s\S]*?export function ThreeDPaper/,
		`import source from "./paper.html?raw";
let seen = false;
type ThreeDPaperProps = { className?:string; style?:CSSProperties; variant:"site-of-the-year"; settled:boolean };
export function ThreeDPaper`,
	)
	.replace('variant = "original"', "variant, settled")
	.replaceAll("#08080a", "transparent")
	.replace(
		"Interactive translucent 3D paper certificate",
		"Interactive portfolio paper",
	)
	.replace(
		"title={titles[variant]}",
		'title="Suruchi — drag to turn the paper" name={settled || seen ? "settled" : "intro"} tabIndex={-1}',
	)
	.replace("srcDoc={sources[variant]}", "srcDoc={source}")
	.replace("onLoad={() => setReady(true)}", "")
	.replace(
		"setReady(false);",
		`setReady(false);
    function receive(e: MessageEvent){
      if(e.origin!=="null" || !e.source || e.source!==hostRef.current?.querySelector("iframe")?.contentWindow) return;
      if(e.data==="paper-ready"){seen=true;setReady(true);}
      if(e.data==="paper-lost") setReady(false);
    }
    window.addEventListener("message",receive);
    return ()=>window.removeEventListener("message",receive);`,
	);
writeFileSync("generated/ThreeDPaper.tsx", wrapper);
console.log("ThreeDPaper site-of-the-year verified (6/6)");
