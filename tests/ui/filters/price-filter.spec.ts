import { test, expect } from '../../../src/fixtures';
import { DEFAULT_PRICE_RANGE } from '../../../src/api/ToolshopApi';
import { expectGridToMatch } from '../../../src/utils/expect-grid';

test.describe('Price range filter', { tag: ['@ui', '@feature-filters', '@cr-cov-20261218-filters'] }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });

  test('UF-FILTERS-006: shopper narrows the price range with the slider', { tag: ['@sanity', '@regression', '@uf-filters-006'] }, async ({ homePage, api }) => {
    await expect.poll(() => homePage.priceRange()).toEqual(DEFAULT_PRICE_RANGE);

    await homePage.movePriceHandle('min', 'PageUp');
    await homePage.movePriceHandle('max', 'PageDown');

    const range = await homePage.priceRange();
    expect(range.min).toBeGreaterThan(DEFAULT_PRICE_RANGE.min);
    expect(range.max).toBeLessThan(DEFAULT_PRICE_RANGE.max);

    const listing = await api.listing(range);
    expect(listing.total).toBeGreaterThan(0);
    await expectGridToMatch(homePage, listing);
    for (const price of await homePage.prices()) {
      expect(price).toBeGreaterThanOrEqual(range.min);
      expect(price).toBeLessThanOrEqual(range.max);
    }
  });

  // Open question 1 in docs/crs/COV-20261218-filters.md: the default $1-$100 range hides
  // pricier products until the slider is widened. This test pins the current behaviour.
  test('UF-FILTERS-007: shopper sees products over $100 after widening the price range', { tag: ['@sanity', '@regression', '@uf-filters-007'] }, async ({ homePage, api, db }) => {
    const expensive = await db.query(
      'SELECT name FROM products WHERE is_rental = 0 AND price > ? ORDER BY price DESC',
      [DEFAULT_PRICE_RANGE.max],
    );
    expect(expensive.length, 'products over $100 in the database').toBeGreaterThan(0);
    const priciest = String(expensive[0].name);

    await homePage.search(priciest);
    await expect(homePage.noResults).toBeVisible();

    await homePage.movePriceHandle('max', 'End');
    const range = await homePage.priceRange();
    expect(range.max).toBeGreaterThan(DEFAULT_PRICE_RANGE.max);
    await expect(homePage.productNames.filter({ hasText: priciest })).toHaveCount(1);

    const listing = await api.listing({ ...range, q: priciest });
    await expectGridToMatch(homePage, listing);
  });

  test('UF-FILTERS-011: shopper resets the search and the price range returns to its default', { tag: ['@regression', '@uf-filters-011'] }, async ({ homePage, api }) => {
    await homePage.movePriceHandle('max', 'PageDown');
    expect((await homePage.priceRange()).max).toBeLessThan(DEFAULT_PRICE_RANGE.max);

    await homePage.resetSearch();

    await expect.poll(() => homePage.priceRange()).toEqual(DEFAULT_PRICE_RANGE);
    await expectGridToMatch(homePage, await api.listing());
  });
});
