import { createHash } from 'node:crypto';
import {
  opportunityRoleCategory,
  roleCategories,
} from '../../lib/opportunities/role-category.ts';
import { companies } from '../../data/companies.ts';
import type {
  GeographyPreference,
  PrivateReviewOpportunity,
  WorkFormat,
} from '../../data/types.ts';
import {
  countryCode,
  locationGroups,
  locationLabel,
  type CountryCode,
} from '../../lib/geography.ts';
import {
  opportunityBatchSql,
  prepareOpportunityBatch,
  type OpportunitySnapshot,
} from './prompt-batch.ts';
import { sources, type SourceId } from './employer-sources.ts';
import { workdaySites } from './workday-feed.ts';
import { bindSourceSql } from './source-pilot-store.ts';
import type { ReviewObservation } from './source-pilot.ts';

interface EditorialCopy {
  roleFamily?: string;
  summary: string;
  description: string;
  industries: string[];
  stemFields: string[];
  policyReason: string;
  applicationEvidence: string;
  workFormat?: WorkFormat;
}

const legacyLocation: Partial<Record<CountryCode, GeographyPreference>> = {
  GB: 'UK',
  US: 'USA',
  // No Canadian legacy tag exists. locationDetails carries the real country and
  // takes precedence everywhere; this matches the existing Canadian record.
  CA: 'USA',
  AE: 'UAE',
  FR: 'Europe',
  DE: 'Europe',
  SA: 'Middle East',
};

export function sourceCandidate(
  source: SourceId,
  row: ReviewObservation,
  copy: EditorialCopy,
  now = new Date(),
) {
  const approved = row.eligibilityReview;
  if (
    row.status !== 'active' ||
    !approved ||
    now.getTime() - Date.parse(row.lastSeen) > 86_400_000
  ) {
    throw new Error('Refresh and review the feed observation before promotion');
  }
  const config = sources[source] ?? workdaySites[source];
  const company = companies.find((entry) => entry.name === config.employer);
  if (!company)
    throw new Error(
      'Add the verified employer profile before publishing its first listing',
    );
  const sourcePlatform = `${config.provider}-${config.board.toLowerCase()}`;
  const sourceIdentityKey = [
    company.id,
    sourcePlatform,
    row.posting.id.toLowerCase(),
  ].join('|');
  const hash = createHash('sha256').update(sourceIdentityKey).digest('hex');
  const id = `opp-${hash.slice(0, 16)}`;
  const title = row.posting.title;
  const slug = `${company.id}-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70)}-${hash.slice(0, 8)}`;
  const locations = [
    ...new Set(
      approved.countries.flatMap(
        (country) => legacyLocation[country as CountryCode] ?? [],
      ),
    ),
  ];
  if (!locations.length)
    throw new Error('Reviewed location has no compatible legacy catalogue tag');
  const locationDetails = approved.countries.map((country) => {
    const code = countryCode(country);
    const group = locationGroups.find(
      (value) => code && Object.hasOwn(value.countries, code),
    );
    if (!code || !group)
      throw new Error('Reviewed country is outside the launch geography');
    return { country: locationLabel(code), region: group.region };
  });
  const date = approved.verifiedAt.slice(0, 10);
  const publishedEligibility =
    config.provider === 'teamtailor'
      ? 'See the employer’s vacancy for its degree, study and application requirements.'
      : approved.requiredQualifications;
  const category = opportunityRoleCategory({
    title,
    roleFamily: copy.roleFamily,
    summary: copy.summary,
  });
  const record: PrivateReviewOpportunity = {
    recordKind: 'private-review',
    id,
    slug,
    title,
    companyId: company.id,
    companyName: company.name,
    summary: copy.summary,
    description: copy.description,
    opportunityType: approved.programmeType,
    industries: copy.industries,
    stemFields: copy.stemFields,
    educationStages: approved.educationStages,
    undergraduateYears: [],
    locations,
    locationDetails,
    locationDisplayText: row.posting.location,
    deadlineType: approved.deadline ? 'Fixed' : 'Not stated',
    ...(approved.deadline ? { deadline: approved.deadline } : {}),
    ...(copy.workFormat ? { workFormat: copy.workFormat } : {}),
    paidStatus: 'Unknown',
    programmeDetails: [],
    // Reuse the same labels as Tracker. Industry is independent of job function.
    tags: [
      ...new Set([
        ...copy.stemFields,
        ...copy.industries,
        ...(category ? [roleCategories[category]] : []),
        ...(copy.roleFamily ? [copy.roleFamily] : []),
        approved.programmeType,
        ...approved.educationStages,
        ...locationDetails.map((place) => place.country),
        ...(copy.workFormat ? [copy.workFormat] : []),
      ]),
    ],
    eligibilityNotes: [
      publishedEligibility,
      approved.graduationWindow,
      approved.studyYear,
    ].filter((value): value is string => Boolean(value)),
    sourceUrl: approved.sourceUrl,
    applicationUrl: approved.applicationUrl,
    sourcePlatform,
    sourceJobId: row.posting.id,
    sourceIdentityKey,
    sourceIdentityStrategy: 'source-job-id',
    dateAdded: row.firstSeen.slice(0, 10),
    ...(copy.roleFamily ? { roleFamily: copy.roleFamily } : {}),
    ...(row.posting.sourcePostedDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(row.posting.sourcePostedDate)
      ? { sourcePostedDate: row.posting.sourcePostedDate }
      : {}),
    lastVerified: date,
    firstSeenAt: row.firstSeen,
    lastSeenAt: approved.verifiedAt,
    lastImportedAt: now.toISOString(),
    reviewedAt: approved.verifiedAt,
    verified: true,
    featured: false,
    isDemo: false,
    reviewStatus: 'Approved',
    contentPolicyStatus: 'Clear',
    contentFlags: [],
    contentFlagCodes: [],
    publish: true,
  };
  return {
    record,
    evidence: {
      checkedAt: approved.verifiedAt,
      officialEmployerUrl: config.homepage,
      employerSourceRelationship: Object.hasOwn(workdaySites, source)
        ? 'The employer careers page links to this Workday tenant and site.'
        : source === 'astera-university'
          ? 'Astera Labs links to Greenhouse. The student board shares its ATS office, department and custom field identifiers.'
          : source === 'formlabs-internships'
            ? 'Formlabs internship vacancies match its primary Greenhouse internal requisitions, department and office identifiers.'
            : `Registered employer careers page links to its ${config.provider} board.`,
      sourceUrl: approved.sourceUrl,
      applicationUrl: approved.applicationUrl,
      sourceContentSha256: row.posting.descriptionDigest ?? row.revision,
      applicationsOpen: approved.applicationsOpen,
      policyClear: approved.policyClear,
      earlyCareerFit:
        config.provider === 'teamtailor'
          ? 'The employer’s vacancy supports the recorded stage and degree-level scope. Full evidence is retained in the private source review.'
          : (approved.requiredQualifications ?? approved.evidence),
      stemFit: copy.summary,
      policyReason: copy.policyReason,
      factsChecked: copy.applicationEvidence,
    },
  };
}

export function prepareSourcePromotion(
  catalogue: OpportunitySnapshot,
  source: SourceId,
  row: ReviewObservation,
  copy: EditorialCopy,
  commit = false,
  now = new Date(),
) {
  const candidate = sourceCandidate(source, row, copy, now);
  const id = candidate.record.id;
  const prepared = prepareOpportunityBatch(
    catalogue,
    {
      batchId: 'ats-' + id.slice(4),
      candidates: [candidate],
    },
    now,
  );
  if (!prepared.accepted.length)
    throw new Error(
      prepared.report.skipped[0]?.reason ??
        'Candidate did not pass the catalogue gate',
    );
  // Keep catalogue insertion and monitoring linkage atomic. The default is rehearsal only.
  const batch = opportunityBatchSql(prepared, commit);
  const binding = bindSourceSql(source, row.posting.id, id, row.revision);
  return {
    id,
    sql: batch.replace(
      /(?:commit|rollback);\n$/,
      () =>
        binding.replace(/^begin;\n/, '').replace(/commit;$/, '') +
        (commit ? 'commit;\n' : 'rollback;\n'),
    ),
  };
}
