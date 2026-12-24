# Optional résumé notifications

The deployed site works without this service. The download is a normal same-origin link. When enabled, an unmodified trusted activation of a download link starts a separate, best-effort POST. The browser sends only a random nonce with no credentials or referrer and suppresses repeat activations for 30 seconds. Views, refreshes, context-menu saves and direct PDF requests bypass the handler. Delivery does not prove a save, read or human visit.

## Activate after verification

1. Confirm access to Workers Free and [SQLite-backed Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/). Stay on free plans. Review provider limits before deployment. The Worker uses a single object for atomic quotas across locations. No external database is required.
2. Use the owner-only Apps Script project in `mail/`. Deploy as the owner with anonymous web access and only the send-mail scope. Set Script Properties `NOTIFICATION_RECIPIENT` and `MAIL_SECRET`. The endpoint checks an HMAC, one-minute freshness and a locked replay ledger before sending. It cannot accept caller-defined email content. Anonymous invocations can still consume Google quotas.
3. Verify the Cloudflare account and target. Set Worker secrets `MAIL_URL` (the deployment exec URL), `MAIL_SECRET` (the same signing key) and `CLIENT_HASH_SECRET` (independent key). Use separate 32-byte random values encoded in lowercase hex. Use provider secret management only. Deploy with Wrangler 4 from this directory.
4. Keep the configured production origin exact. Review Worker logs, provider retention, DNS and outbound limits. Disable request logging and unnecessary analytics. Use a free edge rate rule if available for the account. Do not enable paid overages. The Worker has no public quota-management route.
5. Confirm the assigned HTTPS origin matches the deployed Worker in the Cloudflare dashboard. From a trusted terminal substitute that origin into this one-time test. This sends one real notification if configured.

```powershell
$origin = 'https://portfolio-resume.YOUR-SUBDOMAIN.workers.dev'
$body = @{nonce = [guid]::NewGuid().ToString()} | ConvertTo-Json -Compress
Invoke-WebRequest -Method Post -Uri "$origin/resume" -Headers @{Origin='https://suruchii-22.github.io'} -ContentType 'application/json' -Body $body
```

6. A 202 means provider acceptance only. Check the Apps Script execution and match the event ID in the destination inbox. Repeating the same request should return 429. After confirmation set the GitHub Actions repository **variable** `RESUME_WORKER_ORIGIN` to the exact HTTPS origin with no trailing slash. Run Deploy portfolio on main. The CSP allows only the explicitly configured service origins and self for connections. Wait ten minutes after the direct test before testing a real download from the same network.
7. To stop notifications immediately disable the Worker, then remove the repository variable and rerun the workflow. Disable the script deployment and rotate signing keys on both services before reactivation.

## Privacy and limits

Cloudflare receives the connection IP. Only a keyed digest is used for client throttling. Each accepted reservation stores that digest, a nonce and server time for a rolling day. Alarms prune records, and every reservation ignores expired records even after a delayed alarm. There are at most 20 records. No raw IP, visitor email, user agent or location is saved by this code or sent to Google. Provider infrastructure may have separate retention policies.

One reservation per network and three globally per ten minutes, with at most 20 per rolling 24 hours. Reused nonces are rejected for 24 hours. Shared networks can suppress legitimate alerts. Anyone can imitate a browser, mint new nonces and consume the bounded allowance. Origin checking and CORS filter browser requests only. No automatic retries. Failed attempts also consume a slot. To investigate, check aggregate Worker failures and Apps Script execution status without enabling raw visitor logging.
