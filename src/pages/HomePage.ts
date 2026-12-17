import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { step } from '../utils/step';

/** Product overview: search, filters, sorting and the product grid. */
export class HomePage extends BasePage {
  readonly searchInput: Locator;
  readonly searchSubmit: Locator;
  readonly searchTerm: Locator;
  readonly noResults: Locator;
  readonly sort: Locator;
  readonly productCards: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;

  constructor(page: Page) {
    super(page);
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
    this.searchTerm = page.getByTestId('search-term');
    this.noResults = page.getByTestId('no-results');
    this.sort = page.getByTestId('sort');
    this.productCards = page.locator('a[data-test^="product-"]');
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
  }

  async open(): Promise<void> {
    await step('Open home page', async () => {
      await this.page.goto('/');
      await this.productNames.first().waitFor();
    });
  }

  /** Waits for the product grid to finish reloading after a search, filter or sort. */
  private async waitForGrid(trigger: () => Promise<unknown>): Promise<void> {
    // The app fetches products with GET or the HTTP QUERY method, so match on path only.
    const reload = this.page.waitForResponse(
      (r) => /\/products(\/search)?$/.test(new URL(r.url()).pathname) && r.request().method() !== 'OPTIONS',
    );
    await trigger();
    await reload;
    await this.page.locator('[data-test="search_completed"], [data-test="filter_completed"], [data-test="sorting_completed"]').first().waitFor();
  }

  async scrollToSearch(): Promise<void> {
    await step('Scroll down to the search bar', async () => {
      await this.searchInput.scrollIntoViewIfNeeded();
    });
  }

  async search(term: string): Promise<void> {
    await step(`Search for "${term}"`, async () => {
      await this.searchInput.fill(term);
      await this.waitForGrid(() => this.searchSubmit.click());
    });
  }

  async filterByCategory(name: string): Promise<void> {
    await step(`Filter by category "${name}"`, async () => {
      await this.waitForGrid(() => this.page.getByRole('checkbox', { name, exact: true }).check());
    });
  }

  async sortBy(option: 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc'): Promise<void> {
    await step(`Sort by ${option}`, async () => {
      await this.waitForGrid(() => this.sort.selectOption(option));
    });
  }

  async openProduct(name: string): Promise<void> {
    await step(`Open product "${name}"`, async () => {
      await this.productCards.filter({ has: this.page.getByTestId('product-name').getByText(name, { exact: true }) }).first().click();
    });
  }

  async names(): Promise<string[]> {
    return (await this.productNames.allInnerTexts()).map((n) => n.trim());
  }

  async prices(): Promise<number[]> {
    return (await this.productPrices.allInnerTexts()).map((p) => Number(p.replace(/[^0-9.]/g, '')));
  }
}
