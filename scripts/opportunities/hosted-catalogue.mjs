import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { opportunityProjects } from './prompt-batch.ts';

const supabaseRootCa = fileURLToPath(
  new URL('../../supabase/prod-ca-2021.crt', import.meta.url),
);

export const sqlText = (value) =>
  "'" + String(value).replaceAll("'", "''") + "'";

export function postgresFailureReason({ error, stderr = '' }) {
  if (error?.code === 'ENOENT') return 'PostgreSQL client is missing';
  if (error?.code === 'ETIMEDOUT') return 'PostgreSQL command timed out';
  if (
    /password authentication failed|no password supplied|invalid password|authentication failed/i.test(
      stderr,
    )
  )
    return 'PostgreSQL rejected the database credentials';
  if (
    /tenant or user not found|no such user|role .* does not exist/i.test(stderr)
  )
    return 'PostgreSQL did not recognise the project or user at this pooler';
  if (/certificate|ssl error|tls error/i.test(stderr))
    return 'PostgreSQL TLS verification failed';
  if (
    /could not translate|could not connect|connection .* failed|timeout expired|network is unreachable/i.test(
      stderr,
    )
  )
    return 'PostgreSQL connection failed before authentication could complete';
  if (/permission denied/i.test(stderr)) return 'PostgreSQL permission denied';
  return 'Hosted catalogue SQL failed. Check the lifecycle schema and transaction parity';
}

export function catalogueConnection(target, value) {
  if (!Object.hasOwn(opportunityProjects, target))
    throw Error('Choose staging or production');
  const projectId = opportunityProjects[target];
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error('Missing hosted catalogue Postgres connection');
  }
  const direct =
    url.hostname === 'db.' + projectId + '.supabase.co' &&
    url.username === 'postgres';
  const pooler =
    /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname) &&
    url.username === 'postgres.' + projectId;
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    url.pathname !== '/postgres' ||
    (!direct && !pooler) ||
    !url.password ||
    [...url.searchParams].some(([key]) => key !== 'sslmode')
  ) {
    throw Error(
      'Connection does not match the approved hosted catalogue project',
    );
  }
  const password = decodeURIComponent(url.password);
  if (/^\[YOUR-(?:DATABASE-)?PASSWORD\]$/i.test(password))
    throw Error(
      'Replace the Supabase password placeholder in the GitHub secret',
    );
  return {
    projectId,
    postgres: {
      PGHOST: url.hostname,
      PGPORT: url.port || '5432',
      PGDATABASE: 'postgres',
      PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: password,
      PGSSLMODE: 'verify-full',
    },
  };
}

export function hostedCatalogue(target, value) {
  const connection = catalogueConnection(target, value);
  let readBytes = 0;
  async function exec(statement) {
    const result = spawnSync(
      'psql',
      ['-X', '-w', '-qAt', '-v', 'ON_ERROR_STOP=1'],
      {
        env: {
          PATH: process.env.PATH,
          ...connection.postgres,
          PGSSLROOTCERT: process.env.PGSSLROOTCERT ?? supabaseRootCa,
          PGCONNECT_TIMEOUT: '10',
        },
        input: statement + '\n',
        encoding: 'utf8',
        maxBuffer: 48 * 1024 * 1024,
        timeout: 45_000,
      },
    );
    if (result.error || result.status !== 0)
      throw Error(postgresFailureReason(result));
    readBytes += Buffer.byteLength(result.stdout);
    return [
      { rows: result.stdout.trim() ? [{ value: result.stdout.trim() }] : [] },
    ];
  }

  return {
    projectId: connection.projectId,
    get readBytes() { return readBytes; },
    exec,
    async query(statement, parameters = []) {
      const select = statement.replace(/\$(\d+)\b/g, (_, i) =>
        sqlText(parameters[Number(i) - 1]),
      );
      const result = await exec(
        "select coalesce(jsonb_agg(item),'[]') from (" + select + ') as item;',
      );
      return { rows: JSON.parse(result[0].rows[0].value) };
    },
    async close() {},
  };
}
