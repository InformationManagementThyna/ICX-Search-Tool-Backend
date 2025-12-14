import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { EpSearchService } from './ep-search.service';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { EpSearchResult } from './dto/ep-search.dto';

@ApiTags('ep-search')
@Controller('ep-search')
export class EpSearchController {
  constructor(private readonly svc: EpSearchService) {}

  @Get(':personId')
  @ApiOperation({ summary: 'Find exchanges for a person (filter by host LC)' })
  @ApiParam({
    name: 'personId',
    required: true,
    description: 'Person id in EXPA (numeric)',
  })
  @ApiQuery({
    name: 'hostLcId',
    required: false,
    description: 'Host LC id to filter (defaults to env LC_ID)',
  })
  @ApiResponse({ status: 200, description: 'Search result', type: Object })
  async findByPersonId(
    @Param('personId', ParseIntPipe) personId: number,
    @Query('hostLcId') hostLcId?: string,
  ): Promise<EpSearchResult> {
    const hostId = hostLcId ? parseInt(hostLcId, 10) : undefined;
    return this.svc.findPersonExchanges(personId, hostId);
  }
}
