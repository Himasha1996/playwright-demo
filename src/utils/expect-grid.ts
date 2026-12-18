import { expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { Page, Product } from '../api/ToolshopApi';
import { step } from './step';

/** Asserts the product grid shows exactly the products of an API listing page, in the same order. */
export async function expectGridToMatch(homePage: HomePage, listing: Page<Product>): Promise<void> {
  await step(`Grid shows the ${listing.data.length} product(s) the API returns`, async () => {
    await expect(homePage.productNames).toHaveText(listing.data.map((p) => p.name));
  });
}
