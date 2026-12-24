import { createRemoteJWKSet, jwtVerify, base64url } from "jose";
const keys = createRemoteJWKSet(
	new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const random = () =>
	base64url.encode(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (value) =>
	base64url.encode(
		new Uint8Array(
			await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
		),
	);
const sessionKey = (raw, email) => hash(`${email}|${raw}`);
const cookie = (name, value, age) =>
	"__Host-" +
	name +
	"=" +
	value +
	"; Path=/; Secure; HttpOnly; SameSite=None; Partitioned; Max-Age=" +
	age;
function read(req, name) {
	return (
		(req.headers.get("Cookie") || "")
			.split(/;\s*/)
			.find((v) => v.startsWith(`__Host-${name}=`))
			?.split("=")[1] || ""
	);
}
export const deny = (status = 403) => new Response("Access denied", { status });
export function redirect(location, ...cookies) {
	const headers = new Headers({ location });
	for (const c of cookies) headers.append("Set-Cookie", c);
	return new Response(null, { status: 303, headers });
}
export async function identity(token, client, nonce, ownerEmail, key = keys) {
	const { payload: p } = await jwtVerify(token, key, {
		algorithms: ["RS256"],
		issuer: ["accounts.google.com", "https://accounts.google.com"],
		audience: client,
		requiredClaims: ["sub", "exp", "iat", "nonce"],
		maxTokenAge: 300,
	});
	if (
		p.aud !== client ||
		(p.azp !== undefined && p.azp !== client) ||
		p.nonce !== nonce ||
		p.email_verified !== true ||
		!ownerEmail ||
		p.email !== ownerEmail ||
		!/^\d{1,64}$/.test(p.sub)
	)
		throw Error("Access denied");
	return p.sub;
}
export async function bind(db, sub) {
	await db
		.prepare("INSERT INTO owner VALUES(1,?) ON CONFLICT(id) DO NOTHING")
		.bind(sub)
		.run();
	return !!(await db
		.prepare("SELECT 1 FROM owner WHERE id=1 AND subject=?")
		.bind(sub)
		.first());
}
export async function login(req, env, url) {
	const db = env.DB,
		client_id = env.GOOGLE_CLIENT_ID,
		redirect_uri = "https://suruchii-22.github.io/admin/";
	const ip = req.headers.get("CF-Connecting-IP");
	if (
		!ip ||
		!env.ADMIN_EMAIL ||
		!client_id ||
		!env.GOOGLE_CLIENT_SECRET ||
		!env.RATE_SECRET ||
		env.RATE_SECRET.length < 32
	)
		return deny(503);
	const now = Math.floor(Date.now() / 1000);
	const bucket = await hash(
		env.RATE_SECRET +
			"|" +
			ip +
			"|" +
			url.pathname +
			"|" +
			Math.floor(now / 600),
	);
	const limit = await db
		.prepare(
			"INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<8 RETURNING hits",
		)
		.bind(bucket, now + 600)
		.first();
	if (!limit) return deny(429);
	if (url.pathname === "/admin") {
		const state = random(),
			browser = random(),
			nonce = random(),
			verifier = random();
		await db.batch(
			["challenges", "sessions", "attempts"]
				.map((table) =>
					db.prepare(`DELETE FROM ${table} WHERE expires<=unixepoch()`),
				)
				.concat(
					db
						.prepare("INSERT INTO challenges VALUES(?,?,?,?,?)")
						.bind(
							await hash(state),
							await hash(browser),
							nonce,
							verifier,
							now + 300,
						),
				),
		);
		const params = new URLSearchParams({
			client_id,
			redirect_uri,
			response_type: "code",
			scope: "openid email",
			state,
			nonce,
			code_challenge: await hash(verifier),
			code_challenge_method: "S256",
			prompt: "select_account",
		});
		return redirect(
			`https://accounts.google.com/o/oauth2/v2/auth?${params}`,
			cookie("challenge", browser, 300),
		);
	}
	const code = url.searchParams.get("code"),
		state = url.searchParams.get("state");
	if (!code || code.length > 2048 || !state || state.length !== 43)
		return deny();
	const row = await db
		.prepare(
			"DELETE FROM challenges WHERE state=? AND browser=? AND expires>unixepoch() RETURNING nonce,verifier",
		)
		.bind(await hash(state), await hash(read(req, "challenge")))
		.first();
	if (!row) return deny();
	try {
		const res = await fetch("https://oauth2.googleapis.com/token", {
			method: "POST",
			redirect: "error",
			signal: AbortSignal.timeout(6000),
			body: new URLSearchParams({
				client_id,
				client_secret: env.GOOGLE_CLIENT_SECRET,
				redirect_uri,
				code,
				code_verifier: row.verifier,
				grant_type: "authorization_code",
			}),
		});
		if (!res.ok) return deny();
		const sub = await identity(
			(await res.json()).id_token,
			client_id,
			row.nonce,
			env.ADMIN_EMAIL,
		);
		if (!(await bind(db, sub))) return deny();
		const token = random();
		await db.batch([
			db
				.prepare("DELETE FROM sessions WHERE token=?")
				.bind(await sessionKey(read(req, "session"), env.ADMIN_EMAIL)),
			db
				.prepare(
					"INSERT INTO sessions VALUES(?,?,?,unixepoch(),unixepoch()+1800)",
				)
				.bind(await sessionKey(token, env.ADMIN_EMAIL), sub, random()),
		]);
		return redirect(
			"/admin",
			cookie("challenge", "", 0),
			cookie("session", token, 28800),
		);
	} catch {
		return deny();
	}
}
export async function session(req, db, email) {
	const raw = read(req, "session");
	if (!/^[\w-]{43}$/.test(raw)) return null;
	return db
		.prepare(
			"UPDATE sessions SET expires=min(issued+28800,unixepoch()+1800) WHERE token=? AND subject=(SELECT subject FROM owner WHERE id=1) AND issued>unixepoch()-28800 AND expires>unixepoch() RETURNING token,csrf,issued",
		)
		.bind(await sessionKey(raw, email))
		.first();
}
export async function logout(db, s) {
	await db.prepare("DELETE FROM sessions WHERE token=?").bind(s.token).run();
	return new Response(null, {
		status: 204,
		headers: {
			"Set-Cookie": cookie("session", "", 0),
			"Clear-Site-Data": '"cache", "storage"',
		},
	});
}
