import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
	channel: "msedge",
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const page = await browser.newPage({
		viewport: { width: 1280, height: 640 },
	});
	page.on("pageerror", (e) => console.log(e.message));
	await page.route("https://baseline.test/", (route) =>
		route.fulfill({
			path: "vendor/threeui/public/landing-pages/complete-shelf-v2.html",
			contentType: "text/html",
		}),
	);
	await page.route("https://cdn.jsdelivr.net/npm/three@0.165.0/**", (route) =>
		route.fulfill({
			path: "../node_modules/three/" + route.request().url().split("0.165.0/")[1],
			contentType: "text/javascript",
			headers: { "access-control-allow-origin": "*" },
		}),
	);
	await page.route("https://fonts.googleapis.com/**", (route) =>
		route.fulfill({ body: "", contentType: "text/css" }),
	);
	await page.goto("https://baseline.test/");
	await page.waitForSelector(".webgl-ready", { timeout: 90000 });
	await mkdir("../reports", { recursive: true });
	await page.waitForTimeout(1800);
	await page.screenshot({ path: "../reports/baseline.png" });
	console.log(
		await page.locator("#selection-title").textContent(),
		await page.locator("#markers button").count(),
	);
	await page.click("#inspect");
	await page.waitForSelector(".mode-detail:not(.is-opening)");
	await page.keyboard.press("Escape");
	await page.waitForSelector(".webgl-ready:not(.mode-detail)");
	console.log("baseline open and close passed");
} finally {
	await browser.close();
}
