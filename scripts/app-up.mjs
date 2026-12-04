// Starts the self-hosted Toolshop app (docker/docker-compose.yml), waits for it, and seeds the database.
// Usage: npm run app:up
import { spawnSync } from 'node:child_process';

const compose = ['compose', '-f', 'docker/docker-compose.yml'];
const run = (args, opts = {}) => spawnSync('docker', args, { stdio: 'inherit', ...opts }).status === 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!run([...compose, 'up', '-d'])) process.exit(1);

// The API container needs the database to accept connections before migrations can run.
let seeded = false;
for (let attempt = 1; attempt <= 30 && !seeded; attempt++) {
  seeded = run([...compose, 'exec', '-T', 'laravel-api', 'php', 'artisan', 'migrate:fresh', '--seed', '--force'], {
    stdio: attempt === 30 ? 'inherit' : 'ignore',
  });
  if (!seeded) {
    console.log(`database not ready yet (attempt ${attempt}/30), retrying in 5s...`);
    await sleep(5000);
  }
}
if (!seeded) {
  console.error('Could not migrate and seed the database');
  process.exit(1);
}
console.log('database migrated and seeded');

const wait = spawnSync('node', ['scripts/wait-for-app.mjs'], { stdio: 'inherit' });
process.exit(wait.status ?? 1);
