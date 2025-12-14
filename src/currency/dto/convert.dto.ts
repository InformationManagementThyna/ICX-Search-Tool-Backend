// src/currency/dto/convert.dto.ts
import { IsString, Matches } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ConvertQueryDto {
  @ApiProperty({
    description: '3-letter currency code to convert from',
    example: 'TND',
  })
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toUpperCase().trim() : value,
  )
  @Matches(/^[A-Z]{3}$/, { message: 'from must be a 3-letter currency code' })
  from: string;

  @ApiProperty({
    description: '3-letter currency code to convert to',
    example: 'USD',
  })
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toUpperCase().trim() : value,
  )
  @Matches(/^[A-Z]{3}$/, { message: 'to must be a 3-letter currency code' })
  to: string;

  @ApiProperty({
    description: 'Amount to convert (positive number, decimals allowed)',
    example: '1.23',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  // Accept positive integers or decimals (no sign). Keeps it as string so ValidationPipe can work with query params.
  @Matches(/^\d+(\.\d+)?$/, {
    message: 'amount must be a positive number (decimals allowed)',
  })
  amount: string;
}
