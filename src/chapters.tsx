import { useState } from "react";
import { notifyDownload } from "./resume";
const github = "https://github.com/Suruchii-22";
const email = "suruchii.cse@gmail.com";
export function Resume({ short = false }) {
	return (
		<a
			href="/resume/Suruchi_Resume.pdf?v=bc13d4aea065"
			download="Suruchi_Resume.pdf"
			onClick={notifyDownload}
			title={
				import.meta.env.RESUME_WORKER_ORIGIN
					? "Download requests notify Suruchi by email. No visitor details are emailed."
					: undefined
			}
		>
			{short ? "Resume" : "Download Resume"} ↓
		</a>
	);
}
function Repo({ name }: { name: string }) {
	return (
		<a className="repo" href={`${github}/${name}`}>
			View {name} on GitHub ↗
		</a>
	);
}
function Contact() {
	const [status, show] = useState("");
	async function copy() {
		try {
			await navigator.clipboard.writeText(email);
			show("Email copied.");
		} catch {
			show("Select and copy the address above.");
		}
	}
	return (
		<>
			<div className="links">
				<a href={`mailto:${email}`}>Send Email · {email}</a>
				<button type="button" onClick={copy}>
					Copy Email Address
				</button>
				<a href={github}>View GitHub ↗</a>
				<a href="https://www.linkedin.com/in/suruchi-cse27/">
					Connect on LinkedIn ↗
				</a>
				<Resume />
			</div>
			<p role="status">{status}</p>
		</>
	);
}
const skills = [
	["Languages", "Python, C++, C, Java, JavaScript, HTML, CSS"],
	[
		"Agentic AI",
		"LangGraph, LangChain, Pydantic, ChromaDB, RAG, ReAct, Streamlit, human-in-the-loop workflows",
	],
	["Full stack", "Django, React, Node.js, Express, Bootstrap"],
	["Databases", "MongoDB, SQLite"],
	[
		"Libraries and tools",
		"NumPy, Pandas, Git, GitHub, Postman, Bash, Vim, Colab, Vivado, Canva",
	],
	["Additional knowledge", "OOP, MIPS, Verilog HDL, LaTeX"],
];
export const chapters = [
	<>
		<h2>Background</h2>
		<p>
			I’m a final-year Computer Science & Engineering student at the University
			of Lucknow, graduating in 2027 and have a CGPA of 8.9/10.
		</p>
		<p>
			I study data structures and algorithms in C++ and build AI agents in
			Python. In AtlasAI, I designed an approval step so travellers can review a
			decision before the agent acts.
		</p>
		<p>
			Coordinating university events taught me to listen to different
			priorities, explain plans clearly and work with a team. I want to bring
			those skills to conversations about what customers need from software.
		</p>
		<h2>Career interests</h2>
		<p>
			I am actively seeking internships and full-time roles in Software
			Engineering, Artificial Intelligence and Full-Stack Development, as well
			as Business Development positions. I want to combine technical expertise,
			analytical thinking, communication and business understanding to meet
			customer needs and explain technical solutions.
		</p>
		<Resume />
	</>,
	<>
		<small>
			August – October 2026 · Python, LangGraph, ReAct, Pydantic v2, ChromaDB,
			Streamlit
		</small>
		<Repo name="Atlas-AI" />
		<h2>System architecture</h2>
		<p>
			A traveller might change dates after asking about flights. The 14-node
			LangGraph workflow carries those changes into later hotel and train
			searches.
		</p>
		<AtlasFlow />
		<h2>Two kinds of memory</h2>
		<p>
			MemorySaver checkpoints the current graph state so a conversation can
			resume. ChromaDB holds more than 500 episodic embeddings for retrieving
			relevant past interactions. Keeping these separate lets the agent consult
			history without treating an old trip as the current request.
		</p>
		<h2>Tools and consent</h2>
		<p>
			A structured plan fixes the travel requirements. A ReAct loop chooses
			tools dynamically as results arrive. LangGraph’s <code>interrupt()</code>{" "}
			pauses the workflow for human approval before an irreversible step.
			Reflection and Critic checks review the work, and the observability layer
			tracks 12 metrics.
		</p>
	</>,
	<>
		<small>
			May – July 2026 · Python, LangGraph, Pydantic, SQLite, Streamlit, Groq,
			Folium
		</small>
		<h2>Start with the location</h2>
		<p>
			The eight-node workflow resolves the location before choosing tools for
			current conditions, seven-day forecasts and air quality. The project
			covers 50,000+ locations and presents results on a Folium map.
		</p>
		<h2>Separate severity from explanation</h2>
		<p>
			Pydantic validates the tool outputs. Five deterministic rules assess heat,
			wind, storms, rain and AQI. The Groq model explains the assigned severity
			in plain language and cannot override it. Alert quality still depends on
			the input data and thresholds.
		</p>
		<h2>Reliability</h2>
		<p>
			Three levels of retry and backoff, explicit timeouts and a thread-safe TTL
			cache manage repeated requests. SQLite stores conversation memory. I wrote
			50+ unit tests.
		</p>
		<p>
			The repository has since expanded toward a voice-based multi-agent
			platform.
		</p>
		<Repo name="Weather-AI-Agent" />
	</>,
	<>
		<details open>
			<summary>01&#x3000;Roomble</summary>
			<small>
				January – April 2026 · React, JavaScript, Node.js, Express, MongoDB,
				Socket.io, JWT
			</small>
			<p>
				Tenants can filter properties and message landlords directly. I worked
				on 15+ REST APIs covering listings, profiles and reviews. JWT
				authentication, OTP verification and role-based access separate tenant
				and landlord permissions.
			</p>
			<p>
				Socket.io delivers messages and notifications. I validated the APIs with
				20+ Postman test cases.
			</p>
			<Repo name="Roomble" />
		</details>
		<details>
			<summary>02&#x3000;YatraYug</summary>
			<small>Python · Django 5.2 · SQLite · Bootstrap 5</small>
			<p>
				I connected package browsing and registration to booking enquiries and
				reservation tracking. Four ORM models and seventeen URL routes support
				the workflow. Session authentication and CSRF protection guard the
				forms. Administrators can upload package images and review travel dates,
				destinations and party sizes.
			</p>
			<Repo name="Travel-Agency" />
		</details>
		<details>
			<summary>03&#x3000;Foodie</summary>
			<small>HTML5 · CSS3 · JavaScript · Bootstrap 5</small>
			<p>
				I built 15+ responsive pages at three breakpoints. Visitors can browse
				menus, place orders and reserve tables. The front end also covers
				authentication screens, contact forms and administration.
			</p>
			<Repo name="Foodie" />
		</details>
	</>,
	<>
		<h2>Library Management System</h2>
		<small>January – April 2025 · C++ · File-based storage</small>
		<p>
			I implemented borrowing, listing, editing and fine calculation for 500+
			user and book records.
		</p>
		<p>
			Six class hierarchies use inheritance and polymorphism to represent shared
			and role-specific behaviour. Abstraction and encapsulation separate record
			storage from commands, with exception handling for failed operations.
		</p>
		<Repo name="Library-Management-System" />
		<Foundations />
	</>,
	<>
		<small>June 2025 – August 2026 · Lucknow, India</small>
		<h2>DigiCoders Technologies Private Limited</h2>
		<p>
			<strong>
				Student Trainee — Python and Full-Stack Development · Apprenticeship
			</strong>
		</p>
		<p>
			Under senior guidance, I built responsive React interfaces and connected
			Django forms to databases. On YatraYug, I worked on both sides of the
			booking process, from validating a traveller’s enquiry to displaying it
			for staff review.
		</p>
		<h2>Technical expertise</h2>
		<dl>
			{skills.map(([group, list]) => (
				<div key={group}>
					<dt>{group}</dt>
					<dd>{list}</dd>
				</div>
			))}
		</dl>
		<small>November 2024 – March 2025</small>
		<h2>Student Coordinator</h2>
		<p>
			At Rangmanch, FOET, University of Lucknow, I coordinated cultural events
			and performances with faculty and student teams. I helped plan how to
			engage the audience and keep events running smoothly.
		</p>
		<details>
			<summary>Community and creative work</summary>
			<p>
				At Econovista 2022 I helped manage registration and crowd flow for 200+
				attendees across five or more events. Two years in Scout/NCC included
				community drives and first-aid workshops. At Probe 2022, I placed second
				in modelling among more than 50 participants. Designing a costume and
				performing on stage helped me develop my presentation skills.
			</p>
		</details>
	</>,
	<>
		<h2>Roles I’m seeking</h2>
		<p>
			Software Development Engineering (SDE), AI/ML Engineering, Agentic AI
			Development, Full-Stack Development and Business Development Executive
			(BDE) roles.
		</p>
		<Contact />
		<h2>Education</h2>
		<dl>
			<div>
				<dt>2024–2027 · University of Lucknow</dt>
				<dd>BCA in Computer Science and Engineering · CGPA 8.9/10</dd>
			</div>
			<div>
				<dt>2023 · Class XII, CBSE</dt>
				<dd>Jusco School South Park, Jamshedpur · 86%</dd>
			</div>
			<div>
				<dt>2021 · Class X, CBSE</dt>
				<dd>Jusco School South Park, Jamshedpur · 93.4%</dd>
			</div>
		</dl>
	</>,
];

export function AtlasFlow() {
	return (
		<ol className="flow" aria-label="AtlasAI conceptual data flow">
			<li>
				Streamlit conversation{" "}
				<span>Travel request and follow-up messages</span>
			</li>
			<li>
				Interpretation{" "}
				<span>Intent classification and multi-turn travel details</span>
			</li>
			<li>
				Structured planning <span>Single-pass plan with Pydantic v2 data</span>
			</li>
			<li>
				ReAct tool selection <span>Flights · Hotels · Trains</span>
			</li>
			<li>
				Approval boundary <span>Pause before irreversible actions</span>
			</li>
		</ol>
	);
}
export function Foundations() {
	return (
		<>
			<h2>Academic foundations</h2>
			<p>
				Data structures and algorithms, algorithm design and analysis, operating
				systems, database management systems, computer networks, object-oriented
				programming and theory of computation.
			</p>
			<p>
				Probability and linear algebra underpin my work in machine learning and
				artificial intelligence.
			</p>
		</>
	);
}
