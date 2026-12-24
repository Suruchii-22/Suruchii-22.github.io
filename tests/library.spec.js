import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import volumes from "../frontend/src/volumes.json" with { type: "json" };
import { readFileSync } from "node:fs";
const widths = [320, 375, 390, 768, 1024, 1440, 1920];
test.use({ hasTouch: true });
test("public files and response policies", async ({ request }) => {
	for (const path of [
		"/",
		"/studies/",
		"/landing-pages/complete-shelf-v2.html",
		"/resume/Suruchi_Resume.pdf",
	]) {
		const response = await request.get(path);
		expect(response.status()).toBe(200);
		const h = response.headers();
		expect(h["cross-origin-opener-policy"]).toBe("same-origin");
		expect(h["cross-origin-resource-policy"]).toBe("same-origin");
		expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
		expect(h["content-security-policy"]).toContain("worker-src 'none'");
		expect(h["x-content-type-options"]).toBe("nosniff");
		expect(h["set-cookie"]).toBeUndefined();
		if (path.endsWith(".pdf")) {
			expect(h["content-type"]).toContain("application/pdf");
			expect(
				(await response.body()).equals(readFileSync(`frontend/public${path}`)),
			).toBe(true);
		} else expect(h["content-type"]).toContain("text/html");
	}
});
test("name settles once per load and stays still on return", async ({
	page,
}) => {
	// Isolate the heading from WebGL startup while measuring its motion.
	await page.route("**/complete-shelf-v2.html", (route) =>
		route.fulfill({ body: "", contentType: "text/html" }),
	);
	await page.addInitScript(() => {
		window.entrance = [];
		document.addEventListener("animationstart", (event) => {
			if (event.animationName !== "enter-letter") return;
			const letter = event.target;
			const [animation] = letter.getAnimations();
			const { duration, delay } = animation.effect.getTiming();
			const [first] = animation.effect.getKeyframes();
			window.entrance.push({
				letter: letter.textContent,
				duration,
				delay,
				start: first.transform,
				heading: letter.closest("h1").getBoundingClientRect().toJSON(),
				overflow: document.documentElement.scrollWidth > innerWidth,
			});
		});
	});
	await page.goto("/");
	const name = page.locator(".hero h1");
	for (const width of widths) {
		await page.setViewportSize({ width, height: 900 });
		await page.reload();
		await expect(name).toHaveAccessibleName("Suruchi");
		await expect(name).toHaveText("Suruchi");
		const motion = await page.evaluate(() => window.entrance);
		expect(motion.map((m) => m.letter).join("")).toBe("Suruchi");
		expect(new Set(motion.map((m) => m.start)).size).toBe(7);
		const final = await name.evaluate((el) =>
			el.getBoundingClientRect().toJSON(),
		);
		for (const [i, letter] of motion.entries()) {
			expect(letter).toMatchObject({
				duration: 1000,
				delay: 50 + 75 * i,
				overflow: false,
				heading: final,
			});
		}
		await expect(name).toHaveCSS("transform", "none");
		const settled = await name.screenshot();
		await page.locator('nav a[href="#engineer"]').click();
		await page.locator(".brand").click();
		await expect(name).toHaveText("Suruchi");
		expect((await name.screenshot()).equals(settled)).toBe(true);
		expect(await page.evaluate(() => window.entrance.length)).toBe(7);
	}
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.reload();
	await expect(name).toHaveText("Suruchi");
	await expect(page.locator(".initial-letter")).toHaveCount(0);
	expect(await page.evaluate(() => window.entrance)).toEqual([]);
});
test("shelf rendering, wheel, keyboard, orbit, pages, close and chapter handoff", async ({
	page,
}) => {
	const errors = [];
	// Hosted Chromium renders WebGL in software. Keep the CSS viewport and
	// interaction assertions intact while reducing the test canvas resolution.
	if (process.env.CI) {
		test.setTimeout(600000);
		await page.addInitScript(() => {
			Object.defineProperty(window, "devicePixelRatio", { value: 0.35 });
		});
	}
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (m) => {
		if (m.type() === "error") errors.push(m.text());
	});
	await page.setViewportSize({ width: 1440, height: 1000 });
	// Record the DOM commit in-page, even if a software GPU draw delays
	// Playwright's next cross-process poll.
	await page.addInitScript(() => {
		const observer = new MutationObserver(() => {
			if (document.querySelector(".hero h1:not(.name-entrance)")?.textContent === "Suruchi") {
				performance.mark("name-settled");
				observer.disconnect();
			}
		});
		observer.observe(document, { subtree: true, childList: true });
	});
	const response = await page.goto("/");
	const headers = response.headers();
	expect(headers["content-security-policy"]).toContain(
		"frame-ancestors 'self'",
	);
	expect(headers["content-security-policy"]).toContain("'sha256-");
	expect(headers["x-content-type-options"]).toBe("nosniff");
	expect(headers["permissions-policy"]).toContain("camera=()");
	const frame = page.frameLocator("iframe");
	const ready = frame.locator(".webgl-ready");
	await expect(ready).toHaveCount(1, { timeout: 100000 });
	expect(await page.evaluate(() => performance.getEntriesByName("name-settled")[0]?.startTime)).toBeLessThan(15000);
	await expect(page.locator(".hero h1")).toHaveText("Suruchi");
	await expect(page.locator(".hero h2")).toHaveCount(0);
	await expect(page.locator(".brand")).toHaveText(
		"Agentic AI & Full-Stack Developer.",
	);
	await expect(page.locator(".eyebrow")).toHaveText(
		"Open to Engineering & Business Development Opportunities",
	);
	await page.evaluate(() => {
		const source = document.querySelector("iframe").contentWindow;
		for (const [origin, sender, data] of [
			["https://invalid.example", source, { chapter: "contact" }],
			[location.origin, window, { chapter: "contact" }],
			[location.origin, source, { chapter: "contact", shelf: "failed" }],
			[location.origin, source, { chapter: "unknown" }],
		])
			window.dispatchEvent(
				new MessageEvent("message", { origin, source: sender, data }),
			);
	});
	expect(new URL(page.url()).hash).toBe("");
	await expect(frame.locator(".editorial-identity strong")).toHaveText(
		"Suruchi's Library",
	);
	await expect(frame.locator(".editorial-identity span")).toHaveText(
		"Suruchi · Seven volumes",
	);
	await expect(frame.locator("#markers button")).toHaveCount(7);
	await page.waitForTimeout(3000);
	if (!process.env.CI) await page.screenshot({ path: "reports/desktop.png" });
	await frame.locator("#next").focus();
	await page.keyboard.press("ArrowRight");
	await expect(frame.locator("#selection-title")).toHaveText("AtlasAI");
	await page.mouse.move(570, 540);
	await page.mouse.wheel(0, 360);
	await expect(frame.locator("#selection-title")).toHaveText(
		"Weather AI Agent",
		{ timeout: 25000 },
	);
	await frame.locator("#inspect").click();
	await expect(frame.locator(".mode-detail:not(.is-opening)")).toHaveCount(1, {
		timeout: 30000,
	});
	await page.mouse.move(350, 480);
	await page.mouse.down();
	await page.mouse.move(420, 545, { steps: 4 });
	await page.mouse.up();
	await frame.locator("#reset-view").click();
	await frame.locator("#toggle-book").click();
	await expect(frame.locator("#toggle-book")).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await frame.locator("#next-page").click();
	await expect(frame.locator("#page-counter")).toContainText("02");
	if (!process.env.CI) await page.screenshot({ path: "reports/reading.png" });
	await page.keyboard.press("Escape");
	await expect(frame.locator(".mode-detail")).toHaveCount(0, {
		timeout: 30000,
	});
	for (const width of widths) {
		await page.setViewportSize({ width, height: 850 });
		await expect
			.poll(() => page.evaluate(() => document.documentElement.scrollWidth))
			.toBe(width);
		await expect
			.poll(() =>
				frame
					.locator("#selection-title")
					.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
			)
			.toBe(true);
		for (const id of ["#inspect", "#next", "#previous"]) {
			const rect = await frame.locator(id).boundingBox();
			expect(rect.x).toBeGreaterThanOrEqual(0);
			expect(rect.x + rect.width).toBeLessThanOrEqual(width + 1);
		}
	}
	await page.emulateMedia({ reducedMotion: "reduce" });
	for (const [i, v] of volumes.entries()) {
		const width = [1440, 1024, 768, 375, 390, 320, 1440][i];
		await page.setViewportSize({ width, height: 900 });
		await page
			.locator("iframe")
			.evaluate((el) => el.scrollIntoView({ block: "center" }));
		const marker = frame.locator("#markers button").nth(i);
		console.log("Inspecting", v.title, width, await marker.boundingBox());
		await marker.click({ timeout: 60000 });
		await expect(frame.locator("#selection-title")).toHaveText(v.title);
		await expect(frame.locator("#palette-label")).toHaveText(v.summary);
		await frame.locator("#inspect").click();
		await expect(frame.locator(".mode-detail:not(.is-opening)")).toHaveCount(
			1,
			{ timeout: 30000 },
		);
		await expect(frame.locator("#detail-title")).toHaveText(v.title);
		await expect(frame.locator(".meta-list dt")).toHaveText(
			Object.keys(v.facts),
		);
		await expect(frame.locator(".meta-list dd")).toHaveText(
			Object.values(v.facts),
		);
		expect(
			await frame
				.locator(".meta-list dd, #detail-title, #detail-deck")
				.evaluateAll((els) =>
					els.every((el) => el.scrollWidth <= el.clientWidth + 1),
				),
			v.title,
		).toBe(true);
		await frame.locator("#close-detail").click();
		await expect(frame.locator(".mode-detail")).toHaveCount(0, {
			timeout: 30000,
		});
	}
	await page.setViewportSize({ width: 390, height: 844 });
	await page.locator("iframe").scrollIntoViewIfNeeded();
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await frame.locator("#markers button").nth(2).click({ timeout: 90000 });
	await expect(frame.locator("#selection-title")).toHaveText("Weather AI Agent", {
		timeout: 60000,
	});
	if (!process.env.CI)
		await page.screenshot({ path: "reports/mobile.png", fullPage: true });
	await frame.locator("#inspect").click({ timeout: 60000 });
	await frame.locator("#read-entry").tap({ timeout: 60000 });
	await expect(page.locator("h1")).toHaveText("Weather AI Agent");
	expect(errors).toEqual([]);
});
test("seven chapters, responsive index, download, a11y and navigation cleanup", async ({
	page,
	context,
}) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto("/#work");
	for (const width of widths) {
		await page.setViewportSize({ width, height: 850 });
		for (const [index, v] of volumes.entries()) {
			await page.locator(".index a").nth(index).click();
			await expect(page.locator("h1")).toHaveText(v.title);
			if (index === 0)
				expect(
					(await page.locator("article").innerText()).match(
						/business\s+development/gi,
					),
				).toHaveLength(1);
			if (index === 0)
				await expect(page.locator("article")).toContainText(
					"Business Development positions",
				);
			if (index === 6)
				await expect(page.locator("article")).toContainText(
					"Business Development Executive (BDE)",
				);
			await expect(page.locator("figure svg")).toHaveCount(1);
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth),
				v.title,
			).toBe(width);
			if (width === 1440 && index === 1) {
				await page.screenshot({ path: "reports/atlas.png", fullPage: true });
				const svg = page.locator("figure svg");
				const before = await svg.innerHTML();
				await svg.hover({ position: { x: 130, y: 130 } });
				await expect.poll(() => svg.innerHTML()).not.toEqual(before);
				const results = await new AxeBuilder({ page }).analyze();
				expect(results.violations.map((v) => v.id)).toEqual([]);
			}
			if (index === 6 && width === 390) {
				await page.getByText("Copy Email Address").click();
				await expect(page.getByRole("status")).toHaveText("Email copied.");
				await expect(page.getByText("Connect on LinkedIn")).toHaveAttribute(
					"href",
					"https://www.linkedin.com/in/suruchi-cse27/",
				);
			}
			await page.goBack();
			await expect(page.locator("figure svg")).toHaveCount(0);
		}
	}
	const download = page.waitForEvent("download");
	await page.locator("nav [download]").click();
	const file = await download;
	expect(file.suggestedFilename()).toBe("Suruchi_Resume.pdf");
	expect(readFileSync(await file.path()).equals(
		readFileSync("frontend/public/resume/Suruchi_Resume.pdf"),
	)).toBe(true);
});
test("touch, reduced motion and no WebGL", async ({ browser }) => {
	const page = await browser.newPage({
		hasTouch: true,
		viewport: { width: 375, height: 812 },
		reducedMotion: "reduce",
	});
	await page.addInitScript(() => {
		const original = HTMLCanvasElement.prototype.getContext;
		HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
			return kind.startsWith("webgl")
				? null
				: original.call(this, kind, ...args);
		};
	});
	await page.goto("http://127.0.0.1:4274/");
	await expect(page.locator(".notice")).toBeVisible({ timeout: 25000 });
	await page.locator(".index a").nth(1).tap();
	await expect(page.locator("figure svg")).toHaveCSS("pointer-events", "none");
	await page.close();
});
