// One reader per sync. Return the complete membership in one consistent SELECT,
// but transfer review bodies only when their content has changed. The publisher
// still locks and compares the full baseline before inserting anything.
export function reviewSnapshotReader(db) {
  let previous = new Map();
  return async function readReviews() {
    const versions = Object.fromEntries(
      [...previous].map(([id, entry]) => [id, entry.version]),
    );
    const { rows } = await db.query(
      `
      with current_reviews as materialized (
        select id,
          encode(sha256(convert_to(jsonb_build_array(record,public_record,position)::text,'UTF8')),'hex') as version
        from private.opportunity_reviews
      )
      select id, version,
        case when ($1::jsonb ->> id) is distinct from version then
          jsonb_build_object('record',record,'public_record',public_record,'position',position)
        end as body
      from current_reviews join private.opportunity_reviews using (id) order by id`,
      [JSON.stringify(versions)],
    );
    const next = new Map();
    for (const { id, version, body } of rows) {
      const prior = previous.get(id);
      const value = body ?? (prior?.version === version && prior?.value);
      if (!value || value.record.id !== id || next.has(id))
        throw Error('Incomplete review snapshot');
      next.set(id, { version, value });
    }
    previous = next;
    return [...next.values()].map((entry) => entry.value);
  };
}

// One server snapshot and one TLS connection per board. Keep the SQL version
// for the subsequent compare-and-swap, including the missing-board case.
export async function boardSnapshot(db, key, platform) {
  const { rows } = await db.query(
    `
    select ${
      db.projectId
        ? `(select jsonb_build_object('temp',temp_bytes,'reset',stats_reset)
      from pg_stat_database where datname=current_database()) as usage,`
        : ''
    }
    (select jsonb_build_object('state',state,'version',version)
      from private.opportunity_source_pilot where source_id=$2) as saved,
      coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'record', r.record,
        'posting_id', l.posting_id,'availability',a.availability) order by r.id), '[]'::jsonb) as monitored
    from private.opportunity_reviews r
    left join private.opportunity_source_links l on l.opportunity_id=r.id
    left join public.opportunity_source_availability a on a.opportunity_id=r.id
    where r.publishable and r.source_platform=$1 and r.source_job_id is not null
    and (l.source_id is null or l.source_id=$2)`,
    [platform, key],
  );
  if (rows.length !== 1 || !Array.isArray(rows[0].monitored))
    throw Error('Incomplete board baseline');
  return rows[0];
}
