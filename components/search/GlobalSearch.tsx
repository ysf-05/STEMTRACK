'use client';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AppLink as Link } from '@/components/shared/AppLink';
import { Search, ArrowRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';

import { CatalogueStatus, useCatalogue } from '@/components/opportunities/OpportunityDataProvider';
import { groupSearch, type SearchKind } from '@/lib/search';

// The platform is stable for the lifetime of a document.
const subscribePlatform = () => () => {};
export function GlobalSearch({
  trigger = 'icon',
}: {
  trigger?: 'icon' | 'hero';
}) {
  const shortcut = useSyncExternalStore(
    subscribePlatform,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'),
    () => 'Ctrl K',
  );
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState('');
  const { items, failed, load } = useCatalogue(open);
  useEffect(() => {
    const show = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', show);
    return () => document.removeEventListener('keydown', show);
  }, []);
  const groups = useMemo(
    () =>
      groupSearch(query, {
        careers: careersV2,
        companies,
        industries: industriesV2,
        insights: [],
        opportunities: items ?? [],
      }),
    [query, items],
  );
  const total = Object.values(groups).flat().length;
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) setQuery('');
      }}
    >
      <DialogTrigger
        className={trigger === 'hero' ? 'search-trigger' : 'icon-button'}
        aria-label="Open global search"
      >
        {trigger === 'hero' ? (
          <>
            <Search /> Search careers, companies, industries or opportunities…{' '}
            <kbd>{shortcut}</kbd>
          </>
        ) : (
          <>
            <Search aria-hidden />
            <span className="rail-search">
              Search <kbd>{shortcut}</kbd>
            </span>
          </>
        )}
      </DialogTrigger>
      <DialogContent className="global-search" showCloseButton>
        <DialogTitle className="eyebrow">STEMTRACK SEARCH</DialogTitle>
        <DialogDescription>
          Find jobs, careers, industries and employers.
        </DialogDescription>
        <label className="global-search__input">
          <Search />
          <span className="sr-only">Search STEMTRACK</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try Chemistry, UAE or semiconductors"
          />
        </label>
        {query.trim().length > 1 && (
          <div className="search-groups">
            {(Object.keys(groups) as SearchKind[]).map(
              (kind) =>
                groups[kind].length > 0 && (
                  <section key={kind}>
                    <p className="eyebrow">
                      {kind === 'Opportunities'
                        ? 'Tracker'
                        : kind === 'Careers'
                          ? 'Career pathways'
                          : kind}
                    </p>
                    {groups[kind].map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                      >
                        <span>
                          <b>{item.title}</b>
                          <small>{item.description}</small>
                        </span>
                        <ArrowRight />
                      </Link>
                    ))}
                  </section>
                ),
            )}
            {!items && (
              <section aria-label="Tracker results" aria-busy={!failed}>
                <p className="eyebrow">Tracker</p>
                <CatalogueStatus failed={failed} onRetry={() => load(true)} />
              </section>
            )}
            {items && total === 0 && (
              <p className="search-empty">
                No results. Try a broader subject, industry or location.
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
