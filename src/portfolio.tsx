import {
	lazy,
	Suspense,
	useCallback,
	useEffect,
	useState,
	Component,
	type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { ShieldCheck } from "lucide-react";
import "@fontsource-variable/inter";
import volumes from "./volumes.json";
import { chapters, Resume } from "./chapters";
import { HeroName } from "./HeroName";
import "./library.css";

const Projects = lazy(() => import("./Projects"));
const Scene = lazy(() => import("./Scene"));
const Illustration = lazy(() => import("./Illustration"));
class OptionalMedia extends Component<{ children: ReactNode }> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	render() {
		return this.state.failed ? null : this.props.children;
	}
}
function Header() {
	return (
		<header className="mast">
			<a className="brand" href="#shelf">
				Agentic AI &amp; Full-Stack Developer<span>.</span>
			</a>
			<nav aria-label="Main">
				<a href="#work">Work</a>
				<a href="#experience">Experience</a>
				<a href="#engineer">About</a>
				<Resume short />
				<a href="#contact">Contact</a>
				{import.meta.env.PROJECTS_WORKER_ORIGIN && (
					<a
						className="admin-link"
						href={`${import.meta.env.PROJECTS_WORKER_ORIGIN}/admin`}
						aria-label="Admin login"
						title="Admin login"
						referrerPolicy="no-referrer"
					>
						<ShieldCheck size={18} aria-hidden="true" />
						<span>Admin</span>
					</a>
				)}
			</nav>
		</header>
	);
}
function Index() {
	return (
		<section className="wrap index" aria-label="Volume index">
			<div className="rule">
				Contents <span>01 — 07</span>
			</div>
			{volumes.map((v, i) => (
				<a key={v.id} href={`#${v.id}`}>
					<span className="number">0{i + 1}</span>
					<h2>{v.title}</h2>
					<span>{v.note}</span>
					<b aria-hidden="true">↗</b>
				</a>
			))}
		</section>
	);
}
function Home({ enter }: { enter: boolean }) {
	const [moving, setMoving] = useState(
		() => enter && !matchMedia("(prefers-reduced-motion: reduce)").matches,
	);
	const settle = useCallback(() => setMoving(false), []);
	const reservedShelf = <div className="shader-frame" />;
	return (
		<>
			<div className="hero">
				<div>
					<div className="eyebrow">
						Open to Engineering &amp; Business Development Opportunities
					</div>
					{moving ? <HeroName onSettled={settle} /> : <h1>Suruchi</h1>}
				</div>
				<div className="actions">
					<a className="button" href="#work">
						Explore My Work ↓
					</a>
					<Resume />
					<a href="#contact">Get in Touch</a>
				</div>
			</div>
			<OptionalMedia>
				<Suspense fallback={reservedShelf}>
					<Scene />
				</Suspense>
			</OptionalMedia>
			<Index />
		</>
	);
}
function Chapter({ index }: { index: number }) {
	const volume = volumes[index];
	const next = volumes[(index + 1) % volumes.length];
	return (
		<article className="wrap chapter">
			<div className="rule">
				Volume 0{index + 1} / 07 <span>{volume.discipline}</span>
			</div>
			<div className="reading">
				<div>
					<h1>{volume.title}</h1>
					<p className="subtitle">{volume.note}</p>
					{import.meta.env.PROJECTS_WORKER_ORIGIN &&
					index >= 1 &&
					index <= 4 ? (
						<Suspense fallback={<p>{volume.deck}</p>}>
							<Projects index={index} />
						</Suspense>
					) : (
						<>
							<p>{volume.deck}</p>
							{chapters[index]}
						</>
					)}
				</div>
				<aside>
					<OptionalMedia>
						<Suspense fallback={<div className="plate" />}>
							<Illustration index={index} />
						</Suspense>
					</OptionalMedia>
					<a href="#shelf">← Back to bookshelf</a>
				</aside>
			</div>
			<footer>
				<a href="#shelf">← Bookshelf</a>
				<a href={`#${next.id}`}>{next.title} →</a>
			</footer>
		</article>
	);
}
function App() {
	const [hash, change] = useState(location.hash);
	const index = volumes.findIndex((v) => `#${v.id}` === hash);
	const home = index < 0 && hash !== "#work";
	const [enter, setEnter] = useState(home);
	useEffect(() => {
		function navigate() {
			if (location.hash && location.hash !== "#shelf") setEnter(false);
			change(location.hash);
		}
		function key(event: KeyboardEvent) {
			if (event.key === "Escape" && location.hash !== "#shelf")
				location.hash = "shelf";
		}
		window.addEventListener("hashchange", navigate);
		window.addEventListener("keydown", key);
		return () => {
			window.removeEventListener("hashchange", navigate);
			window.removeEventListener("keydown", key);
		};
	}, []);
	useEffect(() => {
		document.title =
			(home ? "" : `${volumes[index]?.title ?? "Work"} — `) +
			"Suruchi | Agentic AI & Full-Stack Developer";
		window.scrollTo(0, 0);
		document.querySelector("main")?.focus({ preventScroll: true });
	}, [home, index]);
	return (
		<>
			<Header />
			<main tabIndex={-1}>
				{!home && (
					<a className="back" href="#shelf">
						← The Engineering Library
					</a>
				)}
				{home ? (
					<Home enter={enter} />
				) : index >= 0 ? (
					<Chapter key={index} index={index} />
				) : (
					<>
						<div className="wrap work">
							<h1>Project index</h1>
							<p>
								Featured project · <a href="#atlasai">AtlasAI</a>
							</p>
						</div>
						<Index />
					</>
				)}
			</main>
		</>
	);
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
