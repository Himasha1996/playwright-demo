import { test, expect } from '../../../src/fixtures';

const PRODUCT = 'Combination Pliers';

test.describe('Shopping cart', { tag: ['@ui', '@feature-cart'] }, () => {
  test('adding a product updates the cart badge and cart page', { tag: ['@smoke', '@sanity', '@regression'] }, async ({ api, productPage, checkoutPage }) => {
    const product = await api.findProduct(PRODUCT);
    await productPage.open(product.id);
    await productPage.addToCart(2);
    await expect(productPage.cartQuantity).toHaveText('2');

    await productPage.openCart();
    await expect(checkoutPage.row(product.name)).toBeVisible();
    await expect(checkoutPage.row(product.name).getByTestId('product-quantity')).toHaveValue('2');
    await expect(checkoutPage.cartTotal).toHaveText(`$${(product.price * 2).toFixed(2)}`);
  });

  test('changing quantity in the cart recalculates the total', { tag: ['@regression'] }, async ({ api, productPage, checkoutPage }) => {
    const product = await api.findProduct(PRODUCT);
    await productPage.open(product.id);
    await productPage.addToCart(1);
    await checkoutPage.open();
    await checkoutPage.setQuantity(product.name, 3);
    await expect(checkoutPage.cartTotal).toHaveText(`$${(product.price * 3).toFixed(2)}`);
  });

  test('deleting the only product empties the cart', { tag: ['@regression'] }, async ({ api, productPage, checkoutPage, page }) => {
    const product = await api.findProduct(PRODUCT);
    await productPage.open(product.id);
    await productPage.addToCart(1);
    await checkoutPage.open();
    await checkoutPage.removeProduct(product.name);
    await expect(checkoutPage.row(product.name)).toHaveCount(0);
    await expect(page.getByText('The cart is empty. Nothing to display.')).toBeVisible();
  });
});
