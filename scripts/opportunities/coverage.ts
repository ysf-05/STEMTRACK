import type { PrivateReviewOpportunity, PublicOpportunity } from '../../data/types.ts';
import { opportunityTypes, educationStages, undergraduateYears, locations, industryNames, stemFields } from '../../data/taxonomies.ts';
import { opportunityStatus } from '../../lib/filters.ts';

function distribution(values: string[], vocabulary: readonly string[] = []) {
  return Object.fromEntries([...new Set([...vocabulary, ...values])].sort().map(
    (key) => [key, values.filter((value) => value === key).length],
  ));
}

/** Offline, deterministic: counts unique values per record, not location rows. */
export function opportunityCoverage(
  review: readonly PrivateReviewOpportunity[],
  records: readonly PublicOpportunity[],
  asOf: string,
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || Number.isNaN(Date.parse(asOf))) throw new Error('Provide an ISO audit date');
  const now = new Date(asOf + 'T12:00:00Z');
  const countMany = (get: (item: PublicOpportunity) => string[], vocabulary: readonly string[] = []) =>
    distribution(records.flatMap((item) => [...new Set(get(item))]), vocabulary);
  const identities = distribution(review.map((item) => item.sourceIdentityKey));
  const urlIssues = review.flatMap((item) => ['applicationUrl', 'sourceUrl'].flatMap((field) => {
    const value = item[field as 'applicationUrl' | 'sourceUrl'];
    try {
      const url = new URL(value ?? '');
      if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password || /example\.(com|org)|localhost/.test(url.hostname)) throw new Error('Malformed');
      return [];
    } catch { return [{ id: item.id, field, value: value ?? null }]; }
  }));
  const age = (date?: string) => {
    if (!date || Number.isNaN(Date.parse(date))) return 'Unknown';
    const days = Math.floor((now.getTime() - Date.parse(date)) / 86400000);
    return days < 0 ? 'Future date' : days <= 14 ? '0–14 days' : days <= 30 ? '15–30 days' : days <= 60 ? '31–60 days' : days <= 90 ? '61–90 days' : 'Over 90 days';
  };
  return {
    asOf, totalRecords: review.length, publicRecords: records.length,
    unpublishedRecords: review.filter((item) => !records.some((record) => record.id === item.id)).length,
    privateReviewRows: review.length,
    notes: 'All ingestion rows are private; public records are separate projections. Multi-valued totals can exceed the public count. URL checks are syntax-only, not live availability checks.',
    reviewState: distribution(review.map((item) => item.reviewStatus)),
    status: distribution(records.map((item) => opportunityStatus(item, now)), ['Open', 'Closing soon', 'Closed', 'Rolling', 'Deadline not stated']),
    opportunityType: distribution(records.map((item) => item.opportunityType), opportunityTypes),
    educationStage: countMany((item) => item.educationStages, [...educationStages, 'PhD / Doctoral']),
    undergraduateYear: countMany((item) => item.undergraduateYears, undergraduateYears),
    undergraduateRecordsWithoutYear: records.filter((item) => item.educationStages.includes('Undergraduate') && !item.undergraduateYears.length).map((item) => item.id),
    country: countMany((item) => item.locationDetails?.map((location) => location.country) ?? ['Not stated']),
    region: countMany((item) => item.locations, locations),
    employer: distribution(records.map((item) => item.companyId ?? item.companyName)),
    industry: countMany((item) => item.industries, industryNames),
    stemField: countMany((item) => item.stemFields, stemFields),
    paidStatus: distribution(records.map((item) => item.paidStatus), ['Paid', 'Unpaid', 'Unknown']),
    workFormat: distribution(records.map((item) => item.workFormat ?? 'Not stated'), ['On-site', 'Hybrid', 'Remote', 'Varies', 'Not stated']),
    missingFixedDeadline: records.filter((item) => !item.deadline).map((item) => item.id),
    compensationNotStated: records.filter((item) => item.paidStatus === 'Unknown').map((item) => item.id),
    compensationDetailNotStated: records.filter((item) => !item.salaryText).map((item) => item.id),
    publicReviewAge: distribution(records.map((item) => age(item.lastVerified))),
    privateReviewAge: distribution(review.map((item) => age(item.reviewedAt))),
    duplicateSourceIdentities: Object.entries(identities).filter(([, count]) => count > 1).map(([identity, count]) => ({ identity, count })),
    urlIssues,
  };
}
