import type { Metadata } from 'next';
import { DM_Sans, Fraunces } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({ variable: '--font-sans', subsets: ['latin'] });
const fraunces = Fraunces({ variable: '--font-display', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Tabby',
  description: 'Split expenses and settle up with friends.',
  openGraph: {
    title: 'Tabby',
    description: 'Good accounts make good friends.',
    type: 'website',

  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tabby',
    description: 'Good accounts make good friends.',

  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${dmSans.variable} ${fraunces.variable}`}>{children}</body></html>;
}
