import type { Career, Company, Opportunity, WorkStyle } from '../data/types.ts';
import { inferredWorkStyles, opportunityText, type RelatedResult } from './opportunities/related.ts';
import { isCurrentPublicOpportunity, overlap } from './opportunities/discovery.ts';

// Reusable work concepts, not employer/career ID exceptions. Title/role-family
// evidence has more weight than mentions in a broad programme description.
const concepts: Array<[string, RegExp]> = [
  ['Materials & characterisation', /material|sorbent|characteri[sz]|electrochem|batter|catalys|surface chem|coating|metallurg/],
  ['Data & prediction', /\bdata\b|\bai\b|machine learning|statistic|predictive|informatics/],
  ['Software & digital systems', /software|digital|computing|information technology|technology consult|\bit intern|cloud|automation/],
  ['Semiconductor systems', /semiconductor|lithograph|photon|optical|optics|\bcpu\b|chip|microelectronic/],
  ['Energy systems', /energy|power generation|grid|renewable|batter|electrochem/],
  ['Aerospace structures', /aerospace|aircraft|flight|aerodynamic|structural/],
  ['Life-science research', /biotech|pharma|medicinal|molecular|drug|cellular|genomic/],
  ['Clinical work', /clinical|patient|medical device/],
  ['Consulting & strategy', /consult|advis|strategy|strategic/],
  ['Sustainability', /sustainab|environment|decarbon|carbon capture/],
  ['Product development', /product manag|product develop|product road/],
  ['Patents & regulation', /patent|intellectual property|regulat/],
  ['Scientific communication', /publish|communication|editorial/],
];
const signals = (text: string) => concepts.filter(([, pattern]) => pattern.test(text.toLowerCase())).map(([name]) => name);

function ranked<T extends { id: string; title: string }>(results: Array<RelatedResult<T> | undefined>, limit: number) {
  return results.filter((result): result is RelatedResult<T> => Boolean(result))
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title) || a.item.id.localeCompare(b.item.id))
    .slice(0, limit);
}

export function scoreCareerOpportunity(career: Career, item: Opportunity, now = new Date()): RelatedResult<Opportunity> | undefined {
  if (!isCurrentPublicOpportunity(item, now)) return undefined;
  const fields = overlap(career.stemFields, item.stemFields);
  const industries = overlap(career.industries, item.industries);
  const focus = signals(career.title);
  const direct = overlap(focus, signals(`${item.title} ${item.roleFamily ?? ''}`));
  const adjacent = overlap(focus, signals(opportunityText(item)));
  const work = overlap(career.workStyles, inferredWorkStyles(item));
  // Broad taxonomy overlap or employer membership cannot qualify on its own.
  if (!fields.length || !work.length || !adjacent.length) return undefined;
  const schoolOnly = item.educationStages.every((stage) => stage === 'School / Sixth Form');
  const operational = /\boperator\b|operations|administration/.test(`${item.title} ${item.roleFamily}`.toLowerCase());
  const score = Math.min(fields.length * 2, 6) + Math.min(industries.length * 3, 6)
    + Math.min(direct.length * 14, 28) + (direct.length ? 0 : 7)
    + Math.min(work.length * 3, 6)
    + (career.exampleCompanyIds.includes(item.companyId ?? '') ? 2 : 0)
    - (schoolOnly ? 10 : 0) - (operational ? 12 : 0);
  if (score < 23) return undefined;
  return { item, score, reasons: [direct.length ? 'Direct role evidence' : 'Adjacent technical work', ...adjacent, ...fields, ...work].slice(0, 5) };
}

export function careerOpportunitiesFor(career: Career, candidates: readonly Opportunity[], options: { limit?: number; now?: Date } = {}) {
  return ranked(candidates.map((item) => scoreCareerOpportunity(career, item, options.now)), options.limit ?? 3);
}

const functionsForWork: Record<WorkStyle, string[]> = {
  'Discover & Research': ['Research & Development'],
  'Build & Engineer': ['Engineering', 'Technology'],
  'Analyse & Model': ['Technology', 'Engineering', 'Research & Development'],
  'Advise & Strategise': ['Consulting', 'Commercial / Strategy'],
  'Treat & Care': ['Healthcare'],
  'Commercialise & Grow': ['Commercial / Strategy'],
  'Teach & Communicate': ['Consulting'],
  'Protect & Regulate': ['Sustainability', 'Healthcare'],
};

export function scoreCompanyCareer(company: Company, career: Career): RelatedResult<Career> | undefined {
  const fields = overlap(career.stemFields, company.stemFields);
  const industries = overlap(career.industries, company.industries);
  const work = career.workStyles.filter((style) => functionsForWork[style].some((fn) => company.careerFunctions.includes(fn)));
  const primaryWork = functionsForWork[career.workStyles[0]].some((fn) => company.careerFunctions.includes(fn));
  const explicit = career.exampleCompanyIds.includes(company.id);
  const role = overlap(signals(career.title), signals(`${company.shortDescription} ${company.industries.join(' ')} ${company.careerFunctions.join(' ')}`));
  if (!fields.length || !industries.length || (!primaryWork && !explicit)) return undefined;
  const technical = ['Discover & Research', 'Build & Engineer', 'Analyse & Model'].includes(career.workStyles[0]);
  const score = Math.min(fields.length * 2, 6) + Math.round(12 * industries.length / career.industries.length)
    + Math.min(work.length * 3, 6) + (primaryWork ? 6 : 0)
    + (explicit ? 8 : 0) + Math.min(role.length * 5, 10)
    + (technical && company.technicalRoles ? 6 : 0);
  if (score < 23) return undefined;
  return { item: career, score, reasons: [...(explicit ? ['Editorial employer connection'] : []), ...role, ...industries, ...work].slice(0, 5) };
}

export function companyCareersFor(company: Company, careers: readonly Career[], limit = 3) {
  return ranked(careers.map((career) => scoreCompanyCareer(company, career)), limit);
}
