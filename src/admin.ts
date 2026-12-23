import "./admin.css";

const origin = import.meta.env.PROJECTS_WORKER_ORIGIN;
const params = new URLSearchParams(location.search);
history.replaceState(null, "", "/admin/");
const main = document.querySelector("main");
if (main && window.top === window.self && origin) {
	const frame = document.createElement("iframe");
	frame.title = "Portfolio project studio";
	frame.name = "studio";
	main.replaceChildren(frame);
	if (params.has("state") || params.has("error") || params.has("code")) {
		// Return only the one-time authorization response to the isolated Worker.
		const form = document.createElement("form");
		form.method = "post";
		form.action = `${origin}/callback`;
		form.target = frame.name;
		for (const name of ["code", "state"]) {
			const input = document.createElement("input");
			input.type = "hidden";
			input.name = name;
			input.value = params.get(name) || "";
			form.append(input);
		}
		main.append(form);
		form.submit();
		form.remove();
	} else {
		frame.src = `${origin}/admin`;
	}
} else if (main) {
	main.textContent = "Project studio is unavailable.";
}
