import { CompetitionDetailsService } from './competition-details.service';
import { HTTP_LAST_FIXTURES_SERVICE_PROVIDER } from './last-fixtures.service';
import { HTTP_NEXT_FIXTURES_SERVICE_PROVIDER } from './next-fixtures.service';
import { HTTP_TOP_ASSISTS_SERVICE_PROVIDER } from './top-assists.service';
import { HTTP_TOP_SCORERS_SERVICE_PROVIDER } from './top-scorers.service';

export * from './last-fixtures.service';
export * from './next-fixtures.service';
export * from './top-assists.service';
export * from './top-scorers.service';

export const SERVICE_PROVIDERS = [
  CompetitionDetailsService,
  HTTP_LAST_FIXTURES_SERVICE_PROVIDER,
  HTTP_NEXT_FIXTURES_SERVICE_PROVIDER,
  HTTP_TOP_SCORERS_SERVICE_PROVIDER,
  HTTP_TOP_ASSISTS_SERVICE_PROVIDER,
];
