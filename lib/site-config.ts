export const siteConfig = {
  name: 'STEMTRACK',
  url: 'https://stemtrack.org',
  contactEmail: 'contact@stemtrack.org',
  deploymentEnvironment: process.env.STEMTRACK_DEPLOYMENT_ENV ?? 'preview',
} as const;

export const isProductionDeployment =
  siteConfig.deploymentEnvironment === 'production';

export function absoluteSiteUrl(pathname = '/') {
  return new URL(pathname, siteConfig.url).href;
}
