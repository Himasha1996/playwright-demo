import { test, expect } from '../../src/fixtures';
import { uid } from '../../src/utils/data';

test.describe('Brands API', { tag: ['@api', '@feature-admin'] }, () => {
  test('GET /brands lists brands with id, name and slug', { tag: ['@smoke', '@regression'] }, async ({ api }) => {
    const res = await api.client.get('/brands');
    expect(res.status()).toBe(200);
    const brands = await res.json();
    expect(brands.length).toBeGreaterThan(0);
    for (const b of brands) expect(b).toEqual(expect.objectContaining({ id: expect.any(String), name: expect.any(String), slug: expect.any(String) }));
  });

  test('a brand can be created, updated and deleted (CRUD)', { tag: ['@regression'] }, async ({ api, adminToken }) => {
    const id = uid();
    const name = `PW Brand ${id}`;
    const slug = `pw-brand-${id}`;

    const created = await api.client.post('/brands', { data: { name, slug }, token: adminToken });
    expect(created.status()).toBe(201);
    const brand = await created.json();
    expect(brand).toMatchObject({ name, slug });

    const fetched = await api.client.get(`/brands/${brand.id}`);
    expect(await fetched.json()).toMatchObject({ id: brand.id, name, slug });

    const updated = await api.client.put(`/brands/${brand.id}`, { data: { name: `${name} v2`, slug }, token: adminToken });
    expect(updated.status()).toBe(200);
    expect((await (await api.client.get(`/brands/${brand.id}`)).json()).name).toBe(`${name} v2`);

    const deleted = await api.client.delete(`/brands/${brand.id}`, { token: adminToken });
    expect(deleted.status()).toBe(204);
    expect((await api.client.get(`/brands/${brand.id}`)).status()).toBe(404);
  });

  test('creating a brand with a duplicate slug returns 409', { tag: ['@regression'] }, async ({ api, adminToken }) => {
    const [existing] = await (await api.client.get('/brands')).json();
    const res = await api.client.post('/brands', { data: { name: `Dup ${uid()}`, slug: existing.slug }, token: adminToken });
    expect(res.status()).toBe(409);
  });
});
