import { test, expect } from '../../../src/fixtures';
import { expectGridToMatch } from '../../../src/utils/expect-grid';

test.describe('Brand filter', { tag: ['@ui', '@feature-filters', '@cr-cov-20261218-filters'] }, () => {
  test('UF-FILTERS-004: shopper filters by brand', { tag: ['@regression', '@uf-filters-004'] }, async ({ homePage, api }) => {
    const [, brand] = await api.brands();

    await homePage.open();
    await homePage.filterByBrand(brand.name);

    const listing = await api.listing({ by_brand: brand.id });
    expect(listing.total).toBeGreaterThan(0);
    await expectGridToMatch(homePage, listing);
    for (const product of listing.data) expect(product.brand.id).toBe(brand.id);
  });
});
