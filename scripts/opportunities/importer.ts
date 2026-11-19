import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, extname, resolve } from 'node:path';
import type { WorkSheet } from 'xlsx';
import { companies } from '../../data/companies.ts';
import type {
  ContentFlagCode,
  GeographicLocation,
  PrivateReviewOpportunity,
} from '../../data/types.ts';
import {
  CONTENT_POLICY_STATUSES,
  DEADLINE_TYPES,
  EDUCATION_STAGES,
  INDUSTRIES,
  LOCATION_SCOPES,
  LOCATIONS,
  OPPORTUNITY_SCHEMA_VERSION,
  OPPORTUNITY_TYPES,
  PAID_STATUSES,
  REQUIRED_OPPORTUNITY_HEADERS,
  REVIEW_STATUSES,
  STEM_FIELDS,
  UNDERGRADUATE_YEARS,
  WORK_FORMATS,
  isHttpsUrl,
  isPublishableOpportunity,
  toPublicOpportunity,
} from '../../lib/opportunities/schema.ts';

type SourceCell = string | number | boolean | Date | null | undefined;
type SourceRow = Record<string, SourceCell>;
const require = createRequire(import.meta.url);
const XLSX = require('xlsx') as typeof import('xlsx');

export interface ImportDiagnostic {
  level: 'error' | 'warning';
  sheet: string;
  row: number;
  column: string;
  value: unknown;
  error: string;
  allowed?: readonly string[];
}

export interface EmployerSourceRecord {
  companyId: string;
  companyName: string;
  primarySourceUrl: string;
  secondarySourceUrl?: string;
  sourcePlatform: string;
  active: boolean;
  coverageNote?: string;
}

export interface OpportunityImportResult {
  sourcePath: string;
  sourceFile: string;
  sourceSha256: string;
  sheets: string[];
  importedAt: string;
  records: PrivateReviewOpportunity[];
  employers: EmployerSourceRecord[];
  diagnostics: ImportDiagnostic[];
  counts: {
    sourceRows: number;
    validRows: number;
    publishable: number;
    held: number;
    errors: number;
    warnings: number;
  };
}

const REQUIRED_WORKBOOK_SHEETS = [
  'Opportunities',
  'Taxonomy',
  'Employers',
  'Source Coverage',
  'Import Notes',
  'Field Guide',
  'QA Summary',
];

const REQUIRED_VALUES = [
  'company_id',
  'company_name',
  'opportunity_title',
  'opportunity_type',
  'summary',
  'description',
  'industries',
  'stem_fields',
  'education_stages',
  'locations',
  'location_details',
  'location_scope',
  'deadline_type',
  'paid_status',
  'application_url',
  'source_url',
  'source_platform',
  'last_verified',
  'date_added',
  'content_policy_status',
  'review_status',
  'publish',
  'featured',
  'verified',
] as const;

function text(value: SourceCell): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function optionalText(value: SourceCell): string | undefined {
  const valueText = text(value);
  return valueText || undefined;
}

function list(value: SourceCell): string[] {
  return text(value)
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean);
}

function addDiagnostic(
  diagnostics: ImportDiagnostic[],
  level: ImportDiagnostic['level'],
  row: number,
  column: string,
  value: unknown,
  error: string,
  allowed?: readonly string[],
) {
  diagnostics.push({
    level,
    sheet: 'Opportunities',
    row,
    column,
    value,
    error,
    ...(allowed ? { allowed } : {}),
  });
}

function parseBoolean(
  value: SourceCell,
  row: number,
  column: string,
  diagnostics: ImportDiagnostic[],
): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number' && (value === 0 || value === 1))
    return value === 1;
  const normal = text(value).toLowerCase();
  if (['true', 'yes', '1'].includes(normal)) return true;
  if (['false', 'no', '0'].includes(normal)) return false;
  addDiagnostic(
    diagnostics,
    'error',
    row,
    column,
    value,
    'Expected a boolean value.',
    ['TRUE', 'FALSE'],
  );
  return undefined;
}

function parseDate(
  value: SourceCell,
  row: number,
  column: string,
  diagnostics: ImportDiagnostic[],
  required: boolean,
): string | undefined {
  if (value === null || value === undefined || text(value) === '') {
    if (required)
      addDiagnostic(diagnostics, 'error', row, column, value, 'Date is required.');
    return undefined;
  }
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed)
      return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
  }
  if (value instanceof Date && !Number.isNaN(value.getTime()))
    return value.toISOString().slice(0, 10);
  const raw = text(value);
  if (/^\d+(?:\.\d+)?$/.test(raw)) {
    const parsed = XLSX.SSF.parse_date_code(Number(raw));
    if (parsed)
      return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
  }
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? raw
    : /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(raw)
      ? (() => {
          const [day, month, year] = raw.split('/');
          return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        })()
      : undefined;
  if (iso && !Number.isNaN(Date.parse(`${iso}T00:00:00Z`))) return iso;
  addDiagnostic(
    diagnostics,
    'error',
    row,
    column,
    value,
    'Expected an Excel date or an ISO date (YYYY-MM-DD).',
  );
  return undefined;
}

function parseControlled<T extends string>(
  value: SourceCell,
  allowed: readonly T[],
  row: number,
  column: string,
  diagnostics: ImportDiagnostic[],
): T | undefined {
  const raw = text(value);
  if (allowed.includes(raw as T)) return raw as T;
  addDiagnostic(
    diagnostics,
    'error',
    row,
    column,
    value,
    'Value is outside the controlled taxonomy.',
    allowed,
  );
  return undefined;
}

function parseControlledList<T extends string>(
  value: SourceCell,
  allowed: readonly T[],
  row: number,
  column: string,
  diagnostics: ImportDiagnostic[],
): T[] {
  const values = list(value);
  for (const item of values) {
    if (!allowed.includes(item as T))
      addDiagnostic(
        diagnostics,
        'error',
        row,
        column,
        item,
        'Value is outside the controlled taxonomy.',
        allowed,
      );
  }
  return values.filter((item): item is T => allowed.includes(item as T));
}

function parseLocations(
  value: SourceCell,
  row: number,
  diagnostics: ImportDiagnostic[],
): GeographicLocation[] {
  const values = list(value);
  const parsed: GeographicLocation[] = [];
  for (const location of values) {
    const fields = location.split('|').map((item) => item.trim());
    if (fields.length !== 3 || !fields[1] || !fields[2]) {
      addDiagnostic(
        diagnostics,
        'error',
        row,
        'location_details',
        location,
        'Expected each location as City|Country|Region.',
      );
      continue;
    }
    parsed.push({
      ...(fields[0] ? { city: fields[0] } : {}),
      country: fields[1],
      region: fields[2],
    });
  }
  return parsed;
}

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 74);
}

function digest(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

function identityFor(row: SourceRow): { key: string; fallback: boolean } {
  const companyId = text(row.company_id).toLowerCase();
  const platform = text(row.source_platform).toLowerCase();
  const sourceJobId = text(row.source_job_id).toLowerCase();
  if (sourceJobId)
    return { key: `${companyId}|${platform}|${sourceJobId}`, fallback: false };
  return {
    key: [
      companyId,
      text(row.opportunity_title).toLowerCase(),
      text(row.location_display_text).toLowerCase(),
      text(row.application_url).toLowerCase(),
    ].join('|'),
    fallback: true,
  };
}

function contentFlagCodesFor(row: SourceRow): ContentFlagCode[] {
  const source = `${text(row.content_flags)} ${text(row.internal_notes)}`.toLowerCase();
  const codes: ContentFlagCode[] = [];
  if (/mixed|umbrella|excluded.*(?:track|area)/.test(source))
    codes.push('mixed_excluded_business_area');
  if (
    text(row.content_policy_status) === 'Needs review' ||
    text(row.review_status) === 'Hold'
  )
    codes.push('requires_manual_policy_review');
  if (/ambiguous|unclear role|scope unclear/.test(source))
    codes.push('ambiguous_role_scope');
  if (/sponsorship unclear|visa unclear/.test(source))
    codes.push('sponsorship_unclear');
  return [...new Set(codes)];
}

function sourceDayTimestamp(date: string): string {
  return `${date}T00:00:00.000Z`;
}

function rowToOpportunity(
  row: SourceRow,
  rowNumber: number,
  diagnostics: ImportDiagnostic[],
  knownCompanyIds: Set<string>,
  importedAt: string,
): PrivateReviewOpportunity | undefined {
  const before = diagnostics.filter((item) => item.level === 'error').length;
  for (const column of REQUIRED_VALUES) {
    if (row[column] === null || row[column] === undefined || text(row[column]) === '')
      addDiagnostic(diagnostics, 'error', rowNumber, column, row[column], 'Required source value is blank.');
  }

  const companyId = text(row.company_id);
  if (companyId && !knownCompanyIds.has(companyId))
    addDiagnostic(
      diagnostics,
      'error',
      rowNumber,
      'company_id',
      companyId,
      'Company ID does not resolve to the existing STEMTRACK company dataset.',
    );

  const opportunityType = parseControlled(
    row.opportunity_type,
    OPPORTUNITY_TYPES,
    rowNumber,
    'opportunity_type',
    diagnostics,
  );
  const industries = parseControlledList(
    row.industries,
    INDUSTRIES,
    rowNumber,
    'industries',
    diagnostics,
  );
  const stemFields = parseControlledList(
    row.stem_fields,
    STEM_FIELDS,
    rowNumber,
    'stem_fields',
    diagnostics,
  );
  const educationStages = parseControlledList(
    row.education_stages,
    EDUCATION_STAGES,
    rowNumber,
    'education_stages',
    diagnostics,
  );
  const undergraduateYears = parseControlledList(
    row.undergraduate_years,
    UNDERGRADUATE_YEARS,
    rowNumber,
    'undergraduate_years',
    diagnostics,
  );
  const locations = parseControlledList(
    row.locations,
    LOCATIONS,
    rowNumber,
    'locations',
    diagnostics,
  );
  const locationDetails = parseLocations(row.location_details, rowNumber, diagnostics);
  const locationScope = parseControlled(
    row.location_scope,
    LOCATION_SCOPES,
    rowNumber,
    'location_scope',
    diagnostics,
  );
  const workFormat = text(row.work_format)
    ? parseControlled(
        row.work_format,
        WORK_FORMATS,
        rowNumber,
        'work_format',
        diagnostics,
      )
    : undefined;
  const deadlineType = parseControlled(
    row.deadline_type,
    DEADLINE_TYPES,
    rowNumber,
    'deadline_type',
    diagnostics,
  );
  const deadline = parseDate(
    row.deadline,
    rowNumber,
    'deadline',
    diagnostics,
    deadlineType === 'Fixed',
  );
  if (deadlineType !== 'Fixed' && deadline)
    addDiagnostic(
      diagnostics,
      'error',
      rowNumber,
      'deadline',
      row.deadline,
      'Only Fixed deadline records may carry a deadline date.',
    );
  const paidStatus = parseControlled(
    row.paid_status,
    PAID_STATUSES,
    rowNumber,
    'paid_status',
    diagnostics,
  );
  const contentPolicyStatus = parseControlled(
    row.content_policy_status,
    CONTENT_POLICY_STATUSES,
    rowNumber,
    'content_policy_status',
    diagnostics,
  );
  const reviewStatus = parseControlled(
    row.review_status,
    REVIEW_STATUSES,
    rowNumber,
    'review_status',
    diagnostics,
  );
  const publish = parseBoolean(row.publish, rowNumber, 'publish', diagnostics);
  const featured = parseBoolean(row.featured, rowNumber, 'featured', diagnostics);
  const verified = parseBoolean(row.verified, rowNumber, 'verified', diagnostics);
  const lastVerified = parseDate(
    row.last_verified,
    rowNumber,
    'last_verified',
    diagnostics,
    true,
  );
  const dateAdded = parseDate(
    row.date_added,
    rowNumber,
    'date_added',
    diagnostics,
    true,
  );
  const sourcePostedDate = parseDate(
    row.source_posted_date,
    rowNumber,
    'source_posted_date',
    diagnostics,
    false,
  );

  for (const column of ['application_url', 'source_url'] as const) {
    const url = optionalText(row[column]);
    if (url && !isHttpsUrl(url))
      addDiagnostic(
        diagnostics,
        'error',
        rowNumber,
        column,
        url,
        'Expected a complete HTTPS URL.',
      );
  }

  if (
    publish === true &&
    !(
      verified === true &&
      reviewStatus === 'Approved' &&
      contentPolicyStatus === 'Clear'
    )
  )
    addDiagnostic(
      diagnostics,
      'error',
      rowNumber,
      'publish',
      row.publish,
      'Publish is TRUE while one or more editorial safety gates fail.',
    );

  const identity = identityFor(row);
  if (identity.fallback)
    addDiagnostic(
      diagnostics,
      'warning',
      rowNumber,
      'source_job_id',
      row.source_job_id,
      'Source job ID is blank; deterministic fallback fingerprint used.',
    );
  if (!workFormat)
    addDiagnostic(
      diagnostics,
      'warning',
      rowNumber,
      'work_format',
      row.work_format,
      'Work format not established by source; preserved as blank.',
    );

  const after = diagnostics.filter((item) => item.level === 'error').length;
  if (
    after > before ||
    !opportunityType ||
    !locationScope ||
    !deadlineType ||
    !paidStatus ||
    !contentPolicyStatus ||
    !reviewStatus ||
    publish === undefined ||
    featured === undefined ||
    verified === undefined ||
    !lastVerified ||
    !dateAdded
  )
    return undefined;

  const hash = digest(identity.key);
  const companyName = text(row.company_name);
  const title = text(row.opportunity_title);
  const opportunity: PrivateReviewOpportunity = {
    recordKind: 'private-review',
    id: `opp-${hash.slice(0, 16)}`,
    slug: `${slugify(`${companyName}-${title}`)}-${hash.slice(0, 8)}`,
    companyId,
    companyName,
    title,
    ...(optionalText(row.source_opportunity_label)
      ? { sourceOpportunityLabel: optionalText(row.source_opportunity_label) }
      : {}),
    opportunityType,
    summary: text(row.summary),
    description: text(row.description),
    industries,
    stemFields,
    educationStages,
    undergraduateYears,
    locations,
    locationDetails,
    locationScope,
    ...(optionalText(row.location_display_text)
      ? { locationDisplayText: optionalText(row.location_display_text) }
      : {}),
    ...(workFormat ? { workFormat } : {}),
    deadlineType,
    ...(deadline ? { deadline } : {}),
    ...(sourcePostedDate ? { sourcePostedDate } : {}),
    ...(optionalText(row.start_date_text)
      ? { startDateText: optionalText(row.start_date_text) }
      : {}),
    ...(optionalText(row.duration_text)
      ? { durationText: optionalText(row.duration_text) }
      : {}),
    paidStatus,
    ...(optionalText(row.salary_text)
      ? { salaryText: optionalText(row.salary_text) }
      : {}),
    programmeDetails: list(row.programme_details),
    eligibilityNotes: list(row.eligibility_notes),
    languageRequirements: list(row.language_requirements),
    ...(optionalText(row.visa_notes)
      ? { visaNotes: optionalText(row.visa_notes) }
      : {}),
    applicationUrl: text(row.application_url),
    sourceUrl: text(row.source_url),
    sourcePlatform: text(row.source_platform),
    ...(optionalText(row.source_job_id)
      ? { sourceJobId: optionalText(row.source_job_id) }
      : {}),
    ...(optionalText(row.business_unit)
      ? { businessUnit: optionalText(row.business_unit) }
      : {}),
    ...(optionalText(row.role_family)
      ? { roleFamily: optionalText(row.role_family) }
      : {}),
    lastVerified,
    dateAdded,
    sourceIdentityKey: identity.key,
    sourceIdentityStrategy: identity.fallback
      ? 'fallback-fingerprint'
      : 'source-job-id',
    firstSeenAt: sourceDayTimestamp(dateAdded),
    lastSeenAt: sourceDayTimestamp(lastVerified),
    lastImportedAt: importedAt,
    ...(reviewStatus !== 'Draft' && reviewStatus !== 'Needs verification'
      ? { reviewedAt: sourceDayTimestamp(lastVerified) }
      : {}),
    contentPolicyStatus,
    contentFlags: list(row.content_flags),
    contentFlagCodes: contentFlagCodesFor(row),
    reviewStatus,
    publish,
    featured,
    verified,
    isDemo: false,
    ...(optionalText(row.internal_notes)
      ? { internalNotes: optionalText(row.internal_notes) }
      : {}),
    tags: [
      ...new Set([
        ...stemFields,
        ...industries,
        ...educationStages,
        ...locations,
        opportunityType,
        companyName,
        ...list(row.role_family),
      ]),
    ],
  };
  return opportunity;
}

function readRows(sheet: WorkSheet): SourceRow[] {
  return XLSX.utils.sheet_to_json<SourceRow>(sheet, {
    defval: null,
    raw: true,
  });
}

function validateHeaders(
  sheet: WorkSheet,
  diagnostics: ImportDiagnostic[],
) {
  const rows = XLSX.utils.sheet_to_json<SourceCell[]>(sheet, {
    header: 1,
    defval: null,
    raw: true,
  });
  const headers = new Set((rows[0] ?? []).map(text));
  for (const header of REQUIRED_OPPORTUNITY_HEADERS) {
    if (!headers.has(header))
      diagnostics.push({
        level: 'error',
        sheet: 'Opportunities',
        row: 1,
        column: header,
        value: null,
        error: 'Required column is missing.',
      });
  }
}

function validateTaxonomySheet(
  sheet: WorkSheet,
  diagnostics: ImportDiagnostic[],
) {
  const rows = XLSX.utils.sheet_to_json<Record<string, SourceCell>>(sheet, {
    defval: null,
    raw: true,
  });
  const expected = new Map<string, readonly string[]>([
    ['Opportunity type', OPPORTUNITY_TYPES],
    ['STEM field', STEM_FIELDS],
    ['Industry', INDUSTRIES],
    ['Education stage', EDUCATION_STAGES],
    ['Undergraduate year', UNDERGRADUATE_YEARS],
    ['Location filter', LOCATIONS],
    ['Work format', WORK_FORMATS],
    ['Deadline type', DEADLINE_TYPES],
    ['Paid status', PAID_STATUSES],
  ]);
  for (const [category, allowed] of expected) {
    const supplied = rows
      .filter((row) => text(row.Category) === category)
      .map((row) => text(row['Allowed value']));
    const legacyStages = category === 'Education stage' && JSON.stringify(supplied) === JSON.stringify(EDUCATION_STAGES.filter(stage => stage !== 'PhD / Doctoral'));
    if (!legacyStages && JSON.stringify(supplied) !== JSON.stringify(allowed))
      diagnostics.push({
        level: 'error',
        sheet: 'Taxonomy',
        row: 1,
        column: category,
        value: supplied,
        error: 'Workbook taxonomy does not match the application contract.',
        allowed,
      });
  }
}

function parseEmployers(sheet: WorkSheet | undefined): EmployerSourceRecord[] {
  if (!sheet) return [];
  return XLSX.utils
    .sheet_to_json<Record<string, SourceCell>>(sheet, { defval: null, raw: true })
    .map((row) => ({
      companyId: text(row.company_id),
      companyName: text(row.company_name),
      primarySourceUrl: text(row.primary_source_url),
      ...(optionalText(row.secondary_source_url)
        ? { secondarySourceUrl: optionalText(row.secondary_source_url) }
        : {}),
      sourcePlatform: text(row.source_platform),
      active: text(row.active).toLowerCase() === 'true' || row.active === true,
      ...(optionalText(row.coverage_note)
        ? { coverageNote: optionalText(row.coverage_note) }
        : {}),
    }));
}

export async function importOpportunitySource(
  inputPath: string,
  importedAt = new Date().toISOString(),
): Promise<OpportunityImportResult> {
  const sourcePath = resolve(inputPath);
  const extension = extname(sourcePath).toLowerCase();
  if (!['.xlsx', '.csv'].includes(extension))
    throw new Error('Source must be an .xlsx or .csv file.');
  const sourceBuffer = await readFile(sourcePath);
  const workbook = XLSX.read(sourceBuffer, {
    type: 'buffer',
    raw: true,
    codepage: 65001,
  });
  const diagnostics: ImportDiagnostic[] = [];
  const isWorkbook = extension === '.xlsx';

  if (isWorkbook) {
    for (const sheetName of REQUIRED_WORKBOOK_SHEETS) {
      if (!workbook.SheetNames.includes(sheetName))
        diagnostics.push({
          level: 'error',
          sheet: sheetName,
          row: 1,
          column: '',
          value: null,
          error: 'Required workbook sheet is missing.',
        });
    }
  }

  const opportunitySheet = isWorkbook
    ? workbook.Sheets.Opportunities
    : workbook.Sheets[workbook.SheetNames[0]];
  if (!opportunitySheet)
    throw new Error('No Opportunities data sheet could be read.');
  validateHeaders(opportunitySheet, diagnostics);
  if (isWorkbook && workbook.Sheets.Taxonomy)
    validateTaxonomySheet(workbook.Sheets.Taxonomy, diagnostics);

  const rows = readRows(opportunitySheet);
  const knownCompanyIds = new Set(companies.map((company) => company.id));
  const records = rows
    .map((row, index) =>
      rowToOpportunity(
        row,
        index + 2,
        diagnostics,
        knownCompanyIds,
        importedAt,
      ),
    )
    .filter((record): record is PrivateReviewOpportunity => Boolean(record));

  const identities = new Map<string, number>();
  const ids = new Map<string, number>();
  const slugs = new Map<string, number>();
  rows.forEach((row, index) => {
    const identity = identityFor(row).key;
    if (identities.has(identity))
      addDiagnostic(
        diagnostics,
        'error',
        index + 2,
        'source_job_id',
        row.source_job_id,
        `Duplicate source identity; first seen on row ${identities.get(identity)}.`,
      );
    else identities.set(identity, index + 2);
  });
  records.forEach((record, index) => {
    if (ids.has(record.id))
      addDiagnostic(diagnostics, 'error', index + 2, 'id', record.id, 'Generated ID is not unique.');
    else ids.set(record.id, index + 2);
    if (slugs.has(record.slug))
      addDiagnostic(diagnostics, 'error', index + 2, 'slug', record.slug, 'Generated slug is not unique.');
    else slugs.set(record.slug, index + 2);
  });

  const errors = diagnostics.filter((item) => item.level === 'error').length;
  const warnings = diagnostics.filter((item) => item.level === 'warning').length;
  const publishable = records.filter(isPublishableOpportunity).length;
  return {
    sourcePath,
    sourceFile: basename(sourcePath),
    sourceSha256: digest(sourceBuffer),
    importedAt,
    sheets: workbook.SheetNames,
    records,
    employers: parseEmployers(workbook.Sheets.Employers),
    diagnostics,
    counts: {
      sourceRows: rows.length,
      validRows: records.length,
      publishable,
      held: records.length - publishable,
      errors,
      warnings,
    },
  };
}

export async function writeOpportunityOutputs(
  result: OpportunityImportResult,
  outputDirectory: string,
  importedAt = result.importedAt,
) {
  if (result.counts.errors > 0)
    throw new Error('Refusing to write generated data while validation errors exist.');
  const output = resolve(outputDirectory);
  await mkdir(output, { recursive: true });
  const reviewRecords = result.records.map((record) => ({
    ...record,
    lastImportedAt: importedAt,
  }));
  const dataset = {
    generatedFile: true,
    warning: 'Generated by scripts/opportunities/importer.ts. Do not edit by hand.',
    schemaVersion: OPPORTUNITY_SCHEMA_VERSION,
    sourceFile: result.sourceFile,
    sourceSha256: result.sourceSha256,
    records: reviewRecords,
  };
  const metadata = {
    generatedFile: true,
    warning: 'Import-run metadata. Do not edit by hand.',
    schemaVersion: OPPORTUNITY_SCHEMA_VERSION,
    sourceFile: result.sourceFile,
    sourceSha256: result.sourceSha256,
    importedAt,
    sheets: result.sheets,
    counts: result.counts,
    diagnostics: result.diagnostics,
  };
  const employerRegistry = {
    generatedFile: true,
    warning: 'Generated from the Employers sheet. Do not edit by hand.',
    schemaVersion: OPPORTUNITY_SCHEMA_VERSION,
    sourceFile: result.sourceFile,
    sourceSha256: result.sourceSha256,
    records: result.employers,
  };
  const publicDataset = {
    generatedFile: true,
    warning: 'Generated public projection. Do not edit by hand.',
    schemaVersion: OPPORTUNITY_SCHEMA_VERSION,
    sourceFile: result.sourceFile,
    sourceSha256: result.sourceSha256,
    records: reviewRecords
      .map(toPublicOpportunity)
      .filter((record) => Boolean(record)),
  };
  await Promise.all([
    writeFile(
      resolve(output, 'opportunities.json'),
      `${JSON.stringify(dataset, null, 2)}\n`,
    ),
    writeFile(
      resolve(output, 'public-opportunities.json'),
      `${JSON.stringify(publicDataset, null, 2)}\n`,
    ),
    writeFile(
      resolve(output, 'opportunity-import-meta.json'),
      `${JSON.stringify(metadata, null, 2)}\n`,
    ),
    writeFile(
      resolve(output, 'employer-source-registry.json'),
      `${JSON.stringify(employerRegistry, null, 2)}\n`,
    ),
  ]);
}
