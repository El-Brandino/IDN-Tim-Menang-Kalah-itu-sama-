# Judge0 live verification

The runner stays unpublished until an operator has verified execution. Keep `JUDGE0_VERIFIED=false` until the direct runner check below returns `accepted`.

## Provider settings

- Public Judge0 CE: use `JUDGE0_API_URL=https://ce.judge0.com`; leave all credential and RapidAPI variables empty.
- Self-hosted CE: set `JUDGE0_API_URL` to the instance base URL. Set `JUDGE0_API_KEY` only if that instance requires its `X-Auth-Token` header.
- Judge0 CE on RapidAPI: use `JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com`, `JUDGE0_API_HOST=judge0-ce.p.rapidapi.com`, and put the key in `JUDGE0_RAPIDAPI_KEY`. Keep `JUDGE0_API_KEY` empty.

The configured project default is public CE. The local environment has no API token or RapidAPI key configured. The Judge0 CE submission endpoint is `POST /submissions`; the app uses token creation and polling rather than relying on `wait=true`, which the official docs say may not be enabled on every host. See the [Judge0 CE API docs](https://ce.judge0.com/) and the [Judge0 Python SDK RapidAPI client reference](https://python.docs.judge0.com/master/api/clients.html).

## 1. Configure and check the provider

Set `JUDGE0_ENABLED=true` and the Judge0 URL in the local environment. For an authenticated provider, set its credentials only in `.env` or the deployment secret store. Do not paste credentials into chat, browser URLs, logs, or command output.

Sign in to QuestLine, then request `GET /api/runner/health` in the same browser session. It is authenticated and rate limited. A healthy result confirms the configured Python language endpoint is reachable. Other safe statuses distinguish `connection_failure`, `timeout`, `authentication_failure`, `provider_error`, and `unexpected_response`.

## 2. Verify actual Python execution before publishing

Leave `JUDGE0_VERIFIED=false`. Run this fixed, harmless program through the runner against the seeded Variables challenge. The challenge may remain unpublished because this command calls the runner service directly.

```powershell
php artisan tinker --execute 'dump(app(App\Services\ChallengeRunnerService::class)->run(App\Models\Challenge::query()->where("title", "Restore the energy cell")->firstOrFail(), "energy = 75\nprint(energy)"));'
```

Proceed only if the result says `status` is `accepted`, `output` is `75`, and `passed_tests` equals `total_tests`. This runs both the visible and hidden cases server side. If it fails, leave verification disabled and do not publish challenges.

After that live check succeeds, set `JUDGE0_VERIFIED=true`, clear cached config if enabled, then publish through the seeder. The seeder repeats a health check before publishing. The runner has a total execution deadline, per-request timeouts, bounded polling, CPU/memory limits, `enable_network: false`, and an output cap.

```powershell
php artisan config:clear
php artisan db:seed --class=PythonChallengeSeeder --no-interaction
```

## 3. Verify the application flow

Sign in with a test account and open the Variables quest. Submit `energy = 75` followed by `print(energy)`. Confirm the output is `75`, all tests pass, progress is completed, XP increases by the challenge reward, and the route opens. Submit the same accepted code again; progress should remain completed and XP should not increase again.

Then try `print(0)` to confirm a wrong answer does not open the route or award XP. Try `raise RuntimeError("check")` and `while True: pass` to confirm runtime and execution-timeout messages. The editor contents should remain intact after each failure.

If the provider becomes unhealthy later, `/api/runner/health`, the challenge page, and run endpoint return safe application-level errors. They do not return provider response bodies or credentials. Set `JUDGE0_VERIFIED=false` and rerun the seeder to remove publication while investigating.
