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
  url: absoluteSiteUrl('/og.png?v=tracks-2'),
  width: 1600,
  height: 840,
  type: 'image/png',
  alt: 'STEMTRACK above sweeping lime and teal tracks on a deep green background.',
} as const;
