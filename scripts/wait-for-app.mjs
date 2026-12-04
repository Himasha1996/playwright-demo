// Waits until the self-hosted Toolshop UI and API answer (used by `npm run app:up` and CI).
const targets = [process.env.API_URL ?? 'http://localhost:8091/status', process.env.UI_URL ?? 'http://localhost:4200'];
const deadline = Date.now() + Number(process.env.WAIT_TIMEOUT_MS ?? 600_000);

for (const url of targets) {
  for (;;) {
    try {
      const res = await fetch(url);
      if (res.status < 500) { console.log(`ready: ${url} (${res.status})`); break; }
    } catch { /* not up yet */ }
    if (Date.now() > deadline) { console.error(`timed out waiting for ${url}`); process.exit(1); }
    await new Promise((r) => setTimeout(r, 3000));
  }
}
