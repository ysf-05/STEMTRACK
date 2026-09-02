import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase:new URL('https://stemtrack-careers.yusuf-sami2015.chatgpt.site'),
  title:'STEMTRACK — STEM career intelligence',
  description:'Explore STEM careers, companies and opportunities matched to your background and interests.',
  openGraph:{title:'STEMTRACK — STEM career intelligence',description:'Explore STEM careers, companies and opportunities matched to your background and interests.',type:'website',images:[{url:'/og.png',width:1729,height:910,alt:'STEMTRACK — Discover where STEM can take you.'}]},
  twitter:{card:'summary_large_image',title:'STEMTRACK — STEM career intelligence',description:'Explore STEM careers, companies and opportunities matched to your background and interests.',images:['/og.png']}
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
