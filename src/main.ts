import { terrain, exploded, keyboard } from "@lucasmarkes/hairline";

function required<T extends Element>(element: T | null): T {
	if (!element) throw new Error("Missing Form Lab element");
	return element;
}

const theme = required(document.querySelector<HTMLButtonElement>("#theme"));
const systemDark = matchMedia("(prefers-color-scheme: dark)");
function setDark(dark: boolean) {
	document.documentElement.dataset.theme = dark ? "dark" : "light";
	theme.setAttribute("aria-pressed", String(dark));
}
setDark(systemDark.matches);
systemDark.onchange = () => setDark(systemDark.matches);
theme.onclick = () =>
	setDark(document.documentElement.dataset.theme !== "dark");

function mountStudies(section: HTMLElement) {
	const slider = required(
		section.querySelector<HTMLInputElement>("#intensity"),
	);
	const output = required(section.querySelector("output"));
	const play = required(section.querySelector<HTMLButtonElement>("#play"));
	const reset = required(section.querySelector<HTMLButtonElement>("#reset"));
	const hint = required(section.querySelector("#hint"));
	const instruction = hint.textContent;
	const motion = matchMedia("(prefers-reduced-motion: reduce)");
	const hosts = section.querySelectorAll<HTMLElement>(".figure");
	const figures = [terrain, exploded, keyboard].map((mount, i) =>
		mount(hosts[i], { intensity: slider.valueAsNumber / 100 }),
	);

	function updateIntensity() {
		output.value = `${slider.value}%`;
		for (const figure of figures)
			figure.update({ intensity: slider.valueAsNumber / 100 });
	}
	let playing = false;
	function setPlaying(next: boolean) {
		playing = next && !motion.matches;
		play.textContent = playing ? "Pause all" : "Play all";
		play.dataset.playing = String(playing);
		for (const figure of figures) figure.update({ play: playing });
	}
	function applyMotionPreference() {
		setPlaying(false);
		play.hidden = motion.matches;
		hint.textContent = motion.matches
			? "Static illustrations · Reduced motion is on."
			: instruction;

		slider.disabled = reset.disabled = motion.matches;
	}
	applyMotionPreference();
	motion.addEventListener("change", applyMotionPreference);
	play.onclick = () => setPlaying(!playing);
	slider.oninput = updateIntensity;
	reset.onclick = () => {
		slider.value = slider.defaultValue;
		updateIntensity();
		setPlaying(false);
	};
	return () => {
		motion.removeEventListener("change", applyMotionPreference);
		for (const figure of figures) figure.destroy();
		play.onclick = slider.oninput = reset.onclick = null;
	};
}

const cleanup = mountStudies(required(document.querySelector("section")));
window.addEventListener("pagehide", (event) => {
	if (!event.persisted) cleanup();
});
