import { useLayoutEffect, useRef } from "react";

const name = "Suruchi";
const origins = [
	[-45, 65, -7],
	[-28, -55, 5],
	[-12, 75, -4],
	[8, -65, 4],
	[22, 60, -5],
	[35, -50, 6],
	[48, 70, -6],
] as const;

export function HeroName({ onSettled }: { onSettled: () => void }) {
	const heading = useRef<HTMLHeadingElement>(null);
	useLayoutEffect(() => {
		const element = heading.current;
		const word = element?.firstElementChild?.firstChild;
		if (!element || !word) return;

		// Measure the intact word so the temporary letters follow the font's kerning.
		const range = document.createRange();
		const left = element.getBoundingClientRect().left;
		const offsets = origins.map((_, i) => {
			range.setStart(word, i);
			range.setEnd(word, i + 1);
			return range.getBoundingClientRect().left - left;
		});
		const letters = element.querySelectorAll<HTMLElement>(".initial-letter");
		letters.forEach((letter, i) => {
			const [x, y, angle] = origins[i];
			letter.style.left = `${offsets[i]}px`;
			letter.style.setProperty("--x", `${x}px`);
			letter.style.setProperty("--y", `${y}px`);
			letter.style.setProperty("--angle", `${angle}deg`);
			letter.style.animationDelay = `${50 + i * 75}ms`;
		});
		let active = true;
		const animations = element.getAnimations({ subtree: true });
		Promise.allSettled(animations.map((animation) => animation.finished)).then(
			() => {
				if (active) onSettled();
			},
		);
		return () => {
			active = false;
		};
	}, [onSettled]);

	return (
		<h1 className="name-entrance" ref={heading}>
			<span>{name}</span>
			{origins.map(([x], i) => (
				<span key={x} aria-hidden="true" className="initial-letter">
					{name[i]}
				</span>
			))}
		</h1>
	);
}
