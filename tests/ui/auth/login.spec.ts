import { test, expect } from '../../../src/fixtures';
import { env } from '../../../src/config/env';

test.describe('Login', { tag: ['@ui', '@feature-auth'] }, () => {
  test('customer can log in with valid credentials', { tag: ['@smoke', '@sanity', '@regression'] }, async ({ loginPage, page }) => {
    await loginPage.open();
    await loginPage.login(env.customer.email, env.customer.password);
    await expect(page).toHaveURL(/\/account$/);
    await expect(loginPage.pageTitle).toHaveText('My account');
    await expect(loginPage.navMenu).toContainText('Jane Doe');
  });

  test('wrong password shows an error and stays on login', { tag: ['@sanity', '@regression'] }, async ({ loginPage, page }) => {
    await loginPage.open();
    await loginPage.login(env.customer.email, 'Wrong-Password-123');
    await expect(loginPage.error).toHaveText('Invalid email or password');
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('empty form shows required-field errors', { tag: ['@regression'] }, async ({ loginPage, page }) => {
    await loginPage.open();
    await loginPage.submit.click();
    await expect(page.getByTestId('email-error')).toContainText('Email is required');
    await expect(page.getByTestId('password-error')).toContainText('Password is required');
  });

  test('customer can sign out', { tag: ['@regression'] }, async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.login(env.customer.email, env.customer.password);
    await expect(loginPage.pageTitle).toHaveText('My account');
    await loginPage.signOut();
    await expect(loginPage.navSignIn).toBeVisible();
  });
});
