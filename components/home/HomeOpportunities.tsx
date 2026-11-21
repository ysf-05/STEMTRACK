'use client';

import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AppLink as Link } from '@/components/shared/AppLink';
import { OpportunityRow } from '@/components/opportunities/OpportunityRow';
import { usePublicOpportunities } from '@/components/opportunities/OpportunityDataProvider';
import { useStoredPreferences } from '@/hooks/use-preferences';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';
import { sortOpportunities } from '@/lib/filters';
import { rankMatches, scoreOpportunity } from '@/lib/recommendations';

export function HomeOpportunities() {
  const listings = usePublicOpportunities();
  const preferences = useStoredPreferences();
  const [now] = useState(() => new Date());
  const active = useMemo(
    () =>
      sortOpportunities(
        listings.filter((item) => isCurrentPublicOpportunity(item, now)),
        'recent',
      ),
    [listings, now],
  );
  const matches = useMemo(
    () =>
      preferences
        ? rankMatches(active, scoreOpportunity, preferences)
            .filter(
              (match) => match.eligible && match.label !== 'Explore further',
            )
            .slice(0, 4)
            .map(({ item }) => item)
        : [],
    [active, preferences],
  );
  if (active.length === 0) return null;
  const rows = matches.length ? matches : active.slice(0, 4);
  return (
    <section className="discover-section">
      <header>
        <h2>
          {matches.length ? 'Opportunities for you' : 'Recent opportunities'}
        </h2>
        <Link
          href={
            matches.length ? '/opportunities?sort=relevance' : '/opportunities'
          }
        >
          View Tracker <ArrowRight size={16} />
        </Link>
      </header>
      <div className="catalogue-list">
        {rows.map((item) => (
          <OpportunityRow key={item.id} opportunity={item} now={now} />
        ))}
      </div>
    </section>
  );
}
