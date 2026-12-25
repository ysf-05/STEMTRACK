'use client';
import { useInitialQuery } from '@/hooks/use-initial-query';
import { useMemo, useState } from 'react';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { industriesV2 } from '@/data/industries';
import { careersV2 } from '@/data/careers';
import { stemFields, workStyles } from '@/data/taxonomies';
import { AppLink as Link } from '@/components/shared/AppLink';
import { usePublicOpportunities } from '@/components/opportunities/OpportunityDataProvider';
import { indexCurrentOpportunitiesByIndustry } from '@/lib/opportunities/discovery';

export function IndustryExplorer({
  field = '',
  work = '',
}: {
  field?: string;
  work?: string;
}) {
  const params = useInitialQuery();
  const [subject, pick] = useState(params.get('field') ?? field);
  const [style, change] = useState(params.get('work') ?? work);
  const catalogue = usePublicOpportunities();
  const opportunitiesByIndustry = useMemo(
    () => indexCurrentOpportunitiesByIndustry(catalogue),
    [catalogue],
  );
  const careers = careersV2.filter(
    (c) =>
      (!subject || c.stemFields.includes(subject)) &&
      (!style || c.workStyles.some((w) => w === style)),
  );
  const sectors = industriesV2
    .map((industry) => {
      const paths = careers.filter(
        (c) =>
          industry.careerIds.includes(c.id) ||
          c.industries.includes(industry.name),
      );
      const jobs = opportunitiesByIndustry.get(industry.name) ?? [];
      const openings = subject
        ? jobs.filter((x) => x.stemFields.includes(subject)).length
        : jobs.length;
      return { industry, paths, openings };
    })
    .filter(
      (g) =>
        g.paths.length ||
        (!style && (!subject || g.industry.stemFields.includes(subject))),
    )
    .sort((a, b) => b.openings - a.openings);
  function set(f: string, w: string) {
    pick(f);
    change(w);
    const params = new URLSearchParams();
    if (f) params.set('field', f);
    if (w) params.set('work', w);
    history.replaceState(
      history.state,
      '',
      '/industries' + (params.size ? '?' + params : ''),
    );
  }
  return (
    <>
      <section className="pagehero industries-hero">
        <h1>Industries</h1>
        <p>
          Explore careers by subject and work style, then check openings in each
          industry.
        </p>
      </section>
      <section className="frame sectors">
        <div className="sector-controls">
          <select
            value={subject}
            onChange={(e) => set(e.target.value, style)}
            aria-label="Subject"
          >
            <option value="">All subjects</option>
            {stemFields.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          <select
            value={style}
            onChange={(e) => set(subject, e.target.value)}
            aria-label="Work style"
          >
            <option value="">All work styles</option>
            {workStyles.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
          {(subject || style) && (
            <button className="plain-link" onClick={() => set('', '')}>
              Clear filters
            </button>
          )}
        </div>
        <p aria-live="polite">
          {sectors.length} industries · {careers.length} career paths
        </p>
        {!sectors.length && <p>Try a different work style or subject.</p>}
        <div className="sector-grid">
          {sectors.map(({ industry, paths, openings }) => (
            <article key={industry.id}>
              <Link href={'/industries/' + industry.slug}>
                <h2>
                  {industry.name}
                  <ArrowUpRight size={20} />
                </h2>
              </Link>
              <p>{industry.summary}</p>
              <details>
                <summary>{paths.length} related career paths</summary>
                {paths.map((c) => (
                  <Link key={c.id} href={'/careers/' + c.slug}>
                    {c.title}
                    <ArrowUpRight size={14} />
                  </Link>
                ))}
              </details>
              {openings ? (
                <Link
                  className="plain-link"
                  href={
                    '/opportunities?' +
                    new URLSearchParams({
                      industry: industry.name,
                      ...(subject ? { field: subject } : {}),
                    })
                  }
                >
                  {openings}{' '}
                  {openings === 1 ? 'opportunity' : 'opportunities'} in this
                  industry <ArrowRight size={16} />
                </Link>
              ) : (
                <span>No current listings</span>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
