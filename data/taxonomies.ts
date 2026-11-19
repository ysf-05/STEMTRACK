import type {
  GeographyPreference,
  OpportunityType,
  UndergraduateYear,
  EducationStage,
  WorkStyle,
} from './types';

export const stemFields = [
  'Biology',
  'Chemistry',
  'Computer Science',
  'Engineering',
  'Environmental / Earth Science',
  'Materials Science',
  'Mathematics',
  'Medicine',
  'Physics',
] as const;

export const workStyles: WorkStyle[] = [
  'Discover & Research',
  'Build & Engineer',
  'Analyse & Model',
  'Advise & Strategise',
  'Treat & Care',
  'Commercialise & Grow',
  'Teach & Communicate',
  'Protect & Regulate',
];

export const educationStages: EducationStage[] = [
  'School / Sixth Form',
  'Undergraduate',
  'Master’s / Postgraduate',
  'Graduate / Early Career',
];

export const undergraduateYears: UndergraduateYear[] = [
  'First year',
  'Intermediate year',
  'Penultimate year',
  'Final year',
];

export const industryNames = [
  'Advanced Materials',
  'Aerospace',
  'Biotechnology',
  'Chemicals',
  'Climate & Sustainability',
  'Consulting',
  'Energy',
  'Healthcare / MedTech',
  'Pharmaceuticals',
  'Semiconductors',
  'Technology',
] as const;

export const locations: GeographyPreference[] = [
  'UK',
  'USA',
  'UAE',
  'Europe',
  'Middle East',
];

export const opportunityTypes: readonly OpportunityType[] = [
  'Internship',
  'Industrial placement',
  'Research placement',
  'Apprenticeship',
  'Work experience',
  'Insight / spring programme',
  'School-leaver / entry-level role',
  'Graduate role',
  'Scholarship / fellowship',
] as const;

export const opportunityTypesByStage: Record<
  EducationStage,
  readonly OpportunityType[]
> = {
  'School / Sixth Form': [
    'Apprenticeship',
    'Work experience',
    'Insight / spring programme',
    'School-leaver / entry-level role',
    'Scholarship / fellowship',
  ],
  Undergraduate: [
    'Internship',
    'Industrial placement',
    'Research placement',
    'Work experience',
    'Insight / spring programme',
    'Scholarship / fellowship',
  ],
  'Master’s / Postgraduate': [
    'Internship',
    'Research placement',
    'Graduate role',
    'Scholarship / fellowship',
  ],
  'PhD / Doctoral': ['Internship', 'Research placement', 'Scholarship / fellowship'],
  'Graduate / Early Career': ['Graduate role', 'Research placement', 'Scholarship / fellowship'],
};

export function opportunityPrioritiesFor(
  stage: EducationStage | undefined,
  undergraduateYear: UndergraduateYear | undefined,
) {
  if (!stage) return [];
  const options = [...opportunityTypesByStage[stage]];
  if (stage === 'Undergraduate' && undergraduateYear === 'Final year') {
    options.push('Graduate role');
  }
  return options;
}
