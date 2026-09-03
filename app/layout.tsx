import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { absoluteSiteUrl, isProductionDeployment, siteConfig } from '@/lib/site-config';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase:new URL(siteConfig.url),
  icons:{icon:'/favicon.svg'},
  title:'STEM career intelligence | STEMTRACK',
  description:'Explore STEM careers, companies and opportunities matched to your background and interests.',
  robots:isProductionDeployment?{index:true,follow:true}:{index:false,follow:true},
  openGraph:{title:'STEM career intelligence | STEMTRACK',description:'Explore STEM careers, companies and opportunities matched to your background and interests.',siteName:siteConfig.name,type:'website',url:absoluteSiteUrl('/'),images:[{url:absoluteSiteUrl('/og.png'),width:1729,height:910,alt:'STEMTRACK — Discover where STEM can take you.'}]},
  twitter:{card:'summary_large_image',title:'STEM career intelligence | STEMTRACK',description:'Explore STEM careers, companies and opportunities matched to your background and interests.',images:[absoluteSiteUrl('/og.png')]}
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${siteConfig.url}/#organization`, name: siteConfig.name, url: absoluteSiteUrl('/'), email: `mailto:${siteConfig.contactEmail}`, logo: absoluteSiteUrl('/favicon.svg') },
    { '@type': 'WebSite', '@id': `${siteConfig.url}/#website`, name: siteConfig.name, url: absoluteSiteUrl('/'), publisher: { '@id': `${siteConfig.url}/#organization` } },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replaceAll('<', '\\u003c')}} /></head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
