import { test, expect } from '../../../src/fixtures';
import { buildCustomer } from '../../../src/utils/data';

test.describe('Registration', { tag: ['@ui', '@feature-auth'] }, () => {
  test('new customer can register and then log in', { tag: ['@sanity', '@regression'] }, async ({ registerPage, loginPage, page }) => {
    const customer = buildCustomer();
    await registerPage.open();
    await registerPage.register(customer);
    await expect(page).toHaveURL(/\/auth\/login$/);

    await loginPage.login(customer.email, customer.password);
    await expect(loginPage.pageTitle).toHaveText('My account');
    await expect(loginPage.navMenu).toContainText(`${customer.first_name} ${customer.last_name}`);
  });

  test('registering with an existing email is rejected', { tag: ['@regression'] }, async ({ registerPage }) => {
    await registerPage.open();
    await registerPage.register(buildCustomer({ email: 'customer@practicesoftwaretesting.com' }));
    await expect(registerPage.error).toContainText('A customer with this email address already exists');
  });
});
