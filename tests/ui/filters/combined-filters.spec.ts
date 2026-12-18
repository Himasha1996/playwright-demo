import { test, expect } from '../../../src/fixtures';
import { expectGridToMatch } from '../../../src/utils/expect-grid';

test.describe('Combined filters', { tag: ['@ui', '@feature-filters', '@cr-cov-20261218-filters'] }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });

  test('UF-FILTERS-005: shopper combines a category and a brand filter', { tag: ['@sanity', '@regression', '@uf-filters-005'] }, async ({ homePage, api }) => {
    const pliers = await api.category('Pliers', 'Hand Tools');
    const [, brand] = await api.brands();

    await homePage.filterByCategory('Pliers');
    await homePage.filterByBrand(brand.name);

    const listing = await api.listing({ by_category: pliers.id, by_brand: brand.id });
    expect(listing.total, 'products matching both filters').toBeGreaterThan(0);
    await expectGridToMatch(homePage, listing);
    for (const product of listing.data) {
      expect(product.category.id).toBe(pliers.id);
      expect(product.brand.id).toBe(brand.id);
    }
    // Both filters apply together: fewer results than the category alone.
    expect(listing.total).toBeLessThan((await api.listing({ by_category: pliers.id })).total);
  });

  test('UF-FILTERS-009: shopper combines a search term with a category filter', { tag: ['@regression', '@uf-filters-009'] }, async ({ homePage, api }) => {
    const pliers = await api.category('Pliers', 'Hand Tools');

    await homePage.search('Pliers');
    await homePage.filterByCategory('Pliers');

    const listing = await api.listing({ q: 'Pliers', by_category: pliers.id });
    expect(listing.total).toBeGreaterThan(0);
    await expectGridToMatch(homePage, listing);
    for (const name of await homePage.names()) expect(name).toMatch(/pliers/i);
  });

  test('UF-FILTERS-013: shopper keeps the active filters when moving to the next page', { tag: ['@regression', '@uf-filters-013'] }, async ({ homePage, api }) => {
    const handTools = await api.category('Hand Tools');
    const ids = [handTools.id, ...handTools.sub_categories.map((c) => c.id)];
    const firstPage = await api.listing({ by_category: ids.join(',') });
    expect(firstPage.last_page, 'Hand Tools spans more than one page').toBeGreaterThan(1);

    await homePage.filterByCategory('Hand Tools');
    await homePage.goToNextPage();

    await expect(homePage.categoryCheckbox('Hand Tools')).toBeChecked();
    const secondPage = await api.listing({ by_category: ids.join(','), page: 2 });
    await expectGridToMatch(homePage, secondPage);
    for (const product of secondPage.data) expect(ids).toContain(product.category.id);
  });

  test('UF-FILTERS-010: shopper applies filters that match nothing and sees no results', { tag: ['@uf-filters-010'] }, async ({ homePage, api }) => {
    const drill = await api.category('Drill', 'Power Tools');
    expect((await api.listing({ q: 'Pliers', by_category: drill.id })).total).toBe(0);

    await homePage.search('Pliers');
    await homePage.filterByCategory('Drill');

    await expect(homePage.noResults).toBeVisible();
    await expect(homePage.productNames).toHaveCount(0);
  });
});
