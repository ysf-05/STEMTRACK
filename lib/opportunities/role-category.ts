import type { Opportunity } from '../../data/types.ts';
import { opportunityFunction } from './career-function.ts';

export const roleCategories = {
  research: 'Science & research',
  engineering: 'Engineering & manufacturing',
  technology: 'Technology & AI',
  consulting: 'Consulting & strategy',
  sustainability: 'Energy & sustainability',
  health: 'Healthcare & biotechnology',
} as const;

export type RoleCategory = keyof typeof roleCategories;

export function roleCategoryKey(value: string): RoleCategory | undefined {
  return Object.hasOwn(roleCategories, value)
    ? (value as RoleCategory)
    : undefined;
}

/** Display grouping only. Eligibility, editorial decisions and employer industry are independent. */
export function opportunityRoleCategory(
  item: Pick<Opportunity, 'title' | 'roleFamily' | 'summary'>,
): RoleCategory | undefined {
  const title = item.title + ' ' + (item.roleFamily ?? '');
  const work = opportunityFunction(item);
  if (
    /\b(?:software|machine learning|ML research|robot (?:policy )?learning|continual learning|world (?:action|foundation) models|spatial intelligence|data (?:management|analyst)|human-AI|AI engineer|computer vision|cybersecurity|data engineer|firmware|cloud engineer|data scien(?:ce|tist)|applied AI|AI research|AI intern|cyber security)\b/i.test(
      title,
    )
  )
    return 'technology';
  if (
    work === 'Consulting' ||
    /\b(?:consultant|strategy analyst)\b/i.test(title)
  )
    return 'consulting';
  if (
    /\b(?:clinical|biotech\w*|biomedical|medical device|pharmac\w*|drug discovery|cell therapy|immuno\w+|translational medicine)\b/i.test(
      title,
    )
  )
    return 'health';
  if (
    /\b(?:renewable\w*|energy systems|sustainab\w*|decarboni[sz]\w*|energy analyst|carbon accounting|energy efficiency|climate (?:model\w*|science|change)|ecolog\w+|hydrogeolog\w*|groundwater specialist|environmental (?:scien\w*|consult\w*|impact|sustainability))\b/i.test(
      title,
    )
  )
    return 'sustainability';
  if (
    work === 'Research & science' ||
    /\b(?:lab technician|analytical development|scientific|geologist|(?:bio|electro|photo)?chemis(?:t|ts|try)|microbiolog\w*|(?:molecular|cell|computational) biology|bioinformatics|genomics|plant science|materials science|accelerated science|seed production|life sciences|physics|R&D (?:intern|internship))\b/i.test(
      title,
    )
  )
    return 'research';
  if (
    work === 'Engineering & technology' ||
    /\b(?:robotics|manufactur\w*|process engineering)\b/i.test(title)
  )
    return 'engineering';
  if (
    work === 'Analytics' &&
    /\b(?:AI|data science|business intelligence)\b/i.test(title)
  )
    return 'technology';
  return undefined;
}
