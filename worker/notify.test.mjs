import { test } from "node:test";
import assert from "node:assert/strict";
import { handle, DownloadQuota } from "./notify.mjs";

const site = "https://suruchii-22.github.io";
function fixture() {
  const messages = [];
  let records;
  const storage = {
    transaction: fn => fn(storage),
    get: async () => records,
    put: async (_, value) => { records = value; },
    delete: async () => { records = undefined; },
    setAlarm: async at => { storage.next = at; },
  };
  const object = new DownloadQuota({ storage });
  const env = {
    ALLOWED_ORIGIN: site, RESEND_API_KEY: "mock",
    VERIFIED_SENDER_EMAIL: "sender@example.invalid",
    CLIENT_HASH_SECRET: crypto.randomUUID(),
    NOTIFICATION_RECIPIENT: "suruchii.cse@gmail.com",
    QUOTA: {
      idFromName: name => name,
      get: () => ({ fetch: (url, init) => object.fetch(new Request(url, init)) }),
    },
  };
  async function call({ ip = "192.0.2.1", origin = site, method = "POST",
      type = "application/json", body = JSON.stringify({ nonce: crypto.randomUUID() }),
      headers, url = "https://worker.invalid/resume", fail = false } = {}) {
    const request = new Request(url, { method, headers: {
      Origin: origin, "Content-Type": type, "CF-Connecting-IP": ip, ...headers,
    }, body: method === "POST" ? body : undefined });
    return handle(request, env, async (target, init) => {
      assert.equal(target, "https://api.resend.com/emails");
      messages.push(JSON.parse(init.body));
      if (fail) throw Error("simulated outage");
      return new Response(null, { status: 200 });
    });
  }
  return { call, messages, storage, object, env };
}

test("preflight and invalid requests never send mail", async () => {
  const { call, messages, env } = fixture();
  for (const [options, status] of [
    [{ method: "OPTIONS" }, 204], [{ method: "GET" }, 405],
    [{ url: "http://worker.invalid/resume" }, 404],
    [{ origin: "https://other.invalid" }, 403], [{ type: "text/plain" }, 415],
    [{ body: "{}" }, 400], [{ body: "x".repeat(97) }, 400],
    [{ headers: { "Content-Length": "999" } }, 413],
    [{ body: JSON.stringify({ nonce: crypto.randomUUID(), to: "other@example.invalid" }) }, 400],
  ]) assert.equal((await call(options)).status, status);
  env.RESEND_API_KEY = "";
  assert.equal((await call()).status, 503);
  assert.equal(messages.length, 0);
});

test("fixed recipient, server ID, replay and client controls", async () => {
  const { call, messages, storage } = fixture();
  const body = JSON.stringify({ nonce: crypto.randomUUID() });
  const response = await call({ body });
  assert.equal(response.status, 202);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), site);
  assert.equal((await call({ ip: "192.0.2.2", body })).status, 429);
  assert.equal((await call()).status, 429);
  assert.equal(messages.length, 1);
  const [mail] = messages;
  assert.deepEqual(mail.to, ["suruchii.cse@gmail.com"]);
  assert.equal(mail.subject, "Portfolio Activity | Resume Downloaded");
  assert.match(mail.text, /Time: .* IST/);
  assert.match(mail.text, /Event ID: [a-f0-9-]{36}/);
  assert.ok(!mail.text.includes(JSON.parse(body).nonce));
  assert.ok(!JSON.stringify([await storage.get(), mail]).includes("192.0.2."));
});

test("outages consume a reservation and never retry", async () => {
  const { call, messages } = fixture();
  assert.equal((await call({ fail: true })).status, 503);
  assert.equal((await call()).status, 429);
  assert.equal(messages.length, 1);
});

test("global burst limit, rolling daily ceiling and expiration", async () => {
  const { call, messages, storage, object } = fixture();
  for (let i = 1; i <= 20; i++) {
    if (i % 3 === 1 && i > 1) {
      assert.equal((await call({ ip: "192.0.2.99" })).status, 429);
      for (const row of await storage.get()) row.at -= 601000;
    }
    assert.equal((await call({ ip: "192.0.2." + i })).status, 202);
  }
  assert.equal((await call({ ip: "192.0.2.99" })).status, 429);
  assert.equal(messages.length, 20);
  for (const row of await storage.get()) row.at -= 86400000;
  await object.alarm();
  assert.equal(await storage.get(), undefined);
});
