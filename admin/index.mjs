import { deny, session, login, logout, redirect } from "./auth.mjs";
import { fields, choices, volumes, long, validate } from "./schema.mjs";
const site = "https://suruchii-22.github.io";
const json = (value, status = 200) => Response.json(value, { status });
const error = (message, status = 400) => json({ message }, status);
const max = 40;
const list =
	"SELECT id,data,version,created,updated FROM projects ORDER BY updated DESC,id LIMIT 41";
async function body(req, limit) {
	return JSON.parse(await readBody(req, limit, "application/json"));
}
async function readBody(req, limit, type) {
	if (
		req.headers.get("Content-Type") !== type ||
		Number(req.headers.get("Content-Length")) > limit ||
		!req.body
	)
		throw new RangeError("Request");
	const reader = req.body.getReader(),
		decoder = new TextDecoder("utf-8", { fatal: true });
	let size = 0,
		value = "",
		expired = false;
	const timer = setTimeout(() => {
		expired = true;
		void reader.cancel();
	}, 5000);
	try {
		for (;;) {
			const { done, value: chunk } = await reader.read();
			if (expired) throw new RangeError("Timeout");
			if (done) break;
			size += chunk.length;
			if (size > limit) {
				void reader.cancel();
				throw new RangeError("Size");
			}
			value += decoder.decode(chunk, { stream: true });
		}
		return value + decoder.decode();
	} finally {
		clearTimeout(timer);
	}
}
async function catalog(req, db, url) {
	const volume = url.searchParams.get("volume");
	if (req.method !== "GET" || !Object.hasOwn(volumes, volume)) return deny(400);
	const { results } = await db
		.prepare(
			"SELECT id,data,version FROM projects WHERE status='published' AND volume=? ORDER BY position,id LIMIT 40",
		)
		.bind(volume)
		.all();
	const tag = `"${results.map((r) => `${r.id}.${r.version}`).join("-")}"`;
	const headers = {
		"Access-Control-Allow-Origin": site,
		"Cache-Control": "public, no-cache, must-revalidate",
		ETag: tag,
	};
	if (req.headers.get("If-None-Match") === tag)
		return new Response(null, { status: 304, headers });
	return Response.json(
		results.map(({ id, data }) => ({ id, ...JSON.parse(data) })),
		{ headers },
	);
}
async function admin(req, db, s, path) {
	const get = req.method === "GET";
	if (
		!get &&
		(req.headers.get("Origin") !== new URL(req.url).origin ||
			req.headers.get("X-CSRF") !== s.csrf)
	)
		return deny();
	if (path === "/logout" && req.method === "POST") return logout(db, s);
	if (!get) {
		const allowed = await db
			.prepare(
				"INSERT INTO attempts VALUES(?,1,unixepoch()+120) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<30 RETURNING hits",
			)
			.bind(`owner:${Math.floor(Date.now() / 60000)}`)
			.first();
		if (!allowed) return error("Too many updates. Try again in a minute.", 429);
	}
	if (path === "/projects" && get) {
		const { results } = await db.prepare(list).all();
		return json({
			csrf: s.csrf,
			fields,
			choices,
			volumes,
			long,
			projects: results.map((r) => ({ ...r, data: JSON.parse(r.data) })),
		});
	}
	if (
		["/backup", "/preview-import", "/import"].includes(path) &&
		Date.now() / 1000 - s.issued > 600
	)
		return error("Sign in again before using backups.", 403);
	if (path === "/backup" && get) {
		const { results } = await db.prepare(list).all();
		return Response.json(
			{
				format: 1,
				projects: results.map((r) => ({ ...r, data: JSON.parse(r.data) })),
			},
			{
				headers: {
					"Content-Disposition":
						'attachment; filename="portfolio-private.json"',
				},
			},
		);
	}
	if (["/preview-import", "/import"].includes(path) && req.method === "POST") {
		const input = await body(req, 650000);
		if (
			input?.format !== 1 ||
			!Array.isArray(input.projects) ||
			!input.projects.length ||
			input.projects.length > max
		)
			return error("Invalid backup.");
		const rows = input.projects.map((row) => ({
			...validate(row?.data),
			status: "draft",
		}));
		const digest = Array.from(
			new Uint8Array(
				await crypto.subtle.digest(
					"SHA-256",
					new TextEncoder().encode(JSON.stringify(rows)),
				),
			),
		).join("-");
		if (path === "/preview-import") return json({ rows, digest });
		if (input.confirm !== digest) return error("Review the backup again.");
		// A failed insert aborts the entire D1 batch, including concurrent capacity conflicts.
		await db.batch(
			rows.map((r) =>
				db
					.prepare("INSERT INTO projects(id,data) VALUES(?,?)")
					.bind(crypto.randomUUID(), JSON.stringify(r)),
			),
		);
		return json({ ok: true });
	}
	if (path === "/projects" && req.method === "POST") {
		const data = validate(await body(req, 18000));
		await db
			.prepare("INSERT INTO projects(id,data) VALUES(?,?)")
			.bind(crypto.randomUUID(), JSON.stringify(data))
			.run();
		return json({ ok: true }, 201);
	}
	const id = /^\/projects\/([\w-]{1,64})$/.exec(path)?.[1];
	if (id && req.method === "DELETE") {
		if (Date.now() / 1000 - s.issued > 600)
			return error("Sign in again before permanently deleting.", 403);
		const input = await body(req, 2048);
		if (input?.confirm !== id || !Number.isSafeInteger(input.version))
			return error("Confirm the archived record.");
		const removed = await db
			.prepare(
				"DELETE FROM projects WHERE id=? AND version=? AND status='archived' RETURNING id",
			)
			.bind(id, input.version)
			.first();
		return removed
			? json({ ok: true })
			: error("Archive first or refresh the project.", 409);
	}
	if (id && req.method === "PATCH") {
		const input = await body(req, 18000);
		if (!Number.isSafeInteger(input?.version)) return error("Missing version.");
		const data = validate(input.data);
		const row = await db
			.prepare(
				"UPDATE projects SET data=?, version=version+1, updated=unixepoch() WHERE id=? AND version=? RETURNING version",
			)
			.bind(JSON.stringify(data), id, input.version)
			.first();
		return row
			? json(row)
			: error("Project changed. Reload and review the newer version.", 409);
	}
	return deny(404);
}
function deniedPage() {
	return new Response(
		`<!doctype html><html lang="en"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Access denied</title><link rel="stylesheet" href="/style.css">
 <main class="login"><small>Portfolio</small><h1>Access denied</h1>
 <p>This account or sign-in request could not be verified.</p>
 <a class="button" href="${site}/" target="_top">Return to Portfolio</a></main></html>`,
		{ status: 403, headers: { "Content-Type": "text/html; charset=utf-8" } },
	);
}
async function route(req, env) {
	const url = new URL(req.url),
		path = url.pathname,
		db = env.DB;
	if (!db || url.protocol !== "https:" || url.origin !== env.ADMIN_ORIGIN)
		return deny();
	if (path === "/api/projects") return catalog(req, db, url);
	if (!env.ADMIN_EMAIL) return deny(503);
	if (path === "/callback") {
		if (
			req.method !== "POST" ||
			req.headers.get("Origin") !== site ||
			url.search
		)
			return deniedPage();
		try {
			url.search = new URLSearchParams(
				await readBody(req, 4096, "application/x-www-form-urlencoded"),
			).toString();
		} catch {
			return deniedPage();
		}
		const response = await login(req, env, url);
		return response.status === 403 ? deniedPage() : response;
	}
	const s = await session(req, db, env.ADMIN_EMAIL);
	if (path.startsWith("/api/admin/"))
		return s ? admin(req, db, s, path.slice(10)) : deny(401);
	if (req.method !== "GET") return deny(405);
	if (
		path === "/" ||
		(path === "/admin" && req.headers.get("Sec-Fetch-Dest") === "document")
	)
		return redirect(`${site}/admin/`);
	if (path === "/admin" && !s) {
		const challenge = await login(req, env, url);
		if (challenge.status !== 303) return challenge;
		const href = challenge.headers.get("Location").replaceAll("&", "&amp;");
		return new Response(
			`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Portfolio sign in</title><link rel="stylesheet" href="/style.css"><main class="login"><small>Suruchi · Portfolio</small><h1>Project studio</h1><p>Sign in with the owner’s Google account to manage projects.</p><a class="button" href="${href}" target="_top">Sign in with Google</a></main></html>`,
			{
				headers: {
					"Content-Type": "text/html; charset=utf-8",
					"Set-Cookie": challenge.headers.get("Set-Cookie"),
				},
			},
		);
	}
	if (path === "/style.css" || (s && ["/admin", "/app.js"].includes(path)))
		return env.ASSETS.fetch(
			new URL(path === "/admin" ? "/dashboard.html" : path, url),
		);
	return deny(404);
}
export default {
	async fetch(req, env) {
		let res;
		try {
			res = await route(req, env);
		} catch (e) {
			res =
				e instanceof RangeError || e instanceof SyntaxError
					? error("Check the submitted fields and size.")
					: String(e).includes("catalog full")
						? error("Project storage limit reached.")
						: error("Service unavailable.", 503);
		}
		const headers = new Headers(res.headers);
		if (!headers.has("Access-Control-Allow-Origin"))
			headers.set("Cache-Control", "private, no-store");
		const framed = ["/admin", "/callback"].includes(new URL(req.url).pathname);
		headers.set(
			"Content-Security-Policy",
			"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self'; img-src " +
				site +
				`; frame-ancestors ${framed ? site : "'none'"}; base-uri 'none'; form-action 'none'`,
		);
		if (!framed) headers.set("X-Frame-Options", "DENY");
		headers.set("X-Content-Type-Options", "nosniff");
		headers.set("Referrer-Policy", "no-referrer");
		headers.set("X-Robots-Tag", "noindex, nofollow");
		headers.set("Cross-Origin-Opener-Policy", "same-origin");
		headers.set(
			"Permissions-Policy",
			"camera=(), microphone=(), geolocation=(), payment=()",
		);
		return new Response(res.body, { status: res.status, headers });
	},
};
