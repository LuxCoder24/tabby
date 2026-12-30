import type { Metadata } from 'next';
import { DM_Sans, Gabarito } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({ variable: '--font-sans', subsets: ['latin'] });
const gabarito = Gabarito({ variable: '--font-display', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Tabby',
  icons: { icon: '/favicon.svg' },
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
  return <html lang="en"><body className={`${dmSans.variable} ${gabarito.variable}`}>{children}</body></html>;
}
