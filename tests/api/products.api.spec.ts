import { test, expect } from '../../src/fixtures';
import { Page, Product } from '../../src/api/ToolshopApi';

test.describe('Products API', { tag: ['@api', '@feature-catalog'] }, () => {
  test('GET /products returns a paginated list', { tag: ['@smoke', '@sanity', '@regression'] }, async ({ api }) => {
    const page = await api.products({ page: 1 });
    expect(page.current_page).toBe(1);
    expect(page.data.length).toBeGreaterThan(0);
    expect(page.data.length).toBeLessThanOrEqual(page.per_page);
    expect(page.total).toBeGreaterThanOrEqual(page.data.length);
    for (const product of page.data) {
      expect(product).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          name: expect.any(String),
          price: expect.any(Number),
          in_stock: expect.any(Boolean),
          brand: expect.objectContaining({ id: expect.any(String), name: expect.any(String) }),
          category: expect.objectContaining({ id: expect.any(String), name: expect.any(String) }),
        }),
      );
      expect(product.price).toBeGreaterThan(0);
    }
  });

  test('GET /products/{id} returns the same product as the list', { tag: ['@sanity', '@regression'] }, async ({ api }) => {
    const [first] = (await api.products()).data;
    const product = await api.product(first.id);
    expect(product).toMatchObject({ id: first.id, name: first.name, price: first.price });
  });

  test('GET /products/{id} returns 404 for an unknown id', { tag: ['@regression'] }, async ({ api }) => {
    const res = await api.client.get('/products/00000000000000000000000000');
    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ message: 'Requested item not found' });
  });

  test('GET /products/search finds products by name', { tag: ['@regression'] }, async ({ api }) => {
    const res = await api.client.get('/products/search', { params: { q: 'hammer' } });
    expect(res.status()).toBe(200);
    const page: Page<Product> = await res.json();
    expect(page.data.length).toBeGreaterThan(0);
    for (const p of page.data) expect(p.name.toLowerCase()).toContain('hammer');
  });

  test('GET /products sorted by price ascending is ordered', { tag: ['@regression'] }, async ({ api }) => {
    const page = await api.products({ sort: 'price,asc' });
    const prices = page.data.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('GET /products filtered by category only returns that category', { tag: ['@regression'] }, async ({ api }) => {
    const tree = await (await api.client.get('/categories/tree')).json();
    const hammer = tree.flatMap((c: { sub_categories: { id: string; name: string }[] }) => c.sub_categories).find((c: { name: string }) => c.name === 'Hammer');
    expect(hammer, 'Hammer category').toBeTruthy();
    const page = await api.products({ by_category: hammer.id });
    expect(page.data.length).toBeGreaterThan(0);
    for (const p of page.data) expect(p.category.id).toBe(hammer.id);
  });
});
