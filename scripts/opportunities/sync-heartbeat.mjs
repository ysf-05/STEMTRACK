import { sqlText } from './hosted-catalogue.mjs';

export function syncHeartbeatSql({
  environment,
  started,
  attempted,
  registered,
  successful,
  full,
  completedNormally = true,
}) {
  if (!full) return null;
  const latest = sqlText(attempted);
  const completed =
    completedNormally && successful / registered >= 0.95 ? latest : 'null';
  return `insert into private.opportunity_catalogue_health
    (environment,last_attempt_at,last_success_at,source_count,successful_sources)
    values (${sqlText(environment)},${latest},${completed},${registered},${successful})
    on conflict (environment) do update set last_attempt_at=excluded.last_attempt_at,
    last_success_at=coalesce(excluded.last_success_at,opportunity_catalogue_health.last_success_at),
    source_count=excluded.source_count,successful_sources=excluded.successful_sources
    where opportunity_catalogue_health.last_attempt_at < ${sqlText(started)}::timestamptz;`;
}
