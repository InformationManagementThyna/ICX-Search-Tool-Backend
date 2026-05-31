// src/currency/currency.resolver.ts
import { Resolver, Query, Args, Float } from '@nestjs/graphql';
import { CurrencyService } from './currency.service';
import { ConvertResult } from './dto/convert.types';
import { BadRequestException } from '@nestjs/common';

@Resolver()
export class CurrencyResolver {
  constructor(private readonly currencyService: CurrencyService) {}

  @Query(() => ConvertResult, { name: 'convertCurrency' })
  async convertCurrency(
    @Args('from') from: string,
    @Args('to') to: string,
    @Args('amount', { type: () => Float }) amount: number,
  ): Promise<ConvertResult> {
    if (!from || !/^[A-Za-z]{3}$/.test(from)) {
      throw new BadRequestException('from must be a 3-letter currency code');
    }
    if (!to || !/^[A-Za-z]{3}$/.test(to)) {
      throw new BadRequestException('to must be a 3-letter currency code');
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('amount must be a positive number');
    }

    const result = await this.currencyService.convert(
      from.toUpperCase(),
      to.toUpperCase(),
      amount,
    );

    return {
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      amount,
      rate: result.rate,
      converted: result.converted,
      source: result.source,
      fetchedAt: result.fetchedAt,
    };
  }
}
