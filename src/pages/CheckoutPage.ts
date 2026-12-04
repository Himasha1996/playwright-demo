import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { step } from '../utils/step';
import { BILLING_ADDRESS } from '../utils/data';

/** Cart and the 4-step checkout wizard (cart, sign in, address, payment). */
export class CheckoutPage extends BasePage {
  readonly productTitles: Locator;
  readonly productQuantities: Locator;
  readonly linePrices: Locator;
  readonly cartTotal: Locator;
  readonly paymentMethod: Locator;
  readonly finish: Locator;
  readonly paymentSuccess: Locator;

  constructor(page: Page) {
    super(page);
    this.productTitles = page.getByTestId('product-title');
    this.productQuantities = page.getByTestId('product-quantity');
    this.linePrices = page.getByTestId('line-price');
    this.cartTotal = page.getByTestId('cart-total');
    this.paymentMethod = page.getByTestId('payment-method');
    this.finish = page.getByTestId('finish');
    this.paymentSuccess = page.getByTestId('payment-success-message');
  }

  async open(): Promise<void> {
    await step('Open cart', async () => {
      await this.page.goto('/checkout');
    });
  }

  row(productName: string): Locator {
    return this.page.locator('tbody tr').filter({ has: this.page.getByTestId('product-title').getByText(productName) });
  }

  async setQuantity(productName: string, quantity: number): Promise<void> {
    await step(`Set quantity of "${productName}" to ${quantity}`, async () => {
      const input = this.row(productName).getByTestId('product-quantity');
      await input.fill(String(quantity));
      await input.press('Tab');
    });
  }

  async removeProduct(productName: string): Promise<void> {
    await step(`Remove "${productName}" from cart`, async () => {
      await this.row(productName).locator('.btn-danger').click();
    });
  }

  async proceedFromCart(): Promise<void> {
    await step('Proceed from cart', () => this.page.getByTestId('proceed-1').click());
  }

  async proceedAsSignedIn(): Promise<void> {
    await step('Proceed as signed-in customer', () => this.page.getByTestId('proceed-2').click());
  }

  async confirmAddress(address: typeof BILLING_ADDRESS = BILLING_ADDRESS): Promise<void> {
    await step('Confirm billing address', async () => {
      const t = (id: string) => this.page.getByTestId(id);
      await t('country').selectOption(address.country);
      await t('postal_code').fill(address.postal_code);
      const lookup = this.page
        .waitForResponse((r) => r.url().includes('/postcode-lookup'), { timeout: 10_000 })
        .catch(() => null);
      await t('house_number').fill(address.house_number);
      await t('house_number').press('Tab');
      await lookup;
      await t('postcode-lookup-loading').waitFor({ state: 'hidden' });
      // Keep what the lookup filled in; only fill fields it left empty.
      for (const field of ['street', 'city', 'state'] as const) {
        if (!(await t(field).inputValue())) await t(field).fill(address[field]);
      }
      await t('proceed-3').click();
    });
  }

  async payWith(method: 'cash-on-delivery' | 'bank-transfer'): Promise<void> {
    await step(`Pay with ${method}`, async () => {
      await this.paymentMethod.selectOption(method);
      if (method === 'bank-transfer') {
        await this.page.getByTestId('bank_name').fill('Demo Bank');
        await this.page.getByTestId('account_name').fill('Auto Test');
        await this.page.getByTestId('account_number').fill('123456789');
      }
      await this.finish.click();
      await this.paymentSuccess.waitFor();
    });
  }

  /** Second click on Confirm places the order. Returns the invoice number shown to the customer. */
  async placeOrder(): Promise<string> {
    return step('Place order', async () => {
      await this.finish.click();
      const confirmation = this.page.locator('#order-confirmation');
      await confirmation.waitFor();
      const text = await confirmation.innerText();
      const invoiceNumber = text.match(/INV-\d+/)?.[0];
      if (!invoiceNumber) throw new Error(`No invoice number in confirmation: "${text}"`);
      return invoiceNumber;
    });
  }
}
