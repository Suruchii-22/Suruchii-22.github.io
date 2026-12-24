import { Fragment, lazy, Suspense, useEffect, useState } from "react";
import { AtlasFlow, Foundations } from "./chapters";
import volumes from "./volumes.json";
const Illustration = lazy(() => import("./Illustration"));
const drawings = [
	"Laptop",
	"Relay",
	"Terrain",
	"Exploded",
	"Terminal",
	"Branches",
	"Hub",
];
const sections = {
	features: "Key features",
	contributions: "Engineering contributions",
	architecture: "Technical architecture",
	challenges: "Challenges and solutions",
	outcomes: "Project outcomes",
};
type Project = Record<
	| "id"
	| "name"
	| "summary"
	| "description"
	| "stack"
	| "languages"
	| "start"
	| "end"
	| "period"
	| "github"
	| "demo"
	| "image"
	| "drawing"
	| keyof typeof sections,
	string
> & { featured: boolean };
function Entry({
	project: p,
	primary,
}: {
	project: Project;
	primary: boolean;
}) {
	const meta = [
		p.period || [p.start, p.end].filter(Boolean).join(" – "),
		p.stack,
		p.languages,
	]
		.filter(Boolean)
		.join(" · ");
	const repo = p.github && (
		<a className="repo" href={p.github}>
			View {p.github.split("/").filter(Boolean).pop()} on GitHub ↗
		</a>
	);
	const drawing = drawings.indexOf(p.drawing);
	return (
		<>
			{p.featured && <small>Featured project</small>}
			{!primary && p.summary && <p>{p.summary}</p>}
			{meta && <small>{meta}</small>}
			{p.id === "Atlas-AI" && repo}
			{p.image && (
				<img
					src={p.image}
					alt={p.name}
					width="100%"
					loading="lazy"
					onError={(e) => {
						e.currentTarget.hidden = true;
					}}
				/>
			)}
			{p.description
				.split(/\n\n+/)
				.filter(Boolean)
				.map((line, i) => {
					const pieces = line.split("interrupt()");
					return (
						<Fragment key={line}>
							{line.startsWith("## ") ? (
								<h2>{line.slice(3)}</h2>
							) : (
								<p>
									{pieces.map((part, n) => (
										<Fragment key={part}>
											{n > 0 && <code>interrupt()</code>}
											{part}
										</Fragment>
									))}
								</p>
							)}
							{p.id === "Atlas-AI" && i === 1 && <AtlasFlow />}
						</Fragment>
					);
				})}
			{(Object.keys(sections) as (keyof typeof sections)[]).map(
				(key) =>
					p[key] && (
						<Fragment key={key}>
							<h2>{sections[key]}</h2>
							<p>{p[key]}</p>
						</Fragment>
					),
			)}
			{p.id !== "Atlas-AI" && repo}
			{p.demo && (
				<a className="repo" href={p.demo}>
					Live demonstration ↗
				</a>
			)}
			{drawing >= 0 && (
				<Suspense fallback={null}>
					<Illustration index={drawing} />
				</Suspense>
			)}
		</>
	);
}
export default function Projects({ index }: { index: number }) {
	const volume = volumes[index];
	const [rows, setRows] = useState<Project[]>();
	useEffect(() => {
		let current: AbortController | undefined;
		async function refresh() {
			if (document.hidden) return;
			current?.abort();
			const controller = new AbortController();
			current = controller;
			try {
				const response = await fetch(
					import.meta.env.PROJECTS_WORKER_ORIGIN +
						"/api/projects?volume=" +
						volume.id,
					{
						credentials: "omit",
						redirect: "error",
						referrerPolicy: "no-referrer",
						signal: AbortSignal.any([
							controller.signal,
							AbortSignal.timeout(4000),
						]),
					},
				);
				if (!response.ok) return;
				const projects = await response.json();
				if (Array.isArray(projects) && !controller.signal.aborted)
					setRows(projects);
			} catch {
				/* Keep the static volume introduction available offline. */
			}
		}
		void refresh();
		document.addEventListener("visibilitychange", refresh);
		return () => {
			current?.abort();
			document.removeEventListener("visibilitychange", refresh);
		};
	}, [volume]);
	const lead = rows?.find(
		(p) =>
			(index === 1 && p.id === "Atlas-AI") ||
			(index === 2 && p.id === "Weather-AI-Agent"),
	);
	return (
		<>
			{(!lead || lead.summary) && <p>{lead ? lead.summary : volume.deck}</p>}
			{rows?.map((p, i) => {
				const primary = p === lead;
				const content = <Entry project={p} primary={primary} />;
				if (index === 3)
					return (
						<details key={p.id} open={i === 0}>
							<summary>
								{String(i + 1).padStart(2, "0")}　{p.name}
							</summary>
							{content}
						</details>
					);
				return (
					<Fragment key={p.id}>
						{(!primary || p.name !== volume.title) && <h2>{p.name}</h2>}
						{content}
					</Fragment>
				);
			})}
			{index === 4 && <Foundations />}
		</>
	);
}
