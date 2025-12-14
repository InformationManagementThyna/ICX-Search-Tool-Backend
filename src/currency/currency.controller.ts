// src/currency/currency.controller.ts
import {
  Controller,
  Get,
  Query,
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';
import { ApiTags, ApiQuery } from '@nestjs/swagger';
import { CurrencyService } from './currency.service';
import { ConvertQueryDto } from './dto/convert.dto';

@ApiTags('Currency')
@Controller('currency')
export class CurrencyController {
  constructor(private readonly currencyService: CurrencyService) {}

  // GET /currency/convert?from=TND&to=USD&amount=1
  @Get('convert')
  @ApiQuery({
    name: 'from',
    required: true,
    description: 'Currency code to convert from (3 letters, e.g., TND)',
  })
  @ApiQuery({
    name: 'to',
    required: true,
    description: 'Currency code to convert to (3 letters, e.g., USD)',
  })
  @ApiQuery({
    name: 'amount',
    required: true,
    description: 'Amount to convert (number)',
  })
  async convert(
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    query: ConvertQueryDto,
  ) {
    // amount validated in DTO (string like "1" or "1.23"); parse safely
    const amountNum = parseFloat((query as any).amount);
    if (!Number.isFinite(amountNum)) {
      throw new BadRequestException('amount must be a valid number');
    }

    const result = await this.currencyService.convert(
      query.from, // already uppercased by DTO transform
      query.to,
      amountNum,
    );

    return {
      from: query.from,
      to: query.to,
      amount: amountNum,
      rate: result.rate,
      converted: result.converted,
      source: result.source,
      fetchedAt: result.fetchedAt,
    };
  }
}
