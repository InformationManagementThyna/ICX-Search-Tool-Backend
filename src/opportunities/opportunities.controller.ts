import {
  Controller,
  Get,
  Query,
  Param,
  Post,
  Body,
  Put,
  Delete,
  Req,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { OpportunitiesService } from './opportunities.service';
import { Request } from 'express';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ExpaService } from './expa.service';

@ApiTags('Opportunities')
@ApiBearerAuth()
@Controller('opportunities')
export class OpportunitiesController {
  constructor(
    private readonly service: OpportunitiesService,
    private readonly expaService: ExpaService, // injected so we can call EXPA directly
  ) {}

  // 🔐 Safe token extraction (handles "Bearer Bearer xxx")
  private extractToken(req: Request): string {
    const auth = (req.headers['authorization'] || '') as string;
    return auth.replace(/Bearer\s*/gi, '').trim();
  }

  @Get()
  async list(@Query() query: any) {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 20);
    return this.service.list(query, page, limit);
  }

  /**
   * IMPORTANT: place specific 'live' route BEFORE the param route ':id'
   * so "live" is not interpreted as an id.
   *
   * Example: GET /opportunities/live?lcId=1277
   * If you provide Authorization header (Bearer <token>), it will be forwarded to ExpaService.
   */
  @Get('live')
  async listLive(@Query() query: any, @Req() req: Request) {
    const lcIdRaw = query?.lcId ?? process.env.LC_ID;
    const lcId = lcIdRaw ? Number(lcIdRaw) : undefined;
    const token = this.extractToken(req) || undefined;

    // fetch directly from EXPA and return raw items
    const items = await this.expaService.fetchOpportunitiesForLC(lcId, token);
    return {
      items,
      total: Array.isArray(items) ? items.length : 0,
      source: 'expa',
    };
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    const res = await this.service.findById(id);
    if (!res) throw new BadRequestException('Not found');
    return res;
  }

  // 🔄 Sync from EXPA into local DB (ADMIN_TOKEN protected)
  @Post('sync')
  async sync(@Req() req: Request, @Body() body: any = {}) {
    console.log('AUTH HEADER:', req.headers, 'BODY:', body);

    const token = this.extractToken(req);
    if (token !== process.env.ADMIN_TOKEN) {
      throw new ForbiddenException('Invalid admin token');
    }

    // body may be empty → fallback to env
    const lcIdRaw = body?.lcId ?? process.env.LC_ID;
    const lcId = Number(lcIdRaw);

    if (!lcId || Number.isNaN(lcId)) {
      throw new BadRequestException(
        'Invalid lcId. Provide lcId in body or set LC_ID env variable',
      );
    }

    const results = await this.service.syncFromExpa(lcId, token);
    return { count: results.length, message: 'Synced into local DB' };
  }

  @Put(':id')
  async update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: UpdateOpportunityDto,
  ) {
    const token = this.extractToken(req);
    if (token !== process.env.ADMIN_TOKEN) {
      throw new ForbiddenException('Invalid admin token');
    }

    return this.service.updateLocal(id, body);
  }

  @Delete(':id')
  async delete(@Req() req: Request, @Param('id') id: string) {
    const token = this.extractToken(req);
    if (token !== process.env.ADMIN_TOKEN) {
      throw new ForbiddenException('Invalid admin token');
    }

    const deleted = await this.service.deleteLocal(id);
    return { deleted };
  }
}
