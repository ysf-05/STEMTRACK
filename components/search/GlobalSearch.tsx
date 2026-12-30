'use client';
/* oxlint-disable jsx-a11y/prefer-tag-over-role -- an ARIA combobox popup of links has no native element */
import {
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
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
import { insightsV2 } from '@/data/insights';

import {
  CatalogueStatus,
  useCatalogue,
} from '@/components/opportunities/OpportunityDataProvider';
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
        insights: insightsV2,
        opportunities: items ?? [],
      }),
    [query, items],
  );
  const kinds = (Object.keys(groups) as SearchKind[]).filter(
    (kind) => groups[kind].length > 0,
  );
  const results = kinds.flatMap((kind) => groups[kind]);
  const total = results.length;
  const searching = query.trim().length > 1;
  // -1 keeps Enter from opening a result the user has not chosen.
  const [chosen, choose] = useState(-1);
  const active = chosen < total ? chosen : -1;
  const listId = useId();
  const option = (index: number) => listId + '-option-' + index;
  function move(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!searching || !total) return;
    const next =
      event.key === 'ArrowDown'
        ? (active + 1) % total
        : event.key === 'ArrowUp'
          ? (active <= 0 ? total : active) - 1
          : event.shiftKey
            ? null // Shift+Home/End select text in the field.
            : event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? total - 1
                : null;
    if (next !== null) {
      event.preventDefault();
      choose(next);
      document
        .getElementById(option(next))
        ?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      // With nothing highlighted, Enter opens the best match.
      document.getElementById(option(Math.max(active, 0)))?.click();
    }
  }
  let position = 0;
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) {
          setQuery('');
          choose(-1);
        }
      }}
    >
      <DialogTrigger
        className={trigger === 'hero' ? 'search-trigger' : 'icon-button'}
        aria-label={trigger === 'hero' ? undefined : 'Open global search'}
        aria-keyshortcuts="Control+K Meta+K"
      >
        {trigger === 'hero' ? (
          <>
            <Search aria-hidden /> Search careers, companies, industries or
            opportunities… <kbd>{shortcut}</kbd>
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
          Find jobs, careers, industries, employers and guides.
        </DialogDescription>
        <label className="global-search__input">
          <Search aria-hidden />
          <span className="sr-only">Search STEMTRACK</span>
          <input
            role="combobox"
            aria-expanded={searching && total > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? option(active) : undefined}
            aria-describedby={listId + '-hint'}
            autoComplete="off"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              choose(-1);
            }}
            onKeyDown={move}
            placeholder="Try Chemistry, UAE or semiconductors"
          />
        </label>
        <p className="search-hint" id={listId + '-hint'}>
          {searching
            ? 'Use ↑ and ↓ to choose a result, Enter to open it.'
            : 'Type at least 2 characters.'}
        </p>
        <output className="sr-only">
          {!searching
            ? ''
            : !items && !total
              ? ''
              : total === 0
                ? 'No results'
                : total + (total === 1 ? ' result' : ' results')}
        </output>
        {searching && (
          <div
            className="search-groups"
            id={listId}
            role="listbox"
            aria-label="Search results"
          >
            {kinds.map((kind) => {
              const heading = listId + '-' + kind;
              return (
                <section role="group" aria-labelledby={heading} key={kind}>
                  <p className="eyebrow" id={heading}>
                    {kind === 'Opportunities'
                      ? 'Tracker'
                      : kind === 'Careers'
                        ? 'Career pathways'
                        : kind === 'Insights'
                          ? 'Guides'
                          : kind}
                  </p>
                  {groups[kind].map((item) => {
                    const index = position++;
                    return (
                      <Link
                        key={item.href}
                        id={option(index)}
                        role="option"
                        aria-selected={index === active}
                        tabIndex={-1}
                        href={item.href}
                        onMouseMove={() => choose(index)}
                        onClick={() => setOpen(false)}
                      >
                        <span>
                          <b>{item.title}</b>
                          <small>{item.description}</small>
                        </span>
                        <ArrowRight aria-hidden />
                      </Link>
                    );
                  })}
                </section>
              );
            })}
            {!items && (
              <section
                role="group"
                aria-label="Tracker results"
                aria-busy={!failed}
              >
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
