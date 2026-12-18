import { test, expect } from '../../../src/fixtures';
import { expectGridToMatch } from '../../../src/utils/expect-grid';

test.describe('Eco-friendly filter', { tag: ['@ui', '@feature-filters', '@cr-cov-20261218-filters'] }, () => {
  test('UF-FILTERS-008: shopper shows only eco-friendly products', { tag: ['@regression', '@uf-filters-008'] }, async ({ homePage, api }) => {
    await homePage.open();
    await homePage.showOnlyEcoFriendly();

    const listing = await api.listing({ eco_friendly: true });
    expect(listing.total).toBeGreaterThan(0);
    await expectGridToMatch(homePage, listing);
    for (const product of listing.data) expect(product.is_eco_friendly, `${product.name} is eco-friendly`).toBe(true);
  });

  test('UF-FILTERS-015: shopper does not see the eco filter when the co2 scale is turned off', { tag: ['@uf-filters-015'] }, async ({ homePage, page }) => {
    await page.addInitScript(() => window.localStorage.setItem('CO2_SCALE_ENABLED', 'false'));
    await homePage.open();

    await expect(homePage.categoryCheckbox('Hammer')).toBeVisible();
    await expect(homePage.ecoFilter).toHaveCount(0);
  });
});
