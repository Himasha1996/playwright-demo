import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { step } from '../utils/step';

export class LoginPage extends BasePage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;
  readonly registerLink: Locator;

  constructor(page: Page) {
    super(page);
    this.email = page.getByTestId('email');
    this.password = page.getByTestId('password');
    this.submit = page.getByTestId('login-submit');
    this.error = page.getByTestId('login-error');
    this.registerLink = page.getByTestId('register-link');
  }

  async open(): Promise<void> {
    await step('Open login page', async () => {
      await this.page.goto('/auth/login');
      await this.email.waitFor();
    });
  }

  async login(email: string, password: string): Promise<void> {
    await step(`Log in as ${email}`, async () => {
      await this.email.fill(email);
      await this.password.fill(password);
      await this.submit.click();
    });
  }
}
