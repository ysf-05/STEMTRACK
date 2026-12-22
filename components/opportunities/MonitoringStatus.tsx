import { useEffect, useState } from 'react';
import {
  monitoringFreshnessMs,
  monitoringState,
  type MonitoringHeartbeat,
} from '@/lib/opportunities/monitoring';
import { isProductionDeployment } from '@/lib/site-config';

const labels = {
  checking: 'Checking updates…',
  live: 'Live',
  delayed: 'Updates delayed',
  unconfigured: 'Monitoring not configured',
  preview: 'Preview monitoring',
};

const dateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export function MonitoringStatus({
  heartbeat,
  verifiedAt,
  now,
}: {
  heartbeat: MonitoringHeartbeat | null | undefined;
  verifiedAt?: string;
  now: Date;
}) {
  const [expiredSync, setExpiredSync] = useState<string>();
  const latestSync = heartbeat?.lastSuccessAt;
  const initialStatus =
    heartbeat === undefined
      ? 'checking'
      : monitoringState(heartbeat, isProductionDeployment, now);
  const status =
    initialStatus === 'live' && expiredSync === latestSync
      ? 'delayed'
      : initialStatus;

  useEffect(() => {
    if (status !== 'live' || !latestSync) return;
    const untilStale =
      Date.parse(latestSync) + monitoringFreshnessMs - Date.now();
    const timer = window.setTimeout(
      () => setExpiredSync(latestSync),
      Math.max(0, untilStale + 1),
    );
    return () => window.clearTimeout(timer);
  }, [status, latestSync]);
  return (
    <details className="catalogue-monitor" data-monitor={status}>
      <summary>
        <span className="catalogue-monitor__dot" aria-hidden="true" />
        {labels[status]}
      </summary>
      <div className="catalogue-monitor__details">
        {heartbeat && (
          <>
            <p>
              {heartbeat.successfulSources} of {heartbeat.sourceCount} sources
              reached successfully
            </p>
            {heartbeat.lastSuccessAt && (
              <p>
                Last successful sync{' '}
                <time dateTime={heartbeat.lastSuccessAt}>
                  {dateTime.format(new Date(heartbeat.lastSuccessAt))} UTC
                </time>
              </p>
            )}
          </>
        )}
        {verifiedAt && (
          <p>
            Latest listing verification{' '}
            <time dateTime={verifiedAt}>
              {new Intl.DateTimeFormat('en-GB', {
                dateStyle: 'medium',
                timeZone: 'UTC',
              }).format(new Date(verifiedAt))}
            </time>
          </p>
        )}
      </div>
    </details>
  );
}
