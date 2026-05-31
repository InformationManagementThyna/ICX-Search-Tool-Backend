// src/ep-search/ep-search.resolver.ts
import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { EpSearchService } from './ep-search.service';
import { EpSearchResult } from './dto/ep-search.types';

@Resolver()
export class EpSearchResolver {
  constructor(private readonly epSearchService: EpSearchService) {}

  @Query(() => EpSearchResult, { name: 'searchPerson' })
  async searchPerson(
    @Args('personId', { type: () => Int }) personId: number,
  ): Promise<EpSearchResult> {
    return this.epSearchService.findPersonExchanges(personId);
  }
}
