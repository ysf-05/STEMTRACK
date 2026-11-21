import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  collectSource,
  confirmMissingPostings,
  reconcileSource,
} from '../scripts/opportunities/source-pilot.ts';
import { programmeStatus } from '../scripts/opportunities/research-programmes.mjs';
import {
  catalogueConnection,
  postgresFailureReason,
} from '../scripts/opportunities/hosted-catalogue.mjs';
import { syncHeartbeatSql } from '../scripts/opportunities/sync-heartbeat.mjs';
import {
  parseMonitoringHeartbeat,
  monitoringState,
} from '../lib/opportunities/monitoring.ts';
import { asRole, database } from './supabase-support.mjs';

const origin = 'https://hollis.teamtailor.com';

test('the hosted database diagnostic explains failures without copying raw stderr', () => {
  const cases = [
    [
      'FATAL: password authentication failed for user "sensitive-value"',
      'PostgreSQL rejected the database credentials',
    ],
    [
      'FATAL: Tenant or user not found',
      'PostgreSQL did not recognise the project or user at this pooler',
    ],
    [
      'could not connect: self-signed certificate',
      'PostgreSQL TLS verification failed',
    ],
    [
      'could not translate host name "sensitive-value"',
      'PostgreSQL connection failed before authentication could complete',
    ],
  ];
  for (const [stderr, expected] of cases)
    assert.equal(postgresFailureReason({ stderr }), expected);
  assert.throws(
    () =>
      catalogueConnection(
        'production',
        'postgresql://postgres:[YOUR-DATABASE-PASSWORD]@db.udyoobilapdbbtyvptjs.supabase.co/postgres',
      ),
    /Replace the Supabase password placeholder/,
  );
});
const admissionUrl = origin + '/jobs/111-summer-placement';
const item = (
  id,
  url,
  guid,
) => `<item><title>Summer Placement &amp; Energy</title><description>&lt;p&gt;Current undergraduate degree in engineering&lt;/p&gt;</description>
  <pubDate>Sat, 21 Nov 2026 08:00:00 +0000</pubDate><link>${url}</link><guid>${guid}</guid>
  <tt:locations><tt:location><tt:city>London</tt:city><tt:country>United Kingdom</tt:country></tt:location></tt:locations></item>`;
const first = item(111, admissionUrl, 'f5ebc217-39db-4ce0-919b-bc0d82973fab');
const other = item(
  112,
  origin + '/jobs/112-standalone',
  '14df4544-cc8a-4c2b-9288-bf3499808a39',
);
const response = (items) => async () =>
  new Response(
    `<?xml version="1.0"?><rss><channel><title>Hollis</title><link>${origin}/jobs</link>${items}</channel></rss>`,
    { headers: { 'content-type': 'application/rss+xml' } },
  );

test('the hosted runner passes a validated project connection to libpq without a URI argument', () => {
  const url =
    'postgresql://postgres.fnadzysokkdvolnrnzbo:dummy%40test@aws-0-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=disable';
  const { postgres } = catalogueConnection('staging', url);
  assert.equal(postgres.PGDATABASE, 'postgres');
  assert.equal(postgres.PGHOST, 'aws-0-eu-west-1.pooler.supabase.com');
  assert.equal(postgres.PGPORT, '5432');
  assert.equal(postgres.PGUSER, 'postgres.fnadzysokkdvolnrnzbo');
  assert.equal(postgres.PGPASSWORD, 'dummy@test');
  assert.equal(postgres.PGSSLMODE, 'verify-full');
  assert.throws(
    () => catalogueConnection('production', url),
    /approved hosted catalogue project/,
  );
});

test('Teamtailor RSS validates origin and identity and gates closure on repeat absence plus direct 404', async () => {
  const details = [];
  const initial = await collectSource(
    'hollis',
    response(first + other),
    undefined,
    (id, detail) => details.push([id, detail]),
  );
  assert.equal(initial.complete, true);
  const vacancy = initial.postings.find((row) => row.id === '111');
  assert.equal(vacancy.applicationUrl, admissionUrl + '/applications/new');
  assert.equal(vacancy.title, 'Summer Placement & Energy');
  assert.equal(vacancy.sourcePostedDate, '2026-11-21');
  assert.deepEqual(vacancy.triage.countries, ['GB']);
  assert.equal(
    details[0][1].descriptionPlain,
    '<p>Current undergraduate degree in engineering</p>',
  );
  assert.equal(
    (
      await collectSource(
        'hollis',
        response(
          first.replace(
            origin + '/jobs/111',
            'https://unexpected.example.org/jobs/111',
          ),
        ),
      )
    ).complete,
    false,
  );
  assert.equal(
    (await collectSource('hollis', response(first + first))).complete,
    false,
  );
  const absent = await collectSource('hollis', response(other));
  const state = reconcileSource(
    { observations: [] },
    { ...initial, collectedAt: '2026-11-21T10:00:00Z' },
  );
  const once = reconcileSource(state, {
    ...absent,
    collectedAt: '2026-11-22T10:00:00Z',
  });
  const onceChecked = await confirmMissingPostings(once, 'hollis', () =>
    assert.fail('Too early for closure'),
  );
  assert.equal(
    onceChecked.observations.find((row) => row.posting.id === '111').status,
    'stale',
  );
  const twice = reconcileSource(once, {
    ...absent,
    collectedAt: '2026-11-23T10:00:00Z',
  });
  const blocked = await confirmMissingPostings(
    twice,
    'hollis',
    async () => new Response(null, { status: 403 }),
  );
  assert.equal(
    blocked.observations.find((row) => row.posting.id === '111').status,
    'stale',
  );
  const closed = await confirmMissingPostings(twice, 'hollis', async (url) => {
    assert.equal(url, admissionUrl);
    return new Response(null, { status: 404 });
  });
  assert.equal(
    closed.observations.find((row) => row.posting.id === '111').status,
    'closed',
  );
});

test('a validated single-vacancy Teamtailor feed can close after two empty checks', async () => {
  const listed = await collectSource('hollis', response(first));
  const empty = await collectSource('hollis', response(''));
  const initial = reconcileSource(
    { observations: [] },
    { ...listed, collectedAt: '2026-11-21T10:00:00Z' },
  );
  const once = reconcileSource(initial, {
    ...empty,
    collectedAt: '2026-11-22T10:00:00Z',
  });
  assert.equal(once.observations[0].status, 'stale');
  const twice = reconcileSource(once, {
    ...empty,
    collectedAt: '2026-11-23T10:00:00Z',
  });
  const result = await confirmMissingPostings(
    twice,
    'hollis',
    async () => new Response(null, { status: 410 }),
  );
  assert.equal(result.observations[0].status, 'closed');
});

test('scheduled research checks distinguish future dates and unknown intake from openings', () => {
  const now = new Date('2026-11-21T12:00:00Z');
  const html =
    '<h2>Project research interns – applications open on 14 December 2026</h2><p>Deadline: 14 January 2027</p>';
  assert.deepEqual(programmeStatus(html, 'project research interns', now), {
    opens: '2026-12-14',
    closes: '2027-01-14',
    state: 'upcoming',
  });
  assert.equal(
    programmeStatus(
      '<h2>Project research interns</h2>',
      'project research interns',
      now,
    ).state,
    'needs-application-verification',
  );
});

test('health RPC exposes only aggregates and requires recent production coverage to show live', async () => {
  const db = await database();
  try {
    await db.exec(
      await readFile(
        new URL('../supabase/stemtrack-catalogue-health.sql', import.meta.url),
        'utf8',
      ),
    );
    await db.exec(
      "insert into private.opportunity_catalogue_health values ('production','2026-11-21T10:00:00Z','2026-11-21T10:00:00Z',95,93)",
    );
    const heartbeat = await asRole(db, 'anon', async () => {
      const {
        rows: [row],
      } = await db.query(
        'select public.stemtrack_catalogue_health() as health',
      );
      return parseMonitoringHeartbeat(row.health);
    });
    assert.equal(heartbeat.sourceCount, 95);
    await assert.rejects(
      asRole(db, 'anon', () =>
        db.query('select * from private.opportunity_catalogue_health'),
      ),
      /permission denied/,
    );
    await assert.rejects(
      asRole(db, 'anon', () =>
        db.query('select * from private.opportunity_catalogue_sync_lease'),
      ),
      /permission denied/,
    );
    assert.equal(
      monitoringState(heartbeat, true, new Date('2026-11-21T11:00:00Z')),
      'live',
    );
    assert.equal(
      monitoringState(heartbeat, false, new Date('2026-11-21T11:00:00Z')),
      'preview',
    );
    assert.equal(
      monitoringState(heartbeat, true, new Date('2026-11-24T11:00:00Z')),
      'delayed',
    );
    assert.equal(
      monitoringState(
        { ...heartbeat, successfulSources: 90 },
        true,
        new Date('2026-11-21T11:00:00Z'),
      ),
      'delayed',
    );
    assert.equal(monitoringState(null, true, new Date()), 'unconfigured');
    const failedRun = {
      environment: 'production',
      started: '2026-11-21T11:01:00Z',
      attempted: '2026-11-21T11:02:00Z',
      registered: 95,
      successful: 90,
    };
    assert.equal(syncHeartbeatSql({ ...failedRun, full: false }), null);
    await db.exec(syncHeartbeatSql({ ...failedRun, full: true }));
    // A run that started earlier cannot overwrite the newer attempt.
    await db.exec(
      syncHeartbeatSql({
        ...failedRun,
        attempted: '2026-11-21T11:03:00Z',
        successful: 95,
        full: true,
      }),
    );
    const latest = await asRole(db, 'anon', async () => {
      const result = await db.query(
        'select public.stemtrack_catalogue_health() as health',
      );
      return parseMonitoringHeartbeat(result.rows[0].health);
    });
    assert.equal(latest.lastSuccessAt, heartbeat.lastSuccessAt);
    assert.equal(latest.successfulSources, 90);
    assert.equal(
      monitoringState(latest, true, new Date('2026-11-21T12:00:00Z')),
      'delayed',
    );
  } finally {
    await db.close();
  }
});
