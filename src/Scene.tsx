import { CompleteShelfLandingPage } from "@designcodeio/threeui";
import "@designcodeio/threeui/style.css";
import { useLayoutEffect, useRef, useState } from "react";
import volumes from "./volumes.json";

export default function Scene() {
	const host = useRef<HTMLDivElement>(null);
	const [failed, setFailed] = useState(false);
	useLayoutEffect(() => {
		if (failed) return;
		const iframe = host.current?.querySelector("iframe");
		if (!iframe) return;
		iframe.title = "The Engineering Library — interactive bookshelf";
		const timer = setTimeout(() => setFailed(true), 90000);
		function message(event: MessageEvent) {
			if (
				event.origin !== location.origin ||
				event.source !== iframe?.contentWindow
			)
				return;
			const data: unknown = event.data;
			if (!data || typeof data !== "object" || Array.isArray(data)) return;
			const keys = Object.keys(data);
			if (keys.length !== 1) return;
			if (
				keys[0] === "shelf" &&
				"shelf" in data &&
				(data.shelf === "ready" || data.shelf === "failed")
			) {
				clearTimeout(timer);
				setFailed(data.shelf === "failed");
			}
			if (keys[0] === "chapter" && "chapter" in data) {
				const volume = volumes.find((v) => v.id === data.chapter);
				if (volume) location.hash = volume.id;
			}
		}
		window.addEventListener("message", message);
		return () => {
			clearTimeout(timer);
			window.removeEventListener("message", message);
		};
	}, [failed]);
	if (failed)
		return (
			<p className="notice">
				The interactive shelf is unavailable. Read all seven volumes in the
				index below.
			</p>
		);
	return (
		<div ref={host} className="shader-frame">
			<CompleteShelfLandingPage
				headingFont="iowan-old-style"
				bodyFont="inter"
				headingWeight="400"
				bodyWeight="400"
				primaryColor="#c87046"
				headingSize={60}
				bodySize={12}
				headingLetterSpacing={-0.055}
			/>
		</div>
	);
}
