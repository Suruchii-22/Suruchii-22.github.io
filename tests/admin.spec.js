import { test, expect } from "@playwright/test";
import { fixture } from "../admin/fixture.mjs";
import worker from "../admin/index.mjs";
test("private project dashboard on desktop and mobile", async ({
	page,
	context,
}) => {
	const { env, origin, token, call } = await fixture();
	await page.route(`${origin}/**`, async (route) => {
		const req = route.request();
		const result = await worker.fetch(
			new Request(req.url(), {
				method: req.method(),
				headers: await req.allHeaders(),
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
	await page.goto(`${origin}/admin`);
	await expect(page.getByText("Sign in with Google")).toBeVisible();
	await context.addCookies([
		{
			name: "__Host-session",
			value: token,
			url: origin,
			secure: true,
			httpOnly: true,
			sameSite: "Lax",
		},
	]);
	await page.reload();
	await page.getByText("Add New Project").click();
	await page.getByLabel("Project name").fill("Local draft");
	await page.getByLabel("Bookshelf volume").selectOption("full-stack");
	await page.getByText("Preview Project").click();
	await expect(page.locator("dialog")).toContainText("Local draft");
	await page.getByText("Close preview").click();
	await page.getByText("Save as Draft").click();
	const row = page.locator(".row").filter({ hasText: "Local draft" });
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
	await page.getByLabel("Short description").fill("Updated");
	await page.getByText("Publish Project").click();
	await expect(page.locator("#status")).toContainText("Saved");
	expect(await read()).toContain("Updated");
	await row.getByText("Unpublish").click();
	await expect(row).toContainText("draft");
	await row.getByText("Archive", { exact: true }).click();
	await row.getByText("Restore").click();
	await expect(row).toContainText("draft");
	await page.getByText("Logout").click();
	await expect(page.getByText("Sign in with Google")).toBeVisible();
});
