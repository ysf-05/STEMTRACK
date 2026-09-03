import type { MetadataRoute } from 'next';
import { absoluteSiteUrl, isProductionDeployment } from '@/lib/site-config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: isProductionDeployment ? { userAgent: '*', allow: '/', disallow: ['/my-track', '/personalise'] } : { userAgent: '*', disallow: '/' },
    sitemap: absoluteSiteUrl('/sitemap.xml'),
  };
}
