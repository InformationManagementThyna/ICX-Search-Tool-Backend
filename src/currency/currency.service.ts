// src/currency/currency.service.ts
import {
  Inject,
  Injectable,
  Logger,
  BadGatewayException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CurrencyService {
  private readonly logger = new Logger(CurrencyService.name);
  private readonly baseUrl: string;
  private readonly ttlSeconds: number;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
    this.baseUrl =
      this.config.get('EXCHANGE_API_BASE') || 'https://open.er-api.com/v6';
    this.ttlSeconds = Number(this.config.get('CACHE_TTL_SECONDS') || 60);
  }

  private cacheKey(from: string, to: string): string {
    return `rate:${from.toUpperCase()}:${to.toUpperCase()}`;
  }

  /**
   * Convert amount from -> to using open.er-api.com (no API key).
   * Fetches latest rates for the base currency, takes the target rate,
   * caches the rate, and returns converted amount.
   */
  async convert(from: string, to: string, amount: number) {
    from = from.toUpperCase();
    to = to.toUpperCase();

    const key = this.cacheKey(from, to);

    // 1) Try cache first
    try {
      const cached = await this.cacheManager.get<{
        rate: number;
        fetchedAt: string;
      }>(key);
      if (cached && typeof cached.rate === 'number') {
        return {
          rate: cached.rate,
          converted: +(amount * cached.rate).toFixed(6),
          source: 'cache',
          fetchedAt: cached.fetchedAt,
        };
      }
    } catch (err) {
      this.logger.warn(`Cache read failed for ${key}: ${String(err)}`);
      // continue to fetch from provider
    }

    // 2) Not cached -> call provider (open.er-api.com)
    try {
      const url = `${this.baseUrl.replace(/\/+$/, '')}/latest/${from}`;
      this.logger.debug(`Fetching rate from provider: ${url}`);

      const resp = await firstValueFrom(this.http.get(url));
      const data = resp.data;

      // open.er-api returns result: "success" on success
      if (
        !data ||
        data.result !== 'success' ||
        !data.rates ||
        typeof data.rates !== 'object'
      ) {
        this.logger.warn(
          `Invalid provider response: ${JSON.stringify(data).slice(0, 1000)}`,
        );
        throw new BadGatewayException('Invalid rate from provider');
      }

      const rawRate = data.rates[to];
      if (rawRate == null) {
        this.logger.warn(
          `Rate for ${to} not present in provider response: ${JSON.stringify(data).slice(0, 800)}`,
        );
        throw new BadGatewayException(
          `Rate for ${to} not available from provider`,
        );
      }

      const rate = Number(rawRate);
      if (isNaN(rate)) {
        this.logger.warn(
          `Parsed rate is NaN for ${from}->${to}: ${String(rawRate)}`,
        );
        throw new BadGatewayException('Invalid rate from provider');
      }

      const fetchedAt = new Date().toISOString();

      // Cache the rate — pass TTL as a number to satisfy cache-manager typings
      try {
        await this.cacheManager.set(key, { rate, fetchedAt }, this.ttlSeconds);
      } catch (err) {
        this.logger.warn(
          `Failed to write rate to cache for ${key}: ${String(err)}`,
        );
      }

      return {
        rate,
        converted: +(amount * rate).toFixed(6),
        source: 'provider',
        fetchedAt,
      };
    } catch (err) {
      // Rethrow BadGatewayException so it is passed through; otherwise wrap error
      if (err instanceof BadGatewayException) throw err;

      this.logger.error('Error fetching conversion rate', err);
      throw new BadGatewayException('Failed to fetch conversion rate');
    }
  }
}
