export const siteConfig = {
  name: 'STEMTRACK',
  homepageTitle: 'STEMTRACK | STEM Careers, Internships & Opportunities',
  titleTemplate: '%s | STEMTRACK',
  url: 'https://stemtrack.org',
  contactEmail: 'contact@stemtrack.org',
  deploymentEnvironment: process.env.STEMTRACK_DEPLOYMENT_ENV ?? 'preview',
} as const;

export const isProductionDeployment =
  siteConfig.deploymentEnvironment === 'production';

export function absoluteSiteUrl(pathname = '/') {
  return new URL(pathname, siteConfig.url).href;
}

export const socialImage = {
  url: absoluteSiteUrl('/og.png?v=ridge-1'),
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: 'STEMTRACK — Internships, research placements and graduate roles in STEM. A lime trail climbs a mountain ridge.',
} as const;
