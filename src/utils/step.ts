import { test } from '@playwright/test';
import { logger } from './logger';

/**
 * Runs `body` as a Playwright step (shown in the trace, HTML and Allure reports)
 * and logs its start, end, duration and any error.
 */
export async function step<T>(title: string, body: () => Promise<T>): Promise<T> {
  return test.step(title, async () => {
    const started = Date.now();
    logger.info(`STEP START  ${title}`);
    try {
      const result = await body();
      logger.info(`STEP PASS   ${title} (${Date.now() - started} ms)`);
      return result;
    } catch (error) {
      logger.error(`STEP FAIL   ${title} (${Date.now() - started} ms): ${(error as Error).message.split('\n')[0]}`);
      throw error;
    }
  }, { box: true });
}
