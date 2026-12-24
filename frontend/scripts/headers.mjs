import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const shelfPath = "/landing-pages/complete-shelf-v2.html";
export const workerOrigin = process.env.RESUME_WORKER_ORIGIN || "";
if (
	workerOrigin &&
	!/^https:\/\/portfolio-resume\.[a-z0-9-]+\.workers\.dev$/.test(workerOrigin)
)
	throw Error("Expected the approved portfolio-resume Worker HTTPS origin");

export const projectsOrigin = process.env.PROJECTS_WORKER_ORIGIN || "";
if (
	projectsOrigin &&
	!/^https:\/\/portfolio-admin\.[a-z0-9-]+\.workers\.dev$/.test(projectsOrigin)
)
	throw Error("Expected the approved project Worker HTTPS origin");

export function adminPolicy(origin) {
	return [
		"default-src 'none'",
		"base-uri 'none'",
		"script-src 'self'",
		"style-src 'self'",
		"img-src 'self'",
		"frame-src " + (origin || "'none'"),
		"form-action " + (origin || "'none'"),
	].join("; ");
}

function policies(dir) {
	const html = readFileSync(join(dir, shelfPath), "utf8").replaceAll(
		"\r\n",
		"\n",
	);
	const scripts = [
		...html.matchAll(
			/<script type="(?:importmap|module)">([\s\S]*?)<\/script>/g,
		),
	];
	if (scripts.length !== 2) throw Error("Unexpected shelf script set");
	const paper = readFileSync("generated/paper.html", "utf8");
	const inline = [...paper.matchAll(/<script>([\s\S]*?)<\/script>/g)];
	if (inline.length !== 2) throw Error("Unexpected paper script set");
	const hashes = [...scripts, ...inline].map(
		([, source]) =>
			`'sha256-${createHash("sha256").update(source).digest("base64")}'`,
	);
	return {
		"/*": {
			"Content-Security-Policy": [
				"default-src 'self'",
				"base-uri 'none'",
				"object-src 'none'",
				"frame-ancestors 'self'",
				"frame-src 'self'",
				"form-action 'none'",
				["connect-src 'self'", workerOrigin, projectsOrigin]
					.filter(Boolean)
					.join(" "),
				"media-src 'none'",
				"worker-src 'none'",
				"img-src 'self' data:",
				"font-src 'self' data:",
				"style-src 'self' 'unsafe-inline'",
				"script-src 'self' " + hashes.join(" "),
			].join("; "),
			"X-Content-Type-Options": "nosniff",
			"X-Frame-Options": "SAMEORIGIN",
			"Referrer-Policy": "strict-origin-when-cross-origin",
			"Permissions-Policy":
				"camera=(), microphone=(), geolocation=(), payment=(), usb=()",
			"Cross-Origin-Opener-Policy": "same-origin",
			"Cross-Origin-Resource-Policy": "same-origin",
		},
		"/assets/*": { "Cache-Control": "public, max-age=31536000, immutable" },
		"/resume/*": { "Cache-Control": "no-cache" },
	};
}

// Netlify merges matching paths. Exercise the same headers in local Vite preview.
export function portfolioHeaders() {
	return {
		name: "portfolio-headers",
		writeBundle({ dir }) {
			const lines = Object.entries(policies(dir)).flatMap(([path, headers]) => [
				path,
				...Object.entries(headers).map(([key, value]) => `  ${key}: ${value}`),
			]);
			writeFileSync(join(dir, "_headers"), lines.join("\n") + "\n");
		},
		configurePreviewServer(server) {
			const rules = policies(server.config.build.outDir);
			server.middlewares.use((req, res, next) => {
				for (const [pattern, headers] of Object.entries(rules)) {
					if (!req.url.startsWith(pattern.slice(0, -1))) continue;
					for (const [key, value] of Object.entries(headers))
						res.setHeader(key, value);
				}
				if (req.url.split("?")[0].match(/^\/admin\/(index\.html)?$/))
					res.setHeader(
						"Content-Security-Policy",
						adminPolicy(projectsOrigin) + "; frame-ancestors 'none'",
					);
				next();
			});
		},
	};
}
