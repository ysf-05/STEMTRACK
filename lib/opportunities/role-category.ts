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
    /\b(?:software|machine learning|AI engineer|computer vision|cybersecurity|data engineer|firmware|cloud engineer)\b/i.test(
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
    /\b(?:clinical|biotech\w*|biomedical|medical device|pharmac\w*|drug discovery)\b/i.test(
      title,
    )
  )
    return 'health';
  if (
    /\b(?:renewable\w*|energy systems|sustainab\w*|decarboni[sz]\w*|energy analyst|carbon accounting)\b/i.test(
      title,
    )
  )
    return 'sustainability';
  if (
    work === 'Research & science' ||
    /\b(?:lab technician|scientific|geologist)\b/i.test(title)
  )
    return 'research';
  if (
    work === 'Engineering & technology' ||
    /\b(?:manufactur\w*|process engineering)\b/i.test(title)
  )
    return 'engineering';
  if (
    work === 'Analytics' &&
    /\b(?:AI|data science|business intelligence)\b/i.test(title)
  )
    return 'technology';
  return undefined;
}
