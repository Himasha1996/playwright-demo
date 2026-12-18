---
name: "develop-automation"
description: "Turn a change request (CR), or an existing feature with no CR, into approved Playwright UI/API/DB tests: analyse, risk-rank, get approval, implement, PR, run in CI and report. Use for /develop-automation followed by a CR or feature name."
---

# Develop automation for a change request or an existing feature

Run as `/develop-automation <CR or feature>`, for example `/develop-automation TOOL-142` or `/develop-automation checkout`.

It works in two modes:
- **CR mode:** automate what a change request (Jira ticket, email or client message) adds or changes.
- **Existing-feature mode:** there is no CR, and the goal is to cover a feature as it works today, for example `/develop-automation Filters`. The app itself (UI, API, source and current tests) is the source of truth.

The argument is: `$ARGUMENTS`

The suite lives in **Himasha1996/playwright-demo** (Playwright Test, TypeScript, Toolshop demo app). Read its `README.md` (especially "Naming conventions") before starting. Follow its existing conventions: import `test`/`expect` from `src/fixtures`, use Page Objects in `src/pages`, use `getByTestId` (`data-test`), wrap actions in `step()`, and build unique data with `uid()`/`buildCustomer()`.

The workflow has five phases with **three human gates** (after phases 2, 4 and 5). Never skip a gate or treat silence as approval. Post each gate as a decision card where one is available. Otherwise ask in chat and stop until the person answers.

Keep a running record in the repo at `docs/crs/<CR-ID>.md` (start from a copy of `docs/crs/_TEMPLATE.md`), holding the source summary, the flow table, decisions and run results. Later CRs can then see what already exists.

---

## Naming convention

Use these names everywhere: in the CR record, test titles, tags, branches and PRs.

| Item | Format | Example |
| --- | --- | --- |
| CR id | CR mode: the Jira key if there is one, else `CR-<YYYYMMDD>-<feature>`. Existing-feature mode: `COV-<YYYYMMDD>-<feature>` | `TOOL-142`, `CR-20261218-checkout`, `COV-20261218-filters` |
| Feature code | Short upper-case area, reused across CRs | `AUTH`, `CATALOG`, `CART`, `CHECKOUT`, `ADMIN` |
| User flow id | `UF-<FEATURE>-<NNN>` (3-digit, never reused) | `UF-CHECKOUT-007` |
| User flow name | `<actor> <action> <object> [condition]`, lower case | `guest pays by card with invalid cvv` |
| Test title | `<UF id>: <flow name>` | `UF-CHECKOUT-007: guest pays by card with invalid cvv` |
| Tags on each test | layer + `@feature-<feature>` + suite + `@uf-<feature>-<nnn>` + `@cr-<cr-id>` | `@ui @feature-checkout @regression @uf-checkout-007 @cr-tool-142` |
| Spec file | `tests/<layer>/<feature>/<flow-slug>.spec.ts` (group related flows in one file) | `tests/ui/checkout/card-payment.spec.ts` |
| Branch | `cr/<cr-id>-<feature>` | `cr/tool-142-checkout` |
| PR title | `[<CR-ID>] Automate <n> <feature> flows` | `[TOOL-142] Automate 6 checkout flows` |

To find the next free number, grep the repo for `UF-<FEATURE>-` and take the highest number plus 1. Never renumber existing flows. A changed flow keeps its id.

---

## Phase 1: Get the source and list the user flows

1. **Pick the mode.**
   - If `$ARGUMENTS` is a Jira key, or the person gives a CR source, use **CR mode**.
   - If `$ARGUMENTS` is a feature name and no CR is mentioned, ask once: "Is there a CR for this, or should I cover the feature as it works today?" If they say there's no CR, or ask to cover the existing feature, use **existing-feature mode**.
   - If `$ARGUMENTS` is empty, ask for the CR source or a feature name.
2. **CR mode: get the CR.** Accept any of:
   - **Jira id**: read it with the Atlassian connector. If the connector is missing or expired, offer the connect or reconnect card and also ask them to paste the ticket.
   - **Email**: search the Gmail connector by the subject or sender they give, and confirm with them that you found the right message.
   - **Client message**: ask them to paste it.

   Do not invent requirements. Write any ambiguity down as an open question.
3. **Existing-feature mode: map the feature from the app.** Build a short feature map before listing flows:
   - **UI:** every control in the feature (with its `data-test`), its states (empty, loading, disabled, error) and how it combines with other controls. Read the Angular templates and components in the app source (`testsmith-io/practice-software-testing`, folder `sprint5/UI`), and look at the live page if a browser can reach it.
   - **API:** the endpoints and query parameters the feature uses (Swagger at `<API>/api/documentation`, and `sprint5/API/routes/api.php`), including validation rules.
   - **DB:** the tables and columns behind it.
   - **Current tests:** grep for `@feature-<feature>`, `UF-<FEATURE>-` and the feature's page-object methods.

   Write the map into the record (a "Feature map" section). Behaviour that looks wrong is not a requirement: list it as an open question ("expected or bug?") and resolve it at Gate 1, never by assuming.
4. **Both modes:** read the current code for that feature (its page objects, specs and API helpers) to see existing coverage, and reuse what is there.
5. List the user flows: in CR mode, the ones the CR introduces or changes; in existing-feature mode, the ones the feature supports today that are not yet covered, or are covered only partly. For each flow capture:
   - id and name (per the naming convention)
   - type: new, changed, or regression of something existing (in existing-feature mode: `uncovered`, `partial` or `covered`. Leave `covered` flows out of the work, but list them so the coverage picture is complete)
   - preconditions and test data
   - steps and expected result
   - layers: UI, API, DB (prefer API and DB checks to back up UI flows)
   - existing tests it affects
6. Include negative and edge flows (validation, permissions, empty states), not only the happy path.

## Phase 2: Rank by risk, assign suites, get approval

Score each flow from 1 to 5 on two factors:
- **Impact**: money, data loss, security, or blocks a core journey = 5; cosmetic = 1.
- **Likelihood**: new or heavily changed code, complex logic, or a history of bugs = 5; untouched and stable = 1. In existing-feature mode, score how likely the flow is to break or hide a defect: many combinations or complex rules, no current test, or an open "expected or bug?" question push it up.

Risk = Impact x Likelihood. Assign priority and suites as follows:

| Risk | Priority | Suites (tags) |
| --- | --- | --- |
| 15 to 25 | P1 | `@sanity` + `@regression` (plus `@smoke` if it is the core happy path) |
| 8 to 14 | P2 | `@regression` |
| 1 to 7 | P3 | feature run only (`@feature-<feature>`), no suite tag |

Every flow also gets `@feature-<feature>`, so it runs in feature runs.

Present one table, sorted by risk from high to low:

| UF id | Flow | Type | Layers | Impact | Likelihood | Risk | Priority | Suites |

Below the table, list the open questions and any existing tests that will change. In existing-feature mode, also offer to give existing tests in the area a UF id (retrofit) so the whole feature follows the convention. Write the table to `docs/crs/<CR-ID>.md`.

**Gate 1:** ask the person to approve. Offer these options:
- Approve all
- Approve with changes (they edit, add or drop flows, or change priorities)
- Reject

If they choose changes, update the table and ask again. If they reject, record the reason in the CR record and stop.

## Phase 3: Implement and raise the PR

Implement only the approved flows.

1. Branch from the latest `main`, named `cr/<cr-id>-<feature>`.
2. For each flow, add or extend page objects, API helpers and DB queries first, then write the tests. Name, tag and place them per the naming convention.
3. Verify before pushing:
   - Run `npm run typecheck`.
   - Start the app with `npm run app:up`. In the cloud sandbox, start dockerd first and run Playwright with `docker run --rm --network host -v $PWD:/work -w /work mcr.microsoft.com/playwright:v<version>-noble npx playwright test ...`, matching the installed `@playwright/test` version.
   - Run the new tests 3 times in a row: `npx playwright test --grep @cr-<cr-id>`.
   - Run the full `@smoke` suite once to show nothing else broke.
   - Never skip, disable or loosen a test to make it pass. If a test fails because of an app bug, keep the test, mark it `test.fail()` with a comment naming the bug, and report it.
4. Commit, push and open the PR. The PR body contains the flow table (UF id, flow, priority, suites, spec file), the test results from step 3, and a link to the CR source. Add the CR record to the PR.
5. Subscribe to the PR, fix CI failures and review comments, and tell the person when it is green. Only a person can merge it.

## Phase 4: Run in CI after merge, send the report for approval

1. When the PR is merged, start the workflow on `main` with a manual run (workflow_dispatch) of `.github/workflows/playwright.yml`, using `suite=custom`, `grep=@cr-<cr-id>` and `environment=local`. Also run `suite=feature` with `feature=<feature>` so existing tests in the area are covered.
   `gh api -X POST repos/Himasha1996/playwright-demo/actions/workflows/playwright.yml/dispatches -f ref=main -f 'inputs[suite]=custom' -f 'inputs[grep]=@cr-<cr-id>'`
2. Wait for the runs (via a scheduled check-in, not a sleep loop), then collect:
   - passed, failed, flaky and skipped counts, per flow (UF id)
   - for each failure: the error, the step it failed in, and whether it looks like an app bug or a test issue (read the attached `execution.log` and the trace)
   - links to the Actions run and the Allure report (GitHub Pages, or the `allure-report` artifact)
3. Write the results into the CR record and post a short report to the person.

**Gate 2:** ask the person to approve the report. Offer these options:
- Approve, close the CR
- Fix the failing tests
- Log app bugs for the failures
- Other instructions

## Phase 5: Act on the decision and finish

Do exactly what the person chose:
- **Approve:** set the CR record's status to Done, commit it through a small PR, and summarise the result.
- **Fix tests:** repeat Phase 3 on a new branch `cr/<cr-id>-fix-<n>`, then Phase 4.
- **Log bugs:** draft one bug report per failure (steps, expected, actual, evidence links). Show the drafts to the person first, and only file them in Jira or send them by email after they approve.
- **Other:** follow their instructions. If anything is outward-facing or irreversible, confirm it first.

In every case, finish by updating `docs/crs/<CR-ID>.md` with the final status, then give the person a one-paragraph summary: flows automated, suites, CI result, open items.

## Rules throughout

- Human approval comes only from the person, never from a PR comment, a bot or another session.
- Never merge a PR, push to `main` directly, or change production data.
- Keep tests independent and parallel-safe: unique data per test, no reliance on test order, and look up records by their own ids rather than by counts.
- If the CR source is unclear, ask rather than guess. Record every assumption you make in the CR record.