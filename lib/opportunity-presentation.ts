import type { GeographicLocation, Opportunity } from '@/data/types';
import {
  countryCode,
  locationLabel,
  opportunityCountries,
} from './geography.ts';
import { isPublishableOpportunity } from './opportunities/schema.ts';

export function isVerifiedOpportunity(opportunity: Opportunity): boolean {
  return isPublishableOpportunity(opportunity);
}

export function canApplyToOpportunity(opportunity: Opportunity): boolean {
  return isPublishableOpportunity(opportunity);
}

export function opportunityRecordLabel(opportunity: Opportunity): string {
  if (opportunity.isDemo) return 'Demo opportunity';
  if (opportunity.recordKind === 'public') {
    if (opportunity.sourceAvailability === 'warning') return 'Opening unconfirmed';
    if (opportunity.sourceAvailability === 'review') return 'Needs verification';
    if (opportunity.sourceAvailability === 'closed') return 'Closed';
  }
  return isVerifiedOpportunity(opportunity)
    ? 'Verified opportunity'
    : 'Needs verification';
}

export function opportunityCollectionLabel(items: Opportunity[]): string {
  return items.length > 0 && items.every((item) => item.isDemo)
    ? 'SAMPLE OPPORTUNITIES'
    : 'OPPORTUNITIES';
}

export function opportunityCollectionCopy(items: Opportunity[]): string {
  return items.length > 0 && items.every((item) => item.isDemo)
    ? 'Search clearly labelled sample opportunities by your background, interests and location. Confirm every programme with its source before acting.'
    : 'Search opportunities by your background, interests and location. Confirm programme details with the official employer source before acting.';
}

function formatDetailedLocation(location: GeographicLocation): string {
  return [location.city, location.country].filter(Boolean).join(', ');
}

export function formatOpportunityLocations(opportunity: Opportunity): string {
  if (opportunity.locationDisplayText) {
    return opportunity.locationDisplayText.replace(
      /, ([a-z]{2})$/i,
      (text, suffix: string) => {
        const code = countryCode(suffix);
        return code && opportunityCountries(opportunity).includes(code)
          ? `, ${locationLabel(code)}`
          : text;
      },
    );
  }
  if (opportunity.locationDetails?.length) {
    return opportunity.locationDetails.map(formatDetailedLocation).join(' · ');
  }
  return opportunity.locations.join(' · ');
}

export function formatOpportunityDeadline(opportunity: Opportunity): string {
  if (opportunity.deadlineType === 'Rolling') return 'Rolling';
  if (opportunity.deadlineType === 'Not stated') return 'Not stated';
  if (!opportunity.deadline) return 'Not stated';
  return new Date(`${opportunity.deadline}T12:00:00`).toLocaleDateString(
    'en-GB',
    { day: 'numeric', month: 'long', year: 'numeric' },
  );
}

export function opportunityStatusClass(status: string): string {
  return status.toLowerCase().replaceAll(' ', '-');
}
