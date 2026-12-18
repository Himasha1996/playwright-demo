import { test, expect } from '../../../src/fixtures';

// Category filtering moved to tests/ui/filters/category-filter.spec.ts (UF-FILTERS-001).
test.describe('Product search and sorting', { tag: ['@ui', '@feature-catalog'] }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });

  test('home page lists products', { tag: ['@smoke', '@regression'] }, async ({ homePage }) => {
    await expect(homePage.productNames).toHaveCount(9);
    await expect(homePage.productNames.first()).not.toBeEmpty();
  });

  test('search returns only matching products', { tag: ['@smoke', '@sanity', '@regression'] }, async ({ homePage }) => {
    await homePage.search('Pliers');
    await expect(homePage.searchTerm).toHaveText('Pliers');
    const names = await homePage.names();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).toMatch(/pliers/i);
  });

  test('search with no match shows "no results"', { tag: ['@regression'] }, async ({ homePage }) => {
    await homePage.search('zzz-no-such-tool');
    await expect(homePage.noResults).toBeVisible();
    await expect(homePage.productNames).toHaveCount(0);
  });

  test('sorting by price low to high orders the grid', { tag: ['@regression'] }, async ({ homePage }) => {
    await homePage.sortBy('price,asc');
    const prices = await homePage.prices();
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('sorting by name Z to A orders the grid', { tag: ['@regression'] }, async ({ homePage }) => {
    await homePage.sortBy('name,desc');
    const names = await homePage.names();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
  });
});
