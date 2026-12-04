import { test, expect } from '../../src/fixtures';
import { uid } from '../../src/utils/data';
import { env } from '../../src/config/env';

test.describe('Cart persistence', { tag: ['@db', '@feature-cart'] }, () => {
  test('cart items added via the API are persisted with the right quantity', { tag: ['@regression'] }, async ({ api, db }) => {
    const cartId = await api.createCart();
    const product = await api.findProduct('Combination Pliers');
    await api.addToCart(cartId, product.id, 3);

    const rows = await db.query('SELECT product_id, quantity FROM cart_items WHERE cart_id = ?', [cartId]);
    expect(rows).toEqual([{ product_id: product.id, quantity: 3 }]);

    await api.deleteCart(cartId);
    expect(await db.query('SELECT id FROM carts WHERE id = ?', [cartId])).toEqual([]);
    expect(await db.query('SELECT id FROM cart_items WHERE cart_id = ?', [cartId])).toEqual([]);
  });
});

test.describe('Brand persistence', { tag: ['@db', '@feature-admin'] }, () => {
  test('brand create, update and delete via the API are reflected in the DB', { tag: ['@regression'] }, async ({ api, db, adminToken }) => {
    const id = uid();
    const brand = await (await api.client.post('/brands', { data: { name: `DB Brand ${id}`, slug: `db-brand-${id}` }, token: adminToken })).json();
    expect(await db.one('SELECT name, slug FROM brands WHERE id = ?', [brand.id])).toEqual({ name: `DB Brand ${id}`, slug: `db-brand-${id}` });

    await api.client.put(`/brands/${brand.id}`, { data: { name: `DB Brand ${id} v2`, slug: `db-brand-${id}` }, token: adminToken });
    expect((await db.one('SELECT name FROM brands WHERE id = ?', [brand.id]))!.name).toBe(`DB Brand ${id} v2`);

    await api.client.delete(`/brands/${brand.id}`, { token: adminToken });
    expect(await db.query('SELECT id FROM brands WHERE id = ?', [brand.id])).toEqual([]);
  });
});

test.describe('Orders', { tag: ['@db', '@feature-checkout'] }, () => {
  test('an order placed in the UI creates an invoice in the DB (UI + DB)', { tag: ['@sanity', '@regression'] }, async ({ api, db, loginPage, productPage, checkoutPage }) => {
    const product = await api.findProduct('Claw Hammer');
    const customer = await db.one('SELECT id FROM users WHERE email = ?', [env.customer.email]);

    await loginPage.open();
    await loginPage.login(env.customer.email, env.customer.password);
    await expect(loginPage.pageTitle).toHaveText('My account');
    await productPage.open(product.id);
    await productPage.addToCart(2);
    await checkoutPage.open();
    await checkoutPage.proceedFromCart();
    await checkoutPage.proceedAsSignedIn();
    await checkoutPage.confirmAddress();
    await checkoutPage.payWith('cash-on-delivery');
    const invoiceNumber = await checkoutPage.placeOrder();

    // Look the order up by its invoice number: other tests may place orders for the same customer in parallel.
    const latest = await db.one(
      `SELECT i.status, i.total, ii.product_id, ii.quantity
         FROM invoices i JOIN invoice_items ii ON ii.invoice_id = i.id
        WHERE i.user_id = ? AND i.invoice_number = ?`,
      [customer!.id, invoiceNumber],
    );
    expect(latest, `invoice ${invoiceNumber} for the customer`).toBeTruthy();
    expect(latest).toMatchObject({ status: 'AWAITING_FULFILLMENT', product_id: product.id, quantity: 2 });
    expect(Number(latest!.total)).toBeCloseTo(product.price * 2, 2);
  });
});
