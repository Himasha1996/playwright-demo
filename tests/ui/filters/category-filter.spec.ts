import { test, expect } from '../../../src/fixtures';
import { expectGridToMatch } from '../../../src/utils/expect-grid';

test.describe('Category filter', { tag: ['@ui', '@feature-filters', '@cr-cov-20261218-filters'] }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });

  test('UF-FILTERS-001: shopper filters by a sub-category', { tag: ['@regression', '@uf-filters-001'] }, async ({ homePage, api }) => {
    const hammer = await api.category('Hammer', 'Hand Tools');

    await homePage.filterByCategory('Hammer');

    const listing = await api.listing({ by_category: hammer.id });
    expect(listing.total).toBeGreaterThan(0);
    await expectGridToMatch(homePage, listing);
    for (const product of listing.data) expect(product.category.id).toBe(hammer.id);
  });

  test('UF-FILTERS-002: shopper selects a parent category and sees products from all its sub-categories', { tag: ['@sanity', '@regression', '@uf-filters-002'] }, async ({ homePage, api }) => {
    const handTools = await api.category('Hand Tools');
    const subIds = handTools.sub_categories.map((c) => c.id);

    await homePage.filterByCategory('Hand Tools');

    for (const sub of handTools.sub_categories) {
      await expect(homePage.categoryCheckbox(sub.name), `sub-category "${sub.name}" is ticked`).toBeChecked();
    }
    const listing = await api.listing({ by_category: [handTools.id, ...subIds].join(',') });
    expect(listing.total).toBeGreaterThan(0);
    await expectGridToMatch(homePage, listing);
    for (const product of listing.data) expect(subIds).toContain(product.category.id);
  });

  test('UF-FILTERS-003: shopper clears a category filter and sees the full list again', { tag: ['@regression', '@uf-filters-003'] }, async ({ homePage, api }) => {
    const unfiltered = await homePage.names();

    await homePage.filterByCategory('Hammer');
    expect(await homePage.names()).not.toEqual(unfiltered);

    await homePage.uncheckCategory('Hammer');
    await expect(homePage.categoryCheckbox('Hammer')).not.toBeChecked();
    await expectGridToMatch(homePage, await api.listing());
  });
});
