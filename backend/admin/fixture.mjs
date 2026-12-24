import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import worker from "./index.mjs";
import { bind } from "./auth.mjs";
export async function fixture() {
	const sql = new DatabaseSync(":memory:");
	const migrate = () => {
		for (const file of [
			"0001_schema",
			"0002_seed",
			"0003_archive",
			"0004_audit",
		])
			sql.exec(
				readFileSync(
					new URL(`./migrations/${file}.sql`, import.meta.url),
					"utf8",
				),
			);
	};
	migrate();
	const DB = {
		prepare(query) {
			const stmt = sql.prepare(query);
			let params = [];
			return {
				bind(...values) {
					params = values;
					return this;
				},
				run: () => stmt.run(...params),
				first: () => stmt.get(...params),
				all: () => ({ results: stmt.all(...params) }),
			};
		},
		batch(statements) {
			sql.exec("BEGIN");
			try {
				const rows = statements.map((s) => s.run());
				sql.exec("COMMIT");
				return rows;
			} catch (e) {
				sql.exec("ROLLBACK");
				throw e;
			}
		},
	};
	const origin = "https://admin.invalid",
		token = randomBytes(32).toString("base64url");
	const env = {
		DB,
		ADMIN_ORIGIN: origin,
		ADMIN_EMAIL: "owner@example.test",
		GOOGLE_CLIENT_ID: "fixture",
		GOOGLE_CLIENT_SECRET: "fixture",
		RATE_SECRET: crypto.randomUUID(),
		ASSETS: {
			fetch(url) {
				const name = new URL(url).pathname.slice(1);
				return new Response(
					readFileSync(new URL(`../../frontend/admin/dashboard/${name}`, import.meta.url)),
					{
						headers: {
							"Content-Type": name.endsWith("css")
								? "text/css"
								: name.endsWith("js")
									? "text/javascript"
									: "text/html; charset=utf-8",
						},
					},
				);
			},
		},
	};
	await bind(DB, "123");
	sql
		.prepare(
			"INSERT INTO sessions VALUES(?,'123','guard',unixepoch(),unixepoch()+1800)",
		)
		.run(
			createHash("sha256")
				.update(`${env.ADMIN_EMAIL}|${token}`)
				.digest("base64url"),
		);
	const call = (path, method = "GET", data, headers = {}) =>
		worker.fetch(
			new Request(origin + path, {
				method,
				headers: {
					Cookie: `__Host-session=${token}`,
					Origin: origin,
					"X-CSRF": "guard",
					"Content-Type": "application/json",
					...headers,
				},
				body: JSON.stringify(data),
			}),
			env,
		);
	return { call, sql, env, token, origin, migrate };
}
