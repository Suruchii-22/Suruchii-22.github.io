import { defineConfig } from "vite";
import { portfolioHeaders } from "./scripts/headers.mjs";
export default defineConfig({
	plugins: [portfolioHeaders()],
	server: {
		fs: {
			// Retain Vite's defaults and keep internal review material off the dev server.
			deny: [
				".env",
				".env.*",
				"*.{crt,pem,key,p12,pfx,cer,der}",
				".npmrc",
				".yarnrc.yml",
				"**/.git/**",
				"**/*.md",
				"**/reports/**",
				"**/.agents/**",
				"**/test-results/**",
				"**/.{netlify,vercel}/**",
			],
		},
	},
	preview: { cors: false },
	resolve: {
		alias: [
			{
				find: /^@designcodeio\/threeui$/,
				replacement:
					"@designcodeio/threeui/components/CompleteShelfLandingPage",
			},
		],
	},
	build: { rollupOptions: { input: ["index.html", "studies/index.html"] } },
	optimizeDeps: {
		include: ["@designcodeio/threeui", "@lucasmarkes/hairline/react"],
	},
});
