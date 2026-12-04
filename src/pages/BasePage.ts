import { Page, Locator } from '@playwright/test';
import { step } from '../utils/step';

/** Shared header/navigation and helpers. Locators use the app's data-test attributes (see testIdAttribute in config). */
export abstract class BasePage {
  readonly navSignIn: Locator;
  readonly navMenu: Locator;
  readonly navSignOut: Locator;
  readonly navCart: Locator;
  readonly cartQuantity: Locator;
  readonly pageTitle: Locator;

  constructor(readonly page: Page) {
    this.navSignIn = page.getByTestId('nav-sign-in');
    this.navMenu = page.getByTestId('nav-menu');
    this.navSignOut = page.getByTestId('nav-sign-out');
    this.navCart = page.getByTestId('nav-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.pageTitle = page.getByTestId('page-title');
  }

  async signOut(): Promise<void> {
    await step('Sign out', async () => {
      await this.navMenu.click();
      await this.navSignOut.click();
    });
  }

  async openCart(): Promise<void> {
    await step('Open cart', async () => {
      await this.navCart.click();
    });
  }
}
