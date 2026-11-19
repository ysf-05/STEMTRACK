import type {
  ContentPolicyStatus,
  DeadlineType,
  GeographyPreference,
  Opportunity,
  PrivateReviewOpportunity,
  PublicOpportunity,
  OpportunityReviewStatus,
  OpportunityType,
  PaidStatus,
  UndergraduateYear,
  EducationStage,
  WorkFormat,
} from '../../data/types.ts';
import {
  sanitizePublicCopy,
  sanitizePublicCopyList,
} from './public-copy.ts';

export const OPPORTUNITY_SCHEMA_VERSION = 1;

export const OPPORTUNITY_TYPES = [
  'Internship',
  'Industrial placement',
  'Research placement',
  'Apprenticeship',
  'Work experience',
  'Insight / spring programme',
  'School-leaver / entry-level role',
  'Graduate role',
  'Scholarship / fellowship',
] as const satisfies readonly OpportunityType[];

export const STEM_FIELDS = [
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

export const INDUSTRIES = [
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

export const EDUCATION_STAGES = [
  'School / Sixth Form',
  'Undergraduate',
  'Master’s / Postgraduate',
  'Graduate / Early Career',
  'PhD / Doctoral',
] as const satisfies readonly EducationStage[];

export const UNDERGRADUATE_YEARS = [
  'First year',
  'Intermediate year',
  'Penultimate year',
  'Final year',
] as const satisfies readonly UndergraduateYear[];

export const LOCATIONS = [
  'UK',
  'USA',
  'UAE',
  'Europe',
  'Middle East',
] as const satisfies readonly GeographyPreference[];

export const WORK_FORMATS = [
  'On-site',
  'Hybrid',
  'Remote',
  'Varies',
] as const satisfies readonly WorkFormat[];

export const DEADLINE_TYPES = [
  'Fixed',
  'Rolling',
  'Not stated',
] as const satisfies readonly DeadlineType[];

export const PAID_STATUSES = [
  'Paid',
  'Unpaid',
  'Unknown',
] as const satisfies readonly PaidStatus[];

export const CONTENT_POLICY_STATUSES = [
  'Clear',
  'Needs review',
  'Excluded',
] as const satisfies readonly ContentPolicyStatus[];

export const REVIEW_STATUSES = [
  'Approved',
  'Hold',
  'Needs verification',
  'Draft',
  'Rejected',
] as const satisfies readonly OpportunityReviewStatus[];

export const LOCATION_SCOPES = [
  'single-location',
  'multi-location',
  'global',
] as const;

export const REQUIRED_OPPORTUNITY_HEADERS = [
  'company_id',
  'company_name',
  'opportunity_title',
  'source_opportunity_label',
  'opportunity_type',
  'summary',
  'description',
  'industries',
  'stem_fields',
  'education_stages',
  'undergraduate_years',
  'locations',
  'location_details',
  'location_scope',
  'location_display_text',
  'work_format',
  'deadline_type',
  'deadline',
  'source_posted_date',
  'start_date_text',
  'duration_text',
  'paid_status',
  'salary_text',
  'programme_details',
  'eligibility_notes',
  'language_requirements',
  'visa_notes',
  'application_url',
  'source_url',
  'source_platform',
  'source_job_id',
  'business_unit',
  'role_family',
  'last_verified',
  'date_added',
  'content_policy_status',
  'content_flags',
  'review_status',
  'publish',
  'featured',
  'verified',
  'internal_notes',
] as const;

export function isHttpsUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** The single public visibility boundary for real opportunity records. */
export function isPublishableOpportunity(opportunity: Opportunity): boolean {
  if (opportunity.recordKind === 'public')
    return (
      opportunity.isDemo === false &&
      opportunity.verified === true &&
      isHttpsUrl(opportunity.applicationUrl) &&
      isHttpsUrl(opportunity.sourceUrl)
    );
  return (
    opportunity.isDemo === false &&
    opportunity.publish === true &&
    opportunity.verified === true &&
    opportunity.reviewStatus === 'Approved' &&
    opportunity.contentPolicyStatus === 'Clear' &&
    isHttpsUrl(opportunity.applicationUrl) &&
    isHttpsUrl(opportunity.sourceUrl)
  );
}

export function toPublicOpportunity(
  opportunity: PrivateReviewOpportunity,
): PublicOpportunity | undefined {
  if (!isPublishableOpportunity(opportunity)) return undefined;
  const {
    internalNotes: _internalNotes,
    contentFlags: _contentFlags,
    contentPolicyStatus: _contentPolicyStatus,
    reviewStatus: _reviewStatus,
    publish: _publish,
    sourcePlatform: _sourcePlatform,
    sourceJobId: _sourceJobId,
    sourceIdentityKey: _sourceIdentityKey,
    sourceIdentityStrategy: _sourceIdentityStrategy,
    firstSeenAt: _firstSeenAt,
    lastSeenAt: _lastSeenAt,
    lastImportedAt: _lastImportedAt,
    reviewedAt: _reviewedAt,
    contentFlagCodes: _contentFlagCodes,
    recordKind: _recordKind,
    ...factualRecord
  } = opportunity;
  return {
    ...factualRecord,
    recordKind: 'public',
    summary: sanitizePublicCopy(factualRecord.summary),
    description: sanitizePublicCopy(factualRecord.description),
    programmeDetails: sanitizePublicCopyList(factualRecord.programmeDetails),
    eligibilityNotes: sanitizePublicCopyList(
      factualRecord.eligibilityNotes ?? [],
    ),
    languageRequirements: sanitizePublicCopyList(
      factualRecord.languageRequirements ?? [],
    ),
    ...(factualRecord.visaNotes
      ? { visaNotes: sanitizePublicCopy(factualRecord.visaNotes) }
      : {}),
    publicProjection: true,
  };
}
