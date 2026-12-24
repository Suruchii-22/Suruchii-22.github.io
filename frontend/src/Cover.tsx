import { lazy, Suspense, useEffect, useRef, useState } from "react";
import small from "./portrait-560.webp";
import portrait from "./portrait-1117.webp";
import "./cover.css";

const Paper = lazy(() =>
	import("../generated/ThreeDPaper").then((m) => ({ default: m.ThreeDPaper })),
);

function Portrait() {
	const [hello, show] = useState(false);
	const photo = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (!hello) return;
		const dismiss = () => show(false);
		const outside = (event: PointerEvent) => {
			if (!photo.current?.contains(event.target as Node)) dismiss();
		};
		const timer = setTimeout(dismiss, 3200);
		document.addEventListener("pointerdown", outside);
		window.addEventListener("blur", dismiss);
		return () => {
			clearTimeout(timer);
			document.removeEventListener("pointerdown", outside);
			window.removeEventListener("blur", dismiss);
		};
	}, [hello]);
	return (
		<button
			type="button"
			className="portrait"
			ref={photo}
			aria-label="Say hello to Suruchi"
			onPointerEnter={(e) => {
				if (e.pointerType === "mouse") show(true);
			}}
			onPointerMove={(e) => {
				if (e.pointerType !== "mouse") return;
				const r = e.currentTarget.getBoundingClientRect();
				e.currentTarget.style.setProperty(
					"--dx",
					`${((e.clientX - r.left) / r.width - 0.5) * 14}px`,
				);
				e.currentTarget.style.setProperty(
					"--dy",
					`${((e.clientY - r.top) / r.height - 0.5) * 10}px`,
				);
			}}
			onPointerLeave={(e) => {
				if (e.pointerType === "mouse") {
					show(false);
					e.currentTarget.removeAttribute("style");
				}
			}}
			onBlur={() => show(false)}
			onKeyDown={(e) => {
				if (e.key === "Escape") show(false);
			}}
			onClick={() => show(true)}
		>
			<img
				src={portrait}
				srcSet={`${small} 560w, ${portrait} 1117w`}
				sizes="(max-width: 680px) 84vw, min(49vw, 70svh)"
				width="1117"
				height="1252"
				alt="Suruchi"
				fetchPriority="high"
			/>
			<span role="status">
				{hello && <span className="greeting">Hello! 👋</span>}
			</span>
		</button>
	);
}
export function Cover({ enter }: { enter: boolean }) {
	return (
		<section className="cover" aria-label="Introduction" data-enter={enter}>
			<div className="composition">
				<Portrait />
				<div className="print">
					<div className="paper-copy">
						<h1>Suruchi</h1>
						<strong>Agentic AI &amp; Full-Stack Developer</strong>
						<p>
							Open to Software Engineering, AI/ML and Business Development
							opportunities.
						</p>
					</div>
					<Suspense fallback={null}>
						<Paper variant="site-of-the-year" settled={!enter} />
					</Suspense>
				</div>
			</div>
			<a className="discover" href="#shelf">
				Explore the library <span aria-hidden="true">↓</span>
			</a>
		</section>
	);
}
