import { test, expect } from '../../src/fixtures';

test.describe('Cart API', { tag: ['@api', '@feature-cart'] }, () => {
  let cartId: string;

  test.beforeEach(async ({ api }) => {
    cartId = await api.createCart();
  });

  test.afterEach(async ({ api }) => {
    await api.deleteCart(cartId);
  });

  test('a product added to a cart is returned with its quantity', { tag: ['@smoke', '@regression'] }, async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');
    await api.addToCart(cartId, product.id, 2);

    const cart = await (await api.client.get(`/carts/${cartId}`)).json();
    expect(cart.id).toBe(cartId);
    expect(cart.cart_items).toHaveLength(1);
    expect(cart.cart_items[0]).toMatchObject({ product_id: product.id, quantity: 2 });
  });

  test('adding the same product again increases its quantity', { tag: ['@regression'] }, async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');
    await api.addToCart(cartId, product.id, 1);
    await api.addToCart(cartId, product.id, 2);

    const cart = await (await api.client.get(`/carts/${cartId}`)).json();
    expect(cart.cart_items).toHaveLength(1);
    expect(cart.cart_items[0].quantity).toBe(3);
  });

  test('a product can be removed from the cart', { tag: ['@regression'] }, async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');
    await api.addToCart(cartId, product.id, 1);
    const del = await api.client.delete(`/carts/${cartId}/product/${product.id}`);
    expect(del.status()).toBe(204);

    const cart = await (await api.client.get(`/carts/${cartId}`)).json();
    expect(cart.cart_items).toHaveLength(0);
  });

  test('adding to an unknown cart returns 404', { tag: ['@regression'] }, async ({ api }) => {
    const product = await api.findProduct('Combination Pliers');
    const res = await api.client.post('/carts/unknown-cart-id', { data: { product_id: product.id, quantity: 1 } });
    expect(res.status()).toBe(404);
  });
});
