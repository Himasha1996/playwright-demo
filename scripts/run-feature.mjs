// Usage: npm run test:feature -- <feature> [extra playwright args]
// e.g.   npm run test:feature -- cart --project=ui
import { spawnSync } from 'node:child_process';

const [feature, ...rest] = process.argv.slice(2);
if (!feature) {
  console.error('Usage: npm run test:feature -- <feature> [playwright args]\nFeatures: auth, catalog, cart, checkout, admin');
  process.exit(1);
}
const result = spawnSync('npx', ['playwright', 'test', '--grep', `@feature-${feature}\\b`, ...rest], { stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(result.status ?? 1);
