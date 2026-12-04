import { defineConfig } from 'allure';

// Allure 3 report config. History (trend charts, flaky/new/fixed markers) is kept in
// allure-history/history.jsonl; CI restores it from the gh-pages branch before each run.
export default defineConfig({
  name: 'Toolshop Playwright Suite (UI + API + DB)',
  output: './allure-report',
  historyPath: './allure-history/history.jsonl',
  plugins: {
    awesome: {
      options: {
        reportName: 'Toolshop Playwright Suite',
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
