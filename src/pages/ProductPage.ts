import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { step } from '../utils/step';

export class ProductPage extends BasePage {
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly description: Locator;
  readonly quantity: Locator;
  readonly increaseQuantity: Locator;
  readonly addToCartButton: Locator;
  readonly toast: Locator;

  constructor(page: Page) {
    super(page);
    this.name = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.description = page.getByTestId('product-description');
    this.quantity = page.getByTestId('quantity');
    this.increaseQuantity = page.getByTestId('increase-quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
    this.toast = page.getByRole('alert');
  }

  async open(productId: string): Promise<void> {
    await step(`Open product page ${productId}`, async () => {
      await this.page.goto(`/product/${productId}`);
      await this.name.waitFor();
    });
  }

  async addToCart(quantity = 1): Promise<void> {
    await step(`Add ${quantity} to cart`, async () => {
      await this.quantity.fill(String(quantity));
      await this.addToCartButton.click();
      await this.toast.filter({ hasText: /added to shopping cart/i }).waitFor();
    });
  }
}
