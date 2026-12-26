import type { Metadata } from 'next';
import { loadOpportunityRepository } from '@/lib/opportunities/source.server';
import { OpportunityDataProvider } from '@/components/opportunities/OpportunityDataProvider';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import './student.css';
import './station.css';
import './atlas.css';
import './trails.css';
import { absoluteSiteUrl, isProductionDeployment, siteConfig, socialImage } from '@/lib/site-config';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  preload: false,
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  icons: {
    icon: [
      { url: '/favicon-96x96.png', type: 'image/png', sizes: '96x96' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-48x48.png', type: 'image/png', sizes: '48x48' },
    ],
    shortcut: [{ url: '/favicon.ico', type: 'image/x-icon' }],
    apple: [{ url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' }],
  },
  title: { default: siteConfig.homepageTitle, template: siteConfig.titleTemplate },
  description: 'Explore credible STEM careers, internships, employers and industries, with practical guidance for choosing your next step.',
  robots:isProductionDeployment?{index:true,follow:true}:{index:false,follow:true},
  openGraph:{title:siteConfig.homepageTitle,description:'Explore credible STEM careers, internships, employers and industries, with practical guidance for choosing your next step.',siteName:siteConfig.name,type:'website',url:absoluteSiteUrl('/'),images: [socialImage]},
  twitter:{card:'summary_large_image',title:siteConfig.homepageTitle,description:'Explore credible STEM careers, internships, employers and industries, with practical guidance for choosing your next step.',images: [socialImage]}
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${siteConfig.url}/#organization`, name: siteConfig.name, url: absoluteSiteUrl('/'), email: `mailto:${siteConfig.contactEmail}`, logo: absoluteSiteUrl('/favicon.svg') },
    { '@type': 'WebSite', '@id': `${siteConfig.url}/#website`, name: siteConfig.name, url: absoluteSiteUrl('/'), publisher: { '@id': `${siteConfig.url}/#organization` } },
  ],
};

// Register before the Vinext runtime. Let its history handler run normally
// unless the mounted workspace owns this entry and handles the traversal.
const workspaceHistory = `window.addEventListener("popstate",function(e){
  var entry=e.state?.stemtrackEntry;
  if(typeof entry==="number" && !window.dispatchEvent(new CustomEvent("stemtrack:restore",{detail:entry,cancelable:true}))) e.stopImmediatePropagation();
})`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const opportunities = process.env.STEMTRACK_BROWSER_CATALOGUE === '1'
    ? null
    : (await loadOpportunityRepository()).listPublic();
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {process.env.STEMTRACK_BROWSER_CATALOGUE === '1' && (
          <script dangerouslySetInnerHTML={{__html:workspaceHistory}} />
        )}
        <script dangerouslySetInnerHTML={{__html:"try{if(localStorage.getItem('stemtrack-theme')==='light')document.documentElement.dataset.theme='light'}catch{}"}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replaceAll('<', '\\u003c')}} /></head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <OpportunityDataProvider items={opportunities}>{children}</OpportunityDataProvider>
      </body>
    </html>
  );
}
