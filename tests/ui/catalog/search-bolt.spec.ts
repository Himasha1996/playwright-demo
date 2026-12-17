import { test, expect } from '../../../src/fixtures';
import { env } from '../../../src/config/env';

// Product id of "Bolt Cutters" on the public site. The self-hosted copy generates its own ids
// when it seeds, so there the expected id is looked up through the API instead.
const PUBLIC_BOLT_CUTTERS_ID = '01MA0Z31FR945CRBC87G6VWR2W';

test.describe('Search for bolts', { tag: ['@ui', '@feature-catalog'] }, () => {
  test('searching "Bolt" shows 2 products and opens Bolt Cutters', { tag: ['@smoke', '@regression'] }, async ({ homePage, productPage, api, page }) => {
    const expectedId = env.name === 'public' ? PUBLIC_BOLT_CUTTERS_ID : (await api.findProduct('Bolt Cutters')).id;

    await homePage.open();
    await homePage.scrollToSearch();
    await homePage.search('Bolt');

    await expect(homePage.productNames).toHaveCount(2);
    expect((await homePage.names()).sort()).toEqual(['Bolt Cutters', 'Nuts and bolts']);

    await homePage.openProduct('Bolt Cutters');
    await expect(page).toHaveURL(new URL(`/product/${expectedId}`, env.uiBaseUrl).href);
    await expect(productPage.name).toHaveText('Bolt Cutters');
  });
});
