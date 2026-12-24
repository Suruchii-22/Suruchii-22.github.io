export const categories = [
	"Agentic AI",
	"Artificial Intelligence",
	"Machine Learning",
	"Generative AI",
	"Full-Stack Development",
	"Backend Development",
	"Frontend Development",
	"Data Science",
	"Computer Science",
	"Other",
];
export const volumes = {
	atlasai: "AtlasAI",
	weather: "Weather AI Agent",
	"full-stack": "Full-Stack Engineering",
	"computer-science": "Computer Science",
};
export const drawings = [
	"",
	"Laptop",
	"Relay",
	"Terrain",
	"Exploded",
	"Terminal",
	"Branches",
	"Hub",
];
export const fields = {
	name: "Project name",
	summary: "Short description",
	description: "Detailed description",
	category: "Project category",
	volume: "Bookshelf volume",
	stack: "Technology stack",
	languages: "Programming languages",
	start: "Start date",
	end: "Completion date",
	period: "Display dates (optional override)",
	features: "Key features",
	contributions: "Engineering contributions",
	architecture: "Technical architecture",
	challenges: "Challenges and solutions",
	outcomes: "Project outcomes",
	github: "GitHub repository URL",
	demo: "Live demonstration URL",
	image: "Portfolio image URL",
	drawing: "Hairline illustration",
	featured: "Featured",
	position: "Display order",
	status: "Publication status",
};
export const choices = {
	category: categories,
	volume: Object.keys(volumes),
	drawing: drawings,
	status: ["draft", "published", "archived"],
};
export const long = [
	"description",
	"features",
	"contributions",
	"architecture",
	"challenges",
	"outcomes",
];
export function validate(data) {
	const invalid = (key) => {
		throw new RangeError(fields[key] || "Project");
	};
	if (
		!data ||
		typeof data !== "object" ||
		Object.keys(data).some((k) => !Object.hasOwn(fields, k))
	)
		invalid();
	const out = {};
	for (const key of Object.keys(fields)) {
		const value =
			data[key] ?? (key === "featured" ? false : key === "position" ? 0 : "");
		if (key === "featured") {
			if (typeof value !== "boolean") invalid(key);
		} else if (key === "position") {
			if (!Number.isInteger(value) || value < 0 || value > 9999) invalid(key);
		} else {
			if (
				typeof value !== "string" ||
				value.length >
					(long.includes(key) ? 3000 : key === "name" ? 120 : 500) ||
				/[<>\p{Cc}]/u.test(value.replaceAll("\n", "")) ||
				value !== value.trim()
			)
				invalid(key);
			if (choices[key] && !choices[key].includes(value)) invalid(key);
			if (key === "name" && !value) invalid(key);
			if (
				value &&
				["start", "end"].includes(key) &&
				(!/^\d{4}-\d\d-\d\d$/.test(value) ||
					!Number.isFinite(Date.parse(value)) ||
					new Date(value).toISOString().slice(0, 10) !== value)
			)
				invalid(key);
			if (
				value &&
				key === "github" &&
				!/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/.test(value)
			)
				invalid(key);
			if (value && key === "demo") {
				if (!URL.canParse(value) || !/^https:\/\/[^\s\\]+$/.test(value))
					invalid(key);
				const url = new URL(value);
				if (
					url.username ||
					url.password ||
					url.port ||
					!url.hostname.includes(".")
				)
					invalid(key);
			}
			if (
				value &&
				key === "image" &&
				!/^https:\/\/suruchii-22\.github\.io\/images\/[\w-]+\.(png|jpe?g|webp|avif)$/.test(
					value,
				)
			)
				invalid(key);
		}
		out[key] = value;
	}
	if (out.end && out.start && out.end < out.start) invalid("end");
	if (new TextEncoder().encode(JSON.stringify(out)).length > 14000) invalid();
	return out;
}
