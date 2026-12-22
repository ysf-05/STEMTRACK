export const locationGroups = [
  { region: 'North America', countries: { US: 'United States', CA: 'Canada' } },
  { region: 'Europe', countries: { GB: 'United Kingdom', FR: 'France', DE: 'Germany' } },
  { region: 'Middle East', countries: { AE: 'United Arab Emirates', SA: 'Saudi Arabia' } },
] as const;

export type Region = typeof locationGroups[number]['region'];
export type CountryCode = 'US' | 'CA' | 'GB' | 'FR' | 'DE' | 'AE' | 'SA';
export type LocationChoice = Region | CountryCode;

const countries = locationGroups.flatMap(group =>
  Object.entries(group.countries).map(([code, name]) => ({ code: code as CountryCode, name, region: group.region })),
);
const aliases: Readonly<Record<string, CountryCode>> = {
  uk: 'GB', 'united kingdom': 'GB', gb: 'GB',
  us: 'US', usa: 'US', 'united states': 'US', 'united states of america': 'US',
  ca: 'CA', canada: 'CA', fr: 'FR', france: 'FR', de: 'DE', germany: 'DE',
  ae: 'AE', uae: 'AE', 'united arab emirates': 'AE', sa: 'SA', 'saudi arabia': 'SA',
};

export function countryCode(value: string): CountryCode | undefined {
  const key = value.trim().toLowerCase();
  return Object.hasOwn(aliases, key) ? aliases[key] : undefined;
}

export function locationChoice(value: string): LocationChoice | undefined {
  return countryCode(value) ?? locationGroups.find(group => group.region.toLowerCase() === value.trim().toLowerCase())?.region;
}

export function locationLabel(value: string): string {
  return countries.find(country => country.code === value)?.name ?? value;
}

export function locationMatches(choice: string, available: readonly CountryCode[]): boolean {
  const selected = locationChoice(choice);
  return countries.some(country => available.includes(country.code) &&
    (country.code === selected || country.region === selected));
}

export function opportunityCountries(item: { locationDetails?: readonly { country: string }[]; locations: readonly string[] }): CountryCode[] {
  const evidence = item.locationDetails?.length ? item.locationDetails.map(location => location.country) : item.locations;
  return [...new Set(evidence.map(countryCode).filter((code): code is CountryCode => code !== undefined))];
}

// Employer coverage tags describe operations. Never infer them from headquarters.
export function employerCountries(item: { locations: readonly string[] }): CountryCode[] {
  return opportunityCountries(item);
}

/** One pass across a snapshot. Multi-site roles count once per country and region. */
export function opportunityLocationCounts(items: readonly Parameters<typeof opportunityCountries>[0][]) {
  const counts = new Map<string, number>();
  function increment(key: string) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const row of items) {
    const codes = opportunityCountries(row);
    codes.forEach(increment);
    for (const group of locationGroups) {
      if (codes.some(code => Object.hasOwn(group.countries, code))) increment(group.region);
    }
  }
  return counts;
}
