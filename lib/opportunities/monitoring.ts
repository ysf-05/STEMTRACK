export interface MonitoringHeartbeat {
  environment: 'production' | 'staging';
  lastAttemptAt: string;
  lastSuccessAt: string | null;
  sourceCount: number;
  successfulSources: number;
}

export const monitoringFreshnessMs = 36 * 60 * 60 * 1000;

export function monitoringState(
  heartbeat: MonitoringHeartbeat | null,
  production: boolean,
  now: Date,
) {
  if (!heartbeat) return 'unconfigured';
  if (heartbeat.environment !== 'production' || !production) return 'preview';
  const attempt = Date.parse(heartbeat.lastAttemptAt);
  const success = Date.parse(heartbeat.lastSuccessAt ?? '');
  return Number.isFinite(attempt) &&
    attempt <= now.getTime() &&
    Number.isFinite(success) &&
    // A qualifying run writes the same instant to both columns. A later
    // failed run may reach 95% but only advances lastAttemptAt.
    success === attempt &&
    now.getTime() - success <= monitoringFreshnessMs &&
    heartbeat.successfulSources / heartbeat.sourceCount >= 0.95
    ? 'live'
    : 'delayed';
}

export function parseMonitoringHeartbeat(
  input: unknown,
): MonitoringHeartbeat | null {
  if (!input || typeof input !== 'object') return null;
  const value = input as MonitoringHeartbeat;
  if (
    (value.environment !== 'staging' && value.environment !== 'production') ||
    typeof value.lastAttemptAt !== 'string' ||
    !Number.isFinite(Date.parse(value.lastAttemptAt)) ||
    (value.lastSuccessAt !== null &&
      (typeof value.lastSuccessAt !== 'string' ||
        !Number.isFinite(Date.parse(value.lastSuccessAt)))) ||
    !Number.isInteger(value.sourceCount) ||
    value.sourceCount < 1 ||
    !Number.isInteger(value.successfulSources) ||
    value.successfulSources < 0 ||
    value.successfulSources > value.sourceCount
  )
    return null;
  return value;
}
