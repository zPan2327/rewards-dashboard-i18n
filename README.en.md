**English** | [简体中文](./README.md)

# Rewards Dashboard (Simplified Chinese / i18n fork)

[![Release](https://img.shields.io/github/v/release/zPan2327/rewards-dashboard-i18n)](https://github.com/zPan2327/rewards-dashboard-i18n/releases)
[![License](https://img.shields.io/github/license/zPan2327/rewards-dashboard-i18n)](./LICENSE)
[![Stars](https://img.shields.io/github/stars/zPan2327/rewards-dashboard-i18n?style=flat)](https://github.com/zPan2327/rewards-dashboard-i18n/stargazers)
[![Forks](https://img.shields.io/github/forks/zPan2327/rewards-dashboard-i18n?style=flat)](https://github.com/zPan2327/rewards-dashboard-i18n/forks)

If this project is useful to you, please give it a **Star** ⭐ — it is the biggest motivation to keep maintaining it.

A **Simplified Chinese / multilingual (i18n) fork** of
[`mgrimace/rewards-dashboard`](https://github.com/mgrimace/rewards-dashboard),
currently based on upstream **v2.4.0**.

On top of the original it adds a complete internationalization layer, built to keep
following upstream without re-translating anything:

- The English original is fully preserved, and **Simplified Chinese is the default
  interface language** — switch back to English from the header, where the UI behaves
  exactly like upstream;
- Simplified Chinese covers **every** interface string, including the 13 theme names and
  all status labels; your choice is **remembered** (reloads and browser restarts keep it);
- **Log bodies, log titles, process exit reasons, connection test results and diagnostics
  errors are localized too**: a presentation-layer dictionary renders them from phrase
  templates, field names and enum values. The data layer keeps the English originals so
  you can paste them into an issue. The bilingual contract is strict: English mode never
  shows Chinese, Chinese mode never shows English sentences. See [docs/i18n.md](./docs/i18n.md);
- **A translation library built from the bot source**: `botPhrases.js` holds 401 log
  templates and 500+ error strings, and `glossary.js` is the shared vocabulary that
  removes inconsistent translations. Source coverage is **97% logs / 92% errors**;
  anything unmatched falls back to the original text;
- Every UI string lives in a **language resource addressed by stable translation keys** —
  business code never hard-codes a language. Missing translations fall back to English,
  so `undefined` or blank text can never reach the screen;
- Four **self-check tools**: `i18n-check` (dictionary and placeholders),
  `bot-i18n-check` (bot source coverage), `i18n-audit` (three-layer audit including
  conflicting translations) and `i18n-shadow-check` (catch-all templates that shadow
  specific ones);
- Keeps a small, independent **Chinese log-parsing patch** in `lib/parser.js` so the
  overview tab can read Chinese bot logs (unrelated to i18n): see
  [docs/parser-zh.md](./docs/parser-zh.md).

All upstream v2.4.0 features (multi-server connections, SQLite server isolation, the
account activity table, e-mail masking, theme preview and the mobile layout, plus the
v2.3.0 / v2.4.0 additions: points-value currency conversion, estimated time remaining,
multi-server overview filtering, points goal alerts and scheduler recovery) are kept and
localized. Apart from language work and the parsing patch above, API paths,
authentication and data structures are unchanged.

### Screenshots

Real screenshots of script `5.0.0-ch.12` + dashboard `v2.4.0-i18n.1` (dark theme,
Simplified Chinese):

| Overview (points / value toggle, multi-server filter) | Accounts (activity status / expand state) |
| --- | --- |
| ![Overview](./docs/Screenshot-overview.png) | ![Accounts](./docs/Screenshot-accounts.png) |

| Logs | Runs (daily points and history) |
| --- | --- |
| ![Logs](./docs/Screenshot-logs.png) | ![Runs](./docs/Screenshot-runs.png) |

| Schedule | Connections (multi-server / points value) |
| --- | --- |
| ![Schedule](./docs/Screenshot-schedule.png) | ![Connections](./docs/Screenshot-connections.png) |

| Diagnostics (sessions and error dumps) | Verification code dialog (6-digit TOTP / email) |
| --- | --- |
| ![Diagnostics](./docs/Screenshot-diagnostics.png) | ![Verification code](./docs/Screenshot-verification-code.png) |

| Config (full config page, tall screenshot) |
| --- |
| ![Config](./docs/Screenshot-config.png) |

### Companion script (recommended)

This repo is the **official companion dashboard** for
**[zPan2327/Microsoft-Rewards-Script-Ch](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch)**
(the Simplified Chinese edition of the Microsoft Rewards automation script). Use them together:

| Repository | Responsibility |
| --- | --- |
| [Microsoft-Rewards-Script-Ch](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch) | The automation script: China hot-search queries, WeChat push, Chinese run summaries — log bodies stay in the English original |
| **rewards-dashboard-i18n** (this repo) | The dashboard: Chinese for the UI **and** the logs (presentation-layer dictionary; data untouched) |

Current pairing: script `5.0.0-ch.12` <-> dashboard `v2.4.0-i18n.1`. Install steps:
[script-side README](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch/blob/v5-china/README.md),
per-version changes: [script-side CHANGELOG](https://github.com/zPan2327/Microsoft-Rewards-Script-Ch/blob/v5-china/CHANGELOG.md).

---

## Feature overview

- **Overview**: stat cards (accounts tracked, combined balance, last run, accounts in error, schedule), run progress and account rows; combined balance / last gain toggle between points and estimated value (using each server's currency and conversion rate); estimated time remaining appears once at least three comparable runs are available; selecting a server filters the overview to it, while **All servers** combines them.
- **Accounts**: configured accounts merged with what logs observed (current balance, daily accumulation bars, today's gain, success/error state, streak and protection days, plus a details drawer with slot, geo, language, TOTP, recovery email, proxy and lifetime collected); bulk run and expand state (collapsed / expand activities / expand everything, remembered); option to include removed and disabled servers to browse retained history (removal clears that connection's URL and token); accounts live in the bot's `.env`, this tab only reports them.
- **Logs**: SSE push plus a 10-second polling fallback; server / level filters, keyword search, pause (buffers while paused), pausable auto-scroll, load more, download, clear; reading old logs no longer yanks you to the bottom, and a "jump to latest" button sits at the bottom; removed or disabled servers only keep the dashboard's parsed activity, not full upstream logs.
- **Runs**: daily-points chart (14 / 30 / 90 days), server-filtered run history table (status, duration, accounts, points, script version) with **Load older runs** / **Show all recorded runs**; expandable process-exit records from enabled APIs (exits that existed only in a removed upstream API are unavailable).
- **Schedule**: the dashboard's own cron (presets, live-validated cron field and description, account exclusions, missed-run recovery, "skip if already running", next/last run times and last result); with Docker you can also choose the bot container's Docker cron (requires `API_ALLOW_SCHEDULE_WRITE=true` on the bot side).
- **Config**: options not applicable to the detected bot version are greyed out (`v5 only` / `v4 only`); quick toggles plus a raw JSON editor; saving sends a PATCH of only the fields you changed, so redacted secrets are never overwritten and editing a redacted field is refused with an explanation; bot validator errors come back inline; the Webhooks group can set a points goal alert (keeps alerting until you raise or clear the goal).
- **Diagnostics**: session management (clear an account's session data when login fails) and error snapshots (error.txt / DUMP.HTML); the first error line is translated while stack traces stay intact.
- **Connections**: manage multiple Control APIs with independent accounts, history, schedules and controls; edit / test / disable / export / remove; each server can store a currency, reward cost and worth (rate calculated automatically) or a points-per-unit rate, used for Overview estimates; stored tokens use a two-step delete confirmation; export a single-server backup `dashboard-single-server-*.sqlite` for rollback (backups can contain sensitive history).

The control strip is always visible above the tabs: **Start**, **Stop**, **Restart**, plus **Force stop** and **Shut down API** in the ⋮ menu. Login approval codes pop up at the top of the page as soon as they appear in the logs, with a countdown.

---

## Quick start (Docker)

### Option 1 — clone and build locally (recommended)

```bash
git clone https://github.com/zPan2327/rewards-dashboard-i18n.git
cd rewards-dashboard-i18n

# Docker network shared with the bot container (ignore "already exists")
docker network create rewards 2>/dev/null || true

# Same Control API token as on the bot side
cp .env.example .env
vi .env                      # API_TOKEN=...

docker compose up -d --build
```

Open `http://<host-ip>:8890`.

### Option 2 — fetch the sources into an existing directory

```bash
mkdir rewards-dashboard-i18n && cd rewards-dashboard-i18n
docker network create rewards 2>/dev/null || true
curl -fsSL https://raw.githubusercontent.com/zPan2327/rewards-dashboard-i18n/main/compose.yaml -o compose.yaml
cp .env.example .env 2>/dev/null || printf 'API_TOKEN=your-token\n' > .env
# compose.yaml builds from ./rewards-dashboard, so the sources are needed too
git clone --depth 1 https://github.com/zPan2327/rewards-dashboard-i18n.git src
cp -r src/rewards-dashboard .
docker compose up -d --build
```

### Option 3 — use the prebuilt image

The release workflow publishes a multi-arch image to GitHub Container Registry:

```bash
docker pull ghcr.io/zpan2327/rewards-dashboard-i18n:latest
```

> [!IMPORTANT]
> GHCR packages are **private** by default. This repository's package is already public;
> if you fork it, switch yours manually:
> `GitHub → your avatar → Packages → rewards-dashboard-i18n → Package settings → Change visibility`.
> Otherwise an anonymous `docker pull` will fail.

Common tags:

| tag | Notes |
| --- | --- |
| `latest` | Always points at the newest release |
| `v2.4.0-i18n.1` | **Current recommendation**: synced upstream v2.4.0 (points value / ETA / multi-server overview filter / points goal alert / scheduler fix) and localized |
| `v2.2.0-i18n.14` | Localized theme names and selected item, first-paint language flash fix (with script ch.12) |
| `v2.2.0-i18n.13` | Code-input dialog and human-intervention notifications promoted to stable |
| `v2.2.0-i18n.12` | Login state enums and the remaining English log lines from real runs (95% / 98% coverage) |
| `v2.2.0-i18n.11` | Mobile point-claim fallback, log newline and App wording fixes (97% / 92% coverage) |
| `v2.2.0` | Upstream baseline: multi-server, SQLite isolation, account activity table |
| `v2.0.1-i18n.1` | Old: Simplified Chinese by default; usable for rollback |
| `v1.3.6-i18n.3` | Older: based on upstream v1.3.6; rollback only |

The full tag list is on the [Releases](https://github.com/zPan2327/rewards-dashboard-i18n/releases)
page. Since v2.2.0, the changes of every sub-release are summarized in the
`v2.4.0-i18n.1` release notes.

---

## Bot-side requirements

Enable the Control API on `microsoft-rewards-script`:

```yaml
environment:
  API_MODE: "true"
  API_TOKEN: "<a sufficiently long random string>"   # must equal this project's API_TOKEN
  API_ALLOW_CONFIG_WRITE: "true"                     # let the dashboard edit the bot config
  API_ALLOW_SCHEDULE_WRITE: "true"                   # let the dashboard edit the bot schedule
  API_ALLOW_CONFIG_REVEAL: "true"                    # let the dashboard read/edit tokens
```

> [!CAUTION]
> The dashboard can read and write sensitive values such as `API_TOKEN` and proxy
> passwords. Only enable `API_ALLOW_CONFIG_REVEAL` if you really need it, and make sure
> the dashboard itself is behind authentication first.

Both containers must be able to reach each other: put them on the same Docker network
(this project's `compose.yaml` already joins the external `rewards` network), or copy the
service into the bot's own `compose.yaml` — see
[`sample-stack-compose.yaml`](./sample-stack-compose.yaml).

---

## Dashboard authentication

Browser login is controlled by `DASHBOARD_USERNAME` and `DASHBOARD_PASSWORD`: Basic Auth is enabled only when **both** are non-empty. Leave either one empty to open the dashboard without a login prompt (this does not disable the token check between the dashboard and the Control API — each saved connection token must still match its `API_TOKEN`).

> [!CAUTION]
> Connection tokens, webhook secrets and similar values are stored unencrypted in SQLite (`data/dashboard.sqlite`). Protect `data/`, `.env`, the Docker host and backups; always enable dashboard login when it is reachable by others.

---

## Bare-metal quick start (optional)

Requires Node **22.13+** (uses the built-in `node:sqlite`); the dashboard has no third-party npm dependencies.

```bash
# in the bot repo
API_TOKEN=some-long-random-string node scripts/api/server.js

# in the dashboard (CONTROL_API_TOKEN must equal the bot's API_TOKEN)
cd rewards-dashboard
cp env.example .env       # initial CONTROL_API_URL + CONTROL_API_TOKEN
npm start                 # http://localhost:8890
```

> [!NOTE]
> The initial `.env` connection is imported once as **Default Server**; manage later changes in **Connections**.
> Stop the old dashboard before upgrading: migration writes a `dashboard-before-multiserver-*.sqlite` backup in the data directory, and custom schemas may need manual migration.

---

## Upgrading to v2.4.0

Upstream v2.4.0 (including v2.3.0) adds points-value currency conversion, estimated
time remaining, the multi-server overview filter, points goal alerts and the scheduler
recovery fix. This fork merged the full v2.2.0 -> v2.4.0 upstream diff and kept every
Chinese string plus the `lib/parser.js` patch; on first start the database automatically
adds the currency and points-rate columns to `dashboard_connections` with a backup.

```bash
git pull
docker compose build --pull
docker compose up -d
```

If you use the GHCR image, point `image:` at `v2.4.0-i18n.1` and run
`docker compose up -d`. Dashboard data (`./data`) and `CONTROL_API_URL` /
`CONTROL_API_TOKEN` need no changes.

---

## Switching languages

The language picker sits in the top-right corner, next to the theme picker:

| Option | Notes |
| --- | --- |
| `简体中文` | **Default language** — complete Chinese translation, including theme names and status labels |
| `English` | The original English UI, identical to upstream (theme names stay in English) |

The choice is stored in the browser's `localStorage` (key `rewards-dashboard:locale`)
and survives reloads and browser restarts. Since v2.2.0, switching languages reloads the
page so that every dynamically generated control uses the target language.

---

## How it works

All UI text is extracted into language resources; the code only refers to **keys**:

```
rewards-dashboard/
├── public/i18n/
│   ├── index.js              runtime: t() / tp() / setLocale() / applyI18n() …
│   ├── locales/{en,zh-CN}.js UI strings (English is authoritative)
│   ├── cronText.js           rewrites English cron descriptions from the Control API
│   ├── logMessages.js        presentation-layer dictionary for log bodies and titles
│   ├── runtimeErrors.js      process exit reasons / error strings
│   ├── botPhrases.js         log templates and errors extracted from the bot source
│   ├── diagText.js           diagnostics error bodies
│   └── glossary.js           shared vocabulary (words / segments / logs / errors)
└── tools/
    ├── i18n-check.mjs        dictionary and placeholder checker
    ├── bot-i18n-check.mjs    bot source coverage checker
    ├── i18n-audit.mjs        three-layer audit
    └── i18n-shadow-check.mjs match-order check (shadowed phrases)
```

- Lookup order: **current locale → English → the key itself**, so a missing translation
  shows English rather than an empty string or `undefined`;
- Keys look like `namespace.key` and are **identity, not copy** — reworded English keeps
  the same key, and existing translations stay valid;
- Plural forms (`{ one, other }`) and `{param}` interpolation are supported;
- In English mode date formatting is left completely alone; only other locales are
  handed to `Intl`.

### Self-check tools

```bash
cd rewards-dashboard
node tools/i18n-check.mjs          # dictionary / placeholders
node tools/bot-i18n-check.mjs      # bot source coverage
node tools/i18n-audit.mjs          # three-layer audit (add --strict for CI)
node tools/i18n-shadow-check.mjs   # match order (add --strict for CI)
```

`i18n-check` reports missing translations, unknown keys, placeholder mismatches and unused
keys; `bot-i18n-check` lists bot-source strings that are still untranslated; `i18n-audit`
checks missing translations, placeholders, **conflicting translations** and source coverage
in one pass.

---

## Chinese log-parsing patch

When the bot emits Chinese logs, upstream's `lib/parser.js` — which only understands
English — cannot parse a single line, so the overview tab stays empty. This fork patches
it so every regex accepts both English and Chinese spellings:

```bash
grep -c "开始处理账户" rewards-dashboard/lib/parser.js    # 0 means the patch was lost
```

Full write-up: **[docs/parser-zh.md](./docs/parser-zh.md)** (Chinese).

---

## Other local adaptations

| Change | Why |
| --- | --- |
| `public/vendor/phosphor/` bundles the icon font | Upstream loads Phosphor from a CDN at runtime. The account status rail is icon-only, so a blocked CDN makes the status invisible. The CSS + woff2 (~220 KB) are bundled instead. |
| `server.js` MIME map gains `woff2/woff/ttf` | The static server returned fonts as `application/octet-stream`, which Chromium refuses to load. |
| Footer version follows the locale, and `runAccountMap` tolerates a missing status | Leftover upstream bugs: the footer stayed English after a language switch, and the overview threw on the first frame before `status` arrived. |

When updating the bundled icons, overwrite `public/vendor/phosphor/` with the `style.css`
and `Phosphor.woff2` of the same version.

---

## Runtime architecture

- **One SSE connection per enabled server, fanned out by the dashboard**: each Control API has its own stream, `Last-Event-ID` cursor and reconnect backoff; the browser holds one stream and the dashboard associates events with their originating server.
- **Two data paths**: log lines go to the browser live *and* through the parser into SQLite (`lib/store.js`). The API keeps a 2,000-line in-memory buffer that dies with the process; the dashboard's point history, run records, activity and schedules survive restarts of both.
- **Live points**: the bot prints its balance and every gain, and the API folds those lines into a running tally (`GET /points`), so the Overview shows points climbing during a run; when an account finishes, the live tally is replaced by the authoritative `ACCOUNT-END` numbers.
- **Separate authentication layers**: each connection token is sent only from the dashboard to its Control API as a Bearer token; browser access uses the optional `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD` pair.
- **No third-party frontend dependencies**: charts are hand-rolled inline SVG (`public/charts.js`) reading CSS variables, so they follow the theme and work offline.

---

## Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `CONTROL_API_URL` | — | Initial connection URL; legacy database fallback is `http://microsoft-rewards-script:3010` |
| `CONTROL_API_TOKEN` | — | Initial connection token; ignored after migration |
| `DASHBOARD_USERNAME` | — | Optional Basic-auth username; auth is enabled only when username and password are set |
| `DASHBOARD_PASSWORD` | — | Optional Basic-auth password; leave either credential empty to disable login |
| `PORT` | `8890` | Dashboard listen port |
| `TZ` | `UTC` | Buckets points into days and evaluates cron — set it (e.g. `Asia/Shanghai`) |
| `DASHBOARD_TITLE` | `Microsoft Rewards` | Header title |
| `POLL_MS` | `5000` | Status poll interval in ms (logs are streamed, not polled) |
| `LOG_REPLAY` | `300` | Log lines to replay when the stream connects |
| `DATA_DIR` | `./data` | Where `dashboard.sqlite` lives (the only folder anything writes to); `/data` in Docker |

---

## Troubleshooting

> [!TIP]
> You can show/hide email accounts (e.g. for screenshots) with the Show/Hide Email Addresses toggle on the bottom-right page footer.

- **"Control API unreachable"**: the dashboard cannot open a TCP connection. Check the URL in Connections. In Docker, `localhost` means the dashboard's own container: use the API's service name, or `host.docker.internal` with `extra_hosts`.
- **"Control API rejected our token"**: replace the connection token with the Control API's `API_TOKEN`.
- **No browser login prompt**: both `DASHBOARD_USERNAME` and `DASHBOARD_PASSWORD` must be non-empty; authentication is disabled when either is empty.
- **Saving config returns 403**: the Control API was started without `API_ALLOW_CONFIG_WRITE=true`.
- **Daily bars roll over at the wrong time**: `TZ` is not set.
- **A scheduled run did not fire**: check the Schedule tab's missed-run policy, excluded accounts and "Last result"; points goal alerts also require the webhook log filter enabled in whitelist mode.

---

## Following upstream

The whole point of this fork: **an upstream release must not require re-translating the UI**.

```bash
git remote add upstream https://github.com/mgrimace/rewards-dashboard.git
git fetch upstream --tags
git merge upstream/<new-tag>       # baseline is v2.4.0; upstream is a real ancestor

cd rewards-dashboard
node tools/i18n-check.mjs
node tools/bot-i18n-check.mjs
node tools/i18n-audit.mjs
```

| Upstream change | What you do |
| --- | --- |
| Reworded an English string | **Nothing** — the translation keeps working |
| Added a UI string | Add **one** entry to `zh-CN.js` (shows English until then) |
| Added a config option | **Nothing** — the config tab falls back to the English label |
| Bot gained new log / error strings | Run `bot-i18n-check` and add entries to `botPhrases.js` |
| Removed a feature | Delete the stale keys (the checker reports `UNUSED KEY`) |

Detailed workflow: section 7 of [docs/i18n.md](./docs/i18n.md) (Chinese).

---

## Security notes

- `.env` and `data/` (the SQLite database) are in `.gitignore` and **never committed**;
- The repository contains no real `API_TOKEN`, webhook URL or proxy credential; account
  identifiers in the screenshots are **redacted** as `ACCOUNT_N`;
- The dashboard only exposes port `8890` — restrict it with a firewall or a reverse proxy;
- Always set a strong `API_TOKEN` on the Control API.

---

## Credits & license

- Upstream project: [mgrimace/rewards-dashboard](https://github.com/mgrimace/rewards-dashboard)
- Companion bot: [thenetsky/microsoft-rewards-script](https://github.com/thenetsky/microsoft-rewards-script)
- This fork keeps the upstream [MIT License](./LICENSE)
If this project is useful to you, please give it a **Star** ⭐ — it is the biggest motivation to keep maintaining it.
