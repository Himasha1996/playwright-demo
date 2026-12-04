import { test, expect } from '../../../src/fixtures';

test.describe('Product details', { tag: ['@ui', '@feature-catalog'] }, () => {
  test('product page matches the API data (UI + API)', { tag: ['@sanity', '@regression'] }, async ({ api, productPage }) => {
    const product = await api.findProduct('Combination Pliers');
    await productPage.open(product.id);
    await expect(productPage.name).toHaveText(product.name);
    await expect(productPage.unitPrice).toHaveText(product.price.toFixed(2));
    await expect(productPage.description).toContainText(product.description.slice(0, 40));
  });

  test('clicking a product on the home page opens its details', { tag: ['@regression'] }, async ({ homePage, productPage, page }) => {
    await homePage.open();
    const firstName = (await homePage.names())[0];
    await homePage.openProduct(firstName);
    await expect(page).toHaveURL(/\/product\/\w+/);
    await expect(productPage.name).toHaveText(firstName);
  });
});
