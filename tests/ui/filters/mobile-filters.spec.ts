import { test, expect } from '../../../src/fixtures';

test.describe('Filters on small screens', { tag: ['@ui', '@feature-filters', '@cr-cov-20261218-filters'] }, () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('UF-FILTERS-014: shopper on a small screen opens the filters panel with the filters button', { tag: ['@uf-filters-014'] }, async ({ homePage }) => {
    await homePage.open();

    await expect(homePage.filtersToggle).toBeVisible();
    await expect(homePage.categoryCheckbox('Hammer')).toBeHidden();

    await homePage.filtersToggle.click();
    await expect(homePage.filtersPanel).toBeVisible();
    await expect(homePage.categoryCheckbox('Hammer')).toBeVisible();
    // Bootstrap ignores a second click while the panel is still sliding open.
    await expect(homePage.filtersPanel).toHaveClass(/(^|\s)collapse show(\s|$)/);

    await homePage.filtersToggle.click();
    await expect(homePage.categoryCheckbox('Hammer')).toBeHidden();
  });
});
