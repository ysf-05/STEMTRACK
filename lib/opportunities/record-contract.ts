import type { PublicOpportunity } from '../../data/types.ts';
import { OPPORTUNITY_TYPES, STEM_FIELDS, INDUSTRIES, UNDERGRADUATE_YEARS, LOCATIONS, WORK_FORMATS, DEADLINE_TYPES, PAID_STATUSES, isHttpsUrl } from './schema.ts';

// Explicit public allowlist: database JSON and network responses cannot add fields.
export const publicStrings = ['id', 'slug', 'title', 'companyName', 'summary', 'description', 'sourceUrl', 'lastVerified', 'dateAdded'] as const;
export const optionalStrings = ['companyId', 'sourceOpportunityLabel', 'locationScope', 'locationDisplayText', 'workFormat', 'deadline', 'sourcePostedDate', 'startDateText', 'durationText', 'applicationUrl', 'businessUnit', 'roleFamily', 'salaryText', 'visaNotes'] as const;
export const publicArrays = ['industries', 'stemFields', 'educationStages', 'undergraduateYears', 'locations', 'programmeDetails', 'tags'] as const;
export const optionalArrays = ['eligibilityNotes', 'languageRequirements'] as const;
export const publicBooleans = ['verified', 'featured', 'isDemo', 'publicProjection'] as const;
export const controlledFields: Record<string, readonly string[]> = {
  opportunityType: OPPORTUNITY_TYPES, deadlineType: DEADLINE_TYPES, paidStatus: PAID_STATUSES,
  workFormat: WORK_FORMATS, locationScope: ['single-location', 'multi-location', 'global'],
  industries: INDUSTRIES, stemFields: STEM_FIELDS,
  educationStages: ['School / Sixth Form', 'Undergraduate', 'Master’s / Postgraduate', 'PhD / Doctoral', 'Graduate / Early Career'],
  undergraduateYears: UNDERGRADUATE_YEARS, locations: LOCATIONS,
};
export const publicKeys = [...publicStrings, ...optionalStrings, ...publicArrays, ...optionalArrays, ...publicBooleans, 'recordKind', 'opportunityType', 'deadlineType', 'paidStatus', 'locationDetails'] as const;

// Compile the fixed field lists once, rather than rebuilding them for every row.
const keySet = new Set<string>(publicKeys);
const arrays = [...publicArrays, ...optionalArrays];
const controlled = Object.entries(controlledFields);

export function assertPublicRecord(value: unknown): asserts value is PublicOpportunity {
  const fail = () => { throw new Error('Invalid public opportunity snapshot'); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail();
  const record = value as Record<string, unknown>;
  if (Object.keys(record).some(key => key !== 'sourceAvailability' && !keySet.has(key))) fail();
  if ('sourceAvailability' in record && record.sourceAvailability !== 'warning' && record.sourceAvailability !== 'review' && record.sourceAvailability !== 'closed') fail();
  for (const key of publicStrings) if (typeof record[key] !== 'string' || !record[key]) fail();
  for (const key of optionalStrings) if (key in record && typeof record[key] !== 'string') fail();
  for (const key of publicBooleans) if (typeof record[key] !== 'boolean') fail();
  for (const key of arrays) {
    if (!(key in record) && (optionalArrays as readonly string[]).includes(key)) continue;
    if (!Array.isArray(record[key]) || !(record[key] as unknown[]).every(v => typeof v === 'string')) fail();
  }
  for (const [key, allowed] of controlled) {
    if (!(key in record) && ['workFormat', 'locationScope'].includes(key)) continue;
    const values = Array.isArray(record[key]) ? record[key] as unknown[] : [record[key]];
    if (!values.every(v => typeof v === 'string' && allowed.includes(v))) fail();
  }
  for (const key of ['industries', 'stemFields', 'educationStages', 'locations']) if (!(record[key] as unknown[]).length) fail();
  if (record.recordKind !== 'public' || record.publicProjection !== true || record.verified !== true || record.isDemo !== false) fail();
  if (!isHttpsUrl(record.sourceUrl as string) || !isHttpsUrl(record.applicationUrl as string)) fail();
  for (const key of ['deadline', 'lastVerified', 'sourcePostedDate', 'dateAdded']) {
    const date = record[key];
    if (date !== undefined && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) fail();
  }
  if ((record.deadlineType === 'Fixed') !== Boolean(record.deadline)) fail();
  if (record.locationDetails !== undefined) {
    if (!Array.isArray(record.locationDetails)) fail();
    for (const location of record.locationDetails as Record<string, unknown>[]) {
      if (!location || typeof location !== 'object' || Array.isArray(location) || Object.keys(location).some(k => !['city', 'country', 'region'].includes(k)) || typeof location.country !== 'string' || typeof location.region !== 'string' || ('city' in location && typeof location.city !== 'string')) fail();
    }
  }
}

export function assertPublicSnapshot(value: unknown): asserts value is PublicOpportunity[] {
  if (!Array.isArray(value)) throw new Error('Invalid public opportunity snapshot');
  const ids = new Set<string>(), slugs = new Set<string>();
  for (const record of value) {
    assertPublicRecord(record);
    if (ids.has(record.id) || slugs.has(record.slug)) throw new Error('Duplicate public opportunity identity');
    ids.add(record.id); slugs.add(record.slug);
  }
}
