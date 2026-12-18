import { test, expect } from '../../../src/fixtures';

// UF-FILTERS-012: the API's product filters return exactly what the database holds.
test.describe('Product filters API', { tag: ['@api', '@db', '@feature-filters', '@cr-cov-20261218-filters', '@uf-filters-012'] }, () => {
  test('UF-FILTERS-012: api filters by category and matches the db', { tag: ['@regression'] }, async ({ api, db }) => {
    const hammer = await api.category('Hammer', 'Hand Tools');
    const listing = await api.products({ by_category: hammer.id, is_rental: 'false' });
    const [row] = await db.query('SELECT COUNT(*) AS n FROM products WHERE category_id = ? AND is_rental = 0', [hammer.id]);
    expect(listing.total).toBe(Number(row.n));
    for (const p of listing.data) expect(p.category.id).toBe(hammer.id);
  });

  test('UF-FILTERS-012: api filters by brand and matches the db', { tag: ['@regression'] }, async ({ api, db }) => {
    const [, brand] = await api.brands();
    const listing = await api.products({ by_brand: brand.id, is_rental: 'false' });
    const [row] = await db.query('SELECT COUNT(*) AS n FROM products WHERE brand_id = ? AND is_rental = 0', [brand.id]);
    expect(listing.total).toBe(Number(row.n));
    for (const p of listing.data) expect(p.brand.id).toBe(brand.id);
  });

  test('UF-FILTERS-012: api filters by price range and matches the db', { tag: ['@regression'] }, async ({ api, db }) => {
    const listing = await api.products({ between: 'price,20,60', is_rental: 'false' });
    const [row] = await db.query('SELECT COUNT(*) AS n FROM products WHERE price BETWEEN 20 AND 60 AND is_rental = 0');
    expect(listing.total).toBe(Number(row.n));
    for (const p of listing.data) {
      expect(p.price).toBeGreaterThanOrEqual(20);
      expect(p.price).toBeLessThanOrEqual(60);
    }
  });

  test('UF-FILTERS-012: api eco filter returns only co2 rating A or B and matches the db', { tag: ['@regression'] }, async ({ api, db }) => {
    const listing = await api.products({ eco_friendly: 'true', is_rental: 'false' });
    const [row] = await db.query("SELECT COUNT(*) AS n FROM products WHERE UPPER(co2_rating) IN ('A','B') AND is_rental = 0");
    expect(listing.total).toBe(Number(row.n));
    for (const p of listing.data) expect(['A', 'B']).toContain(p.co2_rating.toUpperCase());
  });

  test('UF-FILTERS-012: api combines category and brand as both-must-match', { tag: ['@regression'] }, async ({ api, db }) => {
    const pliers = await api.category('Pliers', 'Hand Tools');
    const [, brand] = await api.brands();
    const listing = await api.products({ by_category: pliers.id, by_brand: brand.id, is_rental: 'false' });
    const [row] = await db.query(
      'SELECT COUNT(*) AS n FROM products WHERE category_id = ? AND brand_id = ? AND is_rental = 0',
      [pliers.id, brand.id],
    );
    expect(listing.total).toBe(Number(row.n));
  });
});
