import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, SignJWT } from "jose";
import { fixture } from "./fixture.mjs";
import { identity, bind } from "./auth.mjs";
import { validate } from "./schema.mjs";
const projects = "/api/admin/projects",
	catalog = "/api/projects?volume=full-stack";
const sample = {
	name: "Local example",
	status: "draft",
	category: "Other",
	volume: "full-stack",
};
test("signed Google claims and immutable owner binding", async () => {
	const { publicKey, privateKey } = await generateKeyPair("RS256");
	const claims = {
		iss: "https://accounts.google.com",
		aud: "client",
		email: "owner@example.test",
		email_verified: true,
		nonce: "n",
		sub: "123",
		exp: Math.floor(Date.now() / 1000) + 120,
	};
	const token = (more) =>
		new SignJWT({ ...claims, ...more })
			.setIssuedAt()
			.setProtectedHeader({ alg: "RS256" })
			.sign(privateKey);
	assert.equal(
		await identity(await token({}), "client", "n", claims.email, publicKey),
		"123",
	);
	for (const bad of [
		{ email: "someone@example.com" },
		{ email_verified: false },
		{ iss: "wrong" },
		{ nonce: "wrong" },
		{ aud: "wrong" },
		{ exp: 1 },
	]) {
		const jwt = await token(bad);
		await assert.rejects(identity(jwt, "client", "n", claims.email, publicKey));
	}
	const { env } = await fixture();
	assert.equal(await bind(env.DB, "456"), false);
});
test("private access, session expiry, CSRF and logout", async () => {
	const { call, sql } = await fixture();
	for (const path of [
		projects,
		"/api/admin/backup",
		"/app.js",
		"/dashboard.html",
	]) {
		const r = await call(path, "GET", undefined, { Cookie: "" });
		assert.ok(r.status >= 400);
		assert.match(r.headers.get("Cache-Control"), /no-store/);
		assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
	}
	assert.equal(
		(await call(projects, "POST", sample, { "X-CSRF": "wrong" })).status,
		403,
	);
	assert.equal(
		(await call(projects, "POST", sample, { Origin: "https://other.invalid" }))
			.status,
		403,
	);
	sql.exec("UPDATE sessions SET expires=1");
	assert.equal((await call(projects)).status, 401);
	sql.exec("UPDATE sessions SET expires=unixepoch()+100");
	assert.equal((await call("/api/admin/logout", "POST", {})).status, 204);
	assert.equal((await call(projects)).status, 401);
});
test("seed, status transitions, history, concurrency, conditional fetch and backup recovery", async () => {
	const { call, sql, migrate } = await fixture();
	migrate();
	const list = async () => (await (await call(projects)).json()).projects;
	const visible = async () => (await call(catalog)).json();
	const initial = await list();
	assert.equal(initial.length, 6);
	for (const row of initial) assert.deepEqual(validate(row.data), row.data);
	assert.deepEqual(
		(await visible()).map((x) => x.name),
		["Roomble", "YatraYug", "Foodie"],
	);
	const tag = (await call(catalog)).headers.get("etag");
	assert.equal(
		(await call(catalog, "GET", undefined, { "If-None-Match": tag })).status,
		304,
	);
	assert.equal((await call(projects, "POST", sample)).status, 201);
	assert.equal((await visible()).length, 3);
	const row = (await list()).find((r) => r.data.name === sample.name);
	let version = 1;
	for (const status of [
		"published",
		"draft",
		"published",
		"archived",
		"draft",
	]) {
		const payload = { data: { ...sample, status }, version };
		assert.equal(
			(await call(`${projects}/${row.id}`, "PATCH", payload)).status,
			200,
		);
		assert.equal(
			(await call(`${projects}/${row.id}`, "PATCH", payload)).status,
			409,
		);
		version++;
		assert.equal(
			(await visible())[0].name,
			status === "published" ? sample.name : "Roomble",
		);
	}
	assert.equal(sql.prepare("SELECT count(*) AS n FROM revisions").get().n, 5);
	const backup = await (await call("/api/admin/backup")).json();
	const review = await (
		await call("/api/admin/preview-import", "POST", backup)
	).json();
	assert.equal((await call("/api/admin/import", "POST", backup)).status, 400);
	assert.equal(
		(
			await call("/api/admin/import", "POST", {
				...backup,
				confirm: review.digest,
			})
		).status,
		200,
	);
	assert.equal((await list()).length, 14);
	assert.equal((await visible()).length, 3);
});
test("schema, content, resource and OAuth state checks", async () => {
	const { call, env } = await fixture();
	for (const patch of [
		{ demo: "javascript:alert(1)" },
		{ image: "https://other.invalid/image.png" },
		{ name: "<b>bad</b>" },
		{ drawing: "Custom" },
		{ volume: "contact" },
		{ end: "2026-02-30" },
		{ description: "x".repeat(18001) },
	])
		assert.equal(
			(await call(projects, "POST", { ...sample, ...patch })).status,
			400,
		);
	Object.assign(env, {
		GOOGLE_CLIENT_ID: "mock",
		GOOGLE_CLIENT_SECRET: "mock",
		RATE_SECRET: crypto.randomUUID(),
	});
	const headers = { "CF-Connecting-IP": "192.0.2.1", Cookie: "" };
	const start = await call("/admin", "GET", undefined, headers);
	assert.match(
		start.headers.get("Set-Cookie"),
		/Secure; HttpOnly; SameSite=None; Partitioned/,
	);
	assert.equal(
		new URL(
			(await start.text())
				.match(/href="(https:\/\/accounts[^"]+)"/)[1]
				.replaceAll("&amp;", "&"),
		).searchParams.get("code_challenge_method"),
		"S256",
	);
	assert.equal(
		(
			await call(
				`/callback?code=test&state=${"a".repeat(43)}`,
				"GET",
				undefined,
				headers,
			)
		).status,
		403,
	);
	for (let i = 1; i < 8; i++) await call("/admin", "GET", undefined, headers);
	assert.equal((await call("/admin", "GET", undefined, headers)).status, 429);
});

test("permanent deletion requires an archive, current version and confirmation", async () => {
	const { call } = await fixture();
	const path = `${projects}/Roomble`;
	assert.equal(
		(await call(path, "DELETE", { confirm: "Roomble", version: 1 })).status,
		409,
	);
	assert.equal(
		(
			await call(path, "PATCH", {
				data: { ...sample, status: "archived" },
				version: 1,
			})
		).status,
		200,
	);
	assert.equal((await call(path, "DELETE", { version: 2 })).status, 400);
	assert.equal(
		(await call(path, "DELETE", { confirm: "Roomble", version: 2 })).status,
		200,
	);
});

test("denied callback and private audit contain no account credentials", async () => {
	const { call, env, sql } = await fixture();
	Object.assign(env, {
		GOOGLE_CLIENT_ID: "mock",
		GOOGLE_CLIENT_SECRET: "mock",
		RATE_SECRET: crypto.randomUUID(),
	});
	const denied = await call("/callback?error=access_denied", "GET", undefined, {
		"CF-Connecting-IP": "192.0.2.1",
	});
	assert.equal(denied.status, 403);
	const html = await denied.text();
	assert.match(html, /Return to Portfolio/);
	assert.doesNotMatch(html, /@|mock/);
	assert.equal((await call(projects, "POST", sample)).status, 201);
	const record = sql.prepare("SELECT * FROM project_audit").get();
	assert.equal(record.action, "insert");
	assert.ok(!JSON.stringify(record).includes(sample.name));
});

test("missing or changed ADMIN_EMAIL closes existing sessions", async () => {
	const { call, env } = await fixture();
	assert.equal((await call(projects)).status, 200);
	env.ADMIN_EMAIL = "another@example.test";
	assert.equal((await call(projects)).status, 401);
	delete env.ADMIN_EMAIL;
	assert.equal((await call(projects)).status, 503);
	assert.equal((await call("/admin")).status, 503);
});

test("embedded sign-in only accepts bounded callbacks from the portfolio", async () => {
	const { call } = await fixture();
	const login = await call("/admin", "GET", undefined, {
		Cookie: "",
		"CF-Connecting-IP": "192.0.2.1",
	});
	assert.match(
		login.headers.get("Content-Security-Policy"),
		/frame-ancestors https:\/\/suruchii-22\.github\.io;/,
	);
	assert.match(
		await login.text(),
		/redirect_uri=https%3A%2F%2Fsuruchii-22.github.io%2Fadmin%2F/,
	);
	for (const [origin, payload] of [
		["https://other.invalid", "code=x"],
		["https://suruchii-22.github.io", "x".repeat(4097)],
	]) {
		const response = await call("/callback", "POST", payload, {
			Origin: origin,
			"Content-Type": "application/x-www-form-urlencoded",
		});
		assert.equal(response.status, 403);
	}
});
