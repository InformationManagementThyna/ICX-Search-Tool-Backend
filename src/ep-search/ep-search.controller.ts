// src/ep-search/ep-search.controller.ts
import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { EpSearchService } from './ep-search.service';
import { ApiTags, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { EpSearchResult } from './dto/ep-search.dto';

@ApiTags('ep-search')
@Controller('ep-search')
export class EpSearchController {
  constructor(private readonly svc: EpSearchService) {}

  @Get(':personId')
  @ApiOperation({ summary: 'Find exchanges for a person (host LC from env)' })
  @ApiParam({
    name: 'personId',
    required: true,
    description: 'Person id in EXPA (numeric)',
  })
  @ApiResponse({ status: 200, description: 'Search result', type: Object })
  async findByPersonId(
    @Param('personId', ParseIntPipe) personId: number,
  ): Promise<EpSearchResult> {
    // NOTE: host LC comes from env (LC_ID)
    return this.svc.findPersonExchanges(personId);
  }
}
