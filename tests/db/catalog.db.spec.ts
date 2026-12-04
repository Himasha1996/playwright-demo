import { test, expect } from '../../src/fixtures';

test.describe('Catalog data in the database', { tag: ['@db', '@feature-catalog'] }, () => {
  test('product count in DB matches the API total', { tag: ['@smoke', '@sanity', '@regression'] }, async ({ api, db }) => {
    // The /products listing excludes rental products.
    const row = await db.one('SELECT COUNT(*) AS total FROM products WHERE is_rental = 0');
    const page = await api.products();
    expect(page.total).toBe(Number(row!.total));
  });

  test('API product details match the products table (API + DB)', { tag: ['@regression'] }, async ({ api, db }) => {
    const product = await api.findProduct('Combination Pliers');
    const row = await db.one(
      `SELECT p.name, p.price, b.name AS brand, c.name AS category
         FROM products p JOIN brands b ON b.id = p.brand_id JOIN categories c ON c.id = p.category_id
        WHERE p.id = ?`,
      [product.id],
    );
    expect(row).toMatchObject({ name: product.name, price: product.price, brand: product.brand.name, category: product.category.name });
  });

  test('every product references an existing brand and category', { tag: ['@sanity', '@regression'] }, async ({ db }) => {
    const orphans = await db.query(
      `SELECT p.id, p.name FROM products p
         LEFT JOIN brands b ON b.id = p.brand_id
         LEFT JOIN categories c ON c.id = p.category_id
        WHERE b.id IS NULL OR c.id IS NULL`,
    );
    expect(orphans, 'products with a missing brand or category').toEqual([]);
  });

  test('no product has a zero or negative price', { tag: ['@regression'] }, async ({ db }) => {
    const bad = await db.query('SELECT id, name, price FROM products WHERE price <= 0');
    expect(bad).toEqual([]);
  });
});
