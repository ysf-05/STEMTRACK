'use client';

import { useState } from 'react';
import { ArrowUpRight, Columns2, ChevronDown } from 'lucide-react';
import { AppLink } from '@/components/shared/AppLink';
import type { Opportunity, Preferences } from '@/data/types';
import {
  formatOpportunityDeadline,
  formatOpportunityLocations,
} from '@/lib/opportunity-presentation';
import { opportunityStatus } from '@/lib/filters';
import { scoreOpportunity } from '@/lib/recommendations';

import { RequirementNotes } from '@/components/opportunities/RequirementNotes';
type Row = [string, (role: Opportunity) => React.ReactNode];
const facts: Row[] = [
  ['Location', formatOpportunityLocations],
  ['Programme', (x) => x.opportunityType],
  [
    'Who can apply',
    (x) => [...x.educationStages, ...x.undergraduateYears].join(' · '),
  ],
  [
    'Requirements',
    (x) =>
      x.eligibilityNotes?.length ? (
        <RequirementNotes notes={x.eligibilityNotes} />
      ) : null,
  ],
  ['Overview', (x) => x.summary],
  [
    'Start & duration',
    (x) => [x.startDateText, x.durationText].filter(Boolean).join(' · '),
  ],
  [
    'Pay',
    (x) =>
      x.salaryText || (x.paidStatus === 'Unknown' ? undefined : x.paidStatus),
  ],
  ['Work format', (x) => x.workFormat],
  ['Visa information', (x) => x.visaNotes],
  ['Languages', (x) => x.languageRequirements?.join(' ')],
  ['Last checked', (x) => x.lastVerified?.slice(0, 10)],
];
export function CompareRoles({
  roles,
  preferences,
  now,
}: {
  roles: Opportunity[];
  preferences: Preferences | null;
  now: Date;
}) {
  const [ids, choose] = useState<string[]>([]);
  if (roles.length < 2) return null;
  const first = roles.find((r) => r.id === ids[0]) ?? roles[0];
  const second =
    roles.find((r) => r.id === ids[1] && r.id !== first.id) ??
    roles.find((r) => r.id !== first.id)!;
  const pair = [first, second];
  const rows: Row[] = [
    [
      'Availability',
      (role) => {
        const status = opportunityStatus(role, now);
        return status === 'Deadline not stated'
          ? 'Listed · check employer'
          : status;
      },
    ],
    ['Deadline', formatOpportunityDeadline],
    ...facts,
  ];
  if (preferences?.stage.length)
    rows.splice(2, 0, [
      'Profile checks',
      (role) => {
        const { conflicts, checks, reasons } = scoreOpportunity(
          role,
          preferences,
        );
        if (conflicts?.length)
          return 'Outside your preferences. ' + conflicts.join('. ');
        return (
          [...(checks ?? []), ...(reasons ?? []).slice(0, 2)].join(' · ') ||
          'Confirm requirements with employer'
        );
      },
    ]);
  return (
    <details className="comparison">
      <summary>
        <Columns2 size={17} /> Compare saved roles <ChevronDown size={17} />
      </summary>
      <div className="compare-selects">
        {pair.map((r, i) => (
          <label key={i}>
            Role {i + 1}
            <select
              value={r.id}
              onChange={(e) =>
                choose(pair.map((x, n) => (i === n ? e.target.value : x.id)))
              }
            >
              {roles.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                  disabled={item.id === pair[1 - i].id}
                >
                  {item.companyName} · {item.title}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <table aria-label="Role comparison">
        <thead>
          <tr>
            <td>Compare</td>
            {pair.map((r) => (
              <th key={r.id} scope="col">
                <AppLink href={'/opportunities/' + r.slug}>
                  <span>
                    {r.companyName} <ArrowUpRight size={14} />
                  </span>
                  {r.title}
                </AppLink>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, read]) => {
            const values = pair.map(read);
            if (!values.some(Boolean)) return null;
            return (
              <tr key={label}>
                <th scope="row">{label}</th>
                {values.map((value, i) => (
                  <td key={pair[i].id}>{value || 'Not stated'}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        Check the employer’s listing before applying. An unlisted requirement
        may still apply.
      </p>
    </details>
  );
}
