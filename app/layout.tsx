import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';
import '../src/index.css';

export const metadata: Metadata = {
  title: 'WazaSchool',
  description: 'Kenyan Competency-Based Education learning platform.',
  applicationName: 'WazaSchool',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 5 };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en"><body><Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />{children}</body></html>;
}
