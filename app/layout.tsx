import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { SITE_URL } from '@/lib/site-metadata';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase:new URL(SITE_URL),
  icons:{icon:'/favicon.svg'},
  title:'STEM career intelligence | STEMTRACK',
  description:'Explore STEM careers, companies and opportunities matched to your background and interests.',
  openGraph:{title:'STEM career intelligence | STEMTRACK',description:'Explore STEM careers, companies and opportunities matched to your background and interests.',siteName:'STEMTRACK',type:'website',images:[{url:'/og.png',width:1729,height:910,alt:'STEMTRACK — Discover where STEM can take you.'}]},
  twitter:{card:'summary_large_image',title:'STEM career intelligence | STEMTRACK',description:'Explore STEM careers, companies and opportunities matched to your background and interests.',images:['/og.png']}
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
