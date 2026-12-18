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
  readonly searchReset: Locator;
  readonly ecoFilter: Locator;
  readonly priceMinHandle: Locator;
  readonly priceMaxHandle: Locator;
  readonly nextPageButton: Locator;
  readonly filtersToggle: Locator;
  readonly filtersPanel: Locator;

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
    this.searchReset = page.getByTestId('search-reset');
    this.ecoFilter = page.getByTestId('eco-friendly-filter');
    this.priceMinHandle = page.locator('.ngx-slider-pointer-min');
    this.priceMaxHandle = page.locator('.ngx-slider-pointer-max');
    this.nextPageButton = page.getByTestId('pagination-next');
    this.filtersToggle = page.locator('a[data-test="filters"]');
    this.filtersPanel = page.locator('#filters');
  }

  async open(): Promise<void> {
    await step('Open home page', async () => {
      await this.page.goto('/');
      await this.productNames.first().waitFor();
    });
  }

  /**
   * Waits for the product grid to finish reloading after a search, filter or sort.
   * The eco-friendly filter, the price slider and the search reset button reload the grid without setting a
   * `*_completed` state marker, so for those only the products response is awaited
   * (grid assertions retry until the new products render).
   */
  private async waitForGrid(trigger: () => Promise<unknown>, { stateMarker = true } = {}): Promise<void> {
    // The app fetches products with GET or the HTTP QUERY method, so match on path only.
    const reload = this.page.waitForResponse(
      (r) => /\/products(\/search)?$/.test(new URL(r.url()).pathname) && r.request().method() !== 'OPTIONS',
    );
    await trigger();
    await reload;
    if (!stateMarker) return;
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

  categoryCheckbox(name: string): Locator {
    return this.page.getByRole('checkbox', { name, exact: true });
  }

  async uncheckCategory(name: string): Promise<void> {
    await step(`Clear category filter "${name}"`, async () => {
      await this.waitForGrid(() => this.categoryCheckbox(name).uncheck());
    });
  }

  async filterByBrand(name: string): Promise<void> {
    await step(`Filter by brand "${name}"`, async () => {
      await this.waitForGrid(() => this.page.getByRole('checkbox', { name, exact: true }).check());
    });
  }

  async showOnlyEcoFriendly(): Promise<void> {
    await step('Show only eco-friendly products', async () => {
      await this.waitForGrid(() => this.ecoFilter.check(), { stateMarker: false });
    });
  }

  /** Current price range from the slider handles. */
  async priceRange(): Promise<{ min: number; max: number }> {
    return {
      min: Number(await this.priceMinHandle.getAttribute('aria-valuenow')),
      max: Number(await this.priceMaxHandle.getAttribute('aria-valuenow')),
    };
  }

  /**
   * Moves a price handle with one key press (the slider filters when the key is released).
   * PageUp/PageDown move 10% of the range, Home/End jump to the ends.
   */
  async movePriceHandle(handle: 'min' | 'max', key: 'PageUp' | 'PageDown' | 'Home' | 'End'): Promise<void> {
    await step(`Move ${handle} price handle (${key})`, async () => {
      const pointer = handle === 'min' ? this.priceMinHandle : this.priceMaxHandle;
      await pointer.focus();
      await this.waitForGrid(() => pointer.press(key), { stateMarker: false });
    });
  }

  async resetSearch(): Promise<void> {
    await step('Reset search', async () => {
      await this.waitForGrid(() => this.searchReset.click(), { stateMarker: false });
    });
  }

  async goToNextPage(): Promise<void> {
    await step('Go to next page of results', async () => {
      await this.waitForGrid(() => this.nextPageButton.click());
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
