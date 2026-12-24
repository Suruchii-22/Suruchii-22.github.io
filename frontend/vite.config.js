import { defineConfig } from "vite";
import {
	portfolioHeaders,
	workerOrigin,
	projectsOrigin,
} from "./scripts/headers.mjs";
export default defineConfig({
	plugins: [portfolioHeaders()],
	define: {
		"import.meta.env.PROJECTS_WORKER_ORIGIN": JSON.stringify(projectsOrigin),
		"import.meta.env.RESUME_WORKER_ORIGIN": JSON.stringify(workerOrigin),
	},
	server: {
		fs: {
			// Retain Vite's defaults and keep internal review material off the dev server.
			deny: [
				".env",
				".env.*",
				"**/.env",
				"**/.env.*",
				"**/.dev.vars*",
				"**/.wrangler/**",
				"*.{crt,pem,key,p12,pfx,cer,der}",
				".npmrc",
				".yarnrc.yml",
				"**/.git/**",
				"**/backend/**",
				"**/admin/dashboard/**",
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
	build: {
		rollupOptions: {
			input: [
				"index.html",
				"studies/index.html",
				...(projectsOrigin ? ["admin/index.html"] : []),
			],
		},
	},
	optimizeDeps: {
		include: ["@designcodeio/threeui", "@lucasmarkes/hairline/react"],
	},
});
