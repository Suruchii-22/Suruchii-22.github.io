const site = "https://suruchii-22.github.io";
const day = 86400000;
const windowMs = 600000;
const encoder = new TextEncoder();

// One global object, at most 20 reservations. Reserve before delivery so even
// concurrent requests and ambiguous provider timeouts cannot exceed the cap.
export class DownloadQuota {
  constructor(state) {
    this.storage = state.storage;
  }

  async fetch(request) {
    const { client, nonce } = await request.json();
    const accepted = await this.storage.transaction(async tx => {
      const now = Date.now();
      const rows = ((await tx.get("events")) ?? []).filter(row => row.at > now - day);
      const recent = rows.filter(row => row.at > now - windowMs);
      if (rows.length >= 20 || recent.length >= 3 ||
          rows.some(row => row.nonce === nonce) ||
          recent.some(row => row.client === client)) return false;

      await tx.put("events", [...rows, { at: now, nonce, client }]);
      await tx.setAlarm(Math.min(rows[0]?.at ?? now, now) + day);
      return true;
    });
    return new Response(null, { status: accepted ? 204 : 429 });
  }

  async alarm() {
    await this.storage.transaction(async tx => {
      const now = Date.now();
      const rows = ((await tx.get("events")) ?? []).filter(row => row.at > now - day);
      if (!rows.length) return tx.delete("events");
      await tx.put("events", rows);
      await tx.setAlarm(rows[0].at + day);
    });
  }
}

async function readNonce(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    reader.cancel().catch(() => {});
  }, 2000);
  try {
    let text = "";
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (expired) return null;
      if (done) break;
      size += value.byteLength;
      if (size > 96) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    // Only the exact JSON shape emitted by the portfolio, including UUID v4.
    return /^\{"nonce":"([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})"\}$/.exec(text + decoder.decode())?.[1];
  } finally {
    clearTimeout(timer);
  }
}

async function clientKey(ip, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(ip));
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

async function deliver(env, send) {
  const now = new Date();
  const timeZone = "Asia/Kolkata";
  const date = now.toLocaleDateString("en-IN", { timeZone, dateStyle: "long" });
  const time = now.toLocaleTimeString("en-IN", { timeZone, timeStyle: "medium" });
  const id = crypto.randomUUID();
  const response = await send("https://api.resend.com/emails", {
    method: "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": id,
    },
    body: JSON.stringify({
      from: env.VERIFIED_SENDER_EMAIL,
      to: [env.NOTIFICATION_RECIPIENT],
      subject: "Portfolio Activity | Resume Downloaded",
      text: `Hello Suruchi,

A visitor has initiated a download of your resume through your portfolio website.

Event: Resume Download Requested
Date: ${date}
Time: ${time} IST
Resume: Suruchi_Resume.pdf
Source: Portfolio Website
Event ID: ${id}
Portfolio URL: ${site}/

This is an automated notification from your portfolio.`,
    }),
  });
  await response.body?.cancel();
  return response.ok;
}

export async function handle(request, env, send = fetch) {
  const url = new URL(request.url);
  const headers = { "Cache-Control": "no-store", Vary: "Origin" };
  const reply = status => new Response(null, { status, headers });
  if (url.protocol !== "https:" || url.pathname !== "/resume" || url.search) return reply(404);
  if (env.ALLOWED_ORIGIN !== site || request.headers.get("Origin") !== site) return reply(403);
  headers["Access-Control-Allow-Origin"] = site;
  if (request.method === "OPTIONS") {
    headers["Access-Control-Allow-Methods"] = "POST";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "600";
    return reply(204);
  }
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("Content-Type") !== "application/json" || request.headers.has("Content-Encoding"))
    return reply(415);
  const length = request.headers.get("Content-Length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > 96)) return reply(413);
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip || !env.RESEND_API_KEY || env.CLIENT_HASH_SECRET?.length < 32 || !env.CLIENT_HASH_SECRET ||
      env.NOTIFICATION_RECIPIENT !== "suruchii.cse@gmail.com" ||
      !/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(env.VERIFIED_SENDER_EMAIL ?? "")) return reply(503);
  try {
    const nonce = await readNonce(request);
    if (!nonce) return reply(400);
    const client = await clientKey(ip, env.CLIENT_HASH_SECRET);
    const quota = env.QUOTA.get(env.QUOTA.idFromName("portfolio"));
    const result = await quota.fetch("https://quota.internal/reserve", {
      method: "POST", body: JSON.stringify({ client, nonce }),
      signal: AbortSignal.timeout(3000),
    });
    if (result.status !== 204) return reply(429);
    return reply(await deliver(env, send) ? 202 : 503);
  } catch {
    return reply(503);
  }
}

export default {
  fetch(request, env) {
    return handle(request, env);
  },
};
