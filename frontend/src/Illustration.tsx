import {
	Laptop,
	Relay,
	Terrain,
	Exploded,
	Terminal,
	Branches,
	Hub,
} from "@lucasmarkes/hairline/react";
import volumes from "./volumes.json";
const studies = [
	[Laptop, "A laptop opening on its hinge"],
	[Relay, "Paths from a travel agent to connected services"],
	[Terrain, "A field of changing atmospheric readings"],
	[Exploded, "The layers of an application window"],
	[Terminal, "A command-line history"],
	[Branches, "A branching development history"],
	[Hub, "Connections around a central hub"],
] as const;
export default function Illustration({ index }: { index: number }) {
	const [Drawing, label] = studies[index];
	return (
		<figure>
			<Drawing label={label} intensity={0.55} theme="auto" play={false} />
			<figcaption>{volumes[index].caption}</figcaption>
		</figure>
	);
}
