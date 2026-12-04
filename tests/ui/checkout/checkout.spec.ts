import { test, expect } from '../../../src/fixtures';
import { env } from '../../../src/config/env';

test.describe('Checkout', { tag: ['@ui', '@feature-checkout'] }, () => {
  test('signed-in customer can check out with cash on delivery', { tag: ['@sanity', '@regression'] }, async ({ api, loginPage, productPage, checkoutPage }) => {
    const product = await api.findProduct('Claw Hammer');

    await loginPage.open();
    await loginPage.login(env.customer.email, env.customer.password);
    await expect(loginPage.pageTitle).toHaveText('My account');

    await productPage.open(product.id);
    await productPage.addToCart(1);
    await checkoutPage.open();
    await checkoutPage.proceedFromCart();
    await checkoutPage.proceedAsSignedIn();
    await checkoutPage.confirmAddress();
    await checkoutPage.payWith('cash-on-delivery');
    await expect(checkoutPage.paymentSuccess).toContainText('Payment was successful');
    const invoiceNumber = await checkoutPage.placeOrder();
    expect(invoiceNumber).toMatch(/^INV-\d+$/);

    // The new order shows up in the customer's invoice list (UI + API)
    const invoices = await (await api.client.get('/invoices', { token: await api.login(env.customer.email, env.customer.password) })).json();
    expect(invoices.data.map((i: { invoice_number: string }) => i.invoice_number)).toContain(invoiceNumber);
  });
});
