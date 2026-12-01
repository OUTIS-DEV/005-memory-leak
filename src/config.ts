try {
  // Node 20.12+ reads .env without extra dependencies. A missing file is fine.
  process.loadEnvFile('.env');
} catch {
  // Defaults below apply.
}

export const config = {
  port: Number(process.env.PORT ?? 3005),
  logRequests: process.env.LOG_REQUESTS === 'true',
};
