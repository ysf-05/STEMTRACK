import { useEffect, useState } from 'react';
import {
  monitoringFreshnessMs,
  monitoringState,
  type MonitoringHeartbeat,
} from '@/lib/opportunities/monitoring';
import { isProductionDeployment } from '@/lib/site-config';

const labels = {
  unavailable: 'Status unavailable',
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
  unavailable,
  previewSnapshot,
  retry,
  warned = 0,
  verifiedAt,
  now,
}: {
  heartbeat: MonitoringHeartbeat | null | undefined;
  unavailable?: boolean;
  previewSnapshot?: boolean;
  retry?: () => void;
  warned?: number;
  verifiedAt?: string;
  now: Date;
}) {
  const [expiredSync, setExpiredSync] = useState<string>();
  const latestSync = heartbeat?.lastSuccessAt;
  const initialStatus =
    heartbeat === undefined
      ? 'checking'
      : monitoringState(heartbeat, isProductionDeployment, now);
  const status = unavailable
    ? 'unavailable'
    : previewSnapshot
      ? 'preview'
      : initialStatus === 'live' && expiredSync === latestSync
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
        {status === 'preview' && previewSnapshot
          ? 'Preview snapshot'
          : labels[status]}
      </summary>
      <div className="catalogue-monitor__details">
        {previewSnapshot && !unavailable && (
          <p>This preview reads a saved copy of the public catalogue.</p>
        )}
        {unavailable && (
          <p aria-live="polite">
            Couldn’t refresh the sync status.{' '}
            {heartbeat && 'Showing the last known result. '}
            <button type="button" className="plain-link" onClick={retry}>
              Retry
            </button>
          </p>
        )}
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
        {warned > 0 && (
          <p>
            {warned} {warned === 1 ? 'listing awaits' : 'listings await'}{' '}
            confirmation. Check availability with the employer.
          </p>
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
