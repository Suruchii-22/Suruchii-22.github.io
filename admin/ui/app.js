const $ = (s) => document.querySelector(s);
const view = $("#view"),
	status = $("#status"),
	dialog = $("dialog"),
	article = $("article");
let model,
	dirty = false,
	busy = false,
	tab = "Dashboard";
function el(tag, text, cls) {
	const node = document.createElement(tag);
	if (text !== undefined) node.textContent = text;
	if (cls) node.className = cls;
	return node;
}
function button(text, action, cls) {
	const node = el("button", text, cls);
	node.type = "button";
	node.onclick = () => run(action);
	return node;
}
async function run(action) {
	if (busy) return;
	busy = true;
	try {
		await action();
	} catch (err) {
		status.textContent = err.message;
		status.scrollIntoView({ block: "center" });
	} finally {
		busy = false;
	}
}
async function api(path, method = "GET", data) {
	const response = await fetch(`/api/admin/${path}`, {
		method,
		headers:
			method === "GET"
				? {}
				: { "Content-Type": "application/json", "X-CSRF": model.csrf },
		body: JSON.stringify(data),
		signal: AbortSignal.timeout(12000),
	});
	if (response.status === 401) {
		dirty = false;
		location.reload();
		throw Error("Session expired.");
	}
	if (response.status === 204) return;
	const value = await response.json().catch(() => null);
	if (!response.ok || !value)
		throw Error(
			value?.message || "Request failed. Reload to check before retrying.",
		);
	return value;
}
const leave = () => !dirty || confirm("Discard unsaved changes?");
window.onbeforeunload = (e) => {
	if (dirty) {
		e.preventDefault();
		e.returnValue = true;
	}
};
window.onpageshow = (e) => {
	if (e.persisted) location.reload();
};
$("#logout").onclick = () =>
	run(async () => {
		if (!leave()) return;
		await api("logout", "POST", {});
		dirty = false;
		location.replace("/admin");
	});
function reset(title) {
	dirty = false;
	status.textContent = "";
	view.replaceChildren(
		el("small", "Portfolio / Project studio"),
		el("h1", title),
	);
	window.scrollTo(0, 0);
}
function preview(rows) {
	article.replaceChildren();
	for (const data of rows) {
		article.append(el("h2", data.name));
		for (const [key, label] of Object.entries(model.fields)) {
			const value = data[key];
			if (!value || key === "name") continue;
			article.append(
				el("small", label),
				el("p", value === true ? "Yes" : String(value)),
			);
			if (
				key === "image" &&
				/^https:\/\/suruchii-22\.github\.io\/images\/[\w-]+\.(png|jpe?g|webp|avif)$/.test(
					value,
				)
			) {
				const img = el("img");
				img.src = value;
				img.alt = data.name;
				article.append(img);
			}
		}
	}
	dialog.showModal();
	dialog.scrollTop = 0;
}
async function save(row, data) {
	if (
		data.status === "published" &&
		!confirm("Publish these changes to the public portfolio?")
	)
		return;
	if (
		row?.data.status === "published" &&
		data.status !== "published" &&
		!confirm("Remove this project from the public portfolio?")
	)
		return;
	if (row)
		await api(`projects/${row.id}`, "PATCH", { data, version: row.version });
	else await api("projects", "POST", data);
	dirty = false;
	await load("Manage Projects", `Saved as ${data.status}.`);
}
function editor(row) {
	reset(row ? "Edit project" : "Add project");
	const form = el("form", undefined, "grid");
	form.onsubmit = (e) => e.preventDefault();
	form.oninput = () => {
		dirty = true;
	};
	const controls = {};
	for (const [key, label] of Object.entries(model.fields)) {
		const multi = model.long.includes(key),
			options = model.choices[key];
		const group = el("label", label, multi ? "wide" : "");
		const input = el(options ? "select" : multi ? "textarea" : "input");
		controls[key] = input;
		input.name = key;
		if (options)
			for (const value of options)
				input.add(
					new Option(
						model.volumes[value] || value || "Use volume default",
						value,
					),
				);
		else if (!multi)
			input.type =
				{
					start: "date",
					end: "date",
					image: "url",
					demo: "url",
					github: "url",
					featured: "checkbox",
					position: "number",
				}[key] || "text";
		if (key === "featured") input.checked = row?.data.featured || false;
		else if (row) input.value = row.data[key];
		if (key === "position") {
			input.min = 0;
			input.max = 9999;
			input.required = true;
			if (!row) input.value = 0;
		}
		if (key === "name") {
			input.required = true;
			input.maxLength = 120;
		}
		if (key === "image")
			input.placeholder = "https://suruchii-22.github.io/images/example.webp";
		if (key === "description")
			input.placeholder =
				"Separate paragraphs with a blank line. Use ## for a heading.";
		group.append(input);
		form.append(group);
	}
	const values = () =>
		Object.fromEntries(
			Object.entries(controls).map(([k, c]) => [
				k,
				k === "featured"
					? c.checked
					: k === "position"
						? c.valueAsNumber
						: c.value.trim(),
			]),
		);
	const submit = (state) => () => {
		if (form.reportValidity())
			return save(row, { ...values(), status: state || controls.status.value });
	};
	const actions = el("div", undefined, "actions");
	actions.append(
		button("Save as Draft", submit("draft")),
		button("Preview Project", () => {
			if (form.reportValidity()) preview([values()]);
		}),
		button("Publish Project", submit("published"), "primary"),
		button("Save status", submit()),
		button("Cancel", () => {
			if (leave()) render();
		}),
	);
	form.append(actions);
	view.append(form);
}
function backup() {
	const group = el("div", undefined, "actions");
	const link = el("a", "Download private backup", "button");

	link.href = "/api/admin/backup";
	link.download = "portfolio-private.json";
	const file = el("input");
	file.type = "file";
	file.accept = ".json";
	const label = el("label", "Restore from JSON");
	label.append(file);
	const review = button("Review import", async () => {
		const f = file.files[0];
		if (!f || f.size > 640000)
			throw Error("Select a valid backup under 640 KB.");
		const input = JSON.parse(await f.text());
		const { rows, digest } = await api("preview-import", "POST", input);
		preview(rows);
		article.append(
			button(
				"Restore as drafts",
				async () => {
					if (
						!confirm(
							"Create " +
								rows.length +
								" separate drafts? Existing records will stay unchanged.",
						)
					)
						return;
					dialog.close();
					await api("import", "POST", { ...input, confirm: digest });
					await load("Drafts", "Draft copies restored.");
				},
				"primary",
			),
		);
	});
	group.append(link, label, review);
	view.append(
		el("h2", "Private backups"),
		el(
			"p",
			"Sign in within the last 10 minutes to export or restore. Keep downloaded files private.",
		),
		group,
	);
}
function render() {
	reset(tab);
	const home = tab === "Dashboard";
	if (tab === "Add Project") return editor();
	let rows = model.projects;
	view.append(button("Add New Project", () => editor(), "primary"));
	if (home) {
		const metrics = el("div", undefined, "metrics");
		for (const key of ["Total", "Published", "Draft", "Archived"]) {
			const box = el("div", key);
			box.prepend(
				el(
					"b",
					String(
						rows.filter(
							(r) => key === "Total" || r.data.status === key.toLowerCase(),
						).length,
					),
				),
			);
			metrics.append(box);
		}
		view.append(metrics);
		if (rows.length)
			view.append(
				el(
					"p",
					`Last update · ${new Date(rows[0].updated * 1000).toLocaleString()}`,
				),
			);
		view.append(el("h2", "Recently updated"));
		rows = rows.slice(0, 5);
	} else {
		const filter = { Drafts: "draft", "Published Projects": "published" }[tab];
		rows = rows
			.filter((r) => !filter || r.data.status === filter)
			.sort((a, b) => a.data.position - b.data.position);
	}
	if (!rows.length) view.append(el("p", "No projects here yet."));
	for (const row of rows) {
		const d = row.data,
			line = el("div", undefined, "row"),
			title = el("div", d.name);
		title.append(
			el("br"),
			el(
				"small",
				d.status +
					" · " +
					model.volumes[d.volume] +
					" · " +
					d.position +
					(d.featured ? " · Featured" : ""),
			),
		);
		line.append(
			title,
			button("Preview", () => preview([d])),
			button("Edit", () => editor(row)),
		);
		const change = (label, state) =>
			button(label, () => save(row, { ...d, status: state }));
		if (d.status === "archived")
			line.append(
				change("Restore", "draft"),
				button("Delete permanently", async () => {
					if (
						!confirm(
							"Permanently delete " +
								d.name +
								" and its history? Save a private backup first. This cannot be undone.",
						)
					)
						return;
					await api(`projects/${row.id}`, "DELETE", {
						confirm: row.id,
						version: row.version,
					});
					await load(
						"Manage Projects",
						"Archived project permanently deleted.",
					);
				}),
			);
		else
			line.append(
				d.status === "published"
					? change("Unpublish", "draft")
					: change("Publish", "published"),
				change("Archive", "archived"),
			);
		view.append(line);
	}
	if (home) backup();
}
async function load(name, message = "") {
	model = await api("projects");
	tab = name;
	$("nav").replaceChildren(
		...[
			"Dashboard",
			"Manage Projects",
			"Add Project",
			"Drafts",
			"Published Projects",
		].map((n) => {
			const b = button(n, () => {
				if (leave()) return load(n);
			});
			if (n === tab) b.setAttribute("aria-current", "page");
			return b;
		}),
	);
	render();
	status.textContent = message;
}
run(() => load(tab));
