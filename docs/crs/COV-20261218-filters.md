# COV-20261218-filters: Cover the product filters sidebar

| Field | Value |
| --- | --- |
| CR id | COV-20261218-filters |
| Mode | Existing feature |
| Feature | FILTERS (`@feature-filters`) |
| Source | Existing feature, no CR: `/develop-automation Filters` (Shalika, 2026-12-18) |
| Requested by | Shalika |
| Status | In review (PR open) |
| Branch / PR | cr/cov-20261218-filters / not opened yet |

## Summary

Cover the filters sidebar on the product overview page (home page) of practicesoftwaretesting.com as it works today: category, brand, price range and eco-friendly filters, how they combine with each other, with search and with paging, and the API behind them. Sorting lives in the same sidebar but is already covered and is out of scope.

## Feature map (existing-feature mode)

- **UI** (`sprint5/UI/src/app/products/overview`):
  - Category tree: a checkbox per category, `data-test="category-<id>"`. Ticking a top-level category also ticks all its sub-categories.
  - Brand checkboxes: `data-test="brand-<id>"`.
  - Price range slider (ngx-slider): range 0 to 200, default 1 to 100. Filtering happens when the handle is released.
  - Eco-friendly checkbox: `data-test="eco-friendly-filter"`. Shown only when `localStorage.CO2_SCALE_ENABLED` is not `false`.
  - On small screens, a "Filters" link-button (`a[data-test="filters"]`) opens and closes the sidebar (Bootstrap collapse on `#filters`, which also carries `data-test="filters"`).
  - The grid state is exposed as `data-test="filter_started"` and then `filter_completed`. Empty results show `data-test="no-results"`.
  - The search "X" button resets the price range to 1 to 100.
- **API**: `GET` or `QUERY /products` with `by_category` (comma-separated ids), `by_brand`, `between=price,<min>,<max>`, `eco_friendly=true`, `is_rental=false`, `page`. Each listing request from the UI always includes `between=price,<min>,<max>`.
- **DB**: `products` (price, brand_id, category_id, is_rental, co2_rating), `categories` (parent_id), `brands`.
- **Current tests**: `tests/ui/catalog/search.spec.ts` "filtering by category shows only that category" (Hammer sub-category), `tests/api/products.api.spec.ts` "GET /products filtered by category". Neither has a UF id.

## User flows

Sorted by risk, high to low. Risk = Impact x Likelihood (each 1-5). P1 = 15-25, P2 = 8-14, P3 = 1-7.

| UF id | Flow | Type | Layers | Impact | Likelihood | Risk | Priority | Suites | Spec file |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UF-FILTERS-002 | shopper selects a parent category and sees products from all its sub-categories | uncovered | UI, API | 4 | 4 | 16 | P1 | sanity, regression | tests/ui/filters/category-filter.spec.ts |
| UF-FILTERS-005 | shopper combines a category and a brand filter | uncovered | UI, API | 4 | 4 | 16 | P1 | sanity, regression | tests/ui/filters/combined-filters.spec.ts |
| UF-FILTERS-006 | shopper narrows the price range with the slider | uncovered | UI, API | 4 | 4 | 16 | P1 | sanity, regression | tests/ui/filters/price-filter.spec.ts |
| UF-FILTERS-007 | shopper sees products over $100 after widening the price range | uncovered | UI, API, DB | 4 | 4 | 16 | P1 | sanity, regression | tests/ui/filters/price-filter.spec.ts |
| UF-FILTERS-004 | shopper filters by brand | uncovered | UI, API | 4 | 3 | 12 | P2 | regression | tests/ui/filters/brand-filter.spec.ts |
| UF-FILTERS-012 | api returns only products matching category, brand, price and eco filters, consistent with the db | uncovered | API, DB | 4 | 3 | 12 | P2 | regression | tests/api/filters/product-filters.api.spec.ts |
| UF-FILTERS-013 | shopper keeps the active filters when moving to the next page | uncovered | UI | 3 | 4 | 12 | P2 | regression | tests/ui/filters/combined-filters.spec.ts |
| UF-FILTERS-003 | shopper clears a category filter and sees the full list again | uncovered | UI | 3 | 3 | 9 | P2 | regression | tests/ui/filters/category-filter.spec.ts |
| UF-FILTERS-008 | shopper shows only eco-friendly products | uncovered | UI, API | 3 | 3 | 9 | P2 | regression | tests/ui/filters/eco-filter.spec.ts |
| UF-FILTERS-009 | shopper combines a search term with a category filter | uncovered | UI | 3 | 3 | 9 | P2 | regression | tests/ui/filters/combined-filters.spec.ts |
| UF-FILTERS-011 | shopper resets the search and the price range returns to its default | uncovered | UI | 3 | 3 | 9 | P2 | regression | tests/ui/filters/price-filter.spec.ts |
| UF-FILTERS-001 | shopper filters by a sub-category | partial (retrofit) | UI, API | 4 | 2 | 8 | P2 | regression | tests/ui/filters/category-filter.spec.ts |
| UF-FILTERS-010 | shopper applies filters that match nothing and sees no results | uncovered | UI | 2 | 3 | 6 | P3 | feature only | tests/ui/filters/combined-filters.spec.ts |
| UF-FILTERS-014 | shopper on a small screen opens the filters panel with the filters button | uncovered | UI | 2 | 2 | 4 | P3 | feature only | tests/ui/filters/mobile-filters.spec.ts |
| UF-FILTERS-015 | shopper does not see the eco filter when the co2 scale is turned off | uncovered | UI | 1 | 2 | 2 | P3 | feature only | tests/ui/filters/eco-filter.spec.ts |

Covered and out of scope: sorting (name and price), covered by `tests/ui/catalog/search.spec.ts` and `tests/api/products.api.spec.ts`.

## Open questions and assumptions

1. **Expected or bug?** The price slider defaults to $1-$100, and every listing request sends that range. On the self-hosted copy, 5 of the 50 products cost more than $100 (e.g. Cordless Drill 20V) and never appear until the slider is widened. UF-FILTERS-007 is written to the current behaviour unless told otherwise.
2. Selecting two brands, or two categories, is assumed to mean "either" (OR), and category plus brand to mean "both" (AND). Tests will assert this.
3. Product ids and counts differ between the public site and the self-hosted copy, so tests read expected products from the API or DB rather than hard-coding them.
4. Moving the slider handles is done with the keyboard (PageUp/PageDown/End on the focused handle), which is more stable than dragging the mouse.
5. Found while implementing: the eco-friendly checkbox, the price slider and the search reset button reload the grid without setting the `filter_completed`/`search_completed` marker that category and brand filters set. Tests wait for the products response instead. Not treated as a bug.

## Existing tests affected

- `tests/ui/catalog/search.spec.ts` "filtering by category shows only that category": moved into `tests/ui/filters/category-filter.spec.ts` as UF-FILTERS-001 (retrofit) and now checks the grid against the API instead of matching "hammer" in names.

## Decisions

| Date | Gate | Decision | By | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-18 | 1. Flow approval | Approved all 15 flows | Shalika | |

## Local verification (before PR)

| Date | Run | Result |
| --- | --- | --- |
| 2026-12-18 | `--grep @cr-cov-20261218-filters`, Chromium, 3 runs in a row | 19/19 passed each time |
| 2026-12-18 | Same, Chromium + Firefox + WebKit | 47/47 passed |
| 2026-12-18 | `@smoke` + `@feature-catalog` | 23/23 passed |

## CI results

| Date | Run | Grep | Passed | Failed | Flaky | Skipped | Report |
| --- | --- | --- | --- | --- | --- | --- | --- |
