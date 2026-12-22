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
        select id, record, public_record, position,
          encode(sha256(convert_to(jsonb_build_array(record,public_record,position)::text,'UTF8')),'hex') as version
        from private.opportunity_reviews
      )
      select id, version,
        case when ($1::jsonb ->> id) is distinct from version then
          jsonb_build_object('record',record,'public_record',public_record,'position',position)
        end as body
      from current_reviews order by id`,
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
