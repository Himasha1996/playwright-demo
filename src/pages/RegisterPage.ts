import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { step } from '../utils/step';
import { NewCustomer } from '../utils/data';

export class RegisterPage extends BasePage {
  readonly submit: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    super(page);
    this.submit = page.getByTestId('register-submit');
    this.error = page.getByTestId('register-error');
  }

  async open(): Promise<void> {
    await step('Open registration page', async () => {
      await this.page.goto('/auth/register');
      await this.page.getByTestId('first-name').waitFor();
    });
  }

  async register(c: NewCustomer): Promise<void> {
    await step(`Register ${c.email}`, async () => {
      const t = (id: string) => this.page.getByTestId(id);
      await t('first-name').fill(c.first_name);
      await t('last-name').fill(c.last_name);
      await t('dob').fill(c.dob);
      await t('country').selectOption(c.address.country);
      await t('postal_code').fill(c.address.postal_code);
      await t('house_number').fill(c.address.house_number);
      await t('street').fill(c.address.street);
      await t('city').fill(c.address.city);
      await t('state').fill(c.address.state);
      await t('phone').fill(c.phone);
      await t('email').fill(c.email);
      await t('password').fill(c.password);
      await this.submit.click();
    });
  }
}
