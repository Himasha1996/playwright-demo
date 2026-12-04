import { test, expect } from '../../src/fixtures';
import { env } from '../../src/config/env';
import { buildCustomer } from '../../src/utils/data';

test.describe('Users and auth API', { tag: ['@api', '@feature-auth'] }, () => {
  test('POST /users/login returns a bearer token', { tag: ['@smoke', '@sanity', '@regression'] }, async ({ api }) => {
    const res = await api.client.post('/users/login', { data: env.customer });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token_type).toBe('bearer');
    expect(body.access_token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(body.expires_in).toBeGreaterThan(0);
  });

  test('POST /users/login with a wrong password returns 401', { tag: ['@sanity', '@regression'] }, async ({ api }) => {
    const res = await api.client.post('/users/login', { data: { email: env.customer.email, password: 'Wrong-Password-1' } });
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });

  test('GET /users/me returns the logged-in customer', { tag: ['@regression'] }, async ({ api, customerToken }) => {
    const res = await api.client.get('/users/me', { token: customerToken });
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ email: env.customer.email, first_name: 'Jane', last_name: 'Doe' });
  });

  test('GET /users/me without a token returns 401', { tag: ['@regression'] }, async ({ api }) => {
    const res = await api.client.get('/users/me');
    expect(res.status()).toBe(401);
  });

  test('POST /users/register creates a customer who can log in', { tag: ['@regression'] }, async ({ api }) => {
    const customer = buildCustomer();
    const created = await api.register(customer);
    expect(created).toMatchObject({ email: customer.email, first_name: customer.first_name, last_name: customer.last_name });
    expect(created).not.toHaveProperty('password');

    const token = await api.login(customer.email, customer.password);
    const me = await (await api.client.get('/users/me', { token })).json();
    expect(me.id).toBe(created.id);
  });

  test('POST /users/register rejects a duplicate email with 409', { tag: ['@regression'] }, async ({ api }) => {
    const res = await api.client.post('/users/register', { data: buildCustomer({ email: env.customer.email }) });
    expect(res.status()).toBe(409);
    expect((await res.json()).email).toContain('A customer with this email address already exists.');
  });

  test('POST /users/register rejects a weak password with 422', { tag: ['@regression'] }, async ({ api }) => {
    const res = await api.client.post('/users/register', { data: buildCustomer({ password: 'weak' }) });
    expect(res.status()).toBe(422);
    expect(await res.json()).toHaveProperty('password');
  });
});
