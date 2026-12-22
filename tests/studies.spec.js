import { test, expect } from "@playwright/test";
test("studies respond and controls work", async ({ page }) => {
	const errors = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto("/studies/");
	const figures = page.locator(".figure svg");
	await expect(figures).toHaveCount(3);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: "test-results/light.png", fullPage: true });
	for (const svg of await figures.all()) {
		const markup = () => svg.evaluate((el) => el.innerHTML);
		const before = await markup();
		await svg.hover();
		await expect.poll(markup).not.toEqual(before);
	}
	await page.locator("#play").press("Enter");
	await expect(page.locator("#play")).toHaveText("Pause all");
	await page.locator("input").press("ArrowRight");
	await expect(page.locator("output")).toHaveText("66%");
	await page.locator("#reset").click();
	await expect(page.locator("output")).toHaveText("65%");
	await expect(page.locator("#play")).toHaveText("Play all");
	await page.locator("#theme").click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await page.screenshot({ path: "test-results/dark.png", fullPage: true });
	expect(errors).toEqual([]);
});
test("mobile and reduced motion", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 720 });
	await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
	await page.goto("/studies/");
	await expect(page.locator(".figure svg")).toHaveCount(3);
	await expect(page.locator(".figure svg").first()).toHaveCSS(
		"pointer-events",
		"none",
	);
	await expect(page.locator("#play")).toBeHidden();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
		320,
	);
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await expect(page.locator("#play")).toBeVisible();
});
