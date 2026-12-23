import { countryCode, type CountryCode } from '../../lib/geography.ts';
import { isFinanceRole } from '../../lib/opportunities/editorial-exclusions.ts';

const preferredMarkets: readonly CountryCode[] = [
  'GB',
  'US',
  'AE',
  'CA',
  'FR',
  'DE',
  'SA',
];
const excluded =
  /\b(?:investment banking|fixed income|interest.rate products?|quant(?:itative)? trad(?:e|ing|er)|hedge funds?|portfolio management|credit lending|mortgage lending|sports betting|gambling|brewing|distillery|weapons? systems?|missiles?|arms manufacturing)\b/i;
const stem =
  /\b(?:engineer(?:ing)?|scient(?:ist|ific|ific research)|software|data science|computing|laborator(?:y|ies)|chemistry|physics|biolog(?:y|ical)|biotech|semiconductor|materials science|robotics|machine learning)\b/i;
const early =
  /\b(?:intern(?:ship)?s?|industrial placement|studentship|graduate|entry.level|co.op|fellowship|junior)\b/i;
const student = /\b(?:undergraduate|bachelor[’']?s?|penultimate.year)\b/i;

export function triagePosting(
  title: string,
  description: string,
  location: string,
  explicitCountries: string[] = [],
) {
  const countries = [
    ...new Set(
      // Keep structured codes separate from ambiguous free text (CA and DE
      // can also mean California and Delaware). Never infer from a city alone.
      [
        ...explicitCountries.flatMap((value) => countryCode(value) ?? []),
        ...location.split(/[,;|•]|\s+(?:or|\/|[-–—])\s+/i).flatMap((value) => {
          const token = value.trim();
          if (/^(CA|DE)$/i.test(token)) return [];
          if (/^(England|Scotland|Wales|Northern Ireland)$/i.test(token))
            return ['GB' as const];
          return countryCode(token) ?? [];
        }),
      ],
    ),
  ].sort((a, b) => preferredMarkets.indexOf(a) - preferredMarkets.indexOf(b));
  const text = `${title} ${description}`.replace(/<[^>]+>/g, ' ');
  const reason =
    excluded.test(title) || isFinanceRole(title)
      ? 'excluded-role'
      : excluded.test(text)
        ? 'policy-review'
        : !early.test(title)
          ? 'outside-early-career-queue'
          : !stem.test(text)
            ? 'stem-review'
            : !countries.length
              ? 'location-review'
              : student.test(text)
                ? 'priority-university-review'
                : 'eligibility-review';
  const priority =
    reason === 'priority-university-review'
      ? 100
      : reason === 'eligibility-review'
        ? 50
        : 0;
  return {
    reason,
    countries,
    priority,
  };
}
