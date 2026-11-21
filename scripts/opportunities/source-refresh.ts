import type { PrivateReviewOpportunity } from '../../data/types.ts';
import { prepareDatabaseImport, stableJson } from './database-import.ts';

const checks = [
  'id',
  'sourceJobId',
  'sourcePlatform',
  'sourceUrl',
  'applicationUrl',
  'title',
  'companyId',
  'locationDisplayText',
  'locationDetails',
  'educationStages',
  'undergraduateYears',
  'opportunityType',
] as const;

export function prepareSourceRefresh(
  previous: PrivateReviewOpportunity,
  observed: PrivateReviewOpportunity,
  unchangedSourceEvidence = false,
) {
  if (
    !previous.publish ||
    previous.reviewStatus !== 'Approved' ||
    (!unchangedSourceEvidence &&
      stableJson(previous.eligibilityNotes) !==
        stableJson(observed.eligibilityNotes)) ||
    !observed.verified ||
    observed.reviewStatus !== 'Approved' ||
    checks.some(
      (key) => stableJson(previous[key]) !== stableJson(observed[key]),
    )
  )
    return null;
  // An omission might be a provider regression. Hold a disappeared deadline for review.
  if (previous.deadline && !observed.deadline) return null;
  const record = {
    ...previous,
    lastVerified: observed.lastVerified,
    lastSeenAt: observed.lastSeenAt,
    reviewedAt: observed.reviewedAt,
    ...(observed.deadline
      ? { deadlineType: observed.deadlineType, deadline: observed.deadline }
      : {}),
  };
  const [row] = prepareDatabaseImport([record]).rows;
  return row?.public_record ? row : null;
}
