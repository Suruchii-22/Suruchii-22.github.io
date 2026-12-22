import { defineConfig } from "@playwright/test";
export default defineConfig({
	workers: 1,
	timeout: 240000,
	expect: { timeout: 15000 },
	use: {
		launchOptions: { args: ["--enable-unsafe-swiftshader"] },
		channel: process.env.CI ? "chromium" : "msedge",
		baseURL: "http://127.0.0.1:4274",
		reducedMotion: "no-preference",
		colorScheme: "light",
	},
	webServer: {
		timeout: 150000,
		command:
			"npm run build && node node_modules/vite/bin/vite.js preview --port 4274 --host 127.0.0.1 --strictPort",
		url: "http://127.0.0.1:4274",
	},
});
