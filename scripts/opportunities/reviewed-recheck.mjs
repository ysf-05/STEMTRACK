import { createHash } from 'node:crypto';
import { companies } from '../../data/companies.ts';
import { countryCode } from '../../lib/geography.ts';
import { ethicalReview } from './eligibility-evidence.mjs';
import { approveObservation, sources } from './source-pilot.ts';

// Reproduce the reviewed batch's text extraction. This is intentionally strict.
// A different representation requires review, never fuzzy similarity.
export function reviewedText(provider, job) {
  if (provider === 'ashby' && job.isListed === true)
    return job.descriptionPlain;
  if (provider === 'greenhouse' && typeof job.content === 'string')
    return job.content
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replace(/<[^>]+>/g, '\n')
      .replaceAll('&amp;', '&')
      .replaceAll('&nbsp;', ' ')
      .replace(/\n\s*/g, '\n')
      .trim();
  if (provider === 'lever' && Array.isArray(job.lists) && job.descriptionPlain)
    return [
      job.descriptionPlain,
      ...job.lists.flatMap((list) => [list.text, list.content]),
      job.additionalPlain,
    ]
      .join('\n')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replace(/<[^>]+>/g, '\n')
      .replace(/\n\s*/g, '\n')
      .trim();
}

// Reuse the human-reviewed eligibility and city breakdown only for an exact
// match. The caller must still check the application on this run before writing.
export function reviewedRecheck(key, original, observation, job, at) {
  if (
    !original?.publish ||
    !original.verified ||
    original.reviewStatus !== 'Approved' ||
    !job ||
    !/^Agent batch [\w-]+: \{/.test(original.internalNotes ?? '')
  )
    return null;
  const { provider, board, employer } = sources[key];
  const body = reviewedText(provider, job);
  if (
    !body ||
    original.sourcePlatform !== provider + '-' + board.toLowerCase() ||
    !companies.some(
      (company) =>
        company.name === employer && company.id === original.companyId,
    )
  )
    return null;
  let evidence;
  try {
    evidence = JSON.parse(
      original.internalNotes.slice(original.internalNotes.indexOf('{')),
    );
  } catch {
    return null;
  }
  if (
    evidence.policyClear !== true ||
    evidence.applicationsOpen !== true ||
    !evidence.stemFit ||
    !evidence.earlyCareerFit ||
    evidence.applicationUrl !== original.applicationUrl ||
    evidence.sourceUrl !== original.sourceUrl ||
    createHash('sha256').update(body).digest('hex') !==
      evidence.sourceContentSha256
  )
    return null;
  const { posting } = observation;
  const applicationUrl =
    posting.applicationUrl ?? posting.sourceUrl + '#application-form';
  const locations = original.locationDetails ?? [];
  const codes = [
    ...new Set(locations.map((x) => countryCode(x.country ?? ''))),
  ];
  const places = posting.location
    .split(/[;•|]|\s+(?:or|\/)\s+/i)
    .map((x) => x.trim());
  // Only the exact city/state strings previously approved, in the same order.
  // A null Greenhouse office is not by itself evidence for a new US job.
  if (
    codes.length !== 1 ||
    codes[0] !== 'US' ||
    places.length !== locations.length ||
    places.some(
      (place, i) =>
        !locations[i].city || !place.startsWith(locations[i].city + ', '),
    ) ||
    places.join(' or ') + ', USA' !== original.locationDisplayText ||
    (provider !== 'greenhouse' && posting.triage.countries.length !== 1) ||
    posting.triage.countries.some((code) => code !== codes[0]) ||
    (provider === 'greenhouse' &&
      job.metadata?.some((x) => x.name === 'Country' && x.value != null) &&
      !posting.triage.countries.length) ||
    original.sourceJobId !== posting.id ||
    posting.title !== original.title ||
    original.sourceUrl !== posting.sourceUrl ||
    original.applicationUrl !== applicationUrl ||
    job.deadline_at ||
    job.applicationDeadline ||
    original.deadline ||
    ethicalReview(posting.title, body, body, {
      companyName: employer,
      businessUnit:
        job.categories?.department ??
        job.department ??
        job.departments?.[0]?.name,
    })
  )
    return null;
  return approveObservation(
    { ...observation, posting: { ...posting, applicationUrl } },
    {
      sourceUrl: posting.sourceUrl,
      applicationUrl,
      applicationsOpen: true,
      policyClear: true,
      verifiedAt: at,
      evidence:
        'Previously reviewed vacancy text matches SHA-256 ' +
        evidence.sourceContentSha256,
      countries: codes,
      educationStages: original.educationStages,
      requiresCompletedDoctorate: false,
      programmeType: original.opportunityType,
      requiredQualifications: original.eligibilityNotes.join(' '),
    },
    at,
  );
}
