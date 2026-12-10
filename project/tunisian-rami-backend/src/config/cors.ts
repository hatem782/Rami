import { ConfigService } from '@nestjs/config';

export function resolveCorsOrigins(config: ConfigService): string[] {
  const raw =
    config.get<string>('CORS_ORIGINS')?.trim() ||
    config.get<string>('WEB_ORIGIN')?.trim() ||
    '';

  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}
