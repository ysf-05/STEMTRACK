import type { Opportunity, WorkStyle } from '../../data/types.ts';

const transferable = [
  {
    name: 'Consulting',
    titles: /\b(?:consultant|consulting|strategy analyst|business analyst)\b/i,
    duties:
      /\b(?:analys\w*|model\w*|evaluate|research|transformation|strategy)\b/i,
    style: 'Advise & Strategise',
  },
  {
    name: 'Analytics',
    titles:
      /\b(?:analysis|analytics|data analyst|business intelligence|insights analyst)\b/i,
    duties:
      /\b(?:analys\w*|model\w*|statistics|visuali[sz]\w*|SQL|forecast\w*)\b/i,
    style: 'Analyse & Model',
  },
  {
    name: 'Product & innovation',
    titles:
      /\b(?:product manage\w*|product strategy|innovation analyst|commercialisation)\b/i,
    duties:
      /\b(?:user research|prototyp\w*|product metrics|product requirements|technical feasibility)\b/i,
    style: 'Commercialise & Grow',
  },
  {
    name: 'Operations',
    titles: /\b(?:supply chain|operations analyst|industrial strategy)\b/i,
    duties:
      /\b(?:analys\w*|model\w*|forecast\w*|optimi[sz]\w*|process improvement)\b/i,
    style: 'Analyse & Model',
  },
  {
    name: 'Intellectual property',
    titles: /\b(?:patent|intellectual property)\b/i,
    duties:
      /\b(?:patent search|technical analysis|prior art|patent applications)\b/i,
    style: 'Protect & Regulate',
  },
  {
    name: 'Science communication',
    titles:
      /\b(?:science communicat\w*|technical writing|scientific writer)\b/i,
    duties: /\b(?:write|writing|research|edit\w*|technical documentation)\b/i,
    style: 'Teach & Communicate',
  },
] as const satisfies ReadonlyArray<{
  name: string;
  titles: RegExp;
  duties: RegExp;
  style: WorkStyle;
}>;

export const careerFunctions: readonly string[] = [
  ...transferable.map(({ name }) => name),
  'Research & science',
  'Engineering & technology',
  'Other',
];

export function transferableFunction(title: string, duties: string) {
  return transferable.find(
    (item) => item.titles.test(title) && item.duties.test(duties),
  );
}

export function opportunityFunction(
  item: Pick<Opportunity, 'title' | 'summary' | 'roleFamily'>,
) {
  const family = item.roleFamily ?? '';
  const exact = transferable.find(({ name }) => name === family);
  if (exact) return exact.name;
  if (/\bconsulting\b/i.test(family)) return 'Consulting';
  if (/\b(?:operation\w*|supply chain|manufacturing)\b/i.test(family))
    return 'Operations';
  if (/\b(?:data analysis|modelling)\b/i.test(family)) return 'Analytics';
  const inferred = transferableFunction(item.title, item.summary);
  if (inferred) return inferred.name;
  const role = family + ' ' + item.title;
  if (
    /\b(?:research|scientist|chemist|laboratory|clinical|characterisation)\b/i.test(
      role,
    )
  )
    return 'Research & science';
  if (
    /\b(?:software|hardware|engineer\w*|developer|information technology|controls|CPU)\b/i.test(
      role,
    )
  )
    return 'Engineering & technology';
  return 'Other';
}

export function opportunityWorkStyle(item: Opportunity): WorkStyle | undefined {
  return transferable.find((entry) => entry.name === opportunityFunction(item))
    ?.style;
}
