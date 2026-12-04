import { test, expect } from '../../src/fixtures';
import { buildCustomer } from '../../src/utils/data';

test.describe('Customer data in the database', { tag: ['@db', '@feature-auth'] }, () => {
  test('a customer registered via the API is stored correctly', { tag: ['@sanity', '@regression'] }, async ({ api, db }) => {
    const customer = buildCustomer();
    const created = await api.register(customer);

    const row = await db.one('SELECT id, first_name, last_name, email, city, country, dob, role, enabled, password FROM users WHERE email = ?', [customer.email]);
    expect(row, `users row for ${customer.email}`).toBeTruthy();
    expect(row).toMatchObject({
      first_name: customer.first_name,
      last_name: customer.last_name,
      city: customer.address.city,
      country: customer.address.country,
      role: 'user',
      enabled: 1,
    });
    expect(String(row!.id).toLowerCase()).toBe(created.id.toLowerCase());
    expect(new Date(row!.dob).toISOString().slice(0, 10)).toBe(customer.dob);
  });

  test('passwords are stored hashed, never in plain text', { tag: ['@regression'] }, async ({ api, db }) => {
    const customer = buildCustomer();
    await api.register(customer);
    const row = await db.one('SELECT password FROM users WHERE email = ?', [customer.email]);
    expect(row!.password).not.toBe(customer.password);
    expect(row!.password).toMatch(/^\$2[aby]\$\d{2}\$/); // bcrypt
  });

  test('a customer registered via the UI is stored in the database (UI + DB)', { tag: ['@regression'] }, async ({ registerPage, page, db }) => {
    const customer = buildCustomer();
    await registerPage.open();
    await registerPage.register(customer);
    await expect(page).toHaveURL(/\/auth\/login$/);

    const row = await db.one('SELECT email, first_name, last_name FROM users WHERE email = ?', [customer.email]);
    expect(row).toEqual({ email: customer.email, first_name: customer.first_name, last_name: customer.last_name });
  });

  test('email addresses are unique', { tag: ['@regression'] }, async ({ db }) => {
    const dups = await db.query('SELECT email, COUNT(*) AS n FROM users GROUP BY email HAVING n > 1');
    expect(dups).toEqual([]);
  });
});
