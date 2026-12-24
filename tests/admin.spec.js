import { test, expect } from "@playwright/test";
import { fixture } from "../backend/admin/fixture.mjs";
import worker from "../backend/admin/index.mjs";
test("private project dashboard on desktop and mobile", async ({ page }) => {
	const { env, origin, token, call } = await fixture();
	await page.route(`${origin}/**`, async (route) => {
		const req = route.request();
		if (new URL(req.url()).pathname === "/fixture-session") {
			return route.fulfill({
				contentType: "text/html",
				headers: {
					"Set-Cookie": `__Host-session=${token}; Path=/; Secure; HttpOnly; SameSite=None; Partitioned`,
				},
				body: '<a href="/admin">Open studio</a>',
			});
		}
		const result = await worker.fetch(
			new Request(req.url(), {
				method: req.method(),
				headers: {
					...(await req.allHeaders()),
					"CF-Connecting-IP": "192.0.2.1",
				},
				body: req.postData() ?? undefined,
			}),
			env,
		);
		await route.fulfill({
			status: result.status,
			headers: Object.fromEntries(result.headers),
			body: Buffer.from(await result.arrayBuffer()),
		});
	});
	const site = "https://suruchii-22.github.io";
	await page.route(`${site}/admin/`, (route) =>
		route.fulfill({
			contentType: "text/html",
			body: `<iframe title="Project studio" src="${origin}/admin" width="100%" height="680"></iframe>`,
		}),
	);
	await page.goto(`${site}/admin/`);
	const studio = page.frameLocator("iframe");
	await expect(studio.getByText("Sign in with Google")).toBeVisible();
	await page
		.frames()
		.find((frame) => frame.url() === `${origin}/admin`)
		.goto(`${origin}/fixture-session`);
	await studio.getByText("Open studio").click();
	await studio.getByText("Add New Project").click();
	await studio.getByLabel("Project name").fill("Local draft");
	await studio.getByLabel("Bookshelf volume").selectOption("full-stack");
	await studio.getByText("Preview Project").click();
	await expect(studio.locator("dialog")).toContainText("Local draft");
	await studio.getByText("Close preview").click();
	await studio.getByText("Save as Draft").click();
	const row = studio.locator(".row").filter({ hasText: "Local draft" });
	await expect(row).toContainText("draft");
	const read = async () =>
		(await call("/api/projects?volume=full-stack")).text();
	expect(await read()).not.toContain("Local draft");
	page.on("dialog", (d) => d.accept());
	await row.getByText("Publish", { exact: true }).click();
	await expect(row).toContainText("Unpublish");
	expect(await read()).toContain("Local draft");
	await page.setViewportSize({ width: 360, height: 740 });
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	).toBe(true);
	await row.getByText("Edit").click();
	await studio.getByLabel("Short description").fill("Updated");
	await studio.getByText("Publish Project").click();
	await expect(studio.locator("#status")).toContainText("Saved");
	expect(await read()).toContain("Updated");
	await row.getByText("Unpublish").click();
	await expect(row).toContainText("draft");
	await row.getByText("Archive", { exact: true }).click();
	await row.getByText("Restore").click();
	await expect(row).toContainText("draft");
	await studio.getByText("Logout").click();
	await expect(studio.getByText("Sign in with Google")).toBeVisible();
});
