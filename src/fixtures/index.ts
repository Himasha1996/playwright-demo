import { test as base, expect, request as playwrightRequest } from '@playwright/test';
import { env } from '../config/env';
import { logger, startTestLog, endTestLog } from '../utils/logger';
import { ApiClient } from '../api/ApiClient';
import { ToolshopApi } from '../api/ToolshopApi';
import { DbClient } from '../db/DbClient';
import { HomePage } from '../pages/HomePage';
import { ProductPage } from '../pages/ProductPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { CheckoutPage } from '../pages/CheckoutPage';

interface TestFixtures {
  log: typeof logger;
  api: ToolshopApi;
  homePage: HomePage;
  productPage: ProductPage;
  loginPage: LoginPage;
  registerPage: RegisterPage;
  checkoutPage: CheckoutPage;
}
interface WorkerFixtures {
  db: DbClient;
  customerToken: string;
  adminToken: string;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  // Auto fixture: gives every test its own log, logs start/end/retry, and attaches the log to the report.
  log: [
    async ({}, use, testInfo) => {
      startTestLog(testInfo.title, testInfo.workerIndex);
      logger.info(
        `TEST START "${testInfo.titlePath.slice(1).join(' > ')}" project=${testInfo.project.name} env=${env.name}` +
          (testInfo.retry ? ` RETRY #${testInfo.retry}` : ''),
      );
      await use(logger);
      const level = testInfo.status === testInfo.expectedStatus ? 'info' : 'error';
      logger.log(level, `TEST END   status=${testInfo.status} duration=${testInfo.duration} ms`);
      if (testInfo.error?.message) logger.error(testInfo.error.message.split('\n')[0]);
      await testInfo.attach('execution.log', { body: endTestLog(), contentType: 'text/plain' });
    },
    { auto: true },
  ],

  // API calls always go to the API host, whichever project (ui/api/db) the test runs in.
  // Logs every XHR/fetch the browser makes, so UI failures can be traced to the API call behind them.
  page: async ({ page }, use) => {
    page.on('response', (res) => {
      const type = res.request().resourceType();
      if (type === 'xhr' || type === 'fetch') {
        const level = res.status() >= 500 ? 'warn' : res.status() >= 400 ? 'info' : 'debug';
        logger.log(level, `browser ${res.request().method()} ${res.url()} -> ${res.status()}`);
      }
    });
    page.on('pageerror', (err) => logger.warn(`browser page error: ${err.message}`));
    await use(page);
  },

  api: async ({ playwright }, use) => {
    const request = await playwright.request.newContext({ baseURL: env.apiBaseUrl });
    await use(new ToolshopApi(new ApiClient(request)));
    await request.dispose();
  },

  homePage: async ({ page }, use) => use(new HomePage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),

  // Worker-scoped: one DB pool and one login per worker, reused by every test in it.
  db: [
    async ({}, use, workerInfo) => {
      if (!env.db) {
        base.skip(true, `No database configured for TEST_ENV=${env.name}; DB tests run against the local Docker app`);
        return;
      }
      const db = new DbClient(env.db);
      if (!(await db.ping())) {
        base.skip(true, `Database ${env.db.host}:${env.db.port} not reachable (worker ${workerInfo.workerIndex})`);
      }
      await use(db);
      await db.close();
    },
    { scope: 'worker' },
  ],

  customerToken: [
    async ({}, use) => use(await workerLogin(env.customer.email, env.customer.password)),
    { scope: 'worker' },
  ],
  adminToken: [
    async ({}, use) => use(await workerLogin(env.admin.email, env.admin.password)),
    { scope: 'worker' },
  ],
});

async function workerLogin(email: string, password: string): Promise<string> {
  const ctx = await playwrightRequest.newContext({ baseURL: env.apiBaseUrl });
  try {
    const res = await ctx.post('/users/login', { data: { email, password } });
    if (res.status() !== 200) throw new Error(`Login as ${email} failed: ${res.status()} ${await res.text()}`);
    return (await res.json()).access_token;
  } finally {
    await ctx.dispose();
  }
}

export { expect };
