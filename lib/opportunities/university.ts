import type { EducationStage, Opportunity } from '../../data/types.ts';
import { opportunityCountries } from '../geography.ts';

export type UniversityStage = Exclude<EducationStage, 'School / Sixth Form'>;
export const universityStages: readonly UniversityStage[] = [
  'Undergraduate', 'Master’s / Postgraduate', 'PhD / Doctoral', 'Graduate / Early Career',
];

export function universityStage(stage: string): stage is UniversityStage {
  return universityStages.some(value => value === stage);
}

export function inUniversityScope(item: Opportunity): boolean {
  // Legacy mixed school/graduate tags do not establish a distinct university route.
  // A reviewer can approve the explicit university route after checking the requisition.
  return !item.educationStages.includes('School / Sixth Form') &&
    item.educationStages.some(universityStage) && opportunityCountries(item).length > 0;
}
