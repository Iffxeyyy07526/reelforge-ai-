import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Brand Reel Studio', description: 'Private short-form content production workspace for KASPER FX and PRO STOCK FUND.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
