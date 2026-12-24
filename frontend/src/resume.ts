import type { MouseEvent } from "react";

let last = -Infinity;
export function notifyDownload(event: MouseEvent<HTMLAnchorElement>) {
	const origin = import.meta.env.RESUME_WORKER_ORIGIN;
	if (
		!origin ||
		!event.isTrusted ||
		event.defaultPrevented ||
		event.button !== 0 ||
		event.metaKey ||
		event.ctrlKey ||
		event.altKey ||
		event.shiftKey ||
		!event.currentTarget.hasAttribute("download") ||
		performance.now() - last < 30000
	)
		return;
	last = performance.now();
	try {
		void fetch(`${origin}/resume`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ nonce: crypto.randomUUID() }),
			keepalive: true,
			credentials: "omit",
			redirect: "error",
			referrerPolicy: "no-referrer",
			signal: AbortSignal.timeout(8000),
		}).catch(() => {});
	} catch {
		// Native download is independent of browser support or notification failure.
	}
}
