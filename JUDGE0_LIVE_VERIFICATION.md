# Judge0 live verification

The runner stays unpublished until an operator has verified execution. Keep `JUDGE0_ENABLED=false` and `JUDGE0_VERIFIED=false` until the direct runner check below returns `accepted` with output `75`.

## Provider settings

- Public Judge0 CE: use `JUDGE0_API_URL=https://ce.judge0.com`; leave all credential and RapidAPI variables empty.
- Self-hosted CE: set `JUDGE0_API_URL` to the instance base URL. Set `JUDGE0_API_KEY` only if that instance requires its `X-Auth-Token` header.
- Judge0 CE on RapidAPI: use `JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com`, `JUDGE0_API_HOST=judge0-ce.p.rapidapi.com`, and put the key in `JUDGE0_RAPIDAPI_KEY`. Keep `JUDGE0_API_KEY` empty.

The configured project default is public CE. The local environment has no API token or RapidAPI key configured. The Judge0 CE submission endpoint is `POST /submissions`; the app uses token creation and polling rather than relying on `wait=true`, which the official docs say may not be enabled on every host. See the [Judge0 CE API docs](https://ce.judge0.com/) and the [Judge0 Python SDK RapidAPI client reference](https://python.docs.judge0.com/master/api/clients.html).

## Live publication gate

`PythonChallengeSeeder` publishes seeded challenges only when `App\Services\Judge0PublicationGate` reports that the runner is ready. Every seeding run requires all of the following:

1. `JUDGE0_ENABLED=true`.
2. `JUDGE0_VERIFIED=true`.
3. A fresh health check against the configured Python language endpoint (`GET /languages/{python_language_id}`) is healthy; the cached health result is bypassed.
4. A real Python probe submitted through `ChallengeRunnerService::runOnce("print('questline-probe-ok')", 'python')` finishes `accepted` with normalized stdout exactly `questline-probe-ok`.

If any condition fails — disabled, unverified, unhealthy (`connection_failure`, `timeout`, `authentication_failure`, `provider_error`, or `unexpected_response`), a runner error code, or `probe_failed` — the seeder keeps the seeded challenges unpublished. Re-running the seeder after a previously passing probe starts failing unpublishes those challenges. Re-running never deletes challenges, test cases, submissions, or learner progress.

A health check alone is not enough: public CE can answer `GET /languages/71` with `200` while `POST /submissions` returns `502`.

## 1. Configure and check the provider

Set `JUDGE0_ENABLED=true` and the Judge0 URL in the local environment. For an authenticated provider, set its credentials only in `.env` or the deployment secret store. Do not paste credentials into chat, browser URLs, logs, or command output.

Sign in to QuestLine, then request `GET /api/runner/health` in the same browser session. It is authenticated and rate limited. A healthy result confirms the configured Python language endpoint is reachable (it does not prove submissions can execute; only the publication gate probe does). Other safe statuses distinguish `connection_failure`, `timeout`, `authentication_failure`, `provider_error`, and `unexpected_response`.

## 2. Verify actual Python execution before publishing

Leave `JUDGE0_VERIFIED=false`. Seed the curriculum first if needed (`php artisan db:seed --class=CourseSeeder --no-interaction` and `php artisan db:seed --class=PythonChallengeSeeder --no-interaction`; challenges stay unpublished while verification is off). Run this fixed, harmless program through the runner against the seeded `Store the energy reading` challenge (slug `python-store-the-energy-reading`). The challenge may remain unpublished because this command calls the runner service directly.

```powershell
php artisan tinker --execute 'dump(app(App\Services\ChallengeRunnerService::class)->run(App\Models\Challenge::query()->where("slug", "python-store-the-energy-reading")->firstOrFail(), "energy = 75\nprint(energy)"));'
```

Proceed only if the result says `status` is `accepted`, `output` is `75`, and `passed_tests` equals `total_tests`. This runs both the visible and hidden cases server side. If it fails, leave verification disabled and do not publish challenges.

After that live check succeeds, set `JUDGE0_ENABLED=true` and `JUDGE0_VERIFIED=true`, clear cached config if enabled, then publish through the seeder. The seeder runs the live publication gate above (fresh health check plus real Python probe) before publishing. The runner has a total execution deadline, per-request timeouts, bounded polling, CPU/memory limits, `enable_network: false`, and an output cap.

```powershell
php artisan config:clear
php artisan db:seed --class=PythonChallengeSeeder --no-interaction
```

## 3. Verify the application flow

Sign in with a test account and open the seeded `Store the energy reading` challenge (Baby Steps chapter, lesson order 4; complete the preceding lessons as needed to unlock it). Submit `energy = 75` followed by `print(energy)`. Confirm the output is `75`, all tests pass, progress is completed, XP increases by the challenge reward, and the route opens. Submit the same accepted code again; progress should remain completed and XP should not increase again.

Then try `print(0)` to confirm a wrong answer does not open the route or award XP. Try `raise RuntimeError("check")` and `while True: pass` to confirm runtime and execution-timeout messages. The editor contents should remain intact after each failure.

If the provider becomes unhealthy later, `/api/runner/health`, the challenge page, and run endpoint return safe application-level errors. They do not return provider response bodies or credentials. Set `JUDGE0_VERIFIED=false` (or `JUDGE0_ENABLED=false`) and rerun the seeder to remove publication while investigating.

## 4. Current verification status (2026-12-28)

- Workspace flags remain `JUDGE0_ENABLED=false` and `JUDGE0_VERIFIED=false`; no `.env` or provider credentials are configured in this workspace.
- Public CE language check: `GET https://ce.judge0.com/languages/71` returned HTTP `200` (`{"id":71,"name":"Python (3.8.1)","is_archived":false,...}`).
- Real Python probe: `POST https://ce.judge0.com/submissions?base64_encoded=false&wait=false` with `print('questline-probe-ok')` and `language_id` `71` returned HTTP `502` (Cloudflare Bad gateway from origin `ce-zag.judge0.com`) on two attempts at 2026-12-28 15:19 UTC.
- Because the real submission did not succeed, live Judge0 verification is still pending and seeded challenges must stay unpublished. Automated tests mock Judge0 via `Http::fake` and do not constitute live verification.
