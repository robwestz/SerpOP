import { registerAs } from '@nestjs/config';

export const seiXConfig = registerAs('seix', () => ({
  apiUrl: process.env.SEI_X_API_URL || 'http://localhost:8000',
  apiKey: process.env.SEI_X_API_KEY || '',
  timeout: parseInt(process.env.SEI_X_TIMEOUT || '30000', 10),
  enabled: process.env.SEI_X_ENABLED === 'true',
  cacheTtl: parseInt(process.env.SEI_X_CACHE_TTL || '3600', 10),
  maxRetries: parseInt(process.env.SEI_X_MAX_RETRIES || '3', 10),
}));
