# <CR-ID>: <short title>

| Field | Value |
| --- | --- |
| CR id | <Jira key, CR-YYYYMMDD-feature, or COV-YYYYMMDD-feature for an existing feature> |
| Mode | CR / Existing feature |
| Feature | <FEATURE code, e.g. CHECKOUT> |
| Source | <Jira link / email subject and date / client message / "existing feature"> |
| Requested by | <name> |
| Status | Analysis / Awaiting flow approval / In progress / PR open / Awaiting report approval / Done / Rejected |
| Branch / PR | <cr/cr-id-feature> / <PR link> |

## Summary

<2-3 sentences: what the CR changes, in plain words.>

## Feature map (existing-feature mode)

- UI controls and states: <...>
- API endpoints and parameters: <...>
- DB tables: <...>
- Current tests: <...>

## User flows

Sorted by risk, high to low. Risk = Impact x Likelihood (each 1-5). P1 = 15-25, P2 = 8-14, P3 = 1-7.

| UF id | Flow | Type | Layers | Impact | Likelihood | Risk | Priority | Suites | Spec file |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UF-<FEATURE>-001 | <actor action object [condition]> | new / changed / regression / uncovered / partial | UI, API, DB | 5 | 4 | 20 | P1 | sanity, regression | tests/ui/<feature>/<flow-slug>.spec.ts |

## Open questions and assumptions

- <question or assumption, and who answered it>

## Existing tests affected

- <spec file and test title, and what changes>

## Decisions

| Date | Gate | Decision | By | Notes |
| --- | --- | --- | --- | --- |
| <YYYY-MM-DD> | Flow approval | Approved / Approved with changes / Rejected | <name> | |
| <YYYY-MM-DD> | Report approval | Approved / Fix tests / Log bugs / Other | <name> | |

## CI results

| Date | Run | Grep | Passed | Failed | Flaky | Skipped | Report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <YYYY-MM-DD> | <Actions run link> | @cr-<cr-id> | | | | | <Allure link> |

### Failures

| UF id | Step that failed | Error | App bug or test issue | Follow-up |
| --- | --- | --- | --- | --- |
