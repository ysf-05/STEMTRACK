import type { LocationChoice } from '../lib/geography.ts';
import type { UniversityStage } from '../lib/opportunities/university.ts';

export type EducationStage =
  | 'School / Sixth Form'
  | 'Undergraduate'
  | 'Master’s / Postgraduate'
  | 'PhD / Doctoral'
  | 'Graduate / Early Career';
export type V1EducationStage = Exclude<EducationStage, 'PhD / Doctoral'>;
export type UndergraduateYear =
  | 'First year'
  | 'Intermediate year'
  | 'Penultimate year'
  | 'Final year';
export type WorkStyle =
  | 'Discover & Research'
  | 'Build & Engineer'
  | 'Analyse & Model'
  | 'Advise & Strategise'
  | 'Treat & Care'
  | 'Commercialise & Grow'
  | 'Teach & Communicate'
  | 'Protect & Regulate';
export type GeographyPreference =
  | 'UK'
  | 'USA'
  | 'UAE'
  | 'Europe'
  | 'Middle East';
export type OpportunityStatus =
  | 'Open'
  | 'Closing soon'
  | 'Rolling'
  | 'Deadline not stated'
  | 'Closed'
  | 'Needs verification';
export type OpportunityType =
  | 'Internship'
  | 'Industrial placement'
  | 'Research placement'
  | 'Apprenticeship'
  | 'Work experience'
  | 'Insight / spring programme'
  | 'School-leaver / entry-level role'
  | 'Graduate role'
  | 'Scholarship / fellowship';
export type DeadlineType = 'Fixed' | 'Rolling' | 'Not stated';
export type PaidStatus = 'Paid' | 'Unpaid' | 'Unknown';
export type WorkFormat = 'On-site' | 'Hybrid' | 'Remote' | 'Varies';
export type ContentPolicyStatus = 'Clear' | 'Needs review' | 'Excluded';
export type OpportunityReviewStatus =
  | 'Approved'
  | 'Hold'
  | 'Needs verification'
  | 'Draft'
  | 'Rejected';
export type ContentFlagCode =
  | 'mixed_excluded_business_area'
  | 'requires_manual_policy_review'
  | 'ambiguous_role_scope'
  | 'sponsorship_unclear';
export type SourceIdentityStrategy = 'source-job-id' | 'fallback-fingerprint';
export type CompanyType =
  | 'Corporate'
  | 'Consultancy'
  | 'Research organization'
  | 'Technology company'
  | 'Healthcare company'
  | 'Industrial company';

export interface GeographicLocation {
  city?: string;
  country: string;
  region: string;
}

/** Factual fields that are safe to expose through the public opportunity repository. */
export interface OpportunityCore {
  id: string;
  slug: string;
  title: string;
  companyId?: string;
  companyName: string;
  summary: string;
  description: string;
  sourceOpportunityLabel?: string;
  opportunityType: OpportunityType;
  industries: string[];
  stemFields: string[];
  educationStages: EducationStage[];
  undergraduateYears: UndergraduateYear[];
  locations: GeographyPreference[];
  locationDetails?: GeographicLocation[];
  locationScope?: 'single-location' | 'multi-location' | 'global';
  locationDisplayText?: string;
  workFormat?: WorkFormat;
  deadlineType: DeadlineType;
  deadline?: string;
  sourcePostedDate?: string;
  startDateText?: string;
  durationText?: string;
  applicationUrl?: string;
  sourceUrl: string;
  businessUnit?: string;
  roleFamily?: string;
  lastVerified: string;
  verified: boolean;
  paidStatus: PaidStatus;
  salaryText?: string;
  eligibilityNotes?: string[];
  languageRequirements?: string[];
  visaNotes?: string;
  featured: boolean;
  isDemo: boolean;
  dateAdded: string;
  programmeDetails: string[];
  tags: string[];
}

/** Private collector and editorial record. Never use this type as a public response. */
export interface PrivateReviewOpportunity extends OpportunityCore {
  recordKind: 'private-review';
  sourcePlatform: string;
  sourceJobId?: string;
  sourceIdentityKey: string;
  sourceIdentityStrategy: SourceIdentityStrategy;
  firstSeenAt: string;
  lastSeenAt: string;
  lastImportedAt: string;
  reviewedAt?: string;
  contentPolicyStatus: ContentPolicyStatus;
  contentFlags: string[];
  contentFlagCodes: ContentFlagCode[];
  reviewStatus: OpportunityReviewStatus;
  publish: boolean;
  internalNotes?: string;
}

/** Deliberately small public projection with no collector or review-workflow fields. */
export interface PublicOpportunity extends OpportunityCore {
  sourceAvailability?: 'review' | 'closed' | 'warning';
  recordKind: 'public';
  publicProjection: true;
}

export type Opportunity = PrivateReviewOpportunity | PublicOpportunity;

export interface CareerPathwayRoute {
  title: string;
  steps: string[];
}
export interface Career {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  workStyles: WorkStyle[];
  stemFields: string[];
  industries: string[];
  typicalTasks: string[];
  projectExample: string;
  skills: string[];
  educationRoutes: string[];
  postgraduateStudy: string;
  exampleCompanyIds: string[];
  pathwaySteps: CareerPathwayRoute[];
  competitiveness: string;
  relatedCareerIds: string[];
  tags: string[];
}

export interface CareerCrossover {
  from: string;
  to: string;
  careerSlug: string;
  reason: string;
}

export interface IndustrySubsector {
  name: string;
  description: string;
  exampleWork: string[];
  relevantCareerIds?: string[];
}

export interface IndustryTechnology {
  name: string;
  description: string;
  whyItMatters: string;
}

export interface IndustryCareerFunction {
  name: string;
  description: string;
  exampleTasks: string[];
  relevantFields: string[];
}

export interface IndustryBackgroundFit {
  field: string;
  directions: string[];
}

export interface Industry {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  whyItMatters: string;
  stemFields: string[];
  careerIds: string[];
  companyIds: string[];
  subsectors: IndustrySubsector[];
  keyTechnologies: IndustryTechnology[];
  careerFunctions: IndustryCareerFunction[];
  backgroundFits: IndustryBackgroundFit[];
  exampleProjects: string[];
  studentEntryPoints: string[];
  relatedInsightIds: string[];
  tags: string[];
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  callout?: string;
}
export interface Insight {
  id: string;
  slug: string;
  title: string;
  standfirst: string;
  category: string;
  publishedDate: string;
  readingTime: number;
  featured: boolean;
  bodySections: ArticleSection[];
  relatedCareerIds: string[];
  relatedIndustryIds: string[];
  relatedCompanyIds: string[];
  relatedOpportunityIds: string[];
  tags: string[];
}

export interface Company {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  industries: string[];
  stemFields: string[];
  careerFunctions: string[];
  locations: GeographyPreference[];
  locationDetails?: GeographicLocation[];
  headquarters: string;
  companyType: CompanyType;
  website?: string;
  websiteVerified?: boolean;
  opportunityTypes: string[];
  studentFriendly: boolean;
  featured: boolean;
  tags: string[];
  middleEastPresence: boolean;
  ukPresence: boolean;
  researchHeavy: boolean;
  commercialRoles: boolean;
  technicalRoles: boolean;
}

export interface Preferences {
  stage: UniversityStage[];
  undergraduateYears: UndergraduateYear[];
  fields: string[];
  work: WorkStyle[];
  industries: string[];
  locations: LocationChoice[];
  opportunityTypes: OpportunityType[];
}

export type SavedEntityType = 'career' | 'company' | 'insight' | 'opportunity';

export interface SavedItems {
  version: 1;
  careerIds: string[];
  companyIds: string[];
  insightIds: string[];
  opportunityIds: string[];
  /** What a saved role was called, so it can still be shown after it leaves the catalogue. */
  opportunitySnapshots?: Record<string, SavedOpportunitySnapshot>;
}
export interface SavedOpportunitySnapshot {
  title: string;
  companyName: string;
  slug: string;
}
