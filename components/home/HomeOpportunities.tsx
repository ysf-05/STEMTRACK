'use client';
import { RequirementNotes } from '@/components/opportunities/RequirementNotes';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  MapPin,
  X,
  Cpu,
  FlaskConical,
  HeartPulse,
  Leaf,
  BriefcaseBusiness,
  Cog,
  ChartNoAxesCombined,
  Rocket,
  Construction,
  Zap,
  CodeXml,
} from 'lucide-react';
import { AppLink as Link } from '@/components/shared/AppLink';
import { SaveButton } from '@/components/saved/SaveButton';
import type { Opportunity } from '@/data/types';
import type { Match } from '@/lib/recommendations';
import {
  formatOpportunityLocations,
  formatOpportunityDeadline,
  canApplyToOpportunity,
} from '@/lib/opportunity-presentation';
import {
  opportunityRoleCategory,
  roleCategories,
} from '@/lib/opportunities/role-category';
import { opportunityRecency } from '@/lib/opportunities/recency';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';

const icons = {
  research: FlaskConical,
  engineering: Cog,
  technology: Cpu,
  consulting: ChartNoAxesCombined,
  sustainability: Leaf,
  health: HeartPulse,
};
export function RoleGlyph({ item }: { item: Opportunity }) {
  const group = opportunityRoleCategory(item);
  const Icon = /civil|structural|construction/i.test(item.title)
    ? Construction
    : /electri|power systems/i.test(item.title)
      ? Zap
      : /software|developer/i.test(item.title)
        ? CodeXml
        : /aerospace|flight|satellite/i.test(item.title)
          ? Rocket
          : group
            ? icons[group]
            : BriefcaseBusiness;
  return (
    <span
      className={'role-glyph glyph-' + (group ?? 'neutral')}
      title={group ? roleCategories[group] : 'Opportunity'}
    >
      <Icon aria-hidden="true" size={22} strokeWidth={1.65} />
      {group && <span className="sr-only">{roleCategories[group]}</span>}
    </span>
  );
}
export function RoleFeed({
  items,
  now,
  closing = false,
  matches = [],
}: {
  items: Opportunity[];
  now: Date;
  closing?: boolean;
  matches?: Match<Opportunity>[];
}) {
  const [open, setOpen] = useState<Opportunity | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const close = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!open || dialog.current?.open) return;
    dialog.current?.showModal();
    close.current?.focus();
  }, [open]);
  const selected = matches.find((m) => m.item.id === open?.id);
  return (
    <div className="role-feed">
      {items.map((item) => {
        const age = opportunityRecency(item, now);
        const why = matches.find((m) => m.item.id === item.id);
        return (
          <article className="feed-row" key={item.id}>
            <RoleGlyph item={item} />
            <div className="feed-summary">
              <button
                aria-haspopup="dialog"
                onClick={() => setOpen(item)}
              >
                {item.title}
              </button>
              <div className="feed-sub">
                <strong>{item.companyName}</strong>
                <span>
                  <MapPin size={13} />
                  {formatOpportunityLocations(item)}
                </span>
              </div>
              {item.recordKind === 'public' &&
                item.sourceAvailability === 'warning' && (
                  <small className="verification-warning">
                    Opening unconfirmed
                  </small>
                )}
              {why && <small>{why.reasons.slice(0, 2).join(' · ')}</small>}
            </div>
            <div className="feed-facts">
              <span>{item.opportunityType}</span>
              {closing ? (
                <small>{formatOpportunityDeadline(item)}</small>
              ) : (
                age && <time dateTime={age.date}>{age.label}</time>
              )}
            </div>
            <SaveButton type="opportunity" id={item.id} title={item.title} snapshot={{ title: item.title, companyName: item.companyName, slug: item.slug }} />
            <ChevronRight size={17} aria-hidden />
          </article>
        );
      })}
      <dialog
        ref={dialog}
        className="role-peek"
        aria-labelledby={titleId}
        onClose={() => setOpen(null)}
      >
        {open && (
          <>
            <div className="peek-head">
              <RoleGlyph item={open} />
              <b>{open.companyName}</b>
              <SaveButton type="opportunity" id={open.id} title={open.title} snapshot={{ title: open.title, companyName: open.companyName, slug: open.slug }} />
              <button
                className="icon-button"
                ref={close}
                aria-label="Close preview"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <h2 id={titleId}>{open.title}</h2>
            <p>
              {formatOpportunityLocations(open)} · {open.opportunityType}
            </p>
            {open.recordKind === 'public' &&
              open.sourceAvailability === 'warning' && (
                <p className="verification-warning">
                  Opening unconfirmed. Check the employer’s site before
                  applying.
                </p>
              )}
            {selected && (
              <section className="peek-why">
                <b>{selected.label}</b>
                <p>{selected.reasons.join(' · ')}</p>
                {selected.checks?.map((c) => (
                  <p key={c}>{c}</p>
                ))}
              </section>
            )}
            <h3>Overview</h3>
            <p>{open.summary}</p>
            <h3>Who can apply</h3>
            <p>{open.educationStages.join(' · ')}</p>
            <RequirementNotes notes={open.eligibilityNotes} />
            <h3>Application deadline</h3>
            <p>{formatOpportunityDeadline(open)}</p>
            <div className="peek-links">
              <Link
                className="text-button"
                href={'/opportunities/' + open.slug}
              >
                Full details <ChevronRight size={15} />
              </Link>
              {open.applicationUrl &&
                canApplyToOpportunity(open) &&
                isCurrentPublicOpportunity(open) && (
                  <a
                    className="btn"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={open.applicationUrl}
                  >
                    Apply <ArrowUpRight size={17} />
                  </a>
                )}
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
