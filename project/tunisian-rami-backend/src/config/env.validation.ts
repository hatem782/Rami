export interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  WEB_ORIGIN: string;
  SESSION_SECRET?: string;
}

const required = ['DATABASE_URL', 'WEB_ORIGIN'] as const;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const missing = required.filter(
    (k) => !config[k] || String(config[k]).trim() === '',
  );
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        'Copy .env.example to .env and set required values.',
    );
  }

  const port = Number(config.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${String(config.PORT)}`);
  }

  return {
    PORT: port,
    NODE_ENV: String(config.NODE_ENV ?? 'development'),
    DATABASE_URL: String(config.DATABASE_URL),
    WEB_ORIGIN: String(config.WEB_ORIGIN),
    SESSION_SECRET: config.SESSION_SECRET
      ? String(config.SESSION_SECRET)
      : undefined,
  };
}
