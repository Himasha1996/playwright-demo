# Playwright UI + API + DB automation suite

End-to-end automation for the **Toolshop** demo app ([practicesoftwaretesting.com](https://practicesoftwaretesting.com/)), built with [Playwright Test](https://playwright.dev) and TypeScript. One suite covers:

| Layer | What it tests | Tests |
| --- | --- | --- |
| **UI** | Login, registration, search, filters, sorting, product details, cart, checkout | 19 |
| **API** | Products, users/auth, cart, brands (CRUD), positive and negative cases | 20 |
| **DB** | Data written by the UI/API lands correctly in MariaDB; catalog integrity checks | 11 |

Some tests deliberately cross layers, e.g. *place an order in the UI, then verify the invoice row in the database*.

## Contents

- [Quick start](#quick-start)
- [Environments](#environments)
- [Running test groups](#running-test-groups)
- [Retries](#retries)
- [Reports (Allure)](#reports-allure)
- [Logging](#logging)
- [CI/CD (GitHub Actions)](#cicd-github-actions)
- [Project structure](#project-structure)
- [Writing a new test](#writing-a-new-test)
- [Naming conventions](#naming-conventions)
- [Automating a change request (/develop-automation)](#automating-a-change-request-develop-automation)

## Quick start

Requirements: Node.js 20+, Docker (for the self-hosted app and DB tests).

```bash
npm ci
npx playwright install --with-deps chromium
cp .env.example .env            # demo credentials, log level
npm run app:up                  # start Toolshop UI + API + MariaDB in Docker and seed it
npm test                        # run everything
npm run report                  # build and open the Allure report
npm run app:down                # stop the app and wipe its data
```

## Environments

Pick one with `TEST_ENV` (in `.env` or the shell). Settings live in `config/<env>.env`; secrets go in `.env` (git-ignored) or GitHub Secrets.

| `TEST_ENV` | UI | API | DB | Use it for |
| --- | --- | --- | --- | --- |
| `local` (default) | http://localhost:4200 | http://localhost:8091 | MariaDB on localhost:3306 | Full suite incl. DB tests; isolated data |
| `public` | https://practicesoftwaretesting.com | https://api.practicesoftwaretesting.com | none | Quick UI/API checks against the live demo |

The public site does not expose its database, so with `TEST_ENV=public` every DB test is **skipped** with a clear reason rather than failing. The public database is also shared with everyone using the demo, which is why the full regression runs against the Docker copy (`docker/docker-compose.yml`, built from the [official Toolshop images](https://github.com/testsmith-io/practice-software-testing)).

```bash
TEST_ENV=public npm run test:smoke
```

## Running test groups

Every test carries tags for its **layer**, **feature** and **suite level**:

| Tag | Meaning |
| --- | --- |
| `@smoke` | Critical path, a minute or two. Runs on every pull request. |
| `@sanity` | Core behaviour of each feature. Runs on every push to `main`. |
| `@regression` | Everything. Runs nightly on Chromium, Firefox and WebKit. |
| `@feature-auth` `@feature-catalog` `@feature-filters` `@feature-cart` `@feature-checkout` `@feature-admin` | Feature area |
| `@ui` `@api` `@db` | Layer (also available as Playwright projects `ui`, `api`, `db`) |

| Goal | Command |
| --- | --- |
| Everything | `npm test` |
| Smoke | `npm run test:smoke` |
| Sanity | `npm run test:sanity` |
| Regression | `npm run test:regression` |
| One feature | `npm run test:feature -- cart` |
| One layer | `npm run test:ui` / `npm run test:api` / `npm run test:db` |
| One file | `npx playwright test tests/ui/cart/cart.spec.ts` |
| One test (file:line) | `npx playwright test tests/ui/auth/login.spec.ts:5` |
| One test (by title) | `npx playwright test -g "customer can log in"` |
| Combine | `npx playwright test --grep "@smoke" --project=api` |
| All browsers | `BROWSERS=all npm run test:regression` |
| Debug in UI mode | `npx playwright test --ui` |

## Retries

Each failed test is **retried up to 3 times** (4 attempts in total) in CI. Locally retries are off so failures show immediately; override with `RETRIES=3 npm test`.

- A test that fails and then passes on a retry is reported as **flaky** (yellow in Playwright and Allure), not silently green.
- A trace (`trace: on-first-retry`) is recorded from the first retry onwards; screenshots and video are kept for failures.
- Tests create their own unique data (`src/utils/data.ts`), so a retry never collides with the data from an earlier attempt.

## Reports (Allure)

`allure-playwright` writes raw results to `allure-results/`; Allure 3 (Node-based, no Java needed) turns them into a report.

```bash
npm run report            # generate + open
npm run report:generate   # generate into allure-report/ only
```

The report shows every step (page-object actions, API calls, DB queries), the tags as labels, retries, screenshots, video, traces and each test's **execution log**. CI publishes it to GitHub Pages with run history, so trends and flaky tests are visible over time. Playwright's own HTML report (`playwright-report/`) is produced as well.

## Logging

Every run is traceable step by step:

- **Steps**: page objects, the API client and the DB client wrap each action in `test.step()`, so they appear in the trace viewer, the HTML report and Allure.
- **Log lines** (Winston): test start/end, retries, every step with its duration, every API request (method, path, status, time; bodies at `debug`), every SQL query (with row count), and every browser XHR/fetch call.
- **Where**: `logs/execution.log` (whole run), attached to each test as `execution.log` (in Allure and the HTML report), and the terminal when `LOG_TO_CONSOLE=true`.
- **Level**: `LOG_LEVEL=error|warn|info|debug` (default `info`).
- Passwords, tokens and card data are masked before anything is written.

Example:

```
2026-12-04 15:21:42.211 INFO  [w0 | an order placed in the UI creates an invoice in the DB (UI + DB)] STEP START  Pay with cash-on-delivery
2026-12-04 15:21:42.270 DEBUG [w0 | an order placed in the UI creates an invoice in the DB (UI + DB)] browser POST http://localhost:8091/payment/check -> 200
2026-12-04 15:21:42.286 INFO  [w0 | an order placed in the UI creates an invoice in the DB (UI + DB)] STEP PASS   Pay with cash-on-delivery (75 ms)
```

## CI/CD (GitHub Actions)

Workflow: `.github/workflows/playwright.yml`

| Trigger | Suite | Shards | Browsers |
| --- | --- | --- | --- |
| Pull request to `main` | `@smoke` | 1 | Chromium |
| Push to `main` | `@sanity` | 1 | Chromium |
| Nightly, 01:00 Asia/Colombo | `@regression` | 4 | Chromium, Firefox, WebKit |
| Manual (**Run workflow**) | smoke / sanity / regression / feature / custom grep, `local` or `public` env | 1 to 4 | Chromium or all |

Each shard starts its own Toolshop in Docker, runs its share of the tests with 3 retries, and uploads Allure results, logs, traces and the Playwright report. A final job merges all shards into one Allure report, uploads it as an artifact, and (except for pull requests) publishes it to GitHub Pages.

**One-time repo setup**

1. *Settings → Pages*: Source = **Deploy from a branch**, branch **`gh-pages`** / root (the branch appears after the first run on `main`). The report is then at `https://<owner>.github.io/<repo>/`.
2. *Settings → Actions → General → Workflow permissions*: **Read and write**.
3. Optional: secrets `CUSTOMER_PASSWORD`, `ADMIN_PASSWORD`, `DB_PASSWORD` if the demo credentials ever change (the workflow falls back to the published demo values).
4. Optional: *Settings → Branches* → require the **Tests (shard 1/1)** check so a failing smoke run blocks merging.

## Project structure

```
playwright.config.ts     projects (ui/api/db), retries, reporters, browsers
allurerc.mjs             Allure 3 report config
config/                  non-secret settings per environment (local.env, public.env)
docker/                  docker-compose for the self-hosted Toolshop + MariaDB
scripts/                 app-up, wait-for-app, run-feature helpers
src/
  config/env.ts          loads TEST_ENV settings and secrets
  fixtures/index.ts      custom test(): page objects, api, db, tokens, logging
  pages/                 Page Objects (Home, Product, Login, Register, Checkout)
  api/                   ApiClient (logged requests) + ToolshopApi (domain helpers)
  db/DbClient.ts         MariaDB/MySQL client (parameterised, logged queries)
  utils/                 logger, step(), test-data builders
tests/
  ui/<feature>/*.spec.ts
  api/*.api.spec.ts
  db/*.db.spec.ts
.github/workflows/       CI pipeline
```

## Writing a new test

```ts
import { test, expect } from '../../../src/fixtures';

test.describe('Favorites', { tag: ['@ui', '@feature-favorites'] }, () => {
  test('customer can add a product to favorites', { tag: ['@regression'] }, async ({ api, productPage, db }) => {
    const product = await api.findProduct('Claw Hammer');   // API
    await productPage.open(product.id);                     // UI
    // ...
    const rows = await db.query('SELECT * FROM favorites WHERE product_id = ?', [product.id]); // DB
    expect(rows).toHaveLength(1);
  });
});
```

- Import `test`/`expect` from `src/fixtures`, not `@playwright/test`, to get logging and the shared fixtures.
- Give every test a layer, a `@feature-*` tag and at least one of `@smoke` / `@sanity` / `@regression`.
- Locate elements by `data-test` (`page.getByTestId('add-to-cart')`); put locators and actions in a page object.
- Create the data a test needs with a unique id (`uid()`, `buildCustomer()`); never depend on another test.

## Naming conventions

Every change request (CR) is broken into numbered **user flows**, so tests stay traceable as the suite grows.

| Item | Format | Example |
| --- | --- | --- |
| CR id | Jira key, else `CR-<YYYYMMDD>-<feature>`; for covering an existing feature with no CR, `COV-<YYYYMMDD>-<feature>` | `TOOL-142`, `CR-20261218-checkout`, `COV-20261218-filters` |
| Feature code | Short upper-case area, reused across CRs | `AUTH`, `CATALOG`, `CART`, `CHECKOUT`, `ADMIN` |
| User flow id | `UF-<FEATURE>-<NNN>`, never reused or renumbered | `UF-CHECKOUT-007` |
| User flow name | `<actor> <action> <object> [condition]`, lower case | `guest pays by card with invalid cvv` |
| Test title | `<UF id>: <flow name>` | `UF-CHECKOUT-007: guest pays by card with invalid cvv` |
| Tags | layer + `@feature-<feature>` + suite + `@uf-<feature>-<nnn>` + `@cr-<cr-id>` | `@ui @feature-checkout @regression @uf-checkout-007 @cr-tool-142` |
| Spec file | `tests/<layer>/<feature>/<flow-slug>.spec.ts` | `tests/ui/checkout/card-payment.spec.ts` |
| Branch | `cr/<cr-id>-<feature>` | `cr/tool-142-checkout` |
| PR title | `[<CR-ID>] Automate <n> <feature> flows` | `[TOOL-142] Automate 6 checkout flows` |
| CR record | `docs/crs/<CR-ID>.md`, from `docs/crs/_TEMPLATE.md` | `docs/crs/TOOL-142.md` |

The next flow number is the highest existing `UF-<FEATURE>-` number plus 1 (`grep -r "UF-CHECKOUT-" tests`).

**Risk and suites.** Each flow is scored 1-5 for impact and likelihood; risk = impact x likelihood.

| Risk | Priority | Suites |
| --- | --- | --- |
| 15-25 | P1 | `@sanity` + `@regression` (+ `@smoke` for the core happy path) |
| 8-14 | P2 | `@regression` |
| 1-7 | P3 | feature run only (`@feature-<feature>`) |

Run one flow or one CR:

```bash
npx playwright test --grep @uf-checkout-007
npx playwright test --grep @cr-tool-142
```

Tests written before this convention (the initial suite) have no `UF` ids; give them one the next time a CR touches them.

## Automating a change request (/develop-automation)

The repo ships a Claude Code skill at `.claude/skills/develop-automation/SKILL.md`. In Claude Code, opened on this repo, run:

```
/develop-automation TOOL-142     # a change request
/develop-automation Filters      # an existing feature, no CR
```

With a feature name and no CR, it maps the feature from the app itself (UI templates, API routes and Swagger, DB tables, current tests), lists the flows that are not yet covered, and continues the same way. Behaviour that looks wrong is raised as a question, never assumed to be correct.

It works through five steps, stopping for human approval at each gate:

1. Collects the CR source (Jira id, email or client message), or maps the existing feature, and lists the user flows.
2. Ranks the flows by risk, assigns suites, and asks for approval (approve, change or reject).
3. Implements the approved flows, verifies them locally and opens a PR.
4. After the PR is merged, runs the CR's tests in GitHub Actions and sends the report for approval.
5. Acts on the decision (close, fix tests, draft bug reports) and updates the CR record.

Change the process by editing the skill file in a PR, together with any convention it relies on.
