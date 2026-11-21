import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { opportunityProjects } from './prompt-batch.ts';

const supabaseRootCa = fileURLToPath(
  new URL('../../supabase/prod-ca-2021.crt', import.meta.url),
);

export const sqlText = (value) =>
  "'" + String(value).replaceAll("'", "''") + "'";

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
  return {
    projectId,
    postgres: {
      PGHOST: url.hostname,
      PGPORT: url.port || '5432',
      PGDATABASE: 'postgres',
      PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: decodeURIComponent(url.password),
      PGSSLMODE: 'verify-full',
    },
  };
}

export function hostedCatalogue(target, value) {
  const connection = catalogueConnection(target, value);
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
      throw Error(
        'Hosted catalogue SQL failed. Check the connection, lifecycle schema and transaction parity.',
      );
    return [
      { rows: result.stdout.trim() ? [{ value: result.stdout.trim() }] : [] },
    ];
  }

  return {
    projectId: connection.projectId,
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
